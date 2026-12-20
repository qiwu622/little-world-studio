import { useRef } from 'react'
import { categories, pretty } from '../domain/model'
import { templates, kinds } from '../domain/catalog'
import { ConfigEditor } from '../abilities'
import { Field } from '../ui/Field'
import { InlineEditing, InlineField } from '../ui/InlineField'
import { Icon, Art } from '../ui/graphics'
import { JsonEditor } from './JsonEditor'
import { Appearance } from './Appearance'
import type { Studio } from './useStudio'

export function Basic({
  s,
}: {
  s: Pick<Studio, 'kind' | 'work' | 'original' | 'update' | 'request'>
}) {
  const { kind, work, original, update } = s
  return (
    <>
      <div className="field">
        <div className="line">
          <strong id="templates">玩法模板</strong>
          <small>选好后可以修改内容</small>
        </div>
        <div className="cards" role="group" aria-labelledby="templates">
          {kinds.map((k) => (
            <button key={k} aria-pressed={kind === k} onClick={() => s.request(k)}>
              <Art kind={k} />
              <span>
                <Icon name={templates[k].icon} size={16} />
                <strong>{templates[k].title}</strong>
              </span>
              <b>
                <Icon name="check" size={14} />
              </b>
            </button>
          ))}
        </div>
      </div>
      <Field
        id="title"
        label="作品名称"
        limit={16}
        original={original.title}
        value={work.title}
        placeholder="给这个玩法起个名字"
        onChange={(title) => update({ title })}
      />
      <Field
        id="desc"
        label="一句话介绍"
        area
        limit={50}
        original={original.desc}
        value={work.desc}
        placeholder="告诉大家，打开之后可以做什么"
        onChange={(desc) => update({ desc })}
      />
      <div className="prefs">
        <div>
          <div className="line">
            <strong id="section">发布到哪里</strong>
          </div>
          <div className="seg" role="group" aria-labelledby="section">
            {categories.map((category, i) => (
              <button
                key={category}
                aria-pressed={work.category === category}
                onClick={() => update({ category })}
              >
                <Icon name={(['box', 'game', 'film'] as const)[i]} size={17} />
                {category}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="line">
            <strong>图标与手机配色</strong>
          </div>
          <div className="appearance">
            <Appearance work={work} apply={update} />
          </div>
        </div>
      </div>
    </>
  )
}
type GameplayState = Pick<
  Studio,
  | 'kind'
  | 'work'
  | 'original'
  | 'update'
  | 'updateConfig'
  | 'raw'
  | 'rawError'
  | 'toggleJson'
  | 'restoreConfig'
  | 'fillPresetConfig'
>
export function Gameplay({ s, focusWake }: { s: GameplayState; focusWake: boolean }) {
  const story = s.kind === 'harbor'
  const WakeField = story && s.raw === null ? InlineField : Field
  const modeButton = useRef<HTMLButtonElement>(null)
  const toggle = (
    <button ref={modeButton} className="toggle" onClick={s.toggleJson}>
      <Icon name={s.raw === null ? 'code' : 'sliders'} size={16} />
      {s.raw === null ? '编辑 JSON' : '返回表单'}
    </button>
  )
  return (
    <InlineEditing initial={focusWake ? 'wake' : null}>
      <div className={story ? 'wakeEditor withToggle' : 'wakeEditor'}>
        <WakeField
          showLabel
          id="wake"
          label="唤醒词"
          value={s.work.wake}
          limit={32}
          original={s.original.wake}
          placeholder="例如，小宁，给我写封信"
          onChange={(wake) => s.update({ wake })}
        />
        {story && toggle}
      </div>
      {!story && (
        <div className="line editorTools">
          <strong>{s.kind === 'letter' ? '编辑信件' : '编排旋律'}</strong>
          {toggle}
        </div>
      )}
      {s.raw === null ? (
        <ConfigEditor value={s.work.config} update={s.updateConfig} />
      ) : (
        <JsonEditor
          value={s.raw}
          preset={pretty(s.original.config)}
          error={s.rawError}
          onChange={s.updateConfig}
          restore={() => {
            s.restoreConfig()
            requestAnimationFrame(() => modeButton.current?.focus())
          }}
          fillPreset={s.fillPresetConfig}
        />
      )}
    </InlineEditing>
  )
}
