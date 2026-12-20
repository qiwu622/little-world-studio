import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Icon } from './graphics'
export function Dialog({
  title,
  children,
  close,
  confirm,
  label,
  className,
}: {
  title: string
  children: ReactNode
  close: () => void
  confirm?: () => void
  label?: string
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      className={className}
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="line">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon" aria-label="关闭" onClick={close}>
          <Icon name="x" />
        </button>
      </div>
      <div className="body">{children}</div>
      {confirm && (
        <div className="end">
          <button onClick={close}>取消</button>
          <button className="primary" onClick={confirm}>
            {label}
          </button>
        </div>
      )}
    </dialog>
  )
}
