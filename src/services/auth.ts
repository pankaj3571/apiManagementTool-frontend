import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { AuthUser } from '../types/auth'

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

const ACCESS_TOKEN_KEY = 'accessToken'
const REFRESH_TOKEN_KEY = 'refreshToken'
const AUTH_USER_KEY = 'authUser'
const LEGACY_TOKEN_KEY = 'token'

export type AuthTokens = {
  accessToken: string
  refreshToken: string
}

export type AuthSessionPayload = {
  user: AuthUser
  accessToken: string
  refreshToken: string
}

export type LoginResponse = {
  status: number
  message: string
  data: AuthSessionPayload
}

export function applyAuthSession(data: AuthSessionPayload): void {
  setAuthSession(data.user, {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
  })
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function getAuthUser(): AuthUser | null {
  const raw = localStorage.getItem(AUTH_USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function setAuthSession(user: AuthUser, tokens: AuthTokens): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken)
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
  localStorage.removeItem(LEGACY_TOKEN_KEY)
}

export function setTokens(tokens: AuthTokens): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken)
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
  localStorage.removeItem(LEGACY_TOKEN_KEY)
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(AUTH_USER_KEY)
  localStorage.removeItem(LEGACY_TOKEN_KEY)
}

export function isAuthenticated(): boolean {
  return Boolean(getAccessToken() || getRefreshToken())
}

export function logout(): void {
  clearTokens()
  window.location.href = '/login'
}

let refreshPromise: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    clearTokens()
    return null
  }

  if (!refreshPromise) {
    refreshPromise = axios
      .post<{ data: AuthSessionPayload }>(`${API_BASE}/refresh`, { refreshToken })
      .then((response) => {
        const data = response.data?.data
        if (data?.accessToken && data?.refreshToken && data?.user) {
          applyAuthSession(data)
          return data.accessToken
        }
        clearTokens()
        return null
      })
      .catch(() => {
        clearTokens()
        return null
      })
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

export const authApi = axios.create({
  baseURL: API_BASE,
})

authApi.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers['auth-token'] = `Bearer ${token}`
  }
  return config
})

authApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined
    const isRefreshCall = original?.url?.includes('/refresh')

    if (error.response?.status === 401 && original && !original._retry && !isRefreshCall) {
      original._retry = true
      const newAccessToken = await refreshAccessToken()
      if (newAccessToken) {
        original.headers['auth-token'] = `Bearer ${newAccessToken}`
        return authApi(original)
      }
      clearTokens()
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)
