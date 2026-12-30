import axios from 'axios'

function normalizeApiBaseUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '')
  if (!trimmed) {
    // In local Vite dev mode, proxy handles /api -> http://127.0.0.1:5000
    if (import.meta.env.DEV) return '/api'
    // In production without VITE_API_BASE_URL set, fail clearly instead of hitting Vercel static HTML
    return '/api'
  }
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL)
export const IS_API_CONFIGURED_IN_PROD =
  import.meta.env.DEV || Boolean((import.meta.env.VITE_API_BASE_URL || '').trim())

export function getStoredToken() {
  return localStorage.getItem('cvgenius_token') || sessionStorage.getItem('cvgenius_token')
}

export function clearStoredSession() {
  localStorage.removeItem('cvgenius_token')
  localStorage.removeItem('cvgenius_user')
  sessionStorage.removeItem('cvgenius_token')
  sessionStorage.removeItem('cvgenius_user')
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  // Allow browser to set multipart boundary automatically when uploading FormData
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      clearStoredSession()
      window.dispatchEvent(new Event('cvgenius:unauthorized'))
    }
    return Promise.reject(error)
  }
)

export function getApiError(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.error) return err.response.data.error
  if (err?.response?.status === 405) {
    return 'API endpoint rejected POST (405). On Vercel, deploy the Flask backend separately and set VITE_API_BASE_URL to your backend URL (e.g. https://your-backend.onrender.com/api), then redeploy.'
  }
  if (err?.response?.status === 503) {
    return 'Backend server is unreachable. Please ensure the Flask API is running.'
  }
  return err?.message || fallback
}

export default api
