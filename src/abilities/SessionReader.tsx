import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../ui/graphics'

type Props = {
  title: string
  label: string
  count: number
  total?: number
  onOpen: () => void
  renderPage: (index: number, closeReader: () => void) => ReactNode
  children: (button: ReactNode) => ReactNode
}

// 手机内原位翻页。保留底下的播放组件，避免收信进度、滚动位置和选项状态被重置。
export function SessionReader({ title, label, count, total, onOpen, renderPage, children }: Props) {
  const [page, setPage] = useState<number | null>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const body = useRef<HTMLElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const opened = page !== null
  const restore = useRef(false)
  useLayoutEffect(() => {
    if (opened) close.current?.focus({ preventScroll: true })
    else if (restore.current) opener.current?.focus({ preventScroll: true })
    restore.current = opened
  }, [opened])
  useLayoutEffect(() => {
    if (page !== null && document.activeElement === document.body)
      body.current?.focus({ preventScroll: true })
  }, [page])
  return (
    <>
      <div className="playPage" hidden={opened}>
        {children(
          <button
            className="bookButton"
            ref={opener}
            disabled={!count}
            onClick={() => {
              setPage(0)
              onOpen()
            }}
          >
            <Icon name="book" size={17} />
            {label} {count}
            {total !== undefined && '/' + total}
          </button>,
        )}
      </div>
      {page !== null && (
        <section
          className="sessionReader"
          aria-label={title}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault()
              setPage(Math.min(count - 1, Math.max(0, page + (e.key === 'ArrowRight' ? 1 : -1))))
            }
            if (e.key === 'Escape') {
              e.stopPropagation()
              setPage(null)
            }
          }}
        >
          <div className="readerHead">
            <strong>
              <Icon name="book" />
              {title}
            </strong>
            <small>
              {page + 1} / {count}
            </small>
          </div>
          <article ref={body} key={page} tabIndex={0} aria-live="polite">
            {renderPage(page, () => setPage(null))}
          </article>
          <div className="phonebottom">
            {count > 1 && (
              <button aria-label="上一页" disabled={page === 0} onClick={() => setPage(page - 1)}>
                <Icon name="back" />
              </button>
            )}
            <button ref={close} className="action" onClick={() => setPage(null)}>
              返回试玩
            </button>
            {count > 1 && (
              <button
                aria-label="下一页"
                disabled={page === count - 1}
                onClick={() => setPage(page + 1)}
              >
                <Icon name="arrow" />
              </button>
            )}
          </div>
        </section>
      )}
    </>
  )
}
