import axios from 'axios'
import { getServerUrl } from '../config/server'

export const api = axios.create({
  baseURL: getServerUrl(),
  timeout: 10000,
})

// Update base URL dynamically from localStorage
api.interceptors.request.use(config => {
  config.baseURL = getServerUrl()
  return config
})

api.interceptors.response.use(
  response => response,
  error => {
    console.error('[API Error]', error.config?.url, error.message)
    return Promise.reject(error)
  }
)
