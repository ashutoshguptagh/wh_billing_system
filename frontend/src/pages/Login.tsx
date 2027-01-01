import { useState, type FormEvent, useEffect } from 'react'
import { ArrowRight, LockKeyhole, Mail, AlertCircle, Loader2, Sparkles, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

type LoginProps = {
  onLogin?: (credentials: {
    email: string
    password: string
    remember: boolean
  }) => void
}

function AnimatedBillingIllustration() {
  return (
    <div className="relative flex h-full min-h-[340px] flex-col justify-between overflow-hidden rounded-[24px] bg-[#12141c] p-6 sm:p-8 text-white">
      {/* Subtle radial glow */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#f87171]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

      {/* Top Brand Pill */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-black shadow-sm">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="3" width="7" height="7" rx="2" fill="currentColor" />
              <rect x="14" y="3" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.5" />
              <rect x="3" y="14" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.5" />
              <rect x="14" y="14" width="7" height="7" rx="2" fill="currentColor" />
            </svg>
          </div>
          <span className="text-sm font-bold tracking-tight">WebTern Billing</span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-slate-200 backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Live POS &amp; Analytics
        </span>
      </div>

      {/* Animated Professional Character & Dashboard SVG Scene */}
      <div className="relative z-10 my-6 flex items-center justify-center">
        <svg
          viewBox="0 0 420 300"
          className="w-full max-w-[380px] drop-shadow-2xl"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="coralGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#f87171" />
            </linearGradient>
            <linearGradient id="cardGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e2230" />
              <stop offset="100%" stopColor="#161822" />
            </linearGradient>
          </defs>

          {/* Background Dashboard Window */}
          <rect x="30" y="30" width="320" height="200" rx="20" fill="url(#cardGrad)" stroke="#ffffff18" strokeWidth="1.5" />
          {/* Window dots */}
          <circle cx="52" cy="50" r="3.5" fill="#f87171" />
          <circle cx="64" cy="50" r="3.5" fill="#fbbf24" />
          <circle cx="76" cy="50" r="3.5" fill="#34d399" />

          {/* Animated Revenue Bars inside Dashboard */}
          <g transform="translate(55, 85)">
            <rect x="0" y="65" width="18" height="45" rx="5" fill="#f87171" opacity="0.4">
              <animate attributeName="height" values="45;60;45" dur="3.2s" repeatCount="indefinite" />
              <animate attributeName="y" values="65;50;65" dur="3.2s" repeatCount="indefinite" />
            </rect>
            <rect x="28" y="45" width="18" height="65" rx="5" fill="#f87171" opacity="0.6">
              <animate attributeName="height" values="65;45;65" dur="2.8s" repeatCount="indefinite" />
              <animate attributeName="y" values="45;65;45" dur="2.8s" repeatCount="indefinite" />
            </rect>
            <rect x="56" y="25" width="18" height="85" rx="5" fill="url(#coralGrad)">
              <animate attributeName="height" values="85;95;85" dur="2.4s" repeatCount="indefinite" />
              <animate attributeName="y" values="25;15;25" dur="2.4s" repeatCount="indefinite" />
            </rect>
            <rect x="84" y="50" width="18" height="60" rx="5" fill="#f87171" opacity="0.55">
              <animate attributeName="height" values="60;75;60" dur="3.5s" repeatCount="indefinite" />
              <animate attributeName="y" values="50;35;50" dur="3.5s" repeatCount="indefinite" />
            </rect>
            <rect x="112" y="35" width="18" height="75" rx="5" fill="#f87171" opacity="0.75" />
          </g>

          {/* Floating Revenue Pill Card (Animated Bobbing) */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0; 0 -8; 0 0"
              dur="3.6s"
              repeatCount="indefinite"
            />
            <rect x="225" y="18" width="160" height="58" rx="14" fill="#202433" stroke="#ffffff22" strokeWidth="1.2" />
            <circle cx="248" cy="47" r="12" fill="#10b981" fillOpacity="0.18" />
            <path d="M243 49 L247 45 L250 48 L254 43" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <text x="268" y="42" fill="#94a3b8" fontSize="10" fontWeight="600">Today&apos;s Revenue</text>
            <text x="268" y="59" fill="#ffffff" fontSize="14" fontWeight="700">+18.4% ▲</text>
          </g>

          {/* Professional Character (Stylized Business Operator) */}
          <g transform="translate(235, 115)">
            {/* Subtle breathing/floating */}
            <animateTransform
              attributeName="transform"
              type="translate"
              values="235 115; 235 111; 235 115"
              dur="4s"
              repeatCount="indefinite"
            />
            {/* Chair / Desk Shadow */}
            <ellipse cx="65" cy="155" rx="52" ry="10" fill="#000000" opacity="0.45" />
            {/* Torso / Blazer */}
            <path d="M28 148 C28 112 42 98 65 98 C88 98 102 112 102 148 Z" fill="#f87171" />
            {/* Inner Shirt */}
            <path d="M55 98 L65 122 L75 98 Z" fill="#ffffff" />
            {/* Neck */}
            <rect x="58" y="84" width="14" height="16" rx="6" fill="#f3c6a5" />
            {/* Head */}
            <circle cx="65" cy="64" r="24" fill="#f3c6a5" />
            {/* Hair */}
            <path d="M41 60 C41 40 55 34 68 35 C82 36 90 46 89 60 C85 50 75 47 64 47 C53 47 45 52 41 60 Z" fill="#1e293b" />
            {/* Glasses */}
            <rect x="49" y="59" width="13" height="9" rx="3" fill="none" stroke="#0f172a" strokeWidth="2" />
            <rect x="68" y="59" width="13" height="9" rx="3" fill="none" stroke="#0f172a" strokeWidth="2" />
            <line x1="62" y1="63" x2="68" y2="63" stroke="#0f172a" strokeWidth="2" />
            {/* Smile */}
            <path d="M59 74 Q65 79 71 74" stroke="#9a5b3c" strokeWidth="2" strokeLinecap="round" fill="none" />
            {/* Waving / Presenting Arm */}
            <path d="M32 120 Q12 102 18 84" stroke="#f87171" strokeWidth="11" strokeLinecap="round" fill="none">
              <animate attributeName="d" values="M32 120 Q12 102 18 84; M32 120 Q10 96 22 78; M32 120 Q12 102 18 84" dur="2.5s" repeatCount="indefinite" />
            </path>
            <circle cx="18" cy="82" r="5.5" fill="#f3c6a5">
              <animate attributeName="cx" values="18;22;18" dur="2.5s" repeatCount="indefinite" />
              <animate attributeName="cy" values="82;78;82" dur="2.5s" repeatCount="indefinite" />
            </circle>
          </g>

          {/* Floating Invoice Paid Badge */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0; 0 6; 0 0"
              dur="4.2s"
              repeatCount="indefinite"
            />
            <rect x="45" y="215" width="150" height="44" rx="12" fill="#202433" stroke="#ffffff20" strokeWidth="1.2" />
            <circle cx="67" cy="237" r="9" fill="#f87171" fillOpacity="0.2" />
            <circle cx="67" cy="237" r="4" fill="#f87171" />
            <text x="84" y="234" fill="#ffffff" fontSize="11" fontWeight="700">Invoice #INV-104</text>
            <text x="84" y="248" fill="#34d399" fontSize="10" fontWeight="600">Paid • Instant Sync</text>
          </g>
        </svg>
      </div>

      {/* Bottom Caption */}
      <div className="relative z-10 space-y-1.5">
        <p className="text-base sm:text-lg font-bold tracking-tight text-white">
          Smart Billing, Inventory &amp; WhatsApp Invoicing
        </p>
        <p className="text-xs text-slate-400 leading-relaxed">
          Track real-time revenue, manage stock alerts, and send GST-ready bills in seconds.
        </p>
      </div>
    </div>
  )
}

export default function Login({ onLogin }: LoginProps) {
  const navigate = useNavigate()
  const { signIn, user, isConfigured } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true })
    }
  }, [user, navigate])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      if (onLogin) {
        onLogin({ email, password, remember })
      } else {
        await signIn(email, password)
        navigate('/', { replace: true })
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid email or password'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eaedf1] p-3 sm:p-6 lg:p-8 text-slate-900 dark:bg-[#0b0d13] dark:text-slate-100 font-sans">
      <div className="grid w-full max-w-[1040px] overflow-hidden rounded-[24px] sm:rounded-[36px] border border-slate-200/80 bg-white p-3 sm:p-4 shadow-xl shadow-slate-300/40 lg:grid-cols-12 dark:border-white/5 dark:bg-[#161822] dark:shadow-none">

        {/* Left Animated Illustration Panel */}
        <div className="lg:col-span-6">
          <AnimatedBillingIllustration />
        </div>

        {/* Right Login Form Panel */}
        <div className="flex flex-col justify-center px-4 py-8 sm:px-10 lg:col-span-6 lg:px-12">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 dark:bg-white/5 dark:text-slate-300">
              <Sparkles size={12} className="text-[#f87171]" />
              Workspace Sign In
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome back
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Sign in to access your billing dashboard and POS.
            </p>
          </div>

          {!isConfigured && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>
                Supabase environment variables are missing in <code>frontend/.env</code>.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@business.com"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-black focus:bg-white dark:border-white/10 dark:bg-[#12141c] dark:text-white dark:focus:border-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Password
              </label>
              <div className="relative">
                <LockKeyhole size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-black focus:bg-white dark:border-white/10 dark:bg-[#12141c] dark:text-white dark:focus:border-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-black dark:accent-white"
                />
                Keep me signed in
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <ShieldCheck size={13} className="text-emerald-500" />
                Secured
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-black py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-slate-200"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Workspace</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </div>

      </div>
    </div>
  )
}
