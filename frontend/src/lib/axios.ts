import axios from 'axios'

const rawApiUrl = import.meta.env.VITE_API_URL?.trim()

const baseURL = rawApiUrl
  ? rawApiUrl.replace(/\/+$/, '').endsWith('/api')
    ? rawApiUrl.replace(/\/+$/, '')
    : `${rawApiUrl.replace(/\/+$/, '')}/api`
  : import.meta.env.DEV
    ? 'http://localhost:5001/api'
    : '/api'

if (!rawApiUrl && !import.meta.env.DEV) {
  console.error('VITE_API_URL is not configured; falling back to relative /api path.')
}

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vayora_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api
