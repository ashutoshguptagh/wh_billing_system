import { useEffect, useState } from 'react'
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CheckCircle,
  Search,
  Receipt,
  User,
} from 'lucide-react'
import { apiRequest } from '../api'

interface CartItem {
  product_id: number
  name: string
  price: number
  quantity: number
  stock: number
}

export default function BillingPOS() {
  const [products, setProducts] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<string>('')
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [discount, setDiscount] = useState<number>(0)
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Card'>('Cash')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const [prodData, custData] = await Promise.all([
          apiRequest<any>('/products/').catch(() => []),
          apiRequest<any>('/customers/').catch(() => []),
        ])
        setProducts(Array.isArray(prodData) ? prodData : prodData.products ?? [])
        setCustomers(Array.isArray(custData) ? custData : custData.customers ?? [])
      } catch (err) {
        setErrorMsg('Failed to load products or customers')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  function addToCart(product: any) {
    const pid = Number(product.id ?? product.product_id)
    const price = Number(product.selling_price ?? product.price ?? 0)
    const stock = Number(product.stock_quantity ?? product.stock ?? product.quantity ?? 999)
    const name = product.name ?? product.product_name ?? 'Item'

    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === pid)
      if (existing) {
        return prev.map((item) =>
          item.product_id === pid
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [...prev, { product_id: pid, name, price, quantity: 1, stock }]
    })
  }

  function updateQty(pid: number, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product_id === pid) {
            const nextQty = item.quantity + delta
            return nextQty > 0 ? { ...item, quantity: nextQty } : null
          }
          return item
        })
        .filter(Boolean) as CartItem[]
    )
  }

  function removeFromCart(pid: number) {
    setCart((prev) => prev.filter((item) => item.product_id !== pid))
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const discountPercent = Math.min(12, Math.max(0, Number(discount) || 0))
  const discountAmount = Number(((subtotal * discountPercent) / 100).toFixed(2))
  const grandTotal = Math.max(0, subtotal - discountAmount)

  async function handleCheckout() {
    if (cart.length === 0) {
      setErrorMsg('Cart is empty. Add products before creating an invoice.')
      return
    }

    setSubmitting(true)
    setErrorMsg('')
    setSuccessMsg('')

    try {
      const payload = {
        customer_id: selectedCustomer ? Number(selectedCustomer) : null,
        items: cart.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          discount: 0,
        })),
        discount: discountAmount,
        payment: {
          amount: grandTotal,
          payment_method: paymentMethod,
        },
        notes: `POS Bill (${paymentMethod})`,
      }

      const res = await apiRequest<any>('/invoices/', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      setSuccessMsg(
        `Invoice ${res?.invoice_number ? '#' + res.invoice_number : ''} generated successfully!`
      )
      setCart([])
      setDiscount(0)
      setSelectedCustomer('')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Checkout failed')
    } finally {
      setSubmitting(false)
    }
  }

  const filteredProducts = products.filter((p) => {
    const q = search.toLowerCase()
    return (
      String(p.name ?? p.product_name ?? '').toLowerCase().includes(q) ||
      String(p.sku ?? '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Products Column */}
      <div className="space-y-4 lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold">Billing & Point of Sale</h2>
              <p className="text-sm text-slate-500">Select items to add to the invoice bill</p>
            </div>
            <div className="relative max-w-xs">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-slate-100 dark:bg-white/5" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No products found. Add products in the Products page.
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {filteredProducts.map((p) => {
                const pid = p.id ?? p.product_id
                const name = p.name ?? p.product_name ?? 'Product'
                const price = Number(p.selling_price ?? p.price ?? 0)
                const stock = Number(p.stock_quantity ?? p.stock ?? p.quantity ?? 0)

                return (
                  <div
                    key={pid}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 p-3.5 hover:border-blue-400 hover:shadow-sm dark:border-slate-700 dark:bg-slate-800/40"
                  >
                    <div>
                      <p className="font-semibold text-sm line-clamp-1">{name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">Stock: {stock}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-bold text-sm">₹{price.toFixed(2)}</span>
                      <button
                        onClick={() => addToCart(p)}
                        className="rounded-lg bg-slate-100 p-1.5 text-slate-900 dark:text-white hover:bg-black dark:bg-white dark:text-black hover:text-white dark:bg-blue-950 dark:text-blue-300 transition"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart & Checkout Column */}
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="font-bold flex items-center gap-2">
              <ShoppingCart size={18} className="text-slate-900 dark:text-white" /> Current Bill
            </h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-900 dark:text-white dark:bg-blue-950 dark:text-blue-300">
              {cart.reduce((s, i) => s + i.quantity, 0)} items
            </span>
          </div>

          {/* Customer Selection */}
          <div className="mt-4">
            <label className="text-xs font-medium text-slate-500 mb-1 flex items-center gap-1">
              <User size={13} /> Customer (Optional)
            </label>
            <select
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">Walk-in Customer</option>
              {customers.map((c) => (
                <option key={c.id ?? c.customer_id} value={c.id ?? c.customer_id}>
                  {c.name ?? c.customer_name} ({c.phone ?? 'No phone'})
                </option>
              ))}
            </select>
          </div>

          {/* Cart Items List */}
          <div className="mt-4 max-h-72 overflow-y-auto space-y-2">
            {cart.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">Cart is empty</p>
            ) : (
              cart.map((item) => (
                <div
                  key={item.product_id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-slate-500">₹{item.price.toFixed(2)} each</p>
                  </div>
                  <div className="flex items-center gap-2 ml-2">
                    <div className="flex items-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                      <button
                        onClick={() => updateQty(item.product_id, -1)}
                        className="p-1 hover:text-red-500"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item.product_id, 1)}
                        className="p-1 hover:text-slate-700 dark:text-slate-300"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <span className="w-16 text-right font-semibold text-sm">
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </span>
                    <button
                      onClick={() => removeFromCart(item.product_id)}
                      className="text-slate-400 hover:text-red-500 ml-1"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pricing Calculation */}
          <div className="mt-4 border-t border-slate-100 pt-3 space-y-2 text-sm dark:border-slate-800">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-500">
              <span>Discount:</span>
              <div className="flex items-center gap-1.5">
                {discountAmount > 0 && (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400">
                    -₹{discountAmount.toFixed(2)}
                  </span>
                )}
                <input
                  type="number"
                  min="0"
                  max="12"
                  step="0.5"
                  value={discount}
                  onChange={(e) => setDiscount(Math.min(12, Math.max(0, Number(e.target.value))))}
                  className="w-16 rounded-lg border border-slate-200 px-2 py-0.5 text-right text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
                />
                <span>%</span>
              </div>
            </div>
            <div className="flex justify-between font-bold text-base border-t border-slate-100 pt-2 dark:border-slate-800">
              <span>Grand Total</span>
              <span className="text-slate-900 dark:text-white">₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment Method */}
          <div className="mt-4">
            <label className="text-xs font-medium text-slate-500 mb-1 block">Payment Method</label>
            <div className="grid grid-cols-3 gap-2">
              {(['Cash', 'UPI', 'Card'] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`rounded-xl py-2 text-xs font-semibold transition ${paymentMethod === method
                    ? 'bg-black dark:bg-white dark:text-black text-white'
                    : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="mt-3 rounded-xl bg-red-50 p-2.5 text-xs text-red-600 dark:bg-red-950/40">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 p-2.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40">
              <CheckCircle size={15} /> {successMsg}
            </div>
          )}

          {/* Checkout Button */}
          <button
            onClick={handleCheckout}
            disabled={submitting || cart.length === 0}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-black dark:bg-white dark:text-black py-3 font-semibold text-white shadow-sm hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-50"
          >
            <Receipt size={17} />
            {submitting ? 'Generating Invoice...' : `Create Bill • ₹${grandTotal.toFixed(2)}`}
          </button>
        </div>
      </div>
    </div>
  )
}
