'use strict';

/**
 * WhatsApp Microservice — Production-grade rewrite
 *
 * ROOT CAUSE OF "Attempted to use detached Frame":
 *   whatsapp-web.js's Client object is NOT reusable after disconnect/destroy.
 *   Re-calling client.initialize() on the same instance leaves stale Puppeteer
 *   Frame references attached to old event listeners. Any subsequent sendMessage
 *   call hits those dead frames → "Attempted to use detached Frame".
 *
 * FIXES APPLIED:
 *   1. Client is RECREATED (new Client()) on every reconnect — never reused.
 *   2. All event listeners are attached fresh to the new client.
 *   3. An initialization lock (isInitializing) prevents concurrent initialize() calls.
 *   4. A serial send-queue ensures text and document sends never race on the same page.
 *   5. Reconnect is debounced and capped to prevent runaway loops.
 */

const express = require('express');
const cors    = require('cors');
const fs      = require('fs');
const path    = require('path');
const dotenv  = require('dotenv');
const qrcode  = require('qrcode');
const qrcodeTerminal = require('qrcode-terminal');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');

dotenv.config();

// ─── Config ──────────────────────────────────────────────────────────────────

const PORT       = parseInt(process.env.PORT, 10) || 8080;
const HOST       = process.env.HOST || '127.0.0.1';
const API_KEY    = process.env.API_KEY || '';
const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const AUTH_DIR   = path.join(__dirname, '.wwebjs_auth');
const SESSION_ID = 'billing';

// ─── Express App ─────────────────────────────────────────────────────────────

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ─── State ───────────────────────────────────────────────────────────────────

/** @type {'INITIALIZING'|'QR_REQUIRED'|'AUTHENTICATED'|'READY'|'DISCONNECTED'} */
let clientStatus  = 'INITIALIZING';
let currentQR     = null;
let clientInfo    = null;
let lastError     = null;

/** The active Client instance. Replaced on every reconnect. */
let activeClient  = null;

/** Guard: true while initialize() is running. Prevents double-init. */
let isInitializing = false;

/** Reconnect attempt counter. Reset on successful ready. */
let reconnectCount = 0;
const MAX_RECONNECTS = 10;

/** Reconnect timer handle — so we can cancel a pending reconnect. */
let reconnectTimer = null;

// ─── Send Queue ──────────────────────────────────────────────────────────────
//
// whatsapp-web.js uses a single Puppeteer page. Concurrent sendMessage calls
// can race on the page's JS context. We serialize all sends through a simple
// promise chain acting as a FIFO queue.

let sendQueue = Promise.resolve();

/**
 * Enqueue a send operation. All operations run one-at-a-time in insertion order.
 * @param {() => Promise<any>} fn  Async function that calls client.sendMessage(...)
 * @returns {Promise<any>}
 */
function enqueueSend(fn) {
    const next = sendQueue.then(() => fn());
    // Swallow errors in the chain so one failure does not block the queue.
    sendQueue = next.catch(() => {});
    return next;
}

// ─── Puppeteer Options ───────────────────────────────────────────────────────

function buildPuppeteerOptions() {
    const opts = {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu',
            '--disable-extensions',
            '--disable-background-networking',
            '--disable-sync',
            '--metrics-recording-only',
        ],
        // Increase timeouts to handle slow Indian connections
        timeout: 60000,
    };
    if (fs.existsSync(CHROME_PATH)) {
        opts.executablePath = CHROME_PATH;
        console.log(`[WhatsApp] Using Chrome at: ${CHROME_PATH}`);
    } else {
        console.log('[WhatsApp] System Chrome not found. Using bundled Chromium.');
    }
    return opts;
}

// ─── Client Factory ──────────────────────────────────────────────────────────

/**
 * Creates a BRAND NEW Client instance with fresh event listeners.
 * This is the core fix — we never reuse a Client object after it disconnects.
 */
