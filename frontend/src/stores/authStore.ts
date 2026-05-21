import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@/types'
import api from '@/lib/axios'

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean

  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User) => void
  checkAndRefreshToken: () => Promise<boolean>
}

/** Decode JWT payload without verifying signature */
function decodeJwtPayload(token: string): { exp?: number } | null {
  try {
    const payload = token.split('.')[1]
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return null
  }
}

function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token)
  if (!payload?.exp) return true
  // Expire si moins de 60 secondes restantes
  return payload.exp * 1000 < Date.now() + 60_000
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      login: async (username, password) => {
        const { data } = await api.post('/auth/login/', { username, password })
        localStorage.setItem('access_token', data.access)
        localStorage.setItem('refresh_token', data.refresh)
        set({
          user: data.user,
          accessToken: data.access,
          refreshToken: data.refresh,
          isAuthenticated: true,
        })
      },

      logout: async () => {
        const refresh = get().refreshToken
        if (refresh) {
          try {
            await api.post('/auth/logout/', { refresh })
          } catch { /* ignore */ }
        }
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false })
      },

      setUser: (user) => set({ user }),

      /**
       * Vérifie si le token est valide, tente un refresh si expiré.
       * Retourne true si authentifié, false sinon.
       */
      checkAndRefreshToken: async () => {
        const { accessToken, refreshToken } = get()

        if (!accessToken || !refreshToken) {
          set({ isAuthenticated: false })
          return false
        }

        // Token encore valide
        if (!isTokenExpired(accessToken)) return true

        // Tenter refresh
        try {
          const { data } = await api.post('/auth/token/refresh/', { refresh: refreshToken })
          localStorage.setItem('access_token', data.access)
          set({ accessToken: data.access, isAuthenticated: true })
          return true
        } catch {
          // Refresh échoué → déconnexion
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false })
          return false
        }
      },
    }),
    {
      name: 'uist-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
