import { themeFor } from '../domain/model'
import { playSummary, wakeMatches } from '../domain/review'
import { templates } from '../domain/catalog'
import { Art, Icon, themeStyle } from '../ui/graphics'
import type { Studio } from './useStudio'

export type TrialProps = { play: () => void; normal: boolean }
export type Jump = 'wake' | 'title'

export function trialLabel(normal: boolean, current: boolean) {
  return !normal ? '恢复正常并试玩' : current ? '继续试玩' : '试玩当前作品'
}

export function Review({
  s,
  play,
  normal,
  jump,
}: { s: Studio; jump: (field: Jump) => void } & TrialProps) {
  const { work, kind, location, baseline, hasSaved } = s
  const theme = themeFor(work)
  const changed = s.changes
  const { detail, unused } = playSummary(work.config)
  const duplicates = wakeMatches(s.works, work.wake).filter((w) => w.config.kind !== kind)
  const other =
    location && location !== kind ? s.works.find((w) => w.config.kind === location) : null
  const saved = hasSaved && !changed.length
  const playing = normal && location === kind
  return (
    <div className="review" style={themeStyle(theme)}>
      <div className="cover">
        <Art kind={kind} />
        <div>
          <div className="coverMeta">
            <span>
              <Icon name={work.icon} size={16} />
              {work.category}
            </span>
            <span>
              <i />
              {theme.name}
            </span>
            <button className="plain" onClick={() => jump('title')} aria-label="修改基本信息">
              <Icon name="edit" size={15} />
              <span>修改资料</span>
            </button>
          </div>
          <h2>{work.title}</h2>
          <p>{work.desc}</p>
        </div>
      </div>
      <div className="trial">
        <div>
          <strong>{templates[kind].title}</strong>
          <small>{detail}</small>
        </div>
        {playing && (
          <span className="nowPlaying">
            <Icon name="phone" size={16} />
            正在试玩
          </span>
        )}
        <button className={playing ? 'resumeTrial' : undefined} onClick={play}>
          <Icon name="play" size={16} />
          {trialLabel(normal, location === kind)}
        </button>
      </div>
      {other && (
        <p className="spareNote">
          <Icon name="phone" size={16} />
          手机正在预览「{other.title}」，本次发布的是「{work.title}」。
        </p>
      )}
      <div className="reviewRow">
        <span>唤醒词</span>
        <strong>{work.wake}</strong>
        <button className="plain" onClick={() => jump('wake')} aria-label="修改唤醒词">
          <Icon name="edit" size={15} />
          修改
        </button>
      </div>
      {duplicates.length > 0 && (
        <p className="spareNote">
          <Icon name="alert" size={16} />
          与「{duplicates.map((w) => w.title).join('」「')}
          」的唤醒词重复。仍可发布，玩家需点击卡片打开。
        </p>
      )}
      {unused.length > 0 && (
        <p className="spareNote">
          <Icon name="info" size={16} />有 {unused.length} 段未接入，玩家无法到达「
          {unused.join('」「')}」。发布后仍可编辑。
        </p>
      )}
      <div className="reviewRow">
        <span>{hasSaved ? '本次修改' : '相比模板'}</span>
        <strong>{changed.join('、') || (hasSaved ? '与已发布版本一致' : '沿用模板内容')}</strong>
      </div>
      <div className="releaseNote">
        <strong className="releaseTitle">
          <Icon name={saved ? 'check' : 'send'} size={16} />
          {saved
            ? '已保存到本机'
            : hasSaved
              ? '将更新「' + baseline.title + '」'
              : '首次发布到本机'}
        </strong>
        <p>仅当前浏览器可见。每个模板保留一份作品，其他模板不受影响。</p>
      </div>
    </div>
  )
}
