import { useEffect, useState } from 'react'
import {
  MessageCircle,
  Send,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  QrCode,
  Smartphone,
  LogOut,
  Sparkles,
} from 'lucide-react'
import { apiRequest } from '../api'

export default function WhatsAppCentre() {
  const [status, setStatus] = useState<any>(null)
  const [qrData, setQrData] = useState<any>(null)
  const [loadingStatus, setLoadingStatus] = useState(true)
  const [resetting, setResetting] = useState(false)
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('Hello! This is a test message from WH Billing System.')
  const [sending, setSending] = useState(false)
  const [resultMsg, setResultMsg] = useState('')
  const [isError, setIsError] = useState(false)

  async function checkStatus() {
    setLoadingStatus(true)
    try {
      const [statusRes, qrRes] = await Promise.all([
        apiRequest<any>('/whatsapp/status').catch(() => null),
        apiRequest<any>('/whatsapp/qr').catch(() => null),
      ])

      setStatus(statusRes)
      setQrData(qrRes)
    } catch {
      setStatus({ connected: false, error: 'Microservice unavailable' })
    } finally {
      setLoadingStatus(false)
    }
  }

  // Initial fetch and auto-refresh while not connected
  useEffect(() => {
    checkStatus()

    const interval = setInterval(() => {
      // Background poll
      Promise.all([
        apiRequest<any>('/whatsapp/status').catch(() => null),
        apiRequest<any>('/whatsapp/qr').catch(() => null),
      ]).then(([s, q]) => {
        if (s) setStatus(s)
        if (q) setQrData(q)
      })
    }, 3500)

    return () => clearInterval(interval)
  }, [])

  async function handleResetSession() {
    if (!window.confirm('Resetting will clear the current session and generate a brand-new QR code. Continue?')) {
      return
    }

    setResetting(true)
    try {
      await apiRequest('/whatsapp/reset', { method: 'POST' })
      setResultMsg('Session cleared! Generating a fresh QR code...')
      setIsError(false)
      // Poll a few times
      setTimeout(checkStatus, 1500)
      setTimeout(checkStatus, 3500)
    } catch (err) {
      setIsError(true)
      setResultMsg(err instanceof Error ? err.message : 'Failed to reset session')
    } finally {
      setResetting(false)
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!phone.trim()) {
      setIsError(true)
      setResultMsg('Please enter a valid phone number with country code (e.g. 919876543210)')
      return
    }

    setSending(true)
    setResultMsg('')
    setIsError(false)

    try {
      await apiRequest('/whatsapp/test-text', {
        method: 'POST',
        body: JSON.stringify({ phone: phone.trim(), message: message.trim() }),
      })
      setResultMsg('WhatsApp message sent successfully!')
    } catch (err) {
      setIsError(true)
      setResultMsg(err instanceof Error ? err.message : 'Failed to send WhatsApp message')
    } finally {
      setSending(false)
    }
  }

  const isConnected = Boolean(
    status?.connected ||
      status?.ready ||
      status?.clientStatus === 'READY' ||
      status?.clientStatus === 'AUTHENTICATED' ||
      status?.status === 'ok' ||
      qrData?.connected ||
      qrData?.ready
  )

  const activeUser = status?.clientInfo || qrData?.clientInfo
  const qrImage = qrData?.qrImage

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">WhatsApp Centre</h2>
          <p className="text-sm text-slate-500">
            Automate invoice delivery and customer communications via WhatsApp
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={checkStatus}
            disabled={loadingStatus}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
          >
            <RefreshCw size={15} className={loadingStatus ? 'animate-spin' : ''} /> Check Status
          </button>
          <button
            onClick={handleResetSession}
            disabled={resetting}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 dark:border-slate-800 dark:hover:bg-slate-800"
            title="Reset session to generate fresh QR"
          >
            <LogOut size={15} />
            {resetting ? 'Resetting...' : 'New QR / Reconnect'}
          </button>
        </div>
      </div>

      {/* Connection Status Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              className={`rounded-2xl p-3.5 ${
                isConnected
                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50'
                  : 'bg-amber-50 text-amber-600 dark:bg-amber-950/50'
              }`}
            >
              <MessageCircle size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base">WhatsApp Service Gateway (Port 2030)</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isConnected
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                  }`}
                >
                  {loadingStatus && !status ? 'Checking...' : isConnected ? 'Connected & Ready' : 'Pairing Required'}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {isConnected
                  ? `Active account: ${activeUser?.pushname || 'Connected'} (${activeUser?.wid || 'Online'})`
                  : 'Microservice running. Scan the QR code below using your mobile WhatsApp to connect.'}
              </p>
            </div>
          </div>

          <a
            href="http://127.0.0.1:2030/qr"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <QrCode size={16} /> Open Standalone QR Page
          </a>
        </div>
      </div>

      {/* QR Code Card (when not connected) */}
      {!isConnected && (
        <div className="rounded-2xl border border-slate-200 bg-slate-100/40 p-6 dark:border-white/10 dark:bg-white/5">
          <div className="flex flex-col md:flex-row items-center gap-8 justify-between">
            <div className="space-y-4 max-w-lg">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                <Sparkles size={13} /> Pair WhatsApp Account
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Scan QR Code to Connect
              </h3>
              <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
                <li>Open <strong>WhatsApp</strong> on your mobile phone</li>
                <li>Tap <strong>Menu (Android)</strong> or <strong>Settings (iPhone)</strong></li>
                <li>Select <strong>Linked Devices</strong> &rarr; <strong>Link a Device</strong></li>
                <li>Point your phone camera at the QR code on the right</li>
              </ol>
              <p className="text-xs text-slate-400">
                This page auto-refreshes every 3 seconds. Once scanned, the connection will update automatically.
              </p>
              <div className="pt-2">
                <button
                  onClick={handleResetSession}
                  disabled={resetting}
                  className="rounded-xl bg-black dark:bg-white dark:text-black px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-50"
                >
                  {resetting ? 'Generating...' : 'Refresh / Force New QR Code'}
                </button>
              </div>
            </div>

            {/* QR Image Box */}
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-5 shadow-sm border border-slate-200 dark:border-slate-800 dark:bg-slate-900 min-w-[280px] min-h-[280px]">
              {qrImage ? (
                <>
                  <img
                    src={qrImage}
                    alt="WhatsApp QR Code"
                    className="h-64 w-64 rounded-xl object-contain"
                  />
                  <p className="mt-2 text-xs text-slate-400">Scan using WhatsApp camera</p>
                </>
              ) : (
                <div className="text-center p-6 space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-900 dark:text-white dark:bg-blue-950">
                    <RefreshCw size={22} className="animate-spin" />
                  </div>
                  <p className="text-sm font-medium">Generating QR Code...</p>
                  <p className="text-xs text-slate-400 max-w-[200px]">
                    Puppeteer browser is preparing the QR code. If it takes more than 10s, click below:
                  </p>
                  <button
                    onClick={handleResetSession}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
                  >
                    Force New QR
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Test Message Form */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-bold text-base flex items-center gap-2">
          <Smartphone size={18} className="text-slate-900 dark:text-white" /> Send Test Notification
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Verify message delivery by sending a sample WhatsApp ping to any phone number
        </p>

        <form onSubmit={handleSend} className="mt-5 space-y-4 max-w-xl">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Recipient Phone Number (with Country Code)
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 919876543210"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Message Content
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {resultMsg && (
            <div
              className={`flex items-center gap-2 rounded-xl p-3 text-sm ${
                isError
                  ? 'bg-red-50 text-red-600 dark:bg-red-950/40'
                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40'
              }`}
            >
              {isError ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
              {resultMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 rounded-xl bg-black dark:bg-white dark:text-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-50"
          >
            <Send size={15} />
            {sending ? 'Sending WhatsApp...' : 'Send Test WhatsApp'}
          </button>
        </form>
      </div>
    </div>
  )
}
