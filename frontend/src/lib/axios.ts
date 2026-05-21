import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || '/api/v1'

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Ensure trailing slash for DRF router compatibility
api.interceptors.request.use((config) => {
  // Add trailing slash if missing and not a search/query URL
  if (config.url && !config.url.includes('?') && !config.url.endsWith('/')) {
    config.url = config.url + '/'
  }
  return config
})

// Injecter le token JWT + Content-Type JSON
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (!(config.data instanceof FormData)) {
    config.headers['Content-Type'] = 'application/json'
  }
  return config
})

// Refresh automatique si 401
let isRefreshing = false
let failedQueue: Array<{ resolve: (v: string) => void; reject: (e: unknown) => void }> = []

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token!)
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config

    // Ne pas retry sur la route login/refresh elle-même
    if (
      error.response?.status === 401 &&
      !original._retry &&
      !original.url?.includes('/auth/login/') &&
      !original.url?.includes('/auth/token/refresh/')
    ) {
      if (isRefreshing) {
        // Mettre en file d'attente
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`
          return api(original)
        })
      }

      original._retry = true
      isRefreshing = true

      const refresh = localStorage.getItem('refresh_token')

      if (refresh) {
        try {
          const { data } = await axios.post(`${API_URL}/auth/token/refresh/`, { refresh })
          const newToken = data.access
          localStorage.setItem('access_token', newToken)
          api.defaults.headers.common.Authorization = `Bearer ${newToken}`
          original.headers.Authorization = `Bearer ${newToken}`
          processQueue(null, newToken)
          return api(original)
        } catch (refreshError) {
          processQueue(refreshError, null)
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          // Nettoyer le store Zustand
          try {
            const stored = localStorage.getItem('uist-auth')
            if (stored) {
              const parsed = JSON.parse(stored)
              parsed.state.isAuthenticated = false
              parsed.state.accessToken = null
              parsed.state.refreshToken = null
              localStorage.setItem('uist-auth', JSON.stringify(parsed))
            }
          } catch { /* ignore */ }
          window.location.href = '/login'
          return Promise.reject(refreshError)
        } finally {
          isRefreshing = false
        }
      } else {
        isRefreshing = false
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

export default api
