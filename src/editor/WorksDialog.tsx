import { kinds, templates } from '../domain/catalog'
import type { Kind } from '../domain/model'
import { Dialog } from '../ui/Dialog'
import { Art, Icon } from '../ui/graphics'
import type { Studio } from './useStudio'

type Props = {
  studio: Studio
  close: () => void
  select: (kind: Kind) => void
}

export function WorksDialog({ studio: s, close, select }: Props) {
  return (
    <Dialog title="我的作品" close={close} className="worksDialog">
      <div className="workList">
        {kinds.map((kind) => {
          const current = kind === s.kind
          const parked = s.parked.find((item) => item.draft.work.config.kind === kind)
          const slot = s.slots[kind]
          const work = current ? s.work : (parked?.draft.work ?? slot.work)
          const draft = current ? s.dirty : !!parked
          const step = current ? s.step : (parked?.step ?? 0)
          const state = draft
            ? current && s.temporaryError
              ? '未暂存'
              : `草稿 · 第 ${step + 1} 步`
            : slot.warning
              ? '本机读取失败'
              : slot.token
                ? '已发布'
                : '初始模板'
          return (
            <button
              key={kind}
              aria-current={current ? 'true' : undefined}
              onClick={() => select(kind)}
            >
              <Art kind={kind} />
              <span className="workInfo">
                <strong>{work.title.trim() || '未命名作品'}</strong>
                <small>
                  {work.title !== templates[kind].title && <span>{templates[kind].title}</span>}
                  <span>{state}</span>
                  {draft && slot.token && <span>已有发布版</span>}
                </small>
              </span>
              {current ? (
                <span className="currentWork">编辑中</span>
              ) : (
                <Icon name="right" size={18} />
              )}
            </button>
          )
        })}
      </div>
      <p>每个模板保留一份草稿。草稿仅在本标签页暂存，关闭前请发布到本机。</p>
      {s.dirty && (
        <button
          className="discardCurrent"
          onClick={() => {
            close()
            s.discard()
          }}
        >
          放弃当前草稿
        </button>
      )}
    </Dialog>
  )
}

export function ChangeDialog({ s, confirm }: { s: Studio; confirm: () => void }) {
  const change = s.pending
  if (!change) return null
  const [title, label] =
    change.action === 'switch'
      ? [`切换到「${templates[change.kind].title}」？`, '切换模板']
      : change.action === 'reset'
        ? ['恢复模板内容？', '恢复模板']
        : ['放弃这份草稿？', '放弃草稿']
  return (
    <Dialog title={title} close={s.cancel} label={label} confirm={confirm}>
      {change.action !== 'switch' ? (
        <p>继续会放弃当前草稿的修改。已发布的作品和其他草稿不受影响。</p>
      ) : (
        <p>
          「{s.work.title.trim() || '未命名作品'}
          」会保留在本标签页。随时可以从「我的作品」继续编辑。
        </p>
      )}
    </Dialog>
  )
}
