import { useState, type CSSProperties } from 'react'
import type { Kind } from '../domain/model'
import { palettes } from '../domain/model'
export const moodIcons = ['rain', 'sun', 'leaf', 'moon', 'book'] as const
const shapes = {
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  undo: 'M9 4 3 10l6 6M3 10h11a6 6 0 0 1 6 6v3',
  redo: 'm15 4 6 6-6 6m6-6H10a6 6 0 0 0-6 6v3',
  game: 'M7 6h10q3 0 4 6l1 5q-1 4-5 0l-2-2H9l-2 2q-4 4-5 0l1-5q1-6 4-6zM6 11h4M8 9v4m7-2h.2m2.6-2h.2',
  film: 'M3 5h18v14H3zM3 10h18M6 5l4 5m3-5 4 5',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v5m0-9v.2',
  back: 'M20 12H4m7-7-7 7 7 7',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  right: 'm9 6 6 6-6 6',
  down: 'm6 9 6 6 6-6',
  check: 'm5 12 4 4L19 6',
  cloud: 'M6 18a4 4 0 0 1-1-7.9A7 7 0 0 1 18.7 9a4.6 4.6 0 0 1-.2 9H17 M9 15l2 2 5-5',
  reset: 'M3 10a9 9 0 1 1 1.4 7M3 4v6h6',
  moon: 'M21 13A9 9 0 0 1 11 3a9.1 9.1 0 1 0 10 10Z',
  sun: 'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  stamp: 'M3 10l9-7 9 7v11H3z M3 10l9 6 9-6',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  radio: 'M3 8h18v12H3zM5 8l13-5M6 14a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 13h3m-3 3h3',
  port: 'M7 21l2-11h6l2 11M8 10V6l4-3 4 3v4zM3 21h18M2 6l3 1M22 6l-3 1M9 14h6',
  log: 'M3 4h18v16H3zM7 9l3 3-3 3m6 0h4',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  expand: 'M9 4H4v5M15 4h5v5M4 15v5h5m6 0h5v-5',
  x: 'M6 6l12 12M6 18 18 6',
  rain: 'M6 15a4 4 0 0 1-1-7.9 7 7 0 0 1 13-.1 4 4 0 0 1 0 8M9 14l-1 4m5-4-2 7m6-7-1 4',
  leaf: 'M4 20 15 9M6 18C-2 6 16 6 20 3c1 8-1 20-14 15Z',
  edit: 'M4 16 16 4l4 4L8 20H4zM13 7l4 4',
  book: 'M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14',
  swap: 'M3 8h17l-4-4m5 12H4l4 4',
  sliders: 'M3 7h3m4 0h11M3 17h11m4 0h3M6 5h4v4H6zM14 15h4v4h-4z',
  box: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  send: 'M3 10l18-7-7 18-3-8zM11 13 21 3',
  play: 'M7 4l12 8-12 8Z',
  phone: 'M6 2h12v20H6zM10 18h4',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  alert: 'M12 3 2 20h20zM12 9v4m0 3v.3',
  palette: 'M3 12a9 9 0 1 1 18 0c0 5-6 1-7 4-1 2 3 5-2 5a9 9 0 0 1-9-9M8 10h.2M12 7h.2M16 10h.2',
}
export type SymbolName = keyof typeof shapes
export function Icon({ name, size = 18 }: { name: SymbolName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={shapes[name]} />
    </svg>
  )
}
export function Brand() {
  return (
    <div className="brand">
      <svg viewBox="0 0 42 42" width="37" height="37" aria-hidden="true">
        <circle cx="21" cy="21" r="14.4" fill="currentColor" />
        <path d="M5 23Q-3 34 17 27Q45 16 38 13" stroke="currentColor" strokeWidth="3" fill="none" />
        <path d="M7 28Q22 26 35 16" stroke="var(--brandbg)" strokeWidth="2.6" fill="none" />
        <path d="M32 0Q32 7 39 7Q32 7 32 14Q32 7 25 7Q32 7 32 0" fill="currentColor" />
      </svg>
      小小世界
    </div>
  )
}
type ArtProps = { kind: Kind; hero?: boolean } | { kind: 'coast'; hero?: never }
const coverIcons = { letter: 'mail', harbor: 'port', radio: 'radio' } as const

export function Art({ kind, hero }: ArtProps) {
  const [failed, setFailed] = useState<string>()
  const base = import.meta.env.BASE_URL
  const full = base + 'art/' + kind + '.webp'
  const small = base + 'art/' + kind + '-small.webp'
  const background = kind === 'coast'
  if (background && failed === full) return null
  if (!background && failed === small) {
    return (
      <i className="art missingArt" aria-hidden="true">
        <Icon name={coverIcons[kind]} size={26} />
      </i>
    )
  }
  const src = background || (hero && failed !== full) ? full : small
  return (
    <img
      key={src}
      draggable={false}
      alt=""
      className={background ? 'art bg' : 'art'}
      loading={background ? 'lazy' : 'eager'}
      decoding="async"
      style={
        hero && src === full
          ? {
              backgroundImage: 'url(' + small + ')',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
      src={src}
      onError={() => setFailed(src)}
    />
  )
}
export function themeStyle(p: (typeof palettes)[number]): CSSProperties {
  return {
    '--tone': p.ink,
    '--paper': p.paper,
    '--soft': p.soft,
    '--detail': p.detail,
  } as CSSProperties
}

export function Postmark() {
  return (
    <svg
      className="postmark"
      viewBox="0 0 112 78"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      aria-hidden="true"
    >
      <circle cx="73" cy="39" r="34" />
      <circle cx="73" cy="39" r="29" strokeDasharray="2 2" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d="M2 27q 10 -6 20 0t 21 0" transform={'translate(0 ' + i * 7 + ')'} />
      ))}
      <path d="M58 48c6-15 18-22 27-25 1 16-7 26-21 22-5-13 12-15 21-22M64 45l14-14M67 52h13m-9 4h5" />
      <path d="M55 32v6m-3-3h6m33 5v6m-3-3h6" />
    </svg>
  )
}
