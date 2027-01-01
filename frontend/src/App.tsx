import { useState, useEffect } from 'react'
import {
  NavLink,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom'

import { apiRequest } from './api'

import {
  LayoutDashboard,
  ShoppingCart,
  ReceiptText,
  Package,
  Users,
  ChartNoAxesCombined,
  MessageCircle,
  Settings as SettingsIcon,
  Bell,
  Sun,
  Moon,
  ChevronDown,
  LogOut,
  ShieldCheck,
  LockKeyhole,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Download,
  Share2,
} from 'lucide-react'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import BillingPOS from './pages/BillingPOS'
import Invoices from './pages/Invoices'
import Products from './pages/Products'
import Customers from './pages/Customers'
import Reports from './pages/Reports'
import WhatsAppCentre from './pages/WhatsAppCentre'
import Settings from './pages/Settings'
import AdminPage from './pages/Admin'
import { useAuth } from './context/AuthContext'

const navigationItems = [
  { label: 'Overview', path: '/', icon: LayoutDashboard },
  { label: 'Transactions', path: '/invoices', icon: ReceiptText },
  { label: 'Billing / POS', path: '/billing', icon: ShoppingCart },
  { label: 'Revenue', path: '/reports', icon: ChartNoAxesCombined },
  { label: 'Customers', path: '/customers', icon: Users },
  { label: 'Products', path: '/products', icon: Package },
  { label: 'WhatsApp', path: '/whatsapp', icon: MessageCircle },
  { label: 'Settings', path: '/settings', icon: SettingsIcon },
]

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, signOut, isConfigured, isAdmin } = useAuth()

  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme')
    if (saved) return saved === 'dark'
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([])
  const [businessName, setBusinessName] = useState<string>('WebTern Billing')

  // Sync dark class on document root
  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }, [dark])

  // Fetch business settings
  useEffect(() => {
    let mounted = true

    async function fetchBusinessSettings() {
      try {
        const data = await apiRequest<{ business_name?: string }>('/settings/')
        if (mounted && data?.business_name) {
          setBusinessName(data.business_name)
        }
      } catch {
        // Fallback
      }
    }

    if (user) {
      fetchBusinessSettings()
      apiRequest<any>('/products/')
        .then((data) => {
          if (!mounted) return
          const list = Array.isArray(data) ? data : data?.products ?? []
          const low = list.filter((p: any) => Number(p.stock_quantity ?? p.stock ?? p.quantity ?? 0) < 20)
          setLowStockProducts(low)
        })
        .catch(() => { })
    }

    const handleSettingsUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<{ business_name?: string }>
      if (customEvent.detail?.business_name) {
        setBusinessName(customEvent.detail.business_name)
      } else {
        fetchBusinessSettings()
      }
    }

    window.addEventListener('business-settings-updated', handleSettingsUpdated)

    return () => {
      mounted = false
      window.removeEventListener('business-settings-updated', handleSettingsUpdated)
    }
  }, [user])

  // Loading state - Skeleton Loader
  if (loading) {
    return (
      <div className="min-h-screen bg-[#eaedf1] p-2 sm:p-5 lg:p-7 dark:bg-[#0b0d13]">
        <div className="mx-auto max-w-[1440px] rounded-[24px] sm:rounded-[36px] bg-white p-4 sm:p-6 lg:p-8 shadow-xl border border-slate-200/70 dark:bg-[#12141c] dark:border-white/5 animate-pulse">
          {/* Top Bar Skeleton */}
          <div className="flex items-center justify-between pb-6 border-b border-slate-100 dark:border-white/5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-slate-200 dark:bg-white/10" />
              <div className="hidden sm:block h-4 w-28 rounded-full bg-slate-200 dark:bg-white/10" />
            </div>
            <div className="hidden md:flex items-center gap-2 rounded-full bg-slate-100 p-1.5 dark:bg-white/5">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-6 w-20 rounded-full bg-slate-200 dark:bg-white/10" />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-white/10" />
              <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-white/10" />
              <div className="h-9 w-20 rounded-full bg-slate-200 dark:bg-white/10" />
            </div>
          </div>

          {/* Content Skeleton */}
          <div className="mt-6 space-y-5">
            <div className="h-8 w-56 rounded-xl bg-slate-200 dark:bg-white/10" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-slate-100 dark:bg-white/5" />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 h-72 rounded-3xl bg-slate-100 dark:bg-white/5" />
              <div className="lg:col-span-5 h-72 rounded-3xl bg-slate-100 dark:bg-white/5" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Standalone Login Page
  if (location.pathname === '/login') {
    return <Login />
  }

  // Route protection
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  // Deactivated user check
  if (!user.is_active) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eaedf0] p-4 dark:bg-[#0b0d13]">
        <div className="w-full max-w-md rounded-3xl border border-red-200 bg-white p-7 text-center shadow-xl dark:border-red-900/40 dark:bg-[#16181f]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
            <LockKeyhole size={22} />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Account Deactivated</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your account has been deactivated by an administrator. Please contact your administrator.
          </p>
          <button
            onClick={() => signOut()}
            className="mt-6 rounded-2xl bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-black"
          >
            Sign Out
          </button>
        </div>
      </div>
    )
  }

  // Navigation items including Admin
  const fullNavigation = [
    ...navigationItems,
    ...(isAdmin() ? [{ label: 'Admin', path: '/admin', icon: ShieldCheck }] : []),
  ]

  const activeNav = fullNavigation.find((item) =>
    item.path === '/'
      ? location.pathname === '/'
      : location.pathname.startsWith(item.path)
  )

  const pageTitle = activeNav ? activeNav.label : 'Dashboard'
  const isOverviewPage = location.pathname === '/'

  return (
    <div className="min-h-screen bg-[#eaedf1] p-2 sm:p-5 lg:p-7 text-slate-900 transition-colors duration-200 dark:bg-[#0b0d13] dark:text-slate-100 font-sans">
      {/* Outer rounded card frame as in mockup */}
      <div className="mx-auto max-w-[1440px] rounded-[24px] sm:rounded-[36px] bg-white p-4 sm:p-6 lg:p-8 shadow-xl shadow-slate-300/40 border border-slate-200/70 dark:bg-[#12141c] dark:border-white/5 dark:shadow-none">

        {/* TOP BAR: Logo + Center Navigation Pills + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-white/5">

          {/* Left: Brand Icon + Name */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-black text-white hover:opacity-90 dark:bg-white dark:text-black transition shadow-sm"
              title={businessName}
            >
              {/* Geometric modern logo shape from mockup */}
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="3" width="7" height="7" rx="2" fill="currentColor" />
                <rect x="14" y="3" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.6" />
                <rect x="3" y="14" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.6" />
                <rect x="14" y="14" width="7" height="7" rx="2" fill="currentColor" />
              </svg>
            </button>
            <span className="hidden sm:inline-block text-sm font-bold tracking-tight text-slate-800 dark:text-slate-200">
              {businessName}
            </span>
          </div>

          {/* Center: Top Pill Navigation as in the design mockup */}
          <nav className="hidden md:flex items-center gap-1 overflow-x-auto rounded-full bg-slate-100/80 p-1 dark:bg-[#1a1d27]/90 max-w-full">
            {fullNavigation.slice(0, 6).map((item) => {
              const isActive =
                item.path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.path)

              return (
                <NavLink
                  key={item.label}
                  to={item.path}
                  end={item.path === '/'}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${isActive
                    ? 'bg-black text-white shadow-sm dark:bg-white dark:text-black font-semibold'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                >
                  {item.label}
                </NavLink>
              )
            })}
          </nav>

          {/* Right: Dark/Light Mode, Notifications, User Profile */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Dark / Light Mode Switch */}
            <button
              onClick={() => setDark(!dark)}
              title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 transition"
            >
              {dark ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} />}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen)
                  setUserMenuOpen(false)
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 transition"
                title="Notifications"
              >
                <Bell size={15} />
                {lowStockProducts.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                    {lowStockProducts.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border border-slate-200 bg-white py-2 shadow-xl dark:border-white/10 dark:bg-[#161822] z-50">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 dark:border-white/5">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Low Stock Alerts (&lt; 20)
                    </span>
                    <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                      {lowStockProducts.length} items
                    </span>
                  </div>

                  {lowStockProducts.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      All products are well stocked.
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
                      {lowStockProducts.map((p: any, idx: number) => {
                        const qty = Number(p.stock_quantity ?? p.stock ?? p.quantity ?? 0)
                        const name = p.name ?? p.product_name ?? 'Unnamed Product'
                        return (
                          <button
                            key={p.id ?? p.product_id ?? idx}
                            onClick={() => {
                              setNotificationsOpen(false)
                              navigate('/products')
                            }}
                            className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-white/5 transition"
                          >
                            <div className="min-w-0 pr-3">
                              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                                {name}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {p.sku ? `SKU: ${p.sku}` : 'Tap to restock'}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${qty <= 0
                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                }`}
                            >
                              {qty <= 0 ? 'Out of stock' : `${qty} left`}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Avatar & Dropdown */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 rounded-full border border-slate-200/80 p-0.5 pr-2 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 to-rose-400 text-xs font-bold text-white shadow-sm overflow-hidden">
                  {user.name ? user.name.charAt(0).toUpperCase() : (user.email.charAt(0).toUpperCase() || 'U')}
                </div>
                <span className="hidden md:inline-block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {user.name ? user.name.split(' ')[0] : 'User'}
                </span>
                <ChevronDown size={13} className="text-slate-400 hidden sm:block" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-white/10 dark:bg-[#161822] z-50">
                  <div className="border-b border-slate-100 px-4 py-2 dark:border-white/5">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {user.name || 'User'}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                    <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-white/5 dark:text-slate-400">
                      {user.role}
                    </span>
                  </div>

                  {isAdmin() && (
                    <NavLink
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"
                    >
                      <ShieldCheck size={14} />
                      Staff Admin
                    </NavLink>
                  )}

                  <NavLink
                    to="/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"
                  >
                    <SettingsIcon size={14} />
                    Settings
                  </NavLink>

                  <button
                    onClick={() => {
                      setUserMenuOpen(false)
                      signOut()
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                  >
                    <LogOut size={14} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Configuration Warning Banner */}
        {!isConfigured && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-amber-500/10 border border-amber-500/20 px-4 py-2 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle size={15} className="shrink-0" />
            <span>
              Supabase configuration missing in frontend/.env. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable full live authentication.
            </span>
          </div>
        )}

        {/* MAIN BODY: Vertical Dock + Dashboard Content */}
        <div className="mt-6 flex gap-6 lg:gap-8">

          {/* Left Vertical Dock (Slim pill dock as in the design) */}
          <aside className="hidden md:flex flex-col items-center gap-3 shrink-0 pt-2">
            {fullNavigation.map(({ label, icon: Icon, path }) => {
              const isActive =
                path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(path)

              return (
                <NavLink
                  key={label}
                  to={path}
                  end={path === '/'}
                  title={label}
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition-all ${isActive
                    ? 'bg-black text-white shadow-md dark:bg-white dark:text-black scale-105'
                    : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-white/5'
                    }`}
                >
                  <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                </NavLink>
              )
            })}
          </aside>

          {/* Center Main Work Area */}
          <div className="flex-1 min-w-0">

            {/* Sub-Header / Page Action Row as seen in mockup */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate(-1)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/5 transition"
                  title="Go back"
                >
                  <ArrowLeft size={16} />
                </button>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {isOverviewPage ? 'Overview Dashboard' : pageTitle}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-normal">
                    Good morning, {user.name ? user.name.split(' ')[0] : 'Admin'} 👋
                  </p>
                </div>
              </div>

              {/* Action Buttons: Last 7 Days, Export, Share Report */}
              {/* <div className="flex flex-wrap items-center gap-2">
                <button className="flex items-center gap-1.5 rounded-full border border-slate-200/90 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 transition">
                  <Calendar size={13} className="text-slate-400" />
                  <span>Last 7 Days</span>
                </button>

                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 rounded-full border border-slate-200/90 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 transition"
                >
                  <Download size={13} className="text-slate-400" />
                  <span>Export</span>
                </button>

                <button
                  onClick={() => navigate('/billing')}
                  className="flex items-center gap-1.5 rounded-full bg-black px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-100 transition"
                >
                  <Share2 size={13} />
                  <span>Share Report</span>
                </button>
              </div> */}
            </div>

            {/* Routes Content */}
            <main>
              <Routes>
                <Route path="/" element={<Dashboard onNavigate={(p) => {
                  const match = fullNavigation.find(item => item.label.toLowerCase().includes(p.toLowerCase()))
                  if (match) navigate(match.path)
                }} />} />
                <Route path="/billing" element={<BillingPOS />} />
                <Route path="/invoices" element={<Invoices />} />
                <Route path="/products" element={<Products />} />
                <Route path="/customers" element={<Customers />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/whatsapp" element={<WhatsAppCentre />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>

          </div>
        </div>

      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200/80 bg-white/95 px-2 py-2 backdrop-blur-md dark:border-white/10 dark:bg-[#12141c]/95">
        {fullNavigation.slice(0, 5).map(({ label, icon: Icon, path }) => {
          const isActive =
            path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(path)

          return (
            <NavLink
              key={label}
              to={path}
              end={path === '/'}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium transition ${isActive
                ? 'text-black dark:text-white font-bold'
                : 'text-slate-400 dark:text-slate-500'
                }`}
            >
              <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
              <span className="truncate max-w-[56px]">{label.split(' ')[0]}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
