import { useEffect, useMemo, useRef, useState } from 'react'

// 按短句交付内容。每次切换信件都会卸载旧任务，避免逐字重排和过期回调。
function phrases(text: string) {
  const chunks: string[] = []
  let part = ''
  for (const c of text) {
    part += c
    if (part.length >= 11 || (part.length >= 4 && /[，。！？；、…,.!?\n]/u.test(c))) {
      chunks.push(part)
      part = ''
    }
  }
  if (part) chunks.push(part)
  return chunks
}
export function LetterText({ text, signature }: { text: string; signature: string }) {
  const chunks = useMemo(() => [...phrases(text), '　—— ' + signature], [text, signature])
  const [visible, setVisible] = useState(() =>
    matchMedia('(prefers-reduced-motion: reduce)').matches ? chunks.length : 1,
  )
  const paper = useRef<HTMLDivElement>(null)
  const [skip, setSkip] = useState(false)
  const shown = skip ? chunks.length : visible
  const complete = shown >= chunks.length
  useEffect(() => {
    if (skip) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(chunks.length)
      return
    }
    const task = new AbortController()
    let cursor = 1
    const timer = window.setInterval(
      () => {
        if (task.signal.aborted) return
        setVisible(++cursor)
        if (cursor >= chunks.length) clearInterval(timer)
      },
      Math.min(215, 1600 / (chunks.length - 1)),
    )
    task.signal.addEventListener('abort', () => clearInterval(timer), { once: true })
    return () => task.abort()
  }, [chunks, skip])
  return (
    <>
      <div
        ref={paper}
        className="message replyPaper"
        aria-live="polite"
        aria-atomic="true"
        aria-busy={!complete}
        tabIndex={0}
        aria-label="回信正文"
      >
        {chunks.slice(0, shown).map((chunk, i) => (
          <span key={i} className={i === chunks.length - 1 ? 'sign' : ''}>
            {chunk}
          </span>
        ))}
      </div>
      {!complete && chunks.length > 4 && (
        <button
          className="readNow"
          onClick={() => {
            setSkip(true)
            paper.current?.focus({ preventScroll: true })
          }}
        >
          显示全文
        </button>
      )}
    </>
  )
}
