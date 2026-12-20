import { useState } from 'react'
import type { PlayerProps } from '../domain/model'
import { Icon, moodIcons as marks } from '../ui/graphics'
import { SessionReader } from './SessionReader'
import { LetterText } from './LetterText'

type Envelope = { mood: number; variant: number }
const letterId = ({ mood, variant }: Envelope) => mood + '-' + variant

export function LetterPlayer({ value, emit }: PlayerProps<'letter'>) {
  const [selected, setSelected] = useState(0)
  const [reads, setReads] = useState<number[]>([])
  const [inbox, setInbox] = useState<Envelope[]>([])
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set())
  const [pages, setPages] = useState<Envelope[]>([])
  const count = reads[selected] ?? 0
  const item = value.moods[selected]
  const currentVariant = count && item.alternate ? (count - 1) % 2 : 0

  function bookmark(letter: Envelope) {
    const id = letterId(letter)
    const pinned = favorites.has(id)
    return (
      <button
        type="button"
        className="keepLetter"
        aria-label="珍藏这封信"
        aria-pressed={pinned}
        onClick={() => {
          const next = new Set(favorites)
          if (pinned) next.delete(id)
          else next.add(id)
          setFavorites(next)
          emit('favoriteLetter', { moodId: letter.mood, variant: letter.variant, saved: !pinned })
        }}
      >
        <Icon name="bookmark" size={17} />
        {pinned ? '已珍藏' : '珍藏'}
      </button>
    )
  }

  function openInbox() {
    // 仅在打开时排序，翻页中取消珍藏也保持当前信件。
    const rank = (letter: Envelope) => Number(favorites.has(letterId(letter)))
    setPages([...inbox].sort((a, b) => rank(b) - rank(a)))
    emit('openInbox', { count: inbox.length })
  }

  function read(i: number) {
    setReads((prev) => value.moods.map((_, n) => (prev[n] ?? 0) + Number(n === i)))
    const variant = value.moods[i].alternate ? (reads[i] ?? 0) % 2 : 0
    setInbox((prev) => [
      { mood: i, variant },
      ...prev.filter((x) => x.mood !== i || x.variant !== variant),
    ])
    emit('readLetter', { moodId: i, variant })
  }
  return (
    <SessionReader
      label="信匣"
      title="收到的信"
      count={inbox.length}
      onOpen={openInbox}
      renderPage={(index) => {
        const { mood, variant } = pages[index]
        const letter = value.moods[mood]
        return (
          <>
            <h3>
              <Icon name={marks[mood]} />
              {letter.label}
              {letter.alternate && <small>第 {variant + 1} 封</small>}
              {bookmark(pages[index])}
            </h3>
            <p>{variant === 1 ? letter.alternate : letter.reply}</p>
            <p className="sender">—— {value.signature}</p>
          </>
        )
      }}
    >
      {(inboxButton) => (
        <>
          <div className="activity letterActivity">
            <div className="letterStage">
              <div className="postHeading">
                <span>
                  <Icon name={marks[selected]} size={17} />
                  {item.label}
                </span>
                {count > 0 && bookmark({ mood: selected, variant: currentVariant })}
                <small>
                  {!count
                    ? '等待拆信'
                    : item.alternate
                      ? '第 ' + (currentVariant + 1) + ' / 2 封'
                      : '已拆阅'}
                </small>
              </div>
              {count === 0 ? (
                <div className="waitingLetter">
                  <h3>此刻的你，感觉如何？</h3>
                  <p>选一份心情，听听{value.signature}怎么说。</p>
                </div>
              ) : (
                <LetterText
                  key={selected + '-' + count}
                  text={currentVariant === 1 && item.alternate ? item.alternate : item.reply}
                  signature={value.signature}
                />
              )}
            </div>
            <div className={'moodChoices count' + value.moods.length}>
              {value.moods.map(({ label }, i) => (
                <button
                  key={i}
                  aria-pressed={selected === i}
                  className={selected === i ? 'picked' : ''}
                  onClick={() => {
                    setSelected(i)
                    emit('setMood', { moodId: i })
                    if (count > 0 && selected !== i) read(i)
                  }}
                >
                  <Icon name={marks[i]} size={21} />
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="phonebottom playActions">
            {inboxButton}
            <button className="action" onClick={() => read(selected)}>
              <Icon name="mail" size={21} />
              {!count ? '收一封回信' : item.alternate ? '收下一封' : '再读一次'}
            </button>
          </div>
        </>
      )}
    </SessionReader>
  )
}