function createClient() {
    const authStrategy = new LocalAuth({
        clientId: SESSION_ID,
        dataPath: AUTH_DIR,
    });

    // Windows safety: prevent LocalAuth.logout() from crashing on locked files
    authStrategy.logout = async function () {
        if (this.userDataDir) {
            try {
                await fs.promises.rm(this.userDataDir, {
                    recursive: true,
                    force: true,
                    maxRetries: 3,
                    retryDelay: 500,
                });
            } catch (e) {
                console.warn('[WhatsApp] Safe Windows file cleanup warning:', e.message);
            }
        }
    };

    const newClient = new Client({
        authStrategy,
        puppeteer: buildPuppeteerOptions(),
        // Increase web version fetch timeout
        webVersionCache: {
            type: 'remote',
            remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.3000.1017054669-alpha.html',
        },
    });

    // ── Attach events to this specific instance ──

    newClient.on('qr', (qr) => {
        if (activeClient !== newClient) return; // stale client, ignore
        currentQR    = qr;
        clientStatus = 'QR_REQUIRED';
        console.log(`\n[WhatsApp] QR Code ready — visit http://${HOST}:${PORT}/qr\n`);
        qrcodeTerminal.generate(qr, { small: true });
    });

    newClient.on('authenticated', () => {
        if (activeClient !== newClient) return;
        clientStatus = 'AUTHENTICATED';
        currentQR    = null;
        console.log('[WhatsApp] Authenticated successfully.');
    });

    newClient.on('auth_failure', (msg) => {
        if (activeClient !== newClient) return;
        clientStatus = 'DISCONNECTED';
        lastError    = `Auth failure: ${msg}`;
        console.error('[WhatsApp] Auth failure:', msg);
        // Clear corrupt session and try fresh QR
        scheduleReconnect(true);
    });

    newClient.on('ready', () => {
        if (activeClient !== newClient) return;
        clientStatus   = 'READY';
        currentQR      = null;
        reconnectCount = 0; // reset counter on successful connection
        clientInfo = {
            pushname: newClient.info?.pushname,
            wid:      newClient.info?.wid?._serialized,
            platform: newClient.info?.platform,
        };
        console.log('[WhatsApp] ✓ Client READY.');
        console.log('[WhatsApp]   User:', clientInfo);
    });

    newClient.on('disconnected', (reason) => {
        if (activeClient !== newClient) return;
        clientStatus = 'DISCONNECTED';
        clientInfo   = null;
        lastError    = `Disconnected: ${reason}`;
        console.warn('[WhatsApp] Disconnected. Reason:', reason);

        // NAVIGATION means the page changed intentionally (e.g. WhatsApp Web
        // redirect). It does NOT mean the session is gone — just skip reconnect.
        if (reason === 'NAVIGATION') {
            console.log('[WhatsApp] Navigation disconnect — skipping auto-reconnect.');
            return;
        }

        scheduleReconnect(false);
    });

    // Catch unhandled internal puppeteer errors so the process doesn't crash
    newClient.pupBrowser?.on('disconnected', () => {
        if (activeClient !== newClient) return;
        console.error('[WhatsApp] Puppeteer browser disconnected unexpectedly.');
        if (clientStatus === 'READY') {
            clientStatus = 'DISCONNECTED';
            clientInfo   = null;
            scheduleReconnect(false);
        }
    });

    return newClient;
}

// ─── Init / Reconnect Logic ──────────────────────────────────────────────────

/**
 * Initialize whatsapp-web.js. This is the ONLY place client.initialize() is called.
 * Guarded by isInitializing to prevent concurrent calls.
 *
 * @param {boolean} clearSession  If true, delete the LocalAuth session directory
 *                                first so a fresh QR is generated.
 */
