import { useEffect, useMemo, useState } from 'react'
import { changedFields } from '../domain/review'
import { defaultFor, kinds, templates } from '../domain/catalog'
import { pretty, type Work, type Kind, type Config } from '../domain/model'
import { publication, readConfig, validate, type Issue } from '../domain/validation'
import { keyFor, loadSlot, saveSlot, type Slot } from '../storage/publications'
import type { Direction } from '../ui/useHistory'
import { useEditHistory } from './useEditHistory'
import type { Draft, Snapshot } from '../storage/drafts'
import { useRecovery, useDraftBackup } from './useDraftRecovery'

function loadAll() {
  return Object.fromEntries(kinds.map((k) => [k, loadSlot(k)])) as Record<Kind, Slot>
}
function begin(work: Work): Draft {
  return { work, raw: null, runnable: work.config }
}
type Change = { action: 'switch'; kind: Kind } | { action: 'reset' | 'discard' }
export function useStudio() {
  const [slots, setSlots] = useState(loadAll)
  const recovery = useRecovery()
  const { restored, parked, error: temporaryError } = recovery
  const history = useEditHistory()
  const [dialog, setDialog] = useState<'overwrite' | 'published' | null>(null)
  const [kind, setKind] = useState<Kind>(() => recovery.initial)
  // 其他模板跟随本机更新，当前编辑基准必须保留到发布时比较。
  useEffect(() => {
    function refresh(event: StorageEvent) {
      const changed = kinds.filter(
        (k) => k !== kind && (event.key === null || event.key === keyFor(k)),
      )
      for (const k of changed) {
        const slot = loadSlot(k)
        setSlots((prev) => ({ ...prev, [k]: slot }))
      }
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [kind])
  const [draft, setDraft] = useState(() => restored?.draft ?? begin(slots[recovery.initial].work))
  const { work, raw, runnable } = draft
  const original = templates[kind]
  const baseline = slots[kind]
  const [step, setStep] = useState(restored?.step ?? 0)
  const [issue, setIssue] = useState<Issue | null>(null)
  const [pending, setPending] = useState<Change | null>(null)
  const [status, setStatus] = useState('')
  const [location, setLocation] = useState<Kind | null>(null)
  const [session, setSession] = useState(0)
  const checked = useMemo(
    () =>
      raw === null
        ? validate({ ...original, config: work.config }, kind)
        : readConfig(raw, original),
    [kind, original, raw, work.config],
  )
  const changes = useMemo(() => changedFields(work, baseline.work), [work, baseline.work])
  const dirty = changes.length > 0 || !checked.ok
  const baseToken = restored ? restored.baseline : baseline.token
  const conflict = dirty && baseToken !== baseline.token
  const snapshot = useMemo<Snapshot | undefined>(
    () => (dirty ? { version: 1, step, draft, baseline: baseToken } : undefined),
    [dirty, step, draft, baseToken],
  )
  useDraftBackup(recovery, kind, snapshot, baseline.token)
  useEffect(() => {
    if (!dirty && !parked.length) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, parked.length])
  function edit(next: Draft, remainingIssue: Issue | null = null) {
    history.record({ draft, step }, next)
    setDraft(next)
    setIssue(remainingIssue)
    setStatus('')
  }
  function travel(direction: Direction) {
    const entry = history.travel(direction, draft)
    if (!entry) return
    setDraft(entry.draft)
    setStep(entry.step)
    setStatus('')
    setIssue(null)
  }
  function update(patch: Partial<Omit<Work, 'config'>>) {
    edit({ ...draft, work: { ...work, ...patch } }, issue && issue.field in patch ? null : issue)
  }
  // 表单允许暂存缺项。无效 JSON 只更新原文。两种模式都保留最后可运行的配置。
  function updateConfig(input: Config | string) {
    if (typeof input === 'string') {
      const parsed = readConfig(input, original)
      if (!parsed.ok) return edit({ ...draft, raw: input })
      return edit({ work: { ...work, config: parsed.value }, raw: input, runnable: parsed.value })
    }
    const result = validate({ ...original, config: input }, kind)
    const config = result.ok ? result.value.config : input
    edit({ work: { ...work, config }, raw: null, runnable: result.ok ? config : runnable })
  }
  function showConfigIssue() {
    if (checked.ok) return
    setStep(1)
    setIssue({ ...checked.issue })
  }
  function restoreConfig() {
    if (raw === null || checked.ok) return
    edit(begin({ ...work, config: runnable }))
  }
  function fillPresetConfig() {
    const next = original.config
    edit({
      work: { ...work, config: next },
      raw: raw === null ? null : pretty(next),
      runnable: next,
    })
  }
  function toggleJson() {
    if (raw !== null && !checked.ok) return showConfigIssue()
    setDraft({ ...draft, raw: raw === null ? pretty(work.config) : null })
    setIssue(null)
  }
  function change(target: Change) {
    setPending(null)
    const next = target.action === 'switch' ? target.kind : kind
    let resume: Snapshot | undefined
    if (target.action === 'switch') {
      const result = recovery.switchTo(next, snapshot)
      if (!result) return setStatus('未切换作品。')
      resume = result.resume
    } else recovery.finish()
    history.clear()
    // 离开的模板不再受编辑基准保护，广场和查重都应读取最新发布版。
    const latest = loadAll()
    setSlots(latest)
    setKind(next)
    setDraft(
      resume?.draft ?? begin(target.action === 'reset' ? defaultFor(next) : latest[next].work),
    )
    setStep(resume?.step ?? 0)
    setIssue(null)
    setStatus('')
    setLocation(null)
    setSession((n) => n + 1)
  }
  function requestChange(target: Change) {
    if (target.action === 'switch' && target.kind === kind) return
    if (dirty) setPending(target)
    else change(target)
  }
  function go(target: number) {
    if (target === step) return
    if (target < step) {
      setStep(target)
      setIssue(null)
      return
    }
    const result =
      target === 1
        ? validate({ ...work, config: original.config, wake: original.wake }, kind)
        : publication(work, kind, raw, original)
    if (!result.ok) {
      setStep(['title', 'desc', 'category', 'theme', 'icon'].includes(result.issue.field) ? 0 : 1)
      setIssue({ ...result.issue })
      return
    }
    setIssue(null)
    if (target < 3) {
      setStep(target)
      return
    }
    if (conflict) {
      setDialog('overwrite')
      return
    }
    publish()
  }
  function publish() {
    setDialog(null)
    try {
      const saved = saveSlot(kind, baseline, work, raw)
      setSlots((prev) => ({ ...prev, [kind]: saved }))
      recovery.finish()
      history.clear()
      // 发布后采用写入时的规范字段顺序，避免已保存的配置被误判为脏数据。
      setDraft({ ...begin(saved.work), raw })
      setDialog('published')
      setStatus('')
    } catch (e) {
      setStatus(e instanceof Error ? e.message : '保存失败，草稿仍在。')
    }
  }
  const works = kinds.map((k) => (k === kind ? { ...work, config: runnable } : slots[k].work))
  return {
    step,
    kind,
    work,
    raw,
    original,
    issue,
    dirty,
    go,
    update,
    updateConfig,
    toggleJson,
    history: {
      canUndo: history.canUndo,
      canRedo: history.canRedo,
      revision: history.revision,
      separate: history.separate,
      travel,
    },
    parked,
    slots,
    restoreConfig,
    fillPresetConfig,
    showConfigIssue,
    pending,
    request: (kind: Kind) => requestChange({ action: 'switch', kind }),
    reset: () => requestChange({ action: 'reset' }),
    confirm: () => pending && change(pending),
    cancel: () => setPending(null),
    dialog,
    dismiss: () => setDialog(null),
    recovered: !!restored && dirty,
    conflict,
    confirmOverwrite: publish,
    discard: () => setPending({ action: 'discard' }),
    temporaryError,
    status: [status || baseline.warning, temporaryError].filter(Boolean).join(' '),
    changes,
    baseline: baseline.work,
    hasSaved: !!baseline.token,
    stale: !checked.ok,
    rawError: raw !== null && !checked.ok ? checked.issue.text : '',
    works,
    location,
    setLocation,
    session,
  }
}
export type Studio = ReturnType<typeof useStudio>
