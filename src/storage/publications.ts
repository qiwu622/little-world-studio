import { defaultFor } from '../domain/catalog'
import { publication, validate } from '../domain/validation'
import type { Kind, Work } from '../domain/model'

type Store = Pick<Storage, 'getItem' | 'setItem'>
export type Slot = { work: Work; token: string | null; warning?: string }
export const keyFor = (kind: Kind) => 'little-world:v1:' + kind

export function loadSlot(kind: Kind, store?: Store): Slot {
  const fallback = defaultFor(kind)
  try {
    const token = (store ?? window.localStorage).getItem(keyFor(kind))
    if (token === null) return { work: fallback, token }
    const data: unknown = JSON.parse(token)
    if (
      data &&
      typeof data === 'object' &&
      'version' in data &&
      data.version === 1 &&
      'work' in data
    ) {
      const result = validate(data.work, kind)
      if (result.ok) return { token, work: result.value }
    }
    throw new Error()
  } catch {
    return {
      work: fallback,
      token: null,
      warning: '本地版本无法读取。已加载示例，原记录不会被覆盖。请检查浏览器存储。',
    }
  }
}
export function saveSlot(
  kind: Kind,
  previous: Slot,
  draft: Work,
  raw: string | null,
  store?: Store,
): Slot {
  const result = publication(draft, kind, raw, defaultFor(kind))
  if (!result.ok) throw new Error(result.issue.text)
  const token = JSON.stringify({ version: 1, work: result.value })
  const key = keyFor(kind)
  try {
    const storage = store ?? window.localStorage
    if (storage.getItem(key) !== previous.token) throw new Conflict()
    storage.setItem(key, token)
    if (storage.getItem(key) !== token) throw new Conflict()
  } catch (e) {
    throw new Error(
      e instanceof Conflict
        ? '本地版本已更改或无法识别。已停止写入，请保留修改并核对其他标签页。'
        : '本地保存失败，草稿仍在。请检查浏览器存储权限和空间后重试。',
    )
  }
  return { token, work: result.value }
}
class Conflict extends Error {}
