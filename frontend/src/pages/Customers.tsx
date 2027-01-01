import { useEffect, useState } from 'react'
import {
  Search,
  UserPlus,
  Users,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  X,
  Pencil,
  Trash2,
  Calendar,
} from 'lucide-react'
import { apiRequest } from '../api'

type Customer = {
  id?: number | string
  customer_id?: number | string
  name?: string
  customer_name?: string
  phone?: string
  phone_number?: string
  email?: string
  address?: string
  dob?: string
  created_at?: string
}

type CustomerForm = {
  name: string
  phone: string
  email: string
  address: string
  dob: string
}

const emptyForm: CustomerForm = {
  name: '',
  phone: '',
  email: '',
  address: '',
  dob: '',
}

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | string | null>(null)
  const [form, setForm] = useState<CustomerForm>(emptyForm)

  async function loadCustomers() {
    setLoading(true)
    setError('')
    try {
      const data = await apiRequest<any>('/customers/')
      setCustomers(
        Array.isArray(data)
          ? data
          : Array.isArray(data.customers)
            ? data.customers
            : [],
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load customers')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  const filteredCustomers = customers.filter((customer) => {
    const query = search.trim().toLowerCase()
    const name = customer.name ?? customer.customer_name ?? ''
    const phone = customer.phone ?? customer.phone_number ?? ''
    return (
      name.toLowerCase().includes(query) ||
      phone.toLowerCase().includes(query) ||
      (customer.email ?? '').toLowerCase().includes(query)
    )
  })

  function updateField(field: keyof CustomerForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        dob: form.dob.trim() || null,
      }

      if (editingId !== null) {
        await apiRequest(`/customers/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        setSuccess('Customer updated successfully.')
      } else {
        await apiRequest('/customers/', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setSuccess('Customer added successfully.')
      }

      setForm(emptyForm)
      setEditingId(null)
      setShowForm(false)
      await loadCustomers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save customer')
    } finally {
      setSaving(false)
    }
  }

  function handleEdit(customer: Customer) {
    const id = customer.id ?? customer.customer_id ?? null
    setEditingId(id)
    setForm({
      name: customer.name ?? customer.customer_name ?? '',
      phone: customer.phone ?? customer.phone_number ?? '',
      email: customer.email ?? '',
      address: customer.address ?? '',
      dob: customer.dob ? String(customer.dob).slice(0, 10) : '',
    })
    setShowForm(true)
    setError('')
    setSuccess('')
  }

  async function handleDelete(customer: Customer) {
    const id = customer.id ?? customer.customer_id
    if (!id) return
    if (!window.confirm(`Delete customer "${customer.name ?? customer.customer_name ?? id}"?`)) {
      return
    }
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/customers/${id}`, { method: 'DELETE' })
      setSuccess('Customer deleted successfully.')
      await loadCustomers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete customer')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Customers
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage customer details for your billing records.
          </p>
          <p className="mt-3 text-sm text-slate-500">
            Total customers:{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {customers.length}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadCustomers}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setShowForm(true)
              setError('')
              setSuccess('')
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-black dark:bg-white dark:text-black px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 dark:hover:bg-slate-200"
          >
            <UserPlus size={17} />
            Add Customer
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">All Customers</p>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                {customers.length}
              </p>
            </div>
            <div className="rounded-xl bg-slate-100 p-3 text-slate-900 dark:text-white dark:bg-blue-950 dark:text-blue-300">
              <Users size={22} />
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">With Email</p>
              <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                {customers.filter((customer) => customer.email).length}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <Mail size={22} />
            </div>
          </div>
        </div>
      </div>

      <div className="relative max-w-lg">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by customer name, phone, or email..."
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-black dark:border-white focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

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

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="space-y-3 p-5 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-100 dark:bg-white/5" />
            ))}
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-12 text-center">
            <Users size={36} className="mx-auto mb-3 text-slate-400" />
            <p className="font-semibold text-slate-900 dark:text-white">
              {search ? 'No matching customers' : 'No customers added yet'}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {search
                ? 'Try another name, phone number, or email.'
                : 'Add your first customer to keep billing details organised.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/60">
                <tr>
                  <th className="px-5 py-4 font-medium">Customer</th>
                  <th className="px-5 py-4 font-medium">Phone</th>
                  <th className="px-5 py-4 font-medium">Email</th>
                  <th className="px-5 py-4 font-medium">DOB</th>
                  <th className="px-5 py-4 font-medium">Address</th>
                  <th className="px-5 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer, index) => (
                  <tr
                    key={customer.id ?? customer.customer_id ?? index}
                    className="border-t border-slate-100 dark:border-slate-800"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-full bg-slate-100 font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          {(customer.name ?? customer.customer_name ?? 'C')
                            .slice(0, 1)
                            .toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {customer.name ?? customer.customer_name ?? 'Unnamed customer'}
                          </p>
                          <p className="text-xs text-slate-500">
                            ID: {customer.id ?? customer.customer_id ?? '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <Phone size={14} />
                        {customer.phone ?? customer.phone_number ?? '—'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                      {customer.email ?? '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar size={13} />
                        {customer.dob ? String(customer.dob).slice(0, 10) : '—'}
                      </span>
                    </td>
                    <td className="min-w-48 px-5 py-4 text-slate-500">
                      <span className="inline-flex items-start gap-2">
                        <MapPin size={14} className="mt-0.5 shrink-0" />
                        {customer.address ?? '—'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(customer)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          title="Edit Customer"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(customer)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-rose-900/40 dark:text-rose-400 dark:hover:bg-rose-950/30"
                          title="Delete Customer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Add New Customer
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the customer's contact details below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Customer Name <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  autoFocus
                  value={form.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Phone Number</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(event) => updateField('phone', event.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Email Address</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(event) => updateField('email', event.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Address</label>
                <textarea
                  rows={3}
                  value={form.address}
                  onChange={(event) => updateField('address', event.target.value)}
                  placeholder="Enter customer address"
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Date of Birth (DOB)</label>
                <input
                  type="date"
                  value={form.dob}
                  onChange={(event) => updateField('dob', event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-black dark:bg-white dark:text-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-slate-200 disabled:cursor-wait disabled:opacity-60"
                >
                  <UserPlus size={16} />
                  {saving ? 'Saving customer...' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
