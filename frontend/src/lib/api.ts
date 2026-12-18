import axios, { type InternalAxiosRequestConfig } from 'axios'

type RetryableRequest = InternalAxiosRequestConfig & { _retry?: boolean }

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3333/api/v1',
  withCredentials: true,
})

let refreshPromise: Promise<void> | null = null
let onSessionExpired: (() => void) | null = null

export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler
}

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error)) {
    return Promise.reject(error)
  }

  const request = error.config as RetryableRequest | undefined
  const isLoginOrRefresh =
    request?.url?.includes('/auth/login') ||
    request?.url?.includes('/auth/refresh')

  if (
    error.response?.status !== 401 ||
    !request ||
    request._retry ||
    isLoginOrRefresh
  ) {
    return Promise.reject(error)
  }

  request._retry = true

  try {
    refreshPromise ??= api
      .post('/auth/refresh')
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null
      })
    await refreshPromise
    return api(request)
  } catch (refreshError) {
    if (
      axios.isAxiosError(refreshError) &&
      refreshError.response?.status === 401
    ) {
      onSessionExpired?.()
    }
    return Promise.reject(refreshError)
  }
})

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data
    if (
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof data.error === 'object' &&
      data.error !== null &&
      'message' in data.error &&
      typeof data.error.message === 'string'
    ) {
      return data.error.message
    }

    if (!error.response) {
      return 'Não foi possível conectar à API. Verifique a conexão e tente novamente.'
    }
  }

  return fallback
}

export { api }
