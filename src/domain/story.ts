import { z } from 'zod'

export const nodeLimit = 12
export const choiceLimit = 3
const id = z.number().int().min(1, '编号须为正整数').max(999, '编号最大为 999')
function makeSceneSchema(draft: boolean) {
  const text = (name: string, max: number) =>
    z
      .string()
      .max(max, name + '最多 ' + max + ' 个字')
      .refine((s) => draft || !!s.trim(), '请填写' + name)
  return z.strictObject({
    id,
    title: text('场景名', 10),
    body: text('剧情正文', 90),
    choices: z
      .array(z.strictObject({ label: text('选项文字', 10), to: id }))
      .max(choiceLimit, '每幕最多 3 个选项'),
  })
}
export type Scene = z.infer<ReturnType<typeof makeSceneSchema>>

// 既用于发布前检查，也用于过滤编辑器中会造成环路的去向。
export function reachable(nodes: Scene[], start: number) {
  const seen = new Set<number>()
  const pending = [start]
  while (pending.length) {
    const current = pending.pop()!
    if (seen.has(current)) continue
    seen.add(current)
    const scene = nodes.find((n) => n.id === current)
    if (scene) for (const choice of scene.choices) pending.push(choice.to)
  }
  return seen
}
// 玩家与发布页共用可达结局口径，合流只计一次，未连入主线的段落不计。
export function storyProgress(nodes: Scene[]) {
  const seen = reachable(nodes, nodes[0].id)
  const unused = nodes.filter((n) => !seen.has(n.id))
  const endings = nodes.filter((n) => !n.choices.length)
  return {
    seen,
    unused,
    totalEndings: endings.length,
    reachableEndings: endings.filter((n) => seen.has(n.id)).length,
  }
}
export function storySchema(draft: boolean) {
  return z
    .strictObject({
      kind: z.literal('harbor'),
      mode: z.literal('free'),
      nodes: z
        .array(makeSceneSchema(draft))
        .min(2, '至少需要开场和一个结局')
        .max(nodeLimit, '最多 12 个场景与结局'),
    })
    .superRefine(({ nodes }, ctx) => {
      function issue(index: number, field: (string | number)[], message: string) {
        ctx.addIssue({ code: 'custom', path: ['nodes', index, ...field], message })
      }
      if (nodes.length > nodeLimit) return
      if (!nodes[0]?.choices.length) issue(0, ['choices'], '开场至少需要一个选项')
      const ids = new Set<number>()
      nodes.forEach((n, i) => {
        if (ids.has(n.id)) issue(i, ['id'], '场景编号重复')
        ids.add(n.id)
      })
      nodes.forEach((n, i) => {
        if (n.choices.length > choiceLimit) return
        const labels = new Set<string>()
        n.choices.forEach(({ label, to }, j) => {
          if (!draft && labels.has(label.trim()))
            issue(i, ['choices', j, 'label'], '本幕已有同名选项')
          labels.add(label.trim())
          if (!ids.has(to)) issue(i, ['choices', j, 'to'], '找不到目标场景 ' + to)
          else if (reachable(nodes, to).has(n.id))
            issue(i, ['choices', j, 'to'], '路线形成循环，请更换去向')
        })
      })
    })
}
export const freeStorySchema = storySchema(false)
export type FreeStory = z.infer<typeof freeStorySchema>

export function destinations(nodes: Scene[], from: number) {
  return nodes.filter((n) => !reachable(nodes, n.id).has(from))
}
export function makeNode(nodes: Scene[], next?: number): Scene {
  let id = 1
  while (nodes.some((n) => n.id === id)) id++
  return next === undefined
    ? { id, title: '新结局 ' + id, body: '雾散了，海面上只留下两道波纹。', choices: [] }
    : {
        id,
        title: '新场景 ' + id,
        body: '无线电里传来断续的呼叫。',
        choices: [{ label: '继续', to: next }],
      }
}
// 插入场景保留原目标。新建结局只改当前选项，不改其他引用。
export function insertNode(story: FreeStory, source: number, index: number, ending: boolean) {
  const next = structuredClone(story)
  const edge = next.nodes.find((n) => n.id === source)!.choices[index]
  const added = makeNode(next.nodes, ending ? undefined : edge.to)
  edge.to = added.id
  next.nodes.push(added)
  return { next, selected: added.id }
}
export function removeNode(story: FreeStory, id: number, replacement?: number) {
  if (id === story.nodes[0].id) throw Error('不能删除开场')
  const next = structuredClone(story)
  next.nodes = next.nodes.filter((n) => n.id !== id)
  const incoming = next.nodes.flatMap((n) => n.choices).filter((c) => c.to === id)
  if (!incoming.length) return next
  if (replacement === undefined || !destinations(story.nodes, id).some((n) => n.id === replacement))
    throw Error('需要有效的替代场景')
  for (const choice of incoming) choice.to = replacement
  return next
}
