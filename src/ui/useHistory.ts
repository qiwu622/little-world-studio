import { useRef, useState } from 'react'

export type Direction = 'undo' | 'redo'
type Stacks<T> = Record<Direction, T[]>
const empty = <T>(): Stacks<T> => ({ undo: [], redo: [] })
export const historyLimit = 30

// 各编辑器独立持有历史。连续录入同一字段只保存首次输入前的快照。
export function useHistory<T>() {
  const [stacks, setStacks] = useState(empty<T>)
  const last = useRef<Element | string | null>(null)

  function separate() {
    last.current = null
  }
  function record(before: T, group: Element | string | null = null) {
    if (group && group === last.current) return
    last.current = group
    setStacks(({ undo }) => ({ undo: [...undo, before].slice(-historyLimit), redo: [] }))
  }
  function travel(direction: Direction, capture: (target: T) => T) {
    const source = stacks[direction]
    const target = source.at(-1)
    if (target === undefined) return
    separate()
    const remaining = source.slice(0, -1)
    const current = capture(target)
    const { undo, redo } = stacks
    setStacks(
      direction === 'undo'
        ? { undo: remaining, redo: [...redo, current] }
        : { undo: [...undo, current], redo: remaining },
    )
    return target
  }
  function clear() {
    separate()
    setStacks(empty<T>())
  }
  return {
    record,
    travel,
    separate,
    clear,
    canUndo: !!stacks.undo.length,
    canRedo: !!stacks.redo.length,
  }
}
