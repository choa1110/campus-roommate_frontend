import {useBoardSignal} from './boardLive'
import { useFocusEffect } from '@react-navigation/native'
import { useCallback, useState } from 'react'
import api from './axios'

export function useList<T>(path: string) {
  const [items, setItems] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [revision,bump]=useState(0)
  useBoardSignal(()=>bump(v=>v+1))
  const retry = () => setAttempt(n => n + 1)

  useFocusEffect(useCallback(() => {
    const controller = new AbortController()
    const { signal } = controller
    if(!revision)setLoading(true)
    setFailed(false)
    api.get<T[]>(path, { signal })
      .then(({ data }) => { if (!signal.aborted) setItems(data) })
      .catch(() => { if (!signal.aborted) setFailed(true) })
      .finally(() => { if (!signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [path, attempt,revision]))

  return { items, loading, failed, retry }
}
