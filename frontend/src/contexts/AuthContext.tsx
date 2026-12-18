import axios from 'axios'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import {
  api,
  getApiErrorMessage,
  setSessionExpiredHandler,
} from '@/lib/api'
import { AuthContext, type AuthUser } from './auth-context'

interface AuthResponse {
  user: AuthUser
}

interface LoginCredentials {
  email: string
  password: string
  rememberMe: boolean
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [initializationError, setInitializationError] = useState<string | null>(
    null,
  )
  const didInitialize = useRef(false)

  const retryInitialization = useCallback(async () => {
    setIsLoading(true)
    setInitializationError(null)

    try {
      const { data } = await api.post<AuthResponse>('/auth/refresh')
      setUser(data.user)
    } catch (error) {
      setUser(null)
      if (
        axios.isAxiosError(error) &&
        error.response?.status === 401
      ) {
        return
      }

      setInitializationError(
        getApiErrorMessage(
          error,
          'Não foi possível verificar sua sessão. Tente novamente.',
        ),
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null))

    if (!didInitialize.current) {
      didInitialize.current = true
      void retryInitialization()
    }

    return () => setSessionExpiredHandler(null)
  }, [retryInitialization])

  const login = useCallback(async (credentials: LoginCredentials) => {
    const { data } = await api.post<AuthResponse>('/auth/login', credentials)
    setUser(data.user)
    setInitializationError(null)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        error.response?.status === 401
      ) {
        setUser(null)
        return
      }
      throw error
    }

    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        initializationError,
        login,
        logout,
        retryInitialization,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
