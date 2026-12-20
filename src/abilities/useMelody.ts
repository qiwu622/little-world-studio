import { useCallback, useEffect, useRef } from 'react'

export const radioKeys = [1, 2, 3, 4]

// 灯条和声音共用时钟，留出拍间停顿让重复音也能分辨。
export function beatTiming(bpm: number) {
  const beat = 60000 / bpm
  return { on: beat * 0.7, off: beat * 0.3 }
}

// 每个试玩视图管理自己的音源和计时器，不跨玩法共享。
export function useMelody() {
  const context = useRef<AudioContext | null>(null)
  const timer = useRef<number>()
  const muted = useRef(false)
  const silence = useCallback(() => {
    void context.current?.close().catch(() => {})
    context.current = null
  }, [])
  const stop = useCallback(() => {
    clearTimeout(timer.current)
    silence()
  }, [silence])
  useEffect(() => stop, [stop])
  // 静音只关闭当前音源，不能中止示范时钟。
  function setMuted(value: boolean) {
    muted.current = value
    if (value) silence()
  }
  function tone(note: number) {
    if (muted.current) return
    try {
      const ctx = (context.current ??= new AudioContext())
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        now = ctx.currentTime
      osc.frequency.value = [262, 330, 392, 523][note - 1]
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.exponentialRampToValueAtTime(0.13, now + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26)
      osc.connect(gain).connect(ctx.destination)
      osc.start()
      osc.stop(now + 0.28)
    } catch {
      /* 无音频设备时，亮键和拍号仍然可用。 */
    }
  }
  function play(notes: number[], bpm: number, light: (i: number) => void, done: () => void) {
    stop()
    const { on, off } = beatTiming(bpm)
    function tick(i: number) {
      if (i === notes.length) {
        done()
        return
      }
      light(i)
      tone(notes[i])
      timer.current = window.setTimeout(() => {
        light(-1)
        timer.current = window.setTimeout(() => tick(i + 1), off)
      }, on)
    }
    tick(0)
  }
  return { tone, play, stop, setMuted }
}
