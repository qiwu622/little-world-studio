import { z } from 'zod'
import { storySchema } from './story'

export const categories = ['能力馆', '游戏屋', '小剧场'] as const
export const icons = ['mail', 'radio', 'port', 'leaf', 'sun', 'moon', 'rain', 'book'] as const
export const palettes = [
  { name: '松林来信', ink: '#2c5446', paper: '#f6f8f3', soft: '#e4ede5', detail: '#b29a60' },
  { name: '海岸日光', ink: '#325880', paper: '#f7f9fb', soft: '#e3ebf4', detail: '#d7a349' },
  { name: '雾港暮色', ink: '#284451', paper: '#f3f6f6', soft: '#dae6e9', detail: '#bc7850' },
  { name: '陶土花园', ink: '#8a4235', paper: '#fcf7f3', soft: '#f3e5dd', detail: '#919b72' },
  { name: '麦田午后', ink: '#704e26', paper: '#fdfaf2', soft: '#f4ebd1', detail: '#909a6b' },
  { name: '山茶手札', ink: '#7c4553', paper: '#fcf8f8', soft: '#f2e7ea', detail: '#ba9764' },
] as const
// 暂存允许未写完的字段，格式、数量上限和目标引用仍须有效。
function makeWorkSchema(draft: boolean) {
  const freeStorySchema = storySchema(draft)
  const required = (label: string, max: number) =>
    z
      .string({ error: label + '必须是文字' })
      .max(max, label + '最多 ' + max + ' 个字符')
      .refine((v) => draft || v.trim().length > 0, '请填写' + label)
  const mood = z.strictObject({
    label: required('心情名称', 5),
    reply: required('回信正文', 100),
    alternate: required('轮换回信', 100).optional(),
  })
  const ending = z.strictObject({ title: required('结局标题', 10), body: required('结局正文', 90) })
  const pair = z.tuple([required('选项文字', 10), required('选项文字', 10)])
  const destination = z.number().int().min(0, '无效结局').max(2, '无效结局')
  const route = z.tuple([destination, destination])
  const configs = {
    letter: z.strictObject({
      kind: z.literal('letter'),
      moods: z.array(mood).min(2, '请至少保留两种心情').max(5, '最多设置五种心情'),
      signature: required('署名', 10),
    }),
    radio: z.strictObject({
      kind: z.literal('radio'),
      bpm: z
        .number()
        .int()
        .min(75, '速度不能低于 75 BPM')
        .max(180, '速度不能超过 180 BPM')
        .optional(),
      reverse: z.boolean().optional(),
      notes: z
        .array(z.number().int().min(1).max(4))
        .min(draft ? 0 : 3, '至少需要 3 拍')
        .max(6, '最多录入 6 拍'),
    }),
    harbor: z.strictObject({
      kind: z.literal('harbor'),
      intro: required('开场白', 70),
      first: pair,
      second: pair,
      routes: z.tuple([route, route]).optional(),
      scenes: z.tuple([required('第二幕叙述', 70), required('第二幕叙述', 70)]).optional(),
      endings: z.tuple([ending, ending, ending]),
    }),
  }
  const presetSchema = z
    .discriminatedUnion('kind', [configs.letter, configs.radio, configs.harbor])
    .superRefine((v, ctx) => {
      if (draft) return
      const check = (items: string[], name: string) => {
        const seen = new Set<string>()
        items.forEach((item, index) => {
          if (seen.has(item.trim()))
            ctx.addIssue({
              code: 'custom',
              message: '名称重复，请换个说法',
              path: name === 'moods' ? [name, index, 'label'] : [name, index],
            })
          seen.add(item.trim())
        })
      }
      if (v.kind === 'letter')
        check(
          v.moods.map((m) => m.label),
          'moods',
        )
      if (v.kind === 'harbor') {
        check(v.first, 'first')
        check(v.second, 'second')
      }
    })
  // 先判别格式，保留具体字段路径。不能把损坏的自由剧情回退为快捷模板。
  const configSchema = z.transform((raw: unknown, ctx) => {
    const schema =
      raw &&
      typeof raw === 'object' &&
      'kind' in raw &&
      raw.kind === 'harbor' &&
      ('mode' in raw || 'nodes' in raw)
        ? freeStorySchema
        : presetSchema
    const parsed = schema.safeParse(raw)
    if (parsed.success) return parsed.data
    for (const issue of parsed.error.issues) ctx.addIssue({ ...issue })
    return z.NEVER
  })
  return z.strictObject({
    title: required('作品名称', 16),
    desc: required('一句话介绍', 50),
    category: z.enum(categories),
    icon: z.enum(icons),
    theme: z
      .number()
      .int()
      .min(-1)
      .max(palettes.length - 1),
    wake: required('唤醒词', 32),
    config: configSchema,
  })
}
export const workSchema = makeWorkSchema(false)
export const draftWorkSchema = makeWorkSchema(true)
export type Work = z.infer<typeof workSchema>
export type Config = Work['config']
export type Kind = Config['kind']
export type ConfigOf<K extends Kind> = Extract<Config, { kind: K }>
export type EditorProps<K extends Kind> = {
  value: ConfigOf<K>
  update: (config: ConfigOf<K>) => void
}
export type PlayerProps<K extends Kind> = { value: ConfigOf<K>; emit: Emit }
export type Emit = (name: string, payload: Record<string, string | number | boolean>) => void
export const pretty = (c: Config) => JSON.stringify(c, null, 2)
export const themeFor = (w: Work) =>
  palettes[w.theme === -1 ? { letter: 0, radio: 1, harbor: 2 }[w.config.kind] : w.theme]
