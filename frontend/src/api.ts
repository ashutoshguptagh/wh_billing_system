import { supabase } from './lib/supabase'

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const CACHE_TTL_MS = 30_000 // 30 seconds in-memory cache for GET requests

interface CacheEntry {
  data: unknown
  timestamp: number
}

const responseCache = new Map<string, CacheEntry>()
const inFlightRequests = new Map<string, Promise<unknown>>()

export function clearApiCache(prefix?: string) {
  if (!prefix) {
    responseCache.clear()
    return
  }
  for (const key of responseCache.keys()) {
    if (key.startsWith(prefix)) {
      responseCache.delete(key)
    }
  }
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase()
  const isGet = method === 'GET'

  // Return cached response for fresh GET requests
  if (isGet) {
    const cached = responseCache.get(endpoint)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.data as T
    }

    // Deduplicate concurrent identical GET requests
    const pending = inFlightRequests.get(endpoint)
    if (pending) {
      return pending as Promise<T>
    }
  } else {
    // Invalidate matching resource cache on any mutation (POST, PUT, PATCH, DELETE)
    const resourcePrefix = '/' + endpoint.split('/').filter(Boolean)[0]
    clearApiCache(resourcePrefix)
  }

  const executeRequest = async (): Promise<T> => {
    const authHeaders: Record<string, string> = {}

    // Get Supabase access token
    try {
      const { data } = await supabase.auth.getSession()

      if (data?.session?.access_token) {
        authHeaders['Authorization'] =
          `Bearer ${data.session.access_token}`
      }
    } catch {
      // Continue without auth header if session lookup fails
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
        ...options.headers,
      },
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => null)
      const message =
        errorData?.detail ??
        `Request failed with status ${response.status}`

      throw new Error(
        typeof message === 'string'
          ? message
          : JSON.stringify(message),
      )
    }

    if (response.status === 204) {
      return undefined as T
    }

    const data = await response.json()

    if (isGet) {
      responseCache.set(endpoint, { data, timestamp: Date.now() })
    }

    return data as T
  }

  if (isGet) {
    const promise = executeRequest().finally(() => {
      inFlightRequests.delete(endpoint)
    })
    inFlightRequests.set(endpoint, promise)
    return promise
  }

  return executeRequest()
}
