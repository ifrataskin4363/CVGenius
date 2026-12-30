import axios from 'axios'

function normalizeApiBaseUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '')
  if (!trimmed) {
    // Same-origin /api works in both:
    // - Local dev (Vite proxy -> http://127.0.0.1:5000, or `vercel dev`)
    // - Vercel multi-service deployment (vercel.json rewrites /api/(.*) -> backend service)
    return '/api'
  }
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL)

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
  if (status === 405) {
    return 'API endpoint rejected this request (405). Verify your Vercel services rewrite routes /api/(.*) to the backend service (or set VITE_API_BASE_URL if hosted separately).'
  }
  if (status === 404) {
    return 'API endpoint not found (404). Verify the backend service is deployed with the latest commit and mounted at /api.'
  }
  if (status === 503) {
    return 'Backend server is unreachable or starting up (cold start). Please wait a few seconds and try again.'
  }
  if (err?.code === 'ERR_NETWORK') {
    return 'Cannot connect to the CVGenius backend API. Verify the backend service is live and reachable.'
  }
  return err?.message || fallback
}

export default api
