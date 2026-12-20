import { useState, useRef, useCallback, useLayoutEffect } from 'react'
import type { Emit } from '../domain/model'
import { Icon } from '../ui/graphics'
interface Entry {
  id: number
  time: string
  event: string
}
export function useEvents() {
  const [logs, setLogs] = useState<Entry[]>([])
  const serial = useRef(0)
  const emit = useCallback<Emit>((name, payload) => {
    const entry = {
      id: ++serial.current,
      time: new Date().toTimeString().slice(0, 8),
      event: `emit('${name}', ${JSON.stringify(payload)})`,
    }
    setLogs((items) => [...items.slice(-99), entry])
  }, [])
  return { logs, emit, clear: () => setLogs([]) }
}

export function Events({ logs, clear }: { logs: Entry[]; clear: () => void }) {
  const view = useRef<HTMLDivElement>(null)
  const [following, setFollowing] = useState(true)
  const [expanded, setExpanded] = useState(false)
  function tail() {
    const node = view.current!
    node.scrollTop = node.scrollHeight
    setFollowing(true)
  }
  useLayoutEffect(() => {
    if (following || !logs.length) tail()
  }, [logs, following, expanded])
  return (
    <section className={expanded ? 'log expanded' : 'log'} aria-label="SDK 事件日志">
      <div className="logHead">
        <button
          className="logtitle"
          aria-expanded={expanded}
          aria-controls="eventList"
          aria-label={expanded ? '收起日志' : '展开日志'}
          onClick={() => setExpanded(!expanded)}
        >
          <Icon name="log" size={16} />
          SDK 日志<span>{logs.length}</span>
          <Icon name="down" size={14} />
        </button>
        {!following && (
          <button className="tail" onClick={tail}>
            回到最新
          </button>
        )}
      </div>
      <button className="clear" aria-label="清空日志" disabled={!logs.length} onClick={clear}>
        <Icon name="trash" size={15} />
        <span>清空</span>
      </button>
      <div
        className="eventList"
        id="eventList"
        ref={view}
        role="log"
        tabIndex={0}
        aria-label="操作记录"
        onScroll={(e) => {
          const node = e.currentTarget
          setFollowing(node.scrollHeight - node.clientHeight - node.scrollTop < 3)
        }}
      >
        {logs.length ? (
          logs.map((e) => (
            <div className="event" key={e.id}>
              <time>{e.time}</time>
              <code>{e.event}</code>
            </div>
          ))
        ) : (
          <small>试玩时，操作记录会实时显示在这里</small>
        )}
      </div>
    </section>
  )
}
