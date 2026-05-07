import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Platform } from 'react-native'

// const BACKEND_URL = 'http://localhost:8080'
const BACKEND_URL = 'http://192.168.0.10.nip.io:8080'

const api = axios.create({
  baseURL: BACKEND_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(async (config) => {
  let token = null;

  if (Platform.OS === 'web') {
    token = window.sessionStorage.getItem('token');
    if (!token) {
      token = await AsyncStorage.getItem('token');
    }
  } else {
    token = await AsyncStorage.getItem('token');
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      if(Platform.OS === 'web'){
        window.sessionStorage.removeItem('token');
      }
      await AsyncStorage.removeItem('token')
    }
    return Promise.reject(error)
  }
)

export default api
