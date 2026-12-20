import { z } from 'zod'
import { draftWorkSchema, workSchema, type Work, type Config, type Kind } from '../domain/model'
import { defaultFor, kinds } from '../domain/catalog'
import { publication, readConfig } from '../domain/validation'

export const draftKey = 'little-world:session:v1'
export type Draft = { work: Work; raw: string | null; runnable: Config }
export type Snapshot = { version: 1; draft: Draft; step: number; baseline: string | null }
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export type Workspace = { version: 2; active: Kind; drafts: Snapshot[] }
type Recovery = {
  active?: Kind
  parked?: Snapshot[]
  snapshot?: Snapshot
  token: string | null
  warning?: string
}

const schema = z.strictObject({
  version: z.literal(1),
  step: z.number().int().min(0).max(2),
  baseline: z.string().nullable(),
  draft: z.strictObject({
    work: draftWorkSchema,
    raw: z.string().nullable(),
    runnable: workSchema.shape.config,
  }),
})
function checkSnapshot(data: Snapshot): Snapshot {
  const { work, raw, runnable } = data.draft
  const kind = work.config.kind
  const base = defaultFor(kind)
  if (kind !== runnable.kind) throw Error()
  // 残缺配置允许保留。可运行部分必须能独立通过正式校验。
  const current = workSchema.shape.config.safeParse(work.config)
  if (current.success && JSON.stringify(current.data) !== JSON.stringify(runnable)) throw Error()
  if (raw !== null) {
    const parsed = readConfig(raw, base)
    if (parsed.ok && JSON.stringify(parsed.value) !== JSON.stringify(work.config)) throw Error()
  }
  if (data.step === 2 && !publication(work, kind, raw, base).ok) throw Error()
  return data
}

const workspaceSchema = z.strictObject({
  version: z.literal(2),
  active: z.enum(kinds),
  drafts: z.array(schema).min(1).max(kinds.length),
})

function unpack(token: string): Recovery {
  const value: unknown = JSON.parse(token)
  const legacy = schema.safeParse(value)
  if (legacy.success) {
    const snapshot = checkSnapshot(legacy.data)
    return { token, active: snapshot.draft.work.config.kind, snapshot }
  }
  const { active, drafts } = workspaceSchema.parse(value)
  const checked = drafts.map(checkSnapshot)
  const ids = checked.map((s) => s.draft.work.config.kind)
  if (new Set(ids).size !== ids.length) throw Error('模板重复')
  return {
    token,
    active,
    snapshot: checked.find((s) => s.draft.work.config.kind === active),
    parked: checked.filter((s) => s.draft.work.config.kind !== active),
  }
}

export function loadDraft(store?: Store): Recovery {
  try {
    const token = (store ?? window.sessionStorage).getItem(draftKey)
    return token === null ? { token } : unpack(token)
  } catch {
    return { token: null, warning: '暂存不可用或记录损坏，已保留原记录。请在离开前发布。' }
  }
}

export function writeDraft(
  snapshot: Snapshot | Workspace | null,
  previous: string | null,
  store?: Store,
) {
  const target = store ?? window.sessionStorage
  const token = snapshot ? JSON.stringify(snapshot) : null
  if (target.getItem(draftKey) !== previous) throw Error('暂存已变化')
  if (token === previous) return token
  if (token !== null) unpack(token)
  if (token === null) target.removeItem(draftKey)
  else target.setItem(draftKey, token)
  if (target.getItem(draftKey) !== token) throw Error('暂存失败')
  return token
}
