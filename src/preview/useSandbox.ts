import { useState, useEffect } from 'react'
import type { Kind } from '../domain/model'
import { useEvents } from './Events'

type Network = '正常' | '弱网' | '报错' | '重试中'

// 入口卡片和发布前试玩走同一条路径，只有切换作品时才记录打开事件。
export function useSandbox(location: Kind | null, open: (id: Kind | null) => void) {
  const { logs, emit, clear } = useEvents()
  const [network, setNetwork] = useState<Network>('正常')
  useEffect(() => {
    if (network !== '重试中') return
    const id = setTimeout(() => {
      setNetwork('正常')
      emit('retryComplete', { ok: true })
    }, 600)
    return () => clearTimeout(id)
  }, [network, emit])
  function enter(id: Kind | null) {
    if (location === id) return
    open(id)
    emit(id ? 'openAbility' : 'backToLibrary', { id: id ?? 'library' })
  }
  function play(id: Kind) {
    setNetwork('正常')
    enter(id)
  }
  return { network, setNetwork, logs, emit, clear, enter, play }
}

export type Sandbox = ReturnType<typeof useSandbox>
