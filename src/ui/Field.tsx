import { createContext, useContext, useRef, useState } from 'react'
import type { Issue } from '../domain/validation'

export const IssueContext = createContext<Issue | null>(null)
export function Field({
  id,
  label,
  value,
  original,
  limit,
  placeholder,
  area = false,
  onChange,
}: {
  id: string
  label: string
  value: string
  original?: string
  limit: number
  placeholder?: string
  area?: boolean
  onChange: (v: string) => void
}) {
  const issue = useContext(IssueContext)
  const error = issue?.field === id ? issue.text : null
  const composing = useRef(false)
  const [interim, setInterim] = useState<string | null>(null)
  const shown = interim ?? value
  const inputId = 'field-' + id
  const props = {
    id: inputId,
    'data-key': id,
    'aria-invalid': !!error,
    'aria-describedby': 'err-' + id,
    placeholder,
    value: shown,
    maxLength: limit,
    required: true,
    onCompositionStart: () => {
      composing.current = true
      setInterim(value)
    },
    onCompositionEnd: (e: React.CompositionEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      composing.current = false
      setInterim(null)
      onChange(e.currentTarget.value)
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (composing.current) setInterim(e.target.value)
      else onChange(e.target.value)
    },
  }
  return (
    <div className={shown.length >= limit ? 'field limit' : 'field'}>
      <div className="line">
        <label htmlFor={inputId}>{label}</label>
        <div className="fieldTools">
          {original !== undefined && value !== original && (
            <button
              className="restore"
              aria-label={'恢复' + label + '的模板原文'}
              onClick={() => {
                onChange(original)
                document.getElementById(inputId)?.focus({ preventScroll: true })
              }}
            >
              恢复原文
            </button>
          )}
          <small>
            {shown.length} / {limit}
          </small>
        </div>
      </div>
      <div className="input">{area ? <textarea {...props} rows={2} /> : <input {...props} />}</div>
      <div className="fieldError" id={'err-' + id} role="alert">
        {error}
      </div>
    </div>
  )
}
