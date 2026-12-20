import { workSchema, type Work, type Config, type Kind } from './model'
export interface Issue {
  field: string
  text: string
}
type Result<T> = { ok: true; value: T } | { ok: false; issue: Issue }
const failure = (field: string, text: string): Result<never> => ({
  ok: false,
  issue: { field, text },
})

export function validate(candidate: unknown, kind: Kind): Result<Work> {
  const checked = workSchema.safeParse(candidate)
  if (!checked.success) {
    const problem = checked.error.issues[0]
    const field = problem.path.join('.')
    const cause =
      problem.code === 'unrecognized_keys'
        ? '未知字段 ' + problem.keys.join('、')
        : field.startsWith('config.notes.')
          ? '键位必须是 1 到 4 的整数'
          : problem.message.includes('expected')
            ? '缺少字段或类型、数量不符合模板'
            : problem.message
    return failure(field, cause)
  }
  if (checked.data.config.kind !== kind) return failure('config.kind', '玩法类型和当前模板不一致')
  return { ok: true, value: checked.data }
}

export function readConfig(raw: string, baseline: Work): Result<Config> {
  if (raw.length > 12000) return failure('raw', 'JSON 太长，请控制在 12000 个字符内')
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch (e) {
    const msg = e instanceof Error ? e.message : ''
    const where = msg.match(/line (\d+) column (\d+)/i)
    const offset = Number(msg.match(/position (\d+)/)?.[1] ?? raw.length)
    const lines = raw.slice(0, offset).split('\n')
    const location =
      where || /end of|position/i.test(msg)
        ? `第 ${where?.[1] ?? lines.length} 行第 ${where?.[2] ?? (lines.at(-1)?.length ?? 0) + 1} 列附近`
        : ''
    const hint = /property name/i.test(msg)
      ? '字段名须有双引号，请检查尾逗号'
      : /end of|unterminated/i.test(msg)
        ? '内容未闭合，请补齐引号或括号'
        : '请检查引号、逗号和括号'
    return failure('raw', `JSON ${location}语法错误，${hint}。`)
  }
  const result = validate({ ...baseline, config: value }, baseline.config.kind)
  if (!result.ok)
    return failure(
      'raw',
      `${result.issue.field.replace(/^config\.?/, '') || '配置'} · ${result.issue.text}`,
    )
  return { ok: true, value: result.value.config }
}

export function publication(
  work: Work,
  kind: Kind,
  raw: string | null,
  baseline: Work,
): Result<Work> {
  if (raw !== null) {
    const result = readConfig(raw, baseline)
    if (!result.ok) return result
    return validate({ ...work, config: result.value }, kind)
  }
  return validate(work, kind)
}
