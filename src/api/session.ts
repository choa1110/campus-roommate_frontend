import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

const web = Platform.OS === 'web'
const key = 'unihouse.session'
let current: string | null = null
let pendingWrite = Promise.resolve()
function queueWrite(write: () => Promise<void>) {
  const next = pendingWrite.then(write)
  pendingWrite = next.catch(() => {})
  return next
}

export async function restoreSession() {
  // Discard legacy plaintext credentials on upgrade.
  await AsyncStorage.removeItem('token')
  if (web) window.sessionStorage.removeItem('token')
  current = web ? window.sessionStorage.getItem(key) : await SecureStore.getItemAsync(key)
  return current
}

export async function readToken() { return current }

export async function isSessionSaved() {
  const token = current
  return !web && !!token && await SecureStore.getItemAsync(key) === token && current === token
}

export async function setSessionPersistence(enabled: boolean) {
  const token = current
  if (web || !token) throw new Error('No mobile session')
  await queueWrite(async () => {
    if (current !== token) throw new Error('Session changed')
    if (enabled) await persistToken(token)
    else {
      await SecureStore.deleteItemAsync(key)
      if (await SecureStore.getItemAsync(key) != null) throw new Error('Session removal failed')
    }
  })
}

async function persistToken(token: string) {
  await SecureStore.setItemAsync(key, token, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY })
  if (await SecureStore.getItemAsync(key) !== token) throw new Error('Session storage failed')
}

export async function saveSession(token: string | null, persist = false) {
  return queueWrite(() => writeSession(token, persist))
}

async function writeSession(token: string | null, persist: boolean) {
  current = null
  if (web) {
    if (token) window.sessionStorage.setItem(key, token)
    else window.sessionStorage.removeItem(key)
  } else if (token && persist) {
    await persistToken(token)
  } else {
    await SecureStore.deleteItemAsync(key)
  }
  current = token
}
