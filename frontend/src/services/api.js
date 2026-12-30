import axios from 'axios'

function normalizeApiBaseUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '')
  if (!trimmed) {
    // Local Vite dev proxy handles /api -> http://127.0.0.1:5000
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
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    // Guard against Vercel/static hosts returning index.html (200 OK) for misconfigured /api/* URLs
    const contentType = String(response.headers?.['content-type'] || '').toLowerCase()
    if (
      response.config?.responseType !== 'blob' &&
      contentType.includes('text/html')
    ) {
      return Promise.reject(
        new Error(
          'API returned HTML instead of JSON. Please deploy the Flask backend and set VITE_API_BASE_URL in Vercel Environment Variables (e.g. https://your-backend.onrender.com/api), then redeploy.'
        )
      )
    }
    return response
  },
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
  const status = err?.response?.status
  if (!IS_API_CONFIGURED_IN_PROD && (status === 404 || status === 405 || !status)) {
    return 'Production backend URL is not configured. In Vercel → Project Settings → Environment Variables, set VITE_API_BASE_URL to your deployed Flask backend URL (e.g. https://cvgenius-backend.onrender.com/api), then redeploy.'
  }
  if (status === 405) {
    return 'API endpoint rejected this request (405). Verify VITE_API_BASE_URL points to your live Flask backend (not your Vercel frontend URL) and redeploy.'
  }
  if (status === 404) {
    return 'API endpoint not found (404). Verify your deployed Flask backend is running the latest commit and VITE_API_BASE_URL ends with /api.'
  }
  if (status === 503) {
    return 'Backend server is unreachable or starting up (cold start). Please wait a few seconds and try again.'
  }
  if (err?.code === 'ERR_NETWORK') {
    return 'Cannot connect to the CVGenius backend API. Check that the Flask server is live and CORS_ORIGINS includes this website domain.'
  }
  return err?.message || fallback
}

export default api
