import { useEffect, useState } from 'react'
import {
  ChartNoAxesCombined,
  IndianRupee,
  ReceiptText,
  Boxes,
  TrendingUp,
  RefreshCw,
} from 'lucide-react'
import { apiRequest } from '../api'

export default function Reports() {
  const [invoices, setInvoices] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  async function loadData() {
    setLoading(true)
    try {
      const [invData, prodData] = await Promise.all([
        apiRequest<any>('/invoices/').catch(() => []),
        apiRequest<any>('/products/').catch(() => []),
      ])
      setInvoices(Array.isArray(invData) ? invData : invData.invoices ?? [])
      setProducts(Array.isArray(prodData) ? prodData : prodData.products ?? [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const totalRevenue = invoices.reduce((s, i) => s + Number(i.total ?? i.grand_total ?? 0), 0)
  const paidCount = invoices.filter((i) => {
    const s = String(i.payment_status ?? i.status ?? '').toLowerCase()
    return s === 'paid' || s === 'completed' || s === 'success'
  }).length
  const pendingCount = invoices.filter((i) => {
    const s = String(i.payment_status ?? i.status ?? '').toLowerCase()
    return s === 'pending' || s === 'unpaid' || s === 'partial' || s === 'created'
  }).length
  const avgBill = invoices.length > 0 ? totalRevenue / invoices.length : 0
  const inventoryValue = products.reduce((s, p) => {
    const price = Number(p.selling_price ?? p.price ?? 0)
    const stock = Number(p.stock_quantity ?? p.stock ?? p.quantity ?? 0)
    return s + price * stock
  }, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Business Reports & Analytics</h2>
          <p className="text-sm text-slate-500">Summary of sales, receivables, and inventory value</p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Total Revenue</span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/50">
              <IndianRupee size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold">
            ₹{totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </p>
          <p className="mt-1 text-xs text-slate-400">From {invoices.length} invoices</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Average Bill Size</span>
            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-900 dark:text-white dark:bg-white/10">
              <TrendingUp size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold">
            ₹{avgBill.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </p>
          <p className="mt-1 text-xs text-slate-400">Per transaction</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Paid Invoices</span>
            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-900 dark:bg-white/10 dark:text-white">
              <ReceiptText size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold">{paidCount}</p>
          <p className="mt-1 text-xs text-slate-400">
            {pendingCount} pending / created
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Catalogue Value</span>
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-950/50">
              <Boxes size={18} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold">
            ₹{inventoryValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </p>
          <p className="mt-1 text-xs text-slate-400">Across {products.length} products</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-bold flex items-center gap-2">
          <ChartNoAxesCombined size={18} className="text-slate-900 dark:text-white" /> Revenue Breakdown
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          A quick breakdown of transactions and payment status
        </p>

        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span>Completed & Paid Transactions</span>
            <span className="font-semibold">{paidCount}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full"
              style={{
                width: `${invoices.length > 0 ? (paidCount / invoices.length) * 100 : 0}%`,
              }}
            />
          </div>

          <div className="flex items-center justify-between text-sm pt-2">
            <span>Unpaid / Created Invoices</span>
            <span className="font-semibold">{invoices.length - paidCount}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-rose-500 rounded-full"
              style={{
                width: `${
                  invoices.length > 0
                    ? ((invoices.length - paidCount) / invoices.length) * 100
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
