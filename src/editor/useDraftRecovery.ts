import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { Kind } from '../domain/model'
import { loadDraft, writeDraft, type Snapshot } from '../storage/drafts'

export function useRecovery() {
  const [loaded] = useState(loadDraft)
  const [restored, setRestored] = useState(loaded.snapshot)
  const [parked, setParked] = useState<Snapshot[]>(() => loaded.parked ?? [])
  const token = useRef(loaded.token)
  const [error, setError] = useState('')
  const finish = useCallback(() => setRestored(undefined), [])
  const persist = useCallback(
    (active: Kind, drafts: Snapshot[]) => {
      if (loaded.warning) return false
      try {
        if (drafts.length || token.current !== null) {
          token.current = writeDraft(
            drafts.length ? { version: 2, active, drafts } : null,
            token.current,
          )
        }
        setError('')
        return true
      } catch {
        setError(
          drafts.length
            ? '草稿暂存失败，刷新可能丢失修改。请先发布。'
            : '旧草稿未能清除，刷新可能重新出现。',
        )
        return false
      }
    },
    [loaded.warning],
  )

  // 切换前一次写入所有草稿。失败时编辑器和原暂存都不切换。
  function switchTo(next: Kind, current: Snapshot | undefined) {
    const all = current ? [...parked, current] : parked
    const resume = all.find((s) => s.draft.work.config.kind === next)
    const rest = all.filter((s) => s.draft.work.config.kind !== next)
    if (all.length && !persist(next, resume ? [...rest, resume] : rest)) return null
    setRestored(resume)
    setParked(rest)
    return { resume }
  }
  return {
    initial: loaded.active ?? 'letter',
    restored,
    parked,
    finish,
    persist,
    switchTo,
    error: loaded.warning || error,
  }
}

export function useDraftBackup(
  recovery: ReturnType<typeof useRecovery>,
  kind: Kind,
  current: Snapshot | undefined,
  publishedToken: string | null,
) {
  const { parked, restored, finish, persist } = recovery
  useLayoutEffect(() => {
    // 内容相同可清除暂存，但不能丢失冲突基准。工作台和输入框都可能撤销回旧稿。
    if (!current && restored?.baseline === publishedToken) finish()
    persist(kind, current ? [...parked, current] : parked)
  }, [kind, current, publishedToken, parked, restored, finish, persist])
}
