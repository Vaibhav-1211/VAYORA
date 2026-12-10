import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'

interface User {
  _id: string
  name: string
  email: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (token: string, user: User) => void
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)

  // Rehydrate from localStorage on mount and clean up legacy brand keys
  useEffect(() => {
    localStorage.removeItem('sms_token')
    localStorage.removeItem('sms_user')

    const storedToken = localStorage.getItem('vayora_token')
    const storedUser = localStorage.getItem('vayora_user')
    if (storedToken && storedUser) {
      try {
        setToken(storedToken)
        setUser(JSON.parse(storedUser) as User)
      } catch {
        localStorage.removeItem('vayora_token')
        localStorage.removeItem('vayora_user')
      }
    }
  }, [])

  const login = useCallback((newToken: string, newUser: User) => {
    localStorage.setItem('vayora_token', newToken)
    localStorage.setItem('vayora_user', JSON.stringify(newUser))
    setToken(newToken)
    setUser(newUser)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('vayora_token')
    localStorage.removeItem('vayora_user')
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        isAuthenticated: !!token && !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
