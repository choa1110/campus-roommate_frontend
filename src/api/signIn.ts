import * as Crypto from 'expo-crypto'
import * as WebBrowser from 'expo-web-browser'
import { Platform } from 'react-native'
import api, { BACKEND_URL } from './axios'

const beta = Platform.OS === 'android' && require('../../app.json').expo.scheme === 'unihouse-beta'
const callback = beta ? 'unihouse-beta://oauth2/callback' : 'unihouse://oauth2/callback'
const pendingKey = 'unihouse.pending'

async function exchange(code: string | null, verifier: string | null): Promise<string> {
  if (!code || !verifier || !/^[a-f0-9]{64}$/.test(code)) throw new Error('Invalid login')
  const { data } = await api.post('/login/exchange', { code, verifier })
  if (typeof data.token !== 'string' || !data.token) throw new Error('Invalid session')
  return data.token
}

export async function startLogin() {
  const bytes = await Crypto.getRandomBytesAsync(32)
  const verifier = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
  const challenge = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier)
  const url = BACKEND_URL + '/oauth2/authorization/google?challenge=' + challenge
  if (Platform.OS === 'web') {
    window.sessionStorage.setItem(pendingKey, verifier)
    window.location.assign(url)
    return null
  }
  const result = await WebBrowser.openAuthSessionAsync(url + (beta ? '&platform=beta' : '&platform=native'), callback)
  if (result.type !== 'success') return null
  if (result.url.split('?')[0] !== callback) throw new Error('Unexpected callback')
  return exchange(new URL(result.url).searchParams.get('code'), verifier)
}

export async function resumeWebLogin() {
  if (Platform.OS !== 'web') return null
  const url = new URL(window.location.href)
  const verifier = window.sessionStorage.getItem(pendingKey)
  const code = url.searchParams.get('code')
  const failed = url.searchParams.has('error')
  if (!code && !failed && !url.searchParams.has('token')) return null
  for (const key of ['code', 'error', 'token']) url.searchParams.delete(key)
  window.history.replaceState({}, document.title, url.toString())
  window.sessionStorage.removeItem(pendingKey)
  if (!verifier) return null
  return exchange(code, verifier)
}
