import AsyncStorage from '@react-native-async-storage/async-storage'

type History = { enabled: boolean; ids: number[] }
let queue: Promise<unknown> = Promise.resolve()

function access(userId: number, change?: (state: History) => History) {
  const key = 'unihouse.recent.' + userId
  const result = queue.then(async () => {
    const stored = await AsyncStorage.getItem(key)
    let state: History = { enabled: true, ids: [] }
    if (stored) {
      try {
        const data = JSON.parse(stored)
        if (typeof data.enabled === 'boolean' && Array.isArray(data.ids)) {
          state = { enabled: data.enabled, ids: data.enabled ? data.ids.filter(Number.isSafeInteger).slice(0, 20) : [] }
        }
      } catch { state = { enabled: false, ids: [] } }
    }
    if (change) {
      state = change(state)
      await AsyncStorage.setItem(key, JSON.stringify(state))
    }
    return state
  })
  queue = result.catch(() => undefined)
  return result
}

export const historyFor = (userId: number) => access(userId)
export const removeRecent = (userId:number,id:number) => access(userId,s=>({...s,ids:s.ids.filter(n=>n!==id)}))
export const clearHistory = (userId: number) => access(userId, s => ({ ...s, ids: [] }))
export const setHistoryEnabled = (userId: number, enabled: boolean) =>
  access(userId, s => ({ enabled, ids: enabled ? s.ids : [] }))
export const recordView = (userId: number, id: number) =>
  access(userId, s => s.enabled ? { ...s, ids: [id, ...s.ids.filter(n => n !== id)].slice(0, 20) } : s)

export function forgetHistory(userId: number) {
  const result = queue.then(() => Promise.all([AsyncStorage.removeItem('unihouse.recent.'+userId),AsyncStorage.removeItem('unihouse.match.'+userId)]))
  queue = result.catch(() => undefined)
  return result
}
