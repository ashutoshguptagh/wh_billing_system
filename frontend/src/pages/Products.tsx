
import { useEffect, useState } from 'react'
import {
  Search,
  Package,
  Plus,
  RefreshCw,
  X,
  Boxes,
  IndianRupee,
  AlertTriangle,
  Pencil,
  Trash2,
  Upload,
  Download,
} from 'lucide-react'
import { apiRequest, clearApiCache } from '../api'
import { supabase } from '../lib/supabase'

type Product = {
  id?: number | string
  product_id?: number | string
  name?: string
  product_name?: string
  sku?: string
  price?: number | string
  selling_price?: number | string
  cost_price?: number | string
  stock?: number | string
  quantity?: number | string
  stock_quantity?: number | string
  category?: string
  description?: string
}

type ProductForm = {
  name: string
  sku: string
  category: string
  price: string
  cost_price: string
  stock: string
  description: string
}

const emptyForm: ProductForm = {
  name: '',
  sku: '',
  category: '',
  price: '',
  cost_price: '',
  stock: '0',
  description: '',
}

function productName(product: Product) {
  return product.name ?? product.product_name ?? 'Unnamed product'
}

function productPrice(product: Product) {
  return Number(product.selling_price ?? product.price ?? 0)
}

function productStock(product: Product) {
  return Number(
    product.stock_quantity ?? product.stock ?? product.quantity ?? 0,
  )
}