async function initializeClient(clearSession = false) {
    if (isInitializing) {
        console.log('[WhatsApp] initialize() already in progress — skipping duplicate call.');
        return;
    }

    isInitializing = true;
    clientStatus   = 'INITIALIZING';
    currentQR      = null;

    // Destroy the old client (if any) gracefully before creating a new one.
    // This releases the old Puppeteer browser and all its frames.
    if (activeClient) {
        console.log('[WhatsApp] Destroying old client instance...');
        const old = activeClient;
        activeClient = null; // detach before destroy so events on old client are ignored

        try {
            await old.logout().catch(() => {});
        } catch (_) {}

        try {
            await old.destroy().catch(() => {});
        } catch (_) {}

        // Brief pause so Chrome releases file locks on Windows
        await sleep(1500);
    }

    if (clearSession) {
        const sessionDir = path.join(AUTH_DIR, `session-${SESSION_ID}`);
        if (fs.existsSync(sessionDir)) {
            console.log('[WhatsApp] Clearing old session directory...');
            try {
                fs.rmSync(sessionDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
                console.log('[WhatsApp] Session cleared.');
            } catch (e) {
                console.warn('[WhatsApp] Could not fully clear session (Windows lock?):', e.message);
            }
        }
        await sleep(500);
    }

    // Create a FRESH client instance
    console.log('[WhatsApp] Creating new Client instance...');
    activeClient = createClient();

    try {
        console.log('[WhatsApp] Calling client.initialize()...');
        await activeClient.initialize();
    } catch (err) {
        lastError = err.message;
        console.error('[WhatsApp] initialize() error:', err.message);

        isInitializing = false; // release lock before scheduling retry

        // Detect corrupted session errors
        const isSessionCorrupt =
            err.message?.includes('Execution context') ||
            err.message?.includes('Session closed') ||
            err.message?.includes('Target closed') ||
            err.message?.includes('detached Frame');

        if (isSessionCorrupt) {
            console.log('[WhatsApp] Corrupted session detected. Will clear and retry.');
            scheduleReconnect(true);
        } else {
            scheduleReconnect(false);
        }
        return;
    }

    // initialize() resolved — event listeners take over from here
    isInitializing = false;
}

/**
 * Schedule a reconnect with back-off. Prevents runaway reconnect loops.
 *
 * @param {boolean} clearSession  Whether to wipe the session on next init.
 */
function scheduleReconnect(clearSession = false) {
    // Cancel any pending reconnect before scheduling a new one
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }

    if (reconnectCount >= MAX_RECONNECTS) {
        console.error(`[WhatsApp] Reached max reconnect attempts (${MAX_RECONNECTS}). Giving up. Restart the service or POST /api/reset-session.`);
        clientStatus = 'DISCONNECTED';
        return;
    }

    reconnectCount++;
    // Exponential back-off: 3s, 6s, 12s… capped at 60s
    const delay = Math.min(3000 * Math.pow(2, reconnectCount - 1), 60000);
    console.log(`[WhatsApp] Reconnecting in ${delay / 1000}s (attempt ${reconnectCount}/${MAX_RECONNECTS})...`);

    reconnectTimer = setTimeout(async () => {
        reconnectTimer = null;
        await initializeClient(clearSession);
    }, delay);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Normalize phone number to WhatsApp JID.
 * Defaults to India (+91) for 10-digit numbers.
 */
function resolveChatId(phone) {
    if (!phone) return null;
    let clean = phone.toString().replace(/[^0-9]/g, '');
    if (clean.length === 10) {
        clean = '91' + clean;
    }
    return `${clean}@c.us`;
}

// ─── Auth Middleware ──────────────────────────────────────────────────────────

function requireApiKey(req, res, next) {
    if (!API_KEY) return next();
    const headerKey = req.headers['x-api-key'] ||
        (req.headers['authorization'] || '').replace(/^Bearer\s+/i, '');
    const queryKey  = req.query.api_key;
    if (headerKey === API_KEY || queryKey === API_KEY) return next();
    return res.status(401).json({ success: false, error: 'Unauthorized. Invalid or missing API Key.' });
}

/** Check that the client is ready before attempting a send. */
function requireReady(res) {
    if (clientStatus !== 'READY' || !activeClient) {
        res.status(503).json({
            success: false,
            error: `WhatsApp client is not ready. Current status: ${clientStatus}. Visit http://${HOST}:${PORT}/qr to link your device.`,
        });
        return false;
    }
    return true;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health check
app.get('/health', (_req, res) => {
    res.json({
        status:       clientStatus === 'READY' ? 'ok' : 'initializing',
        ready:        clientStatus === 'READY',
        clientStatus,
        clientInfo,
        lastError,
        hasQr:        !!currentQR,
        reconnects:   reconnectCount,
        serverTime:   new Date().toISOString(),
    });
});

// Detailed status
app.get('/status', (_req, res) => {
    res.json({
        status:       clientStatus,
        ready:        clientStatus === 'READY',
        clientInfo,
        lastError,
        hasQr:        !!currentQR,
        reconnects:   reconnectCount,
    });
});

// Browser-friendly QR page
app.get('/qr', async (req, res) => {
    if (clientStatus === 'READY') {
        return res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>WhatsApp — Connected</title>
  <meta http-equiv="refresh" content="10">
  <style>
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#0f172a;color:#f8fafc;margin:0}
    .card{background:#1e293b;padding:2.5rem;border-radius:1rem;box-shadow:0 10px 25px rgba(0,0,0,.5);text-align:center;max-width:400px;width:100%;border:1px solid #334155}
    .badge{display:inline-block;padding:.5rem 1rem;border-radius:9999px;background:#065f46;color:#34d399;font-weight:bold;margin-bottom:1rem}
    h2{margin:0 0 .5rem;color:#38bdf8} p{color:#94a3b8;font-size:.95rem;line-height:1.5}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">✓ CONNECTED</div>
    <h2>WhatsApp Ready</h2>
    <p>Phone: <strong>${clientInfo?.wid || 'Active'}</strong></p>
    <p>Name: <strong>${clientInfo?.pushname || 'N/A'}</strong></p>
    <p>Platform: <strong>${clientInfo?.platform || 'N/A'}</strong></p>
    <p style="margin-top:1.5rem;font-size:.8rem;color:#475569">Auto-refreshes every 10 s</p>
  </div>
</body>
</html>`);
    }

    if (!currentQR) {
        return res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>WhatsApp — Initializing</title>
  <meta http-equiv="refresh" content="3">
  <style>
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#0f172a;color:#f8fafc;margin:0}
    .card{background:#1e293b;padding:2.5rem;border-radius:1rem;text-align:center;max-width:400px;width:100%;border:1px solid #334155}
    .badge{display:inline-block;padding:.5rem 1rem;border-radius:9999px;background:#854d0e;color:#fde047;font-weight:bold;margin-bottom:1rem}
    h2{margin:0 0 .5rem;color:#fde047} p{color:#94a3b8}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${clientStatus}</div>
    <h2>Initializing WhatsApp</h2>
    <p>Starting Puppeteer…<br>This page refreshes automatically once the QR is ready.</p>
    ${reconnectCount > 0 ? `<p style="color:#f87171;margin-top:1rem">Reconnect attempt: ${reconnectCount}/${MAX_RECONNECTS}</p>` : ''}
    ${lastError ? `<p style="color:#f87171;font-size:.8rem;margin-top:.5rem">Last error: ${lastError}</p>` : ''}
  </div>
</body>
</html>`);
    }

    try {
        const qrImage = await qrcode.toDataURL(currentQR, { width: 300, margin: 2 });
        return res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Scan WhatsApp QR</title>
  <meta http-equiv="refresh" content="30">
  <style>
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#0f172a;color:#f8fafc;margin:0}
    .card{background:#1e293b;padding:2.5rem;border-radius:1rem;box-shadow:0 10px 25px rgba(0,0,0,.5);text-align:center;max-width:420px;width:100%;border:1px solid #334155}
    .badge{display:inline-block;padding:.4rem .9rem;border-radius:9999px;background:#1e3a8a;color:#60a5fa;font-weight:bold;margin-bottom:1rem;font-size:.85rem}
    h2{margin:0 0 .5rem;color:#38bdf8} p{color:#94a3b8;font-size:.9rem;line-height:1.4;margin-bottom:1.5rem}
    .qr{background:white;padding:1rem;border-radius:.75rem;display:inline-block;margin-bottom:1rem}
    .qr img{display:block;max-width:100%}
    .hint{font-size:.8rem;color:#64748b;margin-top:.5rem}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">SCAN REQUIRED</div>
    <h2>WhatsApp QR Code</h2>
    <p>Open WhatsApp → Linked Devices → Link a Device, then scan:</p>
    <div class="qr"><img src="${qrImage}" alt="QR Code"></div>
    <div class="hint">Auto-refreshes every 30 s</div>
  </div>
</body>
</html>`);
    } catch (err) {
        return res.status(500).send('Error generating QR: ' + err.message);
    }
});

// JSON QR endpoint (used by frontend dashboard)
app.get(['/api/qr', '/qr.json'], async (_req, res) => {
    let qrImage = null;
    if (currentQR) {
        try { qrImage = await qrcode.toDataURL(currentQR, { width: 300, margin: 2 }); } catch (_) {}
    }
    res.json({
        hasQr:        !!currentQR,
        qr:           currentQR,
        qrImage,
        clientStatus,
        ready:        clientStatus === 'READY',
        connected:    clientStatus === 'READY' || clientStatus === 'AUTHENTICATED',
        clientInfo,
    });
});

// Raw QR text
app.get('/qr.raw', (_req, res) => {
    if (!currentQR) {
        return res.status(404).json({ error: 'QR not available or client already connected.' });
    }
    res.json({ qr: currentQR });
});

// Reset session (clear LocalAuth + reinitialize)
app.post(['/api/reset-session', '/api/logout'], async (_req, res) => {
    console.log('[WhatsApp] Manual reset requested.');
    reconnectCount = 0;

    // Cancel any pending auto-reconnect
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }

    // Kick off a fresh init in the background (clearSession = true)
    initializeClient(true).catch((err) => {
        console.error('[WhatsApp] Reset init error:', err.message);
    });

    return res.json({
        success: true,
        message: 'Session reset initiated. Visit /qr in a few seconds to scan the new QR code.',
    });
});

// ─── Send Text Message ────────────────────────────────────────────────────────

app.post(
    ['/api/send-message', '/api/send-text', '/api/sendText'],
    requireApiKey,
    async (req, res) => {
        if (!requireReady(res)) return;

        const { phone, number, message, content, text } = req.body;
        const recipient = phone || number;
        const bodyText  = message || content || text;

        if (!recipient || !bodyText) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameters: phone/number and message/text.',
            });
        }

        const chatId = resolveChatId(recipient);
        console.log(`[WhatsApp] Queuing text → ${chatId}`);

        // Capture client reference so the queue uses THIS instance even if
        // a reconnect happens before the queued job runs.
        const sendClient = activeClient;

        try {
            const result = await enqueueSend(async () => {
                // Re-check readiness right before actually sending
                if (clientStatus !== 'READY' || activeClient !== sendClient) {
                    throw new Error(`Client state changed before send (${clientStatus}). Please retry.`);
                }
                return sendClient.sendMessage(chatId, bodyText);
            });

            console.log(`[WhatsApp] ✓ Text sent → ${chatId}`);
            return res.json({
                success:   true,
                messageId: result?.id?._serialized || result?.id?.id || `MSG_${Date.now()}`,
                timestamp: result?.timestamp || Math.floor(Date.now() / 1000),
                recipient: chatId,
            });
        } catch (err) {
            console.error('[WhatsApp Send Message Error]:', err.message);
            return res.status(500).json({ success: false, error: err.message || 'Failed to send message.' });
        }
    }
);

// ─── Send Document / PDF ─────────────────────────────────────────────────────

app.post(
    ['/api/send-document', '/api/send-pdf', '/api/sendFile', '/api/sendFileFromBase64'],
    requireApiKey,
    async (req, res) => {
        if (!requireReady(res)) return;

        const { phone, number, filePath, fileBase64, file_base64, filename, caption } = req.body;
        const recipient = phone || number;

        if (!recipient) {
            return res.status(400).json({ success: false, error: 'Missing required parameter: phone or number.' });
        }
        if (!filePath && !fileBase64 && !file_base64) {
            return res.status(400).json({ success: false, error: 'Either filePath or fileBase64 must be provided.' });
        }

        const chatId = resolveChatId(recipient);
        let media;

        try {
            if (filePath) {
                if (!fs.existsSync(filePath)) {
                    return res.status(400).json({ success: false, error: `File not found: ${filePath}` });
                }
                media = MessageMedia.fromFilePath(filePath);
                if (filename) media.filename = filename;
            } else {
                // Strip any data-URI prefix (e.g. "data:application/pdf;base64,")
                const rawBase64 = (fileBase64 || file_base64).replace(/^data:[^;]+;base64,/, '');
                // Detect MIME from base64 magic bytes (PDF = JVBERi0)
                const mime = rawBase64.startsWith('JVBERi0') ? 'application/pdf' : 'application/octet-stream';
                media = new MessageMedia(mime, rawBase64, filename || 'document.pdf');
            }
        } catch (err) {
            return res.status(400).json({ success: false, error: `Failed to prepare media: ${err.message}` });
        }

        const sendClient = activeClient;
        console.log(`[WhatsApp] Queuing document "${media.filename}" → ${chatId}`);

        try {
            const result = await enqueueSend(async () => {
                if (clientStatus !== 'READY' || activeClient !== sendClient) {
                    throw new Error(`Client state changed before send (${clientStatus}). Please retry.`);
                }
                return sendClient.sendMessage(chatId, media, {
                    sendMediaAsDocument: true,
                    caption: caption || '',
                });
            });

            console.log(`[WhatsApp] ✓ Document sent → ${chatId}`);
            return res.json({
                success:   true,
                messageId: result?.id?._serialized || result?.id?.id || `DOC_${Date.now()}`,
                timestamp: result?.timestamp || Math.floor(Date.now() / 1000),
                recipient: chatId,
                filename:  media.filename,
            });
        } catch (err) {
            console.error('[WhatsApp Send Document Error]:', err.message);
            return res.status(500).json({ success: false, error: err.message || 'Failed to send document.' });
        }
    }
);

// ─── Start Server ─────────────────────────────────────────────────────────────

app.listen(PORT, HOST, async () => {
    console.log(`\n${'═'.repeat(54)}`);
    console.log(`  WhatsApp Microservice  →  http://${HOST}:${PORT}`);
    console.log(`  Health  →  http://${HOST}:${PORT}/health`);
    console.log(`  QR      →  http://${HOST}:${PORT}/qr`);
    console.log(`${'═'.repeat(54)}\n`);

    await initializeClient(false);
});

// ─── Unhandled Rejections ────────────────────────────────────────────────────
// Prevent the process from dying on transient WhatsApp/Puppeteer promise rejections.

process.on('unhandledRejection', (reason) => {
    console.error('[WhatsApp] Unhandled Promise Rejection:', reason?.message || reason);
});

process.on('uncaughtException', (err) => {
    console.error('[WhatsApp] Uncaught Exception:', err.message);
    // Do NOT exit — let the service keep running and self-heal
});
