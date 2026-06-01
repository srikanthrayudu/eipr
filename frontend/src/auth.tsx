import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api } from './api'

type User = {
  id: number
  name: string
  email: string
  role: 'admin' | 'supervisor' | 'worker' | 'inspector'
}

type AuthContextType = {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchMe = async () => {
    const token = localStorage.getItem('safeTradeAccessToken')
    if (!token) {
      setLoading(false)
      return
    }

    try {
      const response = await api.get<User>('/auth/me')
      setUser(response.data)
    } catch {
      localStorage.removeItem('safeTradeAccessToken')
      localStorage.removeItem('safeTradeRefreshToken')
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMe()
  }, [])

  const login = async (email: string, password: string) => {
    const params = new URLSearchParams()
    params.set('username', email)
    params.set('password', password)

    const response = await api.post<{ access_token: string; refresh_token: string }>('/auth/token', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })

    localStorage.setItem('safeTradeAccessToken', response.data.access_token)
    localStorage.setItem('safeTradeRefreshToken', response.data.refresh_token)

    const me = await api.get<User>('/auth/me')
    setUser(me.data)
  }

  const logout = () => {
    localStorage.removeItem('safeTradeAccessToken')
    localStorage.removeItem('safeTradeRefreshToken')
    setUser(null)
  }

  const value = useMemo(() => ({ user, login, logout, loading }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}

