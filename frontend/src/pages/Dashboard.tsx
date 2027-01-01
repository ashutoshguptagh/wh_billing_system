import { useEffect, useState, useMemo } from 'react'
import {
  Sparkles,
  CheckCircle2,
  CreditCard,
  AlertTriangle,
  Package,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  MoreHorizontal,
  Shield,
  Receipt,
  Plus,
} from 'lucide-react'
import { apiRequest } from '../api'

interface DashboardProps {
  onNavigate?: (page: string) => void
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const METHOD_COLORS = ['#f87171', '#1e293b', '#64748b', '#94a3b8', '#cbd5e1']

export default function Dashboard({ onNavigate }: DashboardProps) {
  const [invoices, setInvoices] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeBarIndex, setActiveBarIndex] = useState<number>(new Date().getMonth())

  async function loadDashboard() {
    setLoading(true)
    try {
      const [invoiceData, productData, customerData] = await Promise.all([
        apiRequest<any>('/invoices/').catch(() => []),
        apiRequest<any>('/products/').catch(() => []),
        apiRequest<any>('/customers/').catch(() => []),
      ])

      const invList = Array.isArray(invoiceData) ? invoiceData : invoiceData.invoices ?? []
      const prodList = Array.isArray(productData) ? productData : productData.products ?? []
      const custList = Array.isArray(customerData) ? customerData : customerData.customers ?? []

      setInvoices(invList)
      setProducts(prodList)
      setCustomers(custList)
    } catch {
      // Keep empty arrays on error
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  // 1. Live KPI Calculations
  const totalSales = useMemo(
    () => invoices.reduce((sum, inv) => sum + Number(inv.total ?? inv.grand_total ?? 0), 0),
    [invoices]
  )

  const avgTransaction = invoices.length > 0 ? totalSales / invoices.length : 0

  const paidInvoices = useMemo(
    () =>
      invoices.filter((inv) => {
        const s = String(inv.payment_status ?? inv.status ?? 'paid').toLowerCase()
        return s === 'paid' || s === 'completed' || s === 'success'
      }),
    [invoices]
  )

  const pendingInvoices = useMemo(
    () =>
      invoices.filter((inv) => {
        const s = String(inv.payment_status ?? inv.status ?? '').toLowerCase()
        return s === 'pending' || s === 'unpaid' || s === 'partial'
      }),
    [invoices]
  )

  const failedInvoices = useMemo(
    () =>
      invoices.filter((inv) => {
        const s = String(inv.payment_status ?? inv.status ?? '').toLowerCase()
        return s === 'failed' || s === 'cancelled' || s === 'void'
      }),
    [invoices]
  )

  const successRate = invoices.length > 0 ? (paidInvoices.length / invoices.length) * 100 : 0
  const pendingOrFailedRate =
    invoices.length > 0
      ? ((pendingInvoices.length + failedInvoices.length) / invoices.length) * 100
      : 0

  // 2. Monthly Revenue Performance (from real invoices)
  const monthlyData = useMemo(() => {
    const totals = new Array(12).fill(0)
    invoices.forEach((inv) => {
      const rawDate = inv.created_at ?? inv.invoice_date ?? inv.date
      const d = rawDate ? new Date(rawDate) : new Date()
      const m = isNaN(d.getTime()) ? new Date().getMonth() : d.getMonth()
      totals[m] += Number(inv.total ?? inv.grand_total ?? 0)
    })
    const maxVal = Math.max(...totals, 1)
    return MONTHS.map((month, idx) => ({
      month,
      value: totals[idx],
      height: `${Math.max(Math.round((totals[idx] / maxVal) * 85), totals[idx] > 0 ? 12 : 4)}%`,
    }))
  }, [invoices])

  // 3. Payment Method Analytics (from real invoices)
  const paymentMethods = useMemo(() => {
    const map = new Map<string, { count: number; volume: number }>()
    invoices.forEach((inv) => {
      const method = String(inv.payment_method ?? inv.payment_mode ?? 'Cash').trim() || 'Cash'
      const amt = Number(inv.total ?? inv.grand_total ?? 0)
      const prev = map.get(method) ?? { count: 0, volume: 0 }
      map.set(method, { count: prev.count + 1, volume: prev.volume + amt })
    })

    const totalVol = Array.from(map.values()).reduce((s, v) => s + v.volume, 0) || 1
    const sorted = Array.from(map.entries())
      .sort((a, b) => b[1].volume - a[1].volume)
      .slice(0, 5)

    if (sorted.length === 0) {
      return [{ name: 'No Data', percent: 100, volume: 0, color: '#cbd5e1' }]
    }

    return sorted.map(([name, stats], i) => ({
      name,
      percent: Math.round((stats.volume / totalVol) * 100),
      volume: stats.volume,
      color: METHOD_COLORS[i % METHOD_COLORS.length],
    }))
  }, [invoices])

  // Donut chart segments
  const donutSegments = useMemo(() => {
    const circumference = 2 * Math.PI * 38 // ~238.76
    let offset = 0
    return paymentMethods.map((m) => {
      const dash = (m.percent / 100) * circumference
      const seg = { ...m, dash, offset: -offset, circumference }
      offset += dash
      return seg
    })
  }, [paymentMethods])

  // 4. Customer / Location Breakdown (from real customers)
  const locationBreakdown = useMemo(() => {
    const map = new Map<string, number>()
    customers.forEach((c) => {
      const loc = String(c.city ?? c.state ?? c.address ?? 'Local').trim() || 'Local'
      map.set(loc, (map.get(loc) ?? 0) + 1)
    })
    const total = customers.length || 1
    const sorted = Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)

    if (sorted.length === 0) {
      return [{ region: 'Walk-in / Local', count: 0, share: '0%' }]
    }
    return sorted.map(([region, count]) => ({
      region,
      count,
      share: `${((count / total) * 100).toFixed(1)}%`,
    }))
  }, [customers])

  // 5. Inventory Health (from real products)
  const stockHealth = useMemo(() => {
    let healthy = 0
    let low = 0
    let out = 0
    let healthyVal = 0
    let lowVal = 0

    products.forEach((p) => {
      const qty = Number(p.stock_quantity ?? p.stock ?? p.quantity ?? 0)
      const price = Number(p.selling_price ?? p.price ?? 0)
      if (qty <= 0) {
        out++
      } else if (qty <= 5) {
        low++
        lowVal += qty * price
      } else {
        healthy++
        healthyVal += qty * price
      }
    })

    return { healthy, low, out, healthyVal, lowVal }
  }, [products])

  const formatINR = (val: number) =>
    `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-5 pb-16 md:pb-4 animate-pulse">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`h-24 rounded-2xl border border-slate-200/80 bg-slate-100/80 dark:border-white/5 dark:bg-[#161822] ${i === 1 ? 'col-span-2 sm:col-span-1' : ''}`} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <div className="lg:col-span-7 h-72 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-slate-100/80 dark:border-white/5 dark:bg-[#161822]" />
          <div className="lg:col-span-5 h-72 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-slate-100/80 dark:border-white/5 dark:bg-[#161822]" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5">
          <div className="lg:col-span-5 h-48 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-slate-100/80 dark:border-white/5 dark:bg-[#161822]" />
          <div className="lg:col-span-4 h-48 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-slate-100/80 dark:border-white/5 dark:bg-[#161822]" />
          <div className="md:col-span-2 lg:col-span-3 h-48 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-slate-100/80 dark:border-white/5 dark:bg-[#161822]" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-5 text-slate-800 dark:text-slate-100 font-sans pb-16 md:pb-4">

      {/* TOP ROW: 5 KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">

        {/* Card 1: Total Revenue */}
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-sm transition hover:shadow dark:border-white/5 dark:bg-[#161822]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <Sparkles size={14} className="text-amber-500 shrink-0" />
              <span className="truncate">Total Revenue</span>
            </div>
            <MoreHorizontal size={14} className="text-slate-300 dark:text-slate-600 shrink-0" />
          </div>
          <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
            <span className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading ? <span className="inline-block h-6 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-white/10" /> : formatINR(totalSales)}
            </span>
            <span className="flex items-center text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight size={12} />
              {invoices.length} bills
            </span>
          </div>
        </div>

        {/* Card 2: Payment Success */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-sm transition hover:shadow dark:border-white/5 dark:bg-[#161822]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
              <span className="truncate">Paid Rate</span>
            </div>
            <MoreHorizontal size={14} className="text-slate-300 dark:text-slate-600 shrink-0" />
          </div>
          <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
            <span className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading ? <span className="inline-block h-6 w-14 animate-pulse rounded-lg bg-slate-200 dark:bg-white/10" /> : `${successRate.toFixed(1)}%`}
            </span>
            <span className="flex items-center text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight size={12} />
              {paidInvoices.length} paid
            </span>
          </div>
        </div>

        {/* Card 3: Average Transaction */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-sm transition hover:shadow dark:border-white/5 dark:bg-[#161822]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <CreditCard size={14} className="text-slate-700 dark:text-slate-300 shrink-0" />
              <span className="truncate">Avg. Bill</span>
            </div>
            <MoreHorizontal size={14} className="text-slate-300 dark:text-slate-600 shrink-0" />
          </div>
          <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
            <span className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading ? <span className="inline-block h-6 w-16 animate-pulse rounded-lg bg-slate-200 dark:bg-white/10" /> : formatINR(avgTransaction)}
            </span>
          </div>
        </div>

        {/* Card 4: Failed / Cancelled */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-sm transition hover:shadow dark:border-white/5 dark:bg-[#161822]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <AlertTriangle size={14} className="text-rose-500 shrink-0" />
              <span className="truncate">Pending / Void</span>
            </div>
            <MoreHorizontal size={14} className="text-slate-300 dark:text-slate-600 shrink-0" />
          </div>
          <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
            <span className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading ? <span className="inline-block h-6 w-14 animate-pulse rounded-lg bg-slate-200 dark:bg-white/10" /> : `${pendingOrFailedRate.toFixed(1)}%`}
            </span>
            <span className="flex items-center text-[11px] font-semibold text-rose-500">
              <ArrowDownRight size={12} />
              {pendingInvoices.length} pending
            </span>
          </div>
        </div>

        {/* Card 5: Products / Stock */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-sm transition hover:shadow dark:border-white/5 dark:bg-[#161822]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <Package size={14} className="text-amber-500 shrink-0" />
              <span className="truncate">Catalogue</span>
            </div>
            <MoreHorizontal size={14} className="text-slate-300 dark:text-slate-600 shrink-0" />
          </div>
          <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
            <span className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading ? <span className="inline-block h-6 w-12 animate-pulse rounded-lg bg-slate-200 dark:bg-white/10" /> : products.length}
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {stockHealth.low} low stock
            </span>
          </div>
        </div>

      </div>

      {/* MIDDLE ROW: 2 CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">

        {/* Left Chart: Transaction & Revenue Performance */}
        <div className="lg:col-span-7 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-sm dark:border-white/5 dark:bg-[#161822] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Transaction & Revenue Performance
            </h2>
            <button
              onClick={() => onNavigate?.('Reports')}
              className="flex items-center gap-1 rounded-full border border-slate-200/80 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 transition"
            >
              <span>This Year</span>
              <ChevronDown size={12} />
            </button>
          </div>

          <div className="relative pt-8 pb-2 overflow-x-auto">
            <div className="min-w-[420px]">
              {/* Bars */}
              <div className="relative z-10 grid grid-cols-12 gap-1.5 sm:gap-2.5 h-44 sm:h-52 items-end">
                {monthlyData.map((d, index) => {
                  const isSelected = activeBarIndex === index
                  return (
                    <div
                      key={d.month}
                      className="group relative flex flex-col items-center h-full justify-end cursor-pointer"
                      onClick={() => setActiveBarIndex(index)}
                    >
                      {isSelected && (
                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-md border border-slate-100 dark:border-white/10 dark:bg-[#202330] dark:text-white flex items-center gap-1.5">
                          <TrendingUp size={11} className="text-emerald-500" />
                          <span>{formatINR(d.value)}</span>
                        </div>
                      )}

                      <div
                        style={{ height: d.height }}
                        className={`w-full max-w-[26px] rounded-t-lg transition-all duration-300 ${
                          isSelected
                            ? 'bg-gradient-to-t from-[#f87171] to-[#fb923c] opacity-100 shadow-sm'
                            : 'bg-gradient-to-t from-[#fca5a5] to-[#fed7aa] opacity-70 group-hover:opacity-90 dark:from-[#7f1d1d]/60 dark:to-[#c2410c]/80'
                        }`}
                      />
                      <span className="mt-2 text-[10px] sm:text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                        {d.month}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Chart: Payment Method Analytics */}
        <div className="lg:col-span-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-sm dark:border-white/5 dark:bg-[#161822] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Payment Method Analytics
            </h2>
            <button
              onClick={() => onNavigate?.('Invoices')}
              className="flex items-center gap-1 rounded-full border border-slate-200/80 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 transition"
            >
              <span>All Time</span>
              <ChevronDown size={12} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 my-auto pt-3">
            {/* SVG Donut Chart */}
            <div className="relative flex items-center justify-center shrink-0">
              <svg width="156" height="156" viewBox="0 0 100 100" className="transform -rotate-90">
                <circle cx="50" cy="50" r="38" stroke="currentColor" strokeWidth="16" fill="transparent" className="text-slate-100 dark:text-white/5" />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.name}
                    cx="50"
                    cy="50"
                    r="38"
                    stroke={seg.color}
                    strokeWidth="16"
                    fill="transparent"
                    strokeDasharray={`${seg.dash} ${seg.circumference}`}
                    strokeDashoffset={seg.offset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
                <span className="text-[10px] text-slate-400 font-medium leading-tight">Top Method</span>
                <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight mt-0.5 truncate max-w-[80px]">
                  {paymentMethods[0]?.name ?? 'Cash'}
                </span>
              </div>
            </div>

            {/* Legend & Breakdown Table */}
            <div className="w-full flex-1 space-y-2 text-xs">
              <div className="grid grid-cols-12 text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase pb-1 border-b border-slate-100 dark:border-white/5">
                <span className="col-span-5">Method</span>
                <span className="col-span-3 text-right">Share</span>
                <span className="col-span-4 text-right">Volume</span>
              </div>
              {paymentMethods.map((m) => (
                <div key={m.name} className="grid grid-cols-12 items-center text-slate-600 dark:text-slate-300 py-0.5">
                  <div className="col-span-5 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                    <span className="font-medium truncate">{m.name}</span>
                  </div>
                  <span className="col-span-3 text-right font-semibold text-slate-900 dark:text-white">
                    {m.percent}%
                  </span>
                  <span className="col-span-4 text-right text-slate-500 dark:text-slate-400 truncate">
                    {formatINR(m.volume)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* BOTTOM ROW: 3 CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5">

        {/* Card 1: Customer Locations */}
        <div className="lg:col-span-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-[#161822] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Customer Locations
            </h3>
            <button
              onClick={() => onNavigate?.('Customers')}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition"
            >
              View details &rarr;
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 my-auto">
            <div className="w-full sm:w-5/12 flex items-center justify-center p-1">
              <svg viewBox="0 0 300 160" className="w-full max-h-28 text-slate-200 dark:text-slate-800">
                <path d="M40,30 Q60,10 90,30 Q110,60 80,80 Q50,90 40,60 Z" fill="currentColor" />
                <path d="M45,40 Q75,25 85,45 Q70,70 50,55 Z" fill="#f87171" opacity="0.9" />
                <path d="M70,95 Q90,90 100,120 Q80,150 70,120 Z" fill="currentColor" />
                <path d="M140,25 Q180,20 180,50 Q160,70 140,45 Z" fill="#f87171" opacity="0.8" />
                <path d="M135,70 Q165,65 175,100 Q150,140 130,100 Z" fill="currentColor" />
                <path d="M190,25 Q260,20 270,70 Q230,90 190,55 Z" fill="currentColor" />
                <path d="M200,45 Q240,35 250,65 Q220,80 205,55 Z" fill="#f87171" opacity="0.85" />
                <path d="M225,110 Q260,105 255,135 Q230,145 220,125 Z" fill="#f87171" opacity="0.9" />
              </svg>
            </div>

            <div className="w-full sm:w-7/12 space-y-2 text-xs">
              {locationBreakdown.map((loc) => (
                <div key={loc.region} className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span className="font-medium truncate pr-2">{loc.region}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-semibold text-slate-900 dark:text-white">{loc.count}</span>
                    <span className="text-slate-400 dark:text-slate-500 text-[11px] w-10 text-right">{loc.share}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Card 2: Quick Stats */}
        <div className="lg:col-span-4 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-[#161822] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Quick Stats
            </h3>
            <button
              onClick={() => onNavigate?.('Invoices')}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition"
            >
              View All
            </button>
          </div>

          <div className="space-y-2 text-xs my-auto">
            <div className="flex items-center justify-between py-1 border-b border-slate-50 dark:border-white/5">
              <span className="text-slate-500 dark:text-slate-400">Total Invoices</span>
              <span className="font-bold text-slate-900 dark:text-white">{invoices.length}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-50 dark:border-white/5">
              <span className="text-slate-500 dark:text-slate-400">Paid</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{paidInvoices.length}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-50 dark:border-white/5">
              <span className="text-slate-500 dark:text-slate-400">Pending</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">{pendingInvoices.length}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-slate-50 dark:border-white/5">
              <span className="text-slate-500 dark:text-slate-400">Failed / Void</span>
              <span className="font-semibold text-rose-500">{failedInvoices.length}</span>
            </div>
            <div className="flex items-center justify-between py-0.5">
              <span className="text-slate-500 dark:text-slate-400">Total Customers</span>
              <span className="font-semibold text-slate-900 dark:text-white">{customers.length}</span>
            </div>
          </div>
        </div>

        {/* Card 3: Inventory Health Monitor */}
        <div className="md:col-span-2 lg:col-span-3 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm dark:border-white/5 dark:bg-[#161822] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Stock Health Monitor
            </h3>
            <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          </div>

          <div className="space-y-3 text-xs my-auto">
            <div className="grid grid-cols-12 text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase pb-1 border-b border-slate-100 dark:border-white/5">
              <span className="col-span-5">Status</span>
              <span className="col-span-3 text-center">Items</span>
              <span className="col-span-4 text-right">Value</span>
            </div>

            <div className="grid grid-cols-12 items-center text-slate-700 dark:text-slate-200">
              <div className="col-span-5 flex items-center gap-1.5 font-medium">
                <Shield size={13} className="text-emerald-500 shrink-0" fill="currentColor" fillOpacity={0.2} />
                <span className="truncate">Healthy</span>
              </div>
              <span className="col-span-3 text-center text-slate-500 dark:text-slate-400">{stockHealth.healthy}</span>
              <span className="col-span-4 text-right font-semibold text-slate-900 dark:text-white truncate">{formatINR(stockHealth.healthyVal)}</span>
            </div>

            <div className="grid grid-cols-12 items-center text-slate-700 dark:text-slate-200">
              <div className="col-span-5 flex items-center gap-1.5 font-medium">
                <Shield size={13} className="text-amber-500 shrink-0" fill="currentColor" fillOpacity={0.2} />
                <span className="truncate">Low Stock</span>
              </div>
              <span className="col-span-3 text-center text-slate-500 dark:text-slate-400">{stockHealth.low}</span>
              <span className="col-span-4 text-right font-semibold text-slate-900 dark:text-white truncate">{formatINR(stockHealth.lowVal)}</span>
            </div>

            <div className="grid grid-cols-12 items-center text-slate-700 dark:text-slate-200">
              <div className="col-span-5 flex items-center gap-1.5 font-medium">
                <Shield size={13} className="text-rose-500 shrink-0" fill="currentColor" fillOpacity={0.2} />
                <span className="truncate">Out</span>
              </div>
              <span className="col-span-3 text-center text-slate-500 dark:text-slate-400">{stockHealth.out}</span>
              <span className="col-span-4 text-right font-semibold text-slate-900 dark:text-white">₹0</span>
            </div>
          </div>
        </div>

      </div>

      {/* QUICK ACTIONS DOCK */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate?.('Billing / POS')}
            className="flex items-center gap-2 rounded-full bg-black px-4 sm:px-5 py-2 sm:py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-100 transition"
          >
            <Plus size={15} />
            <span>Create New Bill</span>
          </button>
          <button
            onClick={() => onNavigate?.('Invoices')}
            className="flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-4 py-2 sm:py-2.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/10 dark:bg-[#161822] dark:text-slate-200 dark:hover:bg-white/5 transition"
          >
            <Receipt size={14} className="text-slate-400" />
            <span>All Invoices ({invoices.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Products: {products.length}</span>
          <span>&bull;</span>
          <span>Customers: {customers.length}</span>
        </div>
      </div>

    </div>
  )
}
