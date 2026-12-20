import { useContext, useState } from 'react'
import type { EditorProps } from '../domain/model'
import { IssueContext } from '../ui/Field'
import { Icon } from '../ui/graphics'
import { historyLimit } from '../ui/useHistory'
import { useMelody, radioKeys as keys } from './useMelody'
import { challenge, defaultTempo } from '../domain/rules'

export function RadioEditor({ value, update }: EditorProps<'radio'>) {
  const { notes } = value
  const issue = useContext(IssueContext)
  const melody = useMelody()
  const [lit, setLit] = useState(-1)
  const [target, setTarget] = useState<number | null>(null)
  const [history, setHistory] = useState<number[][]>([])
  function change(next: number[], bpm = value.bpm, reverse = value.reverse, undo = false) {
    if (undo) setHistory((prev) => prev.slice(0, -1))
    else if (notes.join() !== next.join())
      setHistory((prev) => [...prev, notes].slice(-historyLimit))
    setTarget(null)
    melody.stop()
    setLit(-1)
    update({ ...value, notes: next, bpm, reverse })
  }
  return (
    <div className="beats">
      <p>
        {target === null
          ? '按琴键录入 3 至 6 拍，点已录的节拍可以改音。'
          : `正在改第 ${target + 1} 拍，按琴键替换，再点节拍取消。`}
      </p>
      <div className="sequence">
        {Array.from({ length: 6 }, (_, i) => (
          <button
            key={i}
            aria-label={'第 ' + (i + 1) + ' 拍'}
            disabled={i >= notes.length}
            aria-pressed={target === i}
            className={lit === i ? 'lit' : ''}
            onClick={() => setTarget(target === i ? null : i)}
          >
            <small>0{i + 1}</small>
            {notes[i] ?? '–'}
          </button>
        ))}
      </div>
      <div id="field-config.notes" className="keys" tabIndex={-1}>
        {keys.map((n) => (
          <button
            key={n}
            disabled={target === null && notes.length >= 6}
            onClick={() => {
              change(target === null ? [...notes, n] : notes.map((v, i) => (i === target ? n : v)))
              melody.tone(n)
            }}
          >
            {n}
          </button>
        ))}
        {history.length ? (
          <button
            onClick={() => change(history[history.length - 1], value.bpm, value.reverse, true)}
          >
            撤销
          </button>
        ) : (
          <button disabled={!notes.length} onClick={() => change(notes.slice(0, -1))}>
            删末拍
          </button>
        )}
      </div>
      <div className="row">
        <button disabled={!notes.length} onClick={() => change([])}>
          重录
        </button>
        <button
          disabled={!notes.length}
          onClick={() => melody.play(notes, value.bpm ?? defaultTempo, setLit, () => setLit(-1))}
        >
          <Icon name="play" />
          试听
        </button>
      </div>
      <div className="tempo">
        <label htmlFor="tempo">示范速度</label>
        <input
          type="range"
          id="tempo"
          min={75}
          max={180}
          value={value.bpm ?? defaultTempo}
          onChange={(e) => change(notes, e.target.valueAsNumber)}
        />
        <output htmlFor="tempo">{value.bpm ?? defaultTempo} BPM</output>
      </div>
      <div className="playRule">
        <strong>复奏方式</strong>
        <div className="switches">
          {['原顺序', '倒过来'].map((x, i) => (
            <button
              key={x}
              aria-pressed={!!value.reverse === !!i}
              onClick={() => change(notes, value.bpm, !!i)}
            >
              {x}
            </button>
          ))}
        </div>
        <small>答案　{challenge(value).join(' · ') || '待录入'}</small>
      </div>
      {issue?.field === 'config.notes' && (
        <p id="error-beats" className="fieldError" role="alert">
          {issue.text}
        </p>
      )}
    </div>
  )
}
