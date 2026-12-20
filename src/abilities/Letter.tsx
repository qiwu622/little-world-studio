import { useContext, useLayoutEffect, useState } from 'react'
import type { EditorProps } from '../domain/model'
import { templates } from '../domain/catalog'
import { Field, IssueContext } from '../ui/Field'
import { Icon, moodIcons as marks } from '../ui/graphics'
import { Dialog } from '../ui/Dialog'

export function LetterEditor({ value, update }: EditorProps<'letter'>) {
  const [index, select] = useState(0)
  const [removing, setRemoving] = useState<'mood' | 'reply' | null>(null)
  const issue = useContext(IssueContext)
  useLayoutEffect(() => {
    if (issue?.field.startsWith('config.moods.')) select(Number(issue.field.split('.')[2]))
  }, [issue])
  const { moods } = value
  const item = moods[index]
  const original = templates.letter.config
  // 删除或重排会改变下标。只在名称或正文能唯一对应原模板时提供恢复入口。
  const matches = original.moods.filter((m) => m.label === item.label || m.reply === item.reply)
  const initial = matches.length === 1 ? matches[0] : undefined
  function edit(patch: Partial<typeof item>) {
    update({ ...value, moods: moods.map((m, i) => (i === index ? { ...m, ...patch } : m)) })
  }
  function add() {
    const label = ['安心', '想念', '好奇', '惊喜', '放松'].find(
      (l) => !moods.some((x) => x.label.trim() === l),
    )!
    select(moods.length)
    update({ ...value, moods: [...moods, { label, reply: '不着急，把这一刻留给自己。' }] })
  }
  return (
    <div className="composer">
      <div className="switches moodList" role="group" aria-label="选择要编辑的心情">
        {moods.map((m, i) => (
          <button key={i} aria-pressed={index === i} onClick={() => select(i)}>
            <Icon name={marks[i]} size={16} />
            {m.label.trim() || '未命名'}
          </button>
        ))}
        {moods.length < 5 && (
          <button className="add" onClick={add}>
            ＋ 心情
          </button>
        )}
      </div>
      <section className="stationery" key={index}>
        <div className="letterName">
          <Field
            id={`config.moods.${index}.label`}
            label="心情名称"
            value={item.label}
            original={initial?.label}
            limit={5}
            onChange={(label) => edit({ label })}
          />
          <button
            className="plain"
            disabled={moods.length <= 2}
            title="至少保留两种心情"
            onClick={() => setRemoving('mood')}
          >
            <Icon name="trash" size={15} />
            移除心情
          </button>
        </div>
        <Field
          area
          id={`config.moods.${index}.reply`}
          label={item.alternate === undefined ? '回信正文' : '第一封回信'}
          value={item.reply}
          original={initial?.reply}
          limit={100}
          onChange={(reply) => edit({ reply })}
        />
        {item.alternate !== undefined && (
          <Field
            area
            id={`config.moods.${index}.alternate`}
            label="第二封回信"
            value={item.alternate}
            limit={100}
            onChange={(alternate) => edit({ alternate })}
          />
        )}
        <div className="line mailFoot">
          <button
            className="plain"
            onClick={() =>
              item.alternate === undefined
                ? edit({ alternate: '再来一封，愿你今晚睡个好觉。' })
                : setRemoving('reply')
            }
          >
            {item.alternate === undefined ? '＋ 添加轮换回信' : '移除第二封'}
          </button>
          <Field
            id="config.signature"
            label="署名"
            original={original.signature}
            value={value.signature}
            limit={10}
            onChange={(signature) => update({ ...value, signature })}
          />
        </div>
        {item.alternate !== undefined && (
          <small>每次收取这份心情的回信时，两封信会轮流出现。</small>
        )}
      </section>
      {removing && (
        <Dialog
          title={removing === 'mood' ? '移除这份心情和回信？' : '移除第二封回信？'}
          close={() => setRemoving(null)}
          label="确认移除"
          confirm={() => {
            if (removing === 'mood') {
              select(Math.min(index, moods.length - 2))
              update({ ...value, moods: moods.filter((_, i) => i !== index) })
            } else edit({ alternate: undefined })
            setRemoving(null)
          }}
        >
          <p>
            将从当前草稿移除「{item.label}」的{removing === 'mood' ? '所有内容' : '轮换回信'}
            。已发布版本仍会保留。
          </p>
        </Dialog>
      )}
    </div>
  )
}
