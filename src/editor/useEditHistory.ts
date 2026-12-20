import { useState } from 'react'
import type { Draft } from '../storage/drafts'
import { useHistory, type Direction } from '../ui/useHistory'

type Entry = { draft: Draft; step: number }

// 保存编辑发生时的步骤。离开表单后再撤销、重做，仍会回到原字段所在步骤。
export function useEditHistory() {
  const history = useHistory<Entry>()
  const [revision, setRevision] = useState(0)
  function record(before: Entry, next: Draft) {
    if (JSON.stringify(before.draft) === JSON.stringify(next)) return
    const active = document.activeElement
    history.record(before, active?.matches('input,textarea') ? active : null)
  }
  function travel(direction: Direction, draft: Draft) {
    const entry = history.travel(direction, ({ step }) => ({ draft, step }))
    if (entry && JSON.stringify(draft.work.config) !== JSON.stringify(entry.draft.work.config))
      setRevision((n) => n + 1)
    return entry
  }
  return { ...history, record, travel, revision }
}
