import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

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
})

api.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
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
  return err?.response?.data?.error || err?.message || fallback
}

export default api
