import { useEffect, useState } from 'react'
import {
  Settings as SettingsIcon,
  Save,
  CheckCircle,
  Building2,
  Receipt,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react'
import { apiRequest } from '../api'

export default function Settings() {
  const [form, setForm] = useState({
    business_name: 'WebTern Billing',
    phone: '',
    email: '',
    address: '',
    gstin: '',
    tax_percent: '18',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchSettings() {
      try {
        const data = await apiRequest<any>('/settings/')
        if (data) {
          setForm({
            business_name: data.business_name ?? 'WebTern Billing',
            phone: data.phone ?? '',
            email: data.email ?? '',
            address: data.address ?? '',
            gstin: data.gstin ?? '',
            tax_percent: String(data.tax_percent ?? '18'),
          })
        }
      } catch {
        // Fallback to default
      } finally {
        setLoading(false)
      }
    }
    fetchSettings()
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    try {
      await apiRequest('/settings/', {
        method: 'PUT',
        body: JSON.stringify({
          business_name: form.business_name.trim(),
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          address: form.address.trim() || null,
          gstin: form.gstin.trim() || null,
          tax_percent: Number(form.tax_percent) || 0,
        }),
      })
      setMessage('Business settings updated successfully!')
      window.dispatchEvent(
        new CustomEvent('business-settings-updated', {
          detail: { business_name: form.business_name.trim() },
        })
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <SettingsIcon size={24} className="text-slate-900 dark:text-white" /> Business Settings
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Configure your store profile, tax information, and receipt details
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="space-y-4 p-6 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 rounded-xl bg-slate-100 dark:bg-white/5" />
            ))}
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                <Building2 size={13} /> Business Name
              </label>
              <input
                type="text"
                required
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                  <Phone size={13} /> Contact Phone
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                  <Mail size={13} /> Email Address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="contact@store.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                <MapPin size={13} /> Store Address
              </label>
              <textarea
                rows={2}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Shop 12, Market Complex, Main Road..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                  <Receipt size={13} /> GSTIN / Tax ID
                </label>
                <input
                  type="text"
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                  placeholder="22AAAAA0000A1Z5"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1 block">
                  Default Tax Percentage (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={form.tax_percent}
                  onChange={(e) => setForm({ ...form, tax_percent: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 p-3 text-xs text-red-600 dark:bg-red-950/40">
                {error}
              </div>
            )}

            {message && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40">
                <CheckCircle size={15} /> {message}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-black dark:bg-white dark:text-black px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-50"
              >
                <Save size={16} />
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
