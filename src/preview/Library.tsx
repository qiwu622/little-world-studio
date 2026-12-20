import { useState } from 'react'
import { wakeMatches } from '../domain/review'
import type { Kind, Work } from '../domain/model'
import { themeFor } from '../domain/model'
import { Art, Icon, themeStyle } from '../ui/graphics'

export function Library({
  works,
  current,
  open,
}: {
  works: Work[]
  current: Kind
  open: (id: Kind) => void
}) {
  const [phrase, setPhrase] = useState('')
  const [attempted, setAttempted] = useState(false)
  const matches = wakeMatches(works, phrase)
  const message =
    matches.length > 1
      ? '有多个同名唤醒词，请直接点击卡片。'
      : matches.length
        ? ''
        : '没有匹配的作品，请检查唤醒词。'
  const active = works.find((w) => w.config.kind === current)!
  const ordered = [active, ...works.filter((w) => w !== active)]
  return (
    <div className="library">
      <div className="libHeading">
        <h2>小小世界</h2>
        <span>选一张卡片试玩</span>
      </div>
      {ordered.map((w, i) => (
        <button
          className={i === 0 ? 'featured' : ''}
          key={w.config.kind}
          style={themeStyle(themeFor(w))}
          onClick={() => open(w.config.kind)}
        >
          <Art kind={w.config.kind} />
          {i === 0 && <small>正在编辑 · {w.category}</small>}
          <div className="cardCopy">
            <strong>
              <Icon name={w.icon} size={19} />
              {w.title || '未命名作品'}
            </strong>
            <span>{i === 0 ? w.desc : w.category}</span>
          </div>
          <Icon name="right" size={20} />
        </button>
      ))}
      <form
        className="wakeTest"
        onSubmit={(e) => {
          e.preventDefault()
          if (matches.length === 1) open(matches[0].config.kind)
          else setAttempted(true)
        }}
      >
        <label htmlFor="wakePreview">输入唤醒词试试</label>
        <div className="row">
          <input
            id="wakePreview"
            value={phrase}
            maxLength={32}
            onChange={(e) => {
              setPhrase(e.target.value)
              setAttempted(false)
            }}
            placeholder={active.wake || '输入唤醒词'}
          />
          <button type="submit">唤醒</button>
        </div>
        <small role="status">{attempted && message}</small>
      </form>
    </div>
  )
}
