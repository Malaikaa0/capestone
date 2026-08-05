import { createContext, useContext, useState, useEffect } from 'react'
import type { ReactNode } from 'react'
import { authApi, getToken } from '../lib/api'
import type { User } from '../lib/types'

interface AuthContextType {
  user: User | null
  loading: boolean
  signUp: (email: string, password: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user has a token on mount
    const token = getToken()
    if (token) {
      // Token exists, consider user logged in
      setUser({ id: '', email: '' }) // Placeholder - will be replaced on API call
    }
    setLoading(false)
  }, [])

  const signUp = async (email: string, password: string) => {
    const data = await authApi.signup(email, password)

    if (!data.session?.access_token) {
      throw new Error(data.message || 'Account created. Check your email to verify your account before signing in.')
    }

    setUser(data.user)
  }

  const signIn = async (email: string, password: string) => {
    const data = await authApi.login(email, password)
    setUser(data.user)
  }

  const signOut = () => {
    authApi.logout()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
