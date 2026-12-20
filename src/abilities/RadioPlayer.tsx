import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { PlayerProps } from '../domain/model'
import { Icon } from '../ui/graphics'
import { useMelody, beatTiming, radioKeys as keys } from './useMelody'
import { challenge, defaultTempo } from '../domain/rules'

export function RadioPlayer({ value, emit }: PlayerProps<'radio'>) {
  const { notes } = value
  const answer = challenge(value)
  const tempo = value.bpm ?? defaultTempo
  const [demo, setDemo] = useState({ bpm: tempo, slow: false, take: 0 })
  const activity = useRef<HTMLDivElement>(null)
  const melody = useMelody()
  const [lit, setLit] = useState(-1)
  const [muted, setMuted] = useState(false)
  const [dialNote, setDialNote] = useState(1)
  const [phase, setPhase] = useState<
    'idle' | 'playing' | 'input' | 'won' | 'lost' | 'practice' | 'practiced'
  >('idle')
  const [missed, setMissed] = useState<number | null>(null)
  const practicing = phase === 'practice'
  const matched = useRef(0),
    accept = useRef(false)
  const [hits, setHits] = useState<number[]>([])
  const target = practicing ? answer[hits.length] : undefined
  function begin(phase: 'practice' | 'playing') {
    matched.current = 0
    accept.current = phase === 'practice'
    setHits([])
    setMissed(null)
    setPhase(phase)
  }
  function practice() {
    melody.stop()
    setLit(-1)
    setDialNote(1)
    begin('practice')
    emit('startPractice', { total: answer.length })
  }
  function start(slow = false) {
    const bpm = slow ? Math.round(tempo * 0.75) : tempo
    setDemo((old) => ({ bpm, slow, take: old.take + 1 }))
    begin('playing')
    emit('playPattern', { total: notes.length, bpm, slow })
    melody.play(
      notes,
      bpm,
      (i) => {
        setLit(i)
        if (i >= 0) setDialNote(notes[i])
      },
      () => {
        setDialNote(1)
        accept.current = true
        setPhase('input')
      },
    )
  }
  function hit(n: number) {
    if (!accept.current) return
    melody.tone(n)
    setDialNote(n)
    const correct = answer[matched.current] === n
    if (practicing) {
      setMissed(correct ? null : n)
      emit('practiceKey', { beat: matched.current + 1, note: n, correct })
      if (!correct) return
      setHits((old) => [...old, n])
      if (++matched.current === answer.length) {
        accept.current = false
        setPhase('practiced')
        emit('finishPractice', { total: answer.length })
      }
      return
    }
    setHits((old) => [...old, n])
    emit('pressKey', { note: n })
    if (correct) matched.current++
    if (correct && matched.current < notes.length) return
    accept.current = false
    setPhase(correct ? 'won' : 'lost')
    emit('finishPattern', { success: correct, matched: matched.current, total: notes.length })
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !activity.current?.clientWidth ||
        e.repeat ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.isComposing ||
        !keys.includes(Number(e.key))
      )
        return
      if (
        document.querySelector('dialog[open]') ||
        document.activeElement?.matches('textarea,input,[contenteditable]')
      )
        return
      hit(Number(e.key))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const activeBeat = practicing ? hits.length : lit
  function beatClass(i: number) {
    if (i === activeBeat) return 'onAir'
    if (i >= hits.length) return ''
    return phase === 'lost' && i === hits.length - 1 ? 'miss' : 'hit'
  }
  function actionLabel() {
    if (phase === 'input' || phase === 'playing') return demo.slow ? '原速重播' : '重新播放'
    return phase === 'won' || phase === 'lost' ? '再试一次' : '开始挑战'
  }
  const instruction = {
    idle: value.reverse ? '看完示范，从最后一拍往前弹' : '看亮键，记住旋律的顺序',
    playing: demo.slow ? '慢放中，留意亮起的琴键' : '留意亮起的琴键',
    input: (value.reverse ? '请倒序弹奏' : '请按顺序弹奏') + '，可用数字键',
    won: '合拍！你记住了整段旋律。',
    lost: `第 ${hits.length} 拍弹了 ${hits.at(-1)}，应弹 ${answer[hits.length - 1]}。`,
    practice:
      (missed === null ? '' : `刚才弹了 ${missed}，`) + `第 ${hits.length + 1} 拍请弹 ${target}`,
    practiced: '整段练完了，试试自己弹一遍。',
  }
  return (
    <>
      <div className="activity radioActivity" ref={activity}>
        <div className="receiver" data-phase={phase}>
          <div className="station">
            <span>{practicing ? '跟练' : demo.bpm + ' BPM'}</span>
            <span>
              {notes.length} 拍 · {value.reverse ? '倒序' : '顺序'}
            </span>
            <button
              className="slowDemo"
              onClick={() => start(true)}
              disabled={phase === 'playing' && demo.slow}
              title="以四分之三速度重新示范"
            >
              慢放示范
            </button>
            <button
              className="audioSwitch"
              aria-label={muted ? '打开电台声音' : '静音电台'}
              onClick={() => {
                melody.setMuted(!muted)
                setMuted(!muted)
                emit('setMuted', { muted: !muted })
              }}
            >
              <Icon name={muted ? 'mute' : 'sound'} size={19} />
            </button>
          </div>
          <div className="dial" aria-hidden="true">
            {Array.from({ length: 41 }, (_, i) => (
              <i key={i} />
            ))}
            <b style={{ left: (dialNote - 1) * 30 + 5 + '%' }} />
          </div>
          <div
            className="pulseTrack"
            role="group"
            aria-label="节拍进度"
            style={{ '--light-time': beatTiming(demo.bpm).on + 'ms' } as CSSProperties}
          >
            {notes.map((_, i) => (
              <span key={i} className={beatClass(i)}>
                {i === activeBeat ? (target ?? notes[i]) : (hits[i] ?? '–')}
                {i === lit && <i key={demo.take} aria-hidden="true" />}
              </span>
            ))}
          </div>
        </div>
        <h3 className="radioStatus" key={phase} aria-live="polite">
          {instruction[phase]}
        </h3>
        <div className="piano">
          {keys.map((n) => (
            <button
              key={n}
              aria-label={String(n)}
              disabled={phase !== 'input' && !practicing}
              className={(practicing ? target : notes[lit]) === n ? 'picked' : ''}
              onClick={() => hit(n)}
            >
              <span>{n}</span>
              <small aria-hidden="true">{['C4', 'E4', 'G4', 'C5'][n - 1]}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="phonebottom playActions">
        <button className="bookButton" onClick={practice}>
          <Icon name={practicing ? 'reset' : 'radio'} size={17} />
          {practicing ? '从头练' : '逐拍跟练'}
        </button>
        <button className="action" onClick={() => start()}>
          <Icon name="play" />
          {actionLabel()}
        </button>
      </div>
    </>
  )
}
