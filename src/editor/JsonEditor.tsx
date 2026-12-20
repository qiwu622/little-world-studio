import { useState } from 'react'
import { Dialog } from '../ui/Dialog'

type Props = {
  value: string
  preset: string
  error: string
  onChange: (text: string) => void
  restore: () => void
  fillPreset: () => void
}

export function JsonEditor({ value, preset, error, onChange, restore, fillPreset }: Props) {
  const [confirming, setConfirming] = useState<'restore' | 'preset' | null>(null)
  const restoring = confirming === 'restore'
  return (
    <div className="raw">
      <div className="line">
        <label htmlFor="field-raw">高级配置 · JSON</label>
        {value !== preset && (
          <button className="restore" onClick={() => setConfirming('preset')}>
            填入预设配置
          </button>
        )}
      </div>
      <textarea
        data-key="raw"
        id="field-raw"
        aria-invalid={!!error}
        spellCheck={false}
        value={value}
        aria-describedby="rawError"
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="fieldError" id="rawError" role="alert">
        {error}
      </div>
      {error && (
        <div className="restoreConfig">
          <small>修正后可返回表单，手机暂用上次有效配置。</small>
          <button onClick={() => setConfirming('restore')}>恢复上次有效配置</button>
        </div>
      )}
      {confirming && (
        <Dialog
          title={restoring ? '恢复上次有效配置？' : '填入当前模板的预设配置？'}
          label={restoring ? '恢复并返回表单' : '填入预设'}
          close={() => setConfirming(null)}
          confirm={() => {
            setConfirming(null)
            if (restoring) restore()
            else fillPreset()
          }}
        >
          <p>
            {restoring
              ? '将丢弃当前 JSON 中未通过检查的修改，恢复到手机可运行的最近版本。作品资料和唤醒词会保留。'
              : '仅将当前 JSON 替换为模板默认玩法配置，作品名称、简介与唤醒词会保留。'}
          </p>
        </Dialog>
      )}
    </div>
  )
}
