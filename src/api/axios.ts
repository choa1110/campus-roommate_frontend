import axios from 'axios'
import { readToken } from './session'
export { readToken }

export const BACKEND_URL = (process.env.EXPO_PUBLIC_API_URL || (__DEV__ ? 'http://localhost:8080' : '')).replace(/\/$/, '')
if (!__DEV__ && !BACKEND_URL.startsWith('https://')) throw new Error('Set HTTPS EXPO_PUBLIC_API_URL')



export const WS_URL = BACKEND_URL.replace('http', 'ws') + '/ws-chat'

const api = axios.create({
  timeout: 15000,
  baseURL: BACKEND_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(async (config) => {
  const token = await readToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api
