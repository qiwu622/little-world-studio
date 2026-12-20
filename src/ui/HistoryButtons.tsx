import { Icon } from './graphics'
import type { Direction } from './useHistory'

type Props = {
  history: { canUndo: boolean; canRedo: boolean }
  travel: (direction: Direction) => void
  subject: string
  size?: number
}

export function HistoryButtons({ history, travel, subject, size }: Props) {
  return (['undo', 'redo'] as const).map((direction) => {
    const undo = direction === 'undo'
    const label = (undo ? '撤销' : '重做') + subject
    return (
      <button
        key={direction}
        aria-label={label}
        title={label}
        disabled={!(undo ? history.canUndo : history.canRedo)}
        onClick={() => travel(direction)}
      >
        <Icon name={direction} size={size} />
      </button>
    )
  })
}
