
import { useState } from 'react'
import { UserPlus, ShieldCheck, PlusCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

export default function AdminPage() {
  const { user, isAdmin } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<'front' | 'admin'>('front')

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error'>('success')
  const [loading, setLoading] = useState(false)

  if (!isAdmin()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <ShieldCheck className="mx-auto mb-4 text-red-400" size={56} />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Access Denied
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Only administrators can access this page.
          </p>
        </div>
      </div>
    )
  }

  const handleCreateAccount = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setLoading(true)
    setMessage('')

    try {
      const cleanEmail = email.trim().toLowerCase()
      const cleanName = name.trim()

      if (!cleanName || !cleanEmail || password.length < 6) {
        throw new Error('Please enter valid account details.')
      }

      const { supabase } = await import('../lib/supabase')

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError) throw sessionError

      if (!session?.access_token) {
        throw new Error('Your session has expired. Please login again.')
      }

      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          email: cleanEmail,
          name: cleanName,
          password,
          role,
        }),
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(result.detail || 'Unable to create staff account.')
      }

      setMessage(
        `Account created successfully for ${cleanName} (${role}).`,
      )
      setMessageType('success')

      setEmail('')
      setPassword('')
      setName('')
      setRole('front')

    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : 'Failed to create account.',
      )
      setMessageType('error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6">
      <div className="max-w-3xl mx-auto">

        <header className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <UserPlus size={24} className="text-slate-900 dark:text-white" />
            Admin - Create Staff Account
          </h1>

          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Create accounts for front desk staff or other administrators.
          </p>
        </header>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">

          <form onSubmit={handleCreateAccount} className="space-y-6">

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  placeholder="staff@business.com"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Full Name
                </label>

                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  placeholder="John Smith"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Role
                </label>

                <select
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as 'front' | 'admin')
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="front">Front Staff</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-black dark:border-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                placeholder="Minimum 6 characters"
              />
            </div>

            {message && (
              <div
                role="alert"
                className={`rounded-xl px-4 py-3 text-sm ${messageType === 'success'
                    ? 'bg-green-50 border border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300'
                    : 'bg-red-50 border border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300'
                  }`}
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-black dark:bg-white dark:text-black px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-50 transition"
            >
              <PlusCircle size={18} />
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>

            <p className="text-xs text-slate-500 text-center">
              Logged in as: {user?.email} ({user?.role})
            </p>

          </form>
        </div>
      </div>
    </div>
  )
}
