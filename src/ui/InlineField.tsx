import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type Dispatch,
  type SetStateAction,
  type ReactNode,
} from 'react'
import { Field, IssueContext } from './Field'
import { Icon } from './graphics'

const Editing = createContext<{
  active: string | null
  open: Dispatch<SetStateAction<string | null>>
} | null>(null)

export function InlineEditing({
  children,
  initial = null,
}: {
  children: ReactNode
  initial?: string | null
}) {
  const [active, open] = useState<string | null>(initial)
  const issue = useContext(IssueContext)
  useLayoutEffect(() => {
    if (issue) open(issue.field)
  }, [issue])
  return <Editing.Provider value={{ active, open }}>{children}</Editing.Provider>
}

// 展开状态只决定展示方式。文本、输入法和错误提示沿用 Field 的处理。
export function InlineField({
  showLabel,
  ...props
}: ComponentProps<typeof Field> & { showLabel?: boolean }) {
  const { id, label, value, area } = props
  const { active: current, open } = useContext(Editing)!
  const active = current === id
  // 场景或选项离开页面时清理旧索引，避免删除后误展开同一位置的新内容。
  useLayoutEffect(() => () => open((previous) => (previous === id ? null : previous)), [id, open])
  const trigger = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
  useLayoutEffect(() => {
    if (active) {
      const input = document.getElementById('field-' + id)
      input?.focus({ preventScroll: true })
      input?.closest('.field')?.scrollIntoView({ block: 'nearest' })
    } else if (returnFocus.current) {
      trigger.current?.focus({ preventScroll: true })
      trigger.current?.scrollIntoView({ block: 'nearest' })
    }
    returnFocus.current = false
  }, [active, id])
  function finish() {
    returnFocus.current = true
    open(null)
  }
  if (!active)
    return (
      <button
        type="button"
        ref={trigger}
        className="readText"
        data-edit={id}
        aria-label={'编辑' + label + '，' + (value.trim() || '待填写')}
        onClick={() => open(id)}
      >
        {showLabel && <strong>{label}</strong>}
        <span>{value.trim() ? value : '填写' + label}</span>
        <Icon name="edit" size={14} />
      </button>
    )
  return (
    <div
      className="editText"
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || e.keyCode === 229 || e.target instanceof HTMLButtonElement)
          return
        if (e.key === 'Escape' || (!area && e.key === 'Enter')) {
          e.preventDefault()
          finish()
        }
      }}
    >
      <Field {...props} />
      <button
        type="button"
        className="finishEdit"
        aria-label={'完成编辑' + label}
        title="完成编辑"
        onClick={finish}
      >
        <Icon name="check" size={17} />
      </button>
    </div>
  )
}
