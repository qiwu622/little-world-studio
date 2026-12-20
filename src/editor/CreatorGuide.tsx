import { labels } from '../abilities'
import { templates } from '../domain/catalog'
import type { Kind } from '../domain/model'
import { Dialog } from '../ui/Dialog'
import { Art, Icon } from '../ui/graphics'

const tips: Record<Kind, string> = {
  letter: '为每种心情写一封回信，玩家选中心情就能读到。',
  radio: '按琴键录一段旋律，让玩家听完后跟着弹。',
  harbor: '给场景添加选项，再指定每个选项通向哪里。',
}
type Props = {
  kind: Kind
  title: string
  step: number
  action: string
  close: () => void
  proceed: () => void
  stale: boolean
}
export function CreatorGuide({ kind, title, step, action, close, proceed, stale }: Props) {
  const steps = [
    ['选择模板与外观', '修改名称、图标和配色，在手机上查看效果。'],
    [labels[kind].step, tips[kind]],
    ['检查并发布', '点手机卡片或输入完整唤醒词试玩，确认后发布到本机。'],
  ]
  return (
    <Dialog title="创作指南" close={close} className="creatorGuide">
      <div className="guideWork">
        <Art kind={kind} />
        <div>
          <small>
            {title.trim() === templates[kind].title ? '当前作品' : templates[kind].title + '模板'}
          </small>
          <strong>{title.trim() || '未命名作品'}</strong>
        </div>
      </div>
      <ol>
        {steps.map(([name, detail], i) => (
          <li key={name} aria-current={i === step ? 'step' : undefined}>
            <span>{i + 1}</span>
            <div>
              <strong>{name}</strong>
              <p>{detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <small>刷新本标签页可恢复暂存草稿。每个模板在当前浏览器保留一份发布版本。</small>
      <button className="primary" onClick={proceed}>
        <Icon name={stale ? 'edit' : 'play'} size={16} />
        {stale ? '查看配置问题' : action}
      </button>
    </Dialog>
  )
}
