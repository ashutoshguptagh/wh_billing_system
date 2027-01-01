import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

export type User = {
  id: string
  email: string
  name: string
  role: 'admin' | 'front'
  is_active: boolean
}

type AuthContextType = {
  user: User | null
  loading: boolean
  isConfigured: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string, role: string) => Promise<void>
  signOut: () => Promise<void>
  isAdmin: () => boolean
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  async function syncProfile(token: string, supabaseUser: { id: string; email?: string; user_metadata?: Record<string, unknown> }) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (res.ok) {
        const profile = await res.json()
        if (profile.is_active === false) {
          // Deactivated user: forcibly log them out
          await supabase.auth.signOut().catch(() => { })
          setUser(null)
          return
        }
        setUser({
          id: String(profile.id),
          email: profile.email,
          name: profile.name,
          role: profile.role === 'admin' ? 'admin' : 'front',
          is_active: profile.is_active,
        })
        return
      }
    } catch (err) {
      console.warn('Backend profile fetch failed, using session auth details:', err)
    }

    // Fallback to Supabase token metadata if backend user sync or DB is temporarily unavailable
    const meta = supabaseUser.user_metadata || {}
    setUser({
      id: supabaseUser.id,
      email: supabaseUser.email ?? '',
      name: (meta.name as string) || (supabaseUser.email?.split('@')[0] ?? 'User'),
      role: (meta.role as string) === 'admin' ? 'admin' : 'front',
      is_active: true,
    })
  }

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    // Check initial session
    let mounted = true

    supabase.auth.getSession().then(async ({ data: { session }, error }) => {
      if (error) {
        console.error('Session error:', error)
      }
      if (mounted) {
        if (session?.user && session.access_token) {
          await syncProfile(session.access_token, session.user)
        } else {
          setUser(null)
        }
        setLoading(false)
      }
    }).catch(() => {
      if (mounted) setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!mounted) return
        if (session?.user && session.access_token) {
          await syncProfile(session.access_token, session.user)
        } else {
          setUser(null)
        }
        setLoading(false)
      }
    )

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured. Please check frontend/.env')
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
  }

  const signUp = async (
    email: string,
    password: string,
    name: string,
    role: string,
  ) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured. Please check frontend/.env')
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          role,
        },
      },
    })
    if (error) throw error
  }

  const signOut = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut().catch(() => { })
    }
    setUser(null)
  }

  const isAdmin = () => user?.role === 'admin'

  const value: AuthContextType = {
    user,
    loading,
    isConfigured: isSupabaseConfigured,
    signIn,
    signUp,
    signOut,
    isAdmin,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
