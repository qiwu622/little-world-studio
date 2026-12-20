import { playRevision } from '../domain/rules'
import { useRef, useState, useEffect, type CSSProperties } from 'react'
import { useFrame } from './useFrame'
import { Player } from '../abilities'
import { themeFor, type Kind, type Work } from '../domain/model'
import { Art, Icon, Postmark, themeStyle } from '../ui/graphics'
import { Dialog } from '../ui/Dialog'
import { Library } from './Library'
import { Events } from './Events'
import type { Sandbox } from './useSandbox'

type Props = {
  works: Work[]
  current: Kind
  location: Kind | null
  sandbox: Sandbox
  stale: boolean
  session: number
}
function Ambient() {
  const light = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = light.current!
    const pane = node.parentElement!
    const motion = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)')
    let frame = 0
    let x = 0
    let y = 0
    function move(e: PointerEvent) {
      if (!motion.matches || e.pointerType === 'touch') return
      x = e.clientX
      y = e.clientY
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const rect = node.getBoundingClientRect()
        node.style.setProperty('--x', x - rect.left + 'px')
        node.style.setProperty('--y', y - rect.top + 'px')
      })
    }
    pane.addEventListener('pointermove', move)
    return () => {
      pane.removeEventListener('pointermove', move)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <div ref={light} className="light" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--lx': 78 + ((i * 7) % 20) + '%',
              '--ly': 41 + ((i * 13) % 22) + '%',
              '--w': 3 + (i % 6) + 'px',
              '--delay': -(i * 0.51) + 's',
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
export function Preview({ works, current, location, sandbox, stale, session }: Props) {
  const { logs, emit, clear, network, setNetwork, enter } = sandbox
  const [dark, setDark] = useState(false)
  const [info, setInfo] = useState(false)
  const { ref, trigger, zoom, toggle } = useFrame(location)
  const work = works.find((w) => w.config.kind === (location ?? current))!
  const usingFallback = stale && (location === null || location === current)
  const revision = playRevision(work.config)
  const previous = useRef(revision)
  const previousLocation = useRef(location)
  const [hint, setHint] = useState(false)
  useEffect(() => {
    const changed = previous.current !== revision
    const same = previousLocation.current === location
    previousLocation.current = location
    previous.current = revision
    if (changed && location === current && same) {
      setHint(true)
      const id = setTimeout(() => setHint(false), 1400)
      return () => clearTimeout(id)
    }
    setHint(false)
  }, [revision, location, current])
  return (
    <section
      aria-label="手机沙盒"
      className={['preview', zoom ? 'enlarged' : '', usingFallback ? 'stale' : ''].join(' ')}
    >
      <Art kind="coast" />
      <Ambient />
      <div className="tools">
        <div className="live" role="status">
          <b />
          {usingFallback ? '上次有效配置' : '手机预览'}
        </div>
        <div className="controls" aria-label="模拟网络状态" role="group">
          {(['正常', '弱网', '报错'] as const).map((state) => (
            <button key={state} aria-pressed={network === state} onClick={() => setNetwork(state)}>
              {state}
            </button>
          ))}
        </div>
        <div className="utility">
          <button
            className="icon"
            aria-label={dark ? '切换到浅色' : '切换到深色'}
            onClick={() => setDark(!dark)}
          >
            <Icon name={dark ? 'sun' : 'moon'} size={17} />
            <span>{dark ? '浅色' : '深色'}</span>
          </button>
          <button
            className="icon"
            aria-label={zoom ? '退出原尺寸' : '按原尺寸查看'}
            ref={trigger}
            onClick={toggle}
          >
            <Icon name={zoom ? 'x' : 'expand'} size={16} />
            <span>{zoom ? '退出' : '原尺寸'}</span>
          </button>
        </div>
      </div>
      <div ref={ref} className="device">
        <div className="deviceCanvas">
          <div className="frame">
            <div
              id="phone-screen"
              tabIndex={-1}
              role="group"
              aria-label={'试玩' + work.title}
              data-player={location ?? undefined}
              className={dark ? 'phone dark' : 'phone'}
              style={themeStyle(themeFor(work))}
            >
              <div className="ios">
                <b>9:41</b>
                <div className="island"></div>
                <svg viewBox="0 0 69 18" width="69" fill="currentColor">
                  <path d="M1 14V10h3v4zm5 0V7h3v7zm5 0V5h3v9zm5 0V2h3v12zM23 6q9-9 19 0l-2 2q-7-6-15 0zm4 4q6-6 11 0l-2 2q-3-3-7 0zm4 3q2-2 4 0l-2 2z" />
                  <rect
                    x="46"
                    y="4"
                    width="19"
                    height="11"
                    rx="3"
                    stroke="currentColor"
                    fill="none"
                  />
                  <rect x="48" y="6" width="15" height="7" rx="1" />
                </svg>
              </div>
              <div className="mobnav">
                {location ? (
                  <button aria-label="返回入口" onClick={() => enter(null)}>
                    <Icon name="back" />
                    全部
                  </button>
                ) : (
                  <span className="navSpace" />
                )}
                <strong>{location ? work.category : '互动广场'}</strong>
                {location && location !== current ? (
                  <button onClick={() => enter(current)}>当前作品</button>
                ) : (
                  <button aria-label="作品信息" onClick={() => setInfo(true)}>
                    <Icon name="info" size={20} />
                  </button>
                )}
              </div>
              {network === '报错' ? (
                <div className="fail">
                  <Icon name="alert" size={42} />
                  <h2>暂时无法连接</h2>
                  <button
                    className="action"
                    onClick={() => {
                      setNetwork('重试中')
                      emit('retry', { attempt: 1 })
                    }}
                  >
                    重新加载
                  </button>
                </div>
              ) : network !== '正常' ? (
                <div className="loading" role="status">
                  <div />
                  <b />
                  <b />
                  <div />
                  {network === '弱网' ? '正在模拟弱网加载…' : '正在重新加载…'}
                </div>
              ) : location === null ? (
                <Library works={works} current={current} open={enter} />
              ) : (
                <>
                  <div key={location} className="playCover">
                    <div className="hero swapArt">
                      <Art kind={location} hero />
                    </div>
                    <div className="copy">
                      {location === 'letter' && <Postmark />}
                      <h2>{work.title || '未命名作品'}</h2>
                      <p>{work.desc}</p>
                    </div>
                  </div>
                  <Player key={session + revision} value={work.config} emit={emit} />
                  {hint && (
                    <small className="hint" role="status">
                      玩法已更新，可重新试玩
                    </small>
                  )}
                </>
              )}
              <div className="handle" />
            </div>
          </div>
        </div>
      </div>
      <Events logs={logs} clear={clear} />
      {info && (
        <Dialog title="作品信息" close={() => setInfo(false)}>
          <p>
            {work.title} · {work.category}
          </p>
          <p>唤醒词　{work.wake}</p>
          <p>{work.desc}</p>
        </Dialog>
      )}
    </section>
  )
}