function productId(product: Product) {
  return product.id ?? product.product_id
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductForm>(emptyForm)

  async function loadProducts() {
    setLoading(true)
    setError('')

    try {
      const data = await apiRequest<any>('/products/')

      setProducts(
        Array.isArray(data)
          ? data
          : Array.isArray(data.products)
            ? data.products
            : [],
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load products',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [])

  const filteredProducts = products.filter((product) => {
    const query = search.trim().toLowerCase()

    return (
      productName(product).toLowerCase().includes(query) ||
      (product.sku ?? '').toLowerCase().includes(query) ||
      (product.category ?? '').toLowerCase().includes(query)
    )
  })

  function updateField(field: keyof ProductForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function closeForm() {
    setShowForm(false)
    setEditingProduct(null)
    setForm(emptyForm)
  }

  function handleEdit(product: Product) {
    setEditingProduct(product)

    setForm({
      name: product.name ?? product.product_name ?? '',
      sku: product.sku ?? '',
      category: product.category ?? '',
      price: String(product.selling_price ?? product.price ?? ''),
      cost_price: String(product.cost_price ?? ''),
      stock: String(
        product.stock_quantity ?? product.stock ?? product.quantity ?? 0,
      ),
      description: product.description ?? '',
    })

    setShowForm(true)
    setError('')
    setSuccess('')
  }

  async function handleDelete(product: Product) {
    const id = productId(product)

    if (id === undefined || id === null) {
      setError('Product ID is missing.')
      return
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${productName(product)}"?`,
    )

    if (!confirmed) return

    setDeletingId(id)
    setError('')
    setSuccess('')

    try {
      await apiRequest(`/products/${id}`, {
        method: 'DELETE',
      })

      setSuccess('Product deleted successfully.')
      await loadProducts()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not delete product',
      )
    } finally {
      setDeletingId(null)
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (saving) return

    const id = editingProduct ? productId(editingProduct) : null

    if (editingProduct && (id === undefined || id === null)) {
      setError('Product ID is missing. Cannot update product.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category.trim() || null,
      selling_price: Number(form.price),
      cost_price: form.cost_price ? Number(form.cost_price) : null,
      stock_quantity: Number(form.stock || 0),
      description: form.description.trim() || null,
    }

    try {
      await apiRequest(
        editingProduct ? `/products/${id}` : '/products/',
        {
          method: editingProduct ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      )

      const wasEditing = Boolean(editingProduct)

      closeForm()

      setSuccess(
        wasEditing
          ? 'Product updated successfully.'
          : 'Product added successfully.',
      )

      await loadProducts()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : editingProduct
            ? 'Could not update product'
            : 'Could not add product',
      )
    } finally {
      setSaving(false)
    }
  }

  const lowStockCount = products.filter(
    (product) => productStock(product) <= 5,
  ).length

  const inventoryValue = products.reduce(
    (sum, product) =>
      sum + productPrice(product) * productStock(product),
    0,
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Products & Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your product catalogue, prices, and stock levels.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              const csv =
                'name,sku,category,purchase_price,selling_price,stock_quantity\n' +
                'Sample Item A,SKU-001,General,100,150,25\n' +
                'Sample Item B,SKU-002,Electronics,500,750,10\n'
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = 'products_template.csv'
              a.click()
              URL.revokeObjectURL(url)
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <Download size={16} />
            CSV Template
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
            <Upload size={16} />
            <span>Bulk CSV</span>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                setError('')
                setSuccess('')
                try {
                  const formData = new FormData()
                  formData.append('file', file)
                  const { data } = await supabase.auth.getSession()
                  const headers: Record<string, string> = {}
                  if (data?.session?.access_token) {
                    headers['Authorization'] = `Bearer ${data.session.access_token}`
                  }
                  const apiBase = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
                  const res = await fetch(`${apiBase}/products/bulk-csv`, {
                    method: 'POST',
                    headers,
                    body: formData,
                  })
                  const result = await res.json().catch(() => null)
                  if (!res.ok) {
                    throw new Error(result?.detail || 'Bulk CSV upload failed')
                  }
                  clearApiCache('/products')
                  setSuccess(result?.message || `Imported ${result?.created ?? 0} products.`)
                  await loadProducts()
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Bulk CSV upload failed')
                } finally {
                  e.target.value = ''
                }
              }}
            />
          </label>

          <button
            type="button"
            onClick={loadProducts}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingProduct(null)
              setForm(emptyForm)
              setShowForm(true)
              setError('')
              setSuccess('')
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-black dark:bg-white dark:text-black px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 dark:hover:bg-slate-200"
          >
            <Plus size={17} />
            Add Product
          </button>
        </div>
      </div>

      {/* Inventory Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Products</p>
              <p className="mt-2 text-3xl font-bold">{products.length}</p>
            </div>
            <div className="rounded-xl bg-slate-100 p-3 text-slate-900 dark:text-white dark:bg-blue-950 dark:text-blue-300">
              <Boxes size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Low Stock (5 or less)</p>
              <p className="mt-2 text-3xl font-bold">{lowStockCount}</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600 dark:bg-amber-950 dark:text-amber-300">
              <AlertTriangle size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">
                Stock Value (selling price)
              </p>
              <p className="mt-2 text-3xl font-bold">
                ₹
                {inventoryValue.toLocaleString('en-IN', {
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
              <IndianRupee size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-lg">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search product, SKU, or category..."
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-black dark:border-white focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      {/* Notifications */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
          {success}
        </div>
      )}

      {/* Products Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="space-y-3 p-5 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-100 dark:bg-white/5" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <Package size={36} className="mx-auto mb-3 text-slate-400" />

            <p className="font-semibold text-slate-900 dark:text-white">
              {search ? 'No matching products' : 'No products added yet'}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              {search
                ? 'Try a different product name, SKU, or category.'
                : 'Add your first product to start managing inventory.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/60">
                <tr>
                  <th className="px-5 py-4 font-medium">Product</th>
                  <th className="px-5 py-4 font-medium">SKU</th>
                  <th className="px-5 py-4 font-medium">Category</th>
                  <th className="px-5 py-4 font-medium">Selling Price</th>
                  <th className="px-5 py-4 font-medium">Stock</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product, index) => {
                  const stock = productStock(product)
                  const id = productId(product)

                  return (
                    <tr
                      key={id ?? index}
                      className="border-t border-slate-100 dark:border-slate-800"
                    >
                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900 dark:text-white dark:bg-blue-950 dark:text-blue-300">
                            <Package size={18} />
                          </div>

                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {productName(product)}
                            </p>

                            {product.description && (
                              <p className="max-w-xs truncate text-xs text-slate-500">
                                {product.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {product.sku ?? '—'}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {product.category ?? '—'}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium">
                        ₹
                        {productPrice(product).toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {stock}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${stock <= 0
                            ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
                            : stock <= 5
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            }`}
                        >
                          {stock <= 0
                            ? 'Out of stock'
                            : stock <= 5
                              ? 'Low stock'
                              : 'In stock'}
                        </span>
                      </td>

                      {/* Edit and Delete Actions */}
                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(product)}
                            title="Edit Product"
                            aria-label="Edit Product"
                            className="rounded-lg p-2 text-slate-900 dark:text-white transition hover:bg-slate-100 dark:hover:bg-blue-950"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            disabled={deletingId === id}
                            title="Delete Product"
                            aria-label="Delete Product"
                            className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-50 dark:hover:bg-red-950"
                          >
                            {deletingId === id ? (
                              <RefreshCw size={17} className="animate-spin" />
                            ) : (
                              <Trash2 size={17} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingProduct
                    ? 'Update product and inventory details.'
                    : 'Enter product and inventory details.'}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                aria-label="Close form"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Product Name <span className="text-red-500">*</span>
                  </label>

                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      updateField('name', event.target.value)
                    }
                    placeholder="e.g. Wireless Mouse"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    SKU
                  </label>

                  <input
                    value={form.sku}
                    onChange={(event) =>
                      updateField('sku', event.target.value)
                    }
                    placeholder="e.g. ACC-001"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Category
                  </label>

                  <input
                    value={form.category}
                    onChange={(event) =>
                      updateField('category', event.target.value)
                    }
                    placeholder="e.g. Accessories"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Selling Price (₹) <span className="text-red-500">*</span>
                  </label>

                  <input
                    required
                    min="0"
                    step="0.01"
                    type="number"
                    value={form.price}
                    onChange={(event) =>
                      updateField('price', event.target.value)
                    }
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Cost Price (₹)
                  </label>

                  <input
                    min="0"
                    step="0.01"
                    type="number"
                    value={form.cost_price}
                    onChange={(event) =>
                      updateField('cost_price', event.target.value)
                    }
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Stock
                  </label>

                  <input
                    min="0"
                    step="1"
                    type="number"
                    value={form.stock}
                    onChange={(event) =>
                      updateField('stock', event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Description
                </label>

                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    updateField('description', event.target.value)
                  }
                  placeholder="Optional product details"
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end dark:border-slate-800">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-black dark:bg-white dark:text-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-slate-200 disabled:cursor-wait disabled:opacity-60"
                >
                  {saving ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : editingProduct ? (
                    <Pencil size={16} />
                  ) : (
                    <Plus size={16} />
                  )}

                  {saving
                    ? 'Saving...'
                    : editingProduct
                      ? 'Update Product'
                      : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
