import { createContext } from 'react'

export interface AuthUser {
  id: string
  name: string
  email: string
}

interface LoginCredentials {
  email: string
  password: string
  rememberMe: boolean
}

export interface AuthContextValue {
  user: AuthUser | null
  isLoading: boolean
  initializationError: string | null
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => Promise<void>
  retryInitialization: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
