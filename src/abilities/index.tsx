import type { Config, Emit, Kind } from '../domain/model'
import { LetterEditor } from './Letter'
import { LetterPlayer } from './LetterPlayer'
import { RadioEditor } from './Radio'
import { RadioPlayer } from './RadioPlayer'
import { HarborEditor } from './Harbor'
import { HarborPlayer } from './HarborPlayer'
export const labels: Record<Kind, { step: string; action: string }> = {
  letter: { step: '设置心情与回信', action: '收一封回信' },
  radio: { step: '编排复奏挑战', action: '开始挑战' },
  harbor: { step: '编排故事路线', action: '引船入港' },
}
export function ConfigEditor({ value, update }: { value: Config; update: (v: Config) => void }) {
  switch (value.kind) {
    case 'letter':
      return <LetterEditor value={value} update={update} />
    case 'radio':
      return <RadioEditor value={value} update={update} />
    case 'harbor':
      return <HarborEditor value={value} update={update} />
  }
}
export function Player({ value, emit }: { value: Config; emit: Emit }) {
  switch (value.kind) {
    case 'letter':
      return <LetterPlayer value={value} emit={emit} />
    case 'radio':
      return <RadioPlayer value={value} emit={emit} />
    case 'harbor':
      return <HarborPlayer value={value} emit={emit} />
  }
}
