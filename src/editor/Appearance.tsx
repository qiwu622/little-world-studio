import { useState } from 'react'
import { icons, palettes, themeFor, type Work } from '../domain/model'
import { labels } from '../abilities'
import { Dialog } from '../ui/Dialog'
import { themeStyle, Icon } from '../ui/graphics'

export function Appearance({ work, apply }: { work: Work; apply: (v: Partial<Work>) => void }) {
  const [panel, setPanel] = useState<'icon' | 'theme' | null>(null)
  const [choice, choose] = useState(work.theme)
  const close = () => setPanel(null)
  const theme = themeFor(work)
  return (
    <>
      <button
        className="icon iconChoice"
        aria-label="选择作品图标"
        title="选择作品图标"
        onClick={() => setPanel('icon')}
      >
        <Icon name={work.icon} />
      </button>
      <button
        className="themeBtn"
        aria-label="更换手机配色"
        onClick={() => {
          choose(work.theme)
          setPanel('theme')
        }}
      >
        <span className="swatch" style={themeStyle(theme)}>
          <i />
          <i />
          <i />
        </span>
        <span>{work.theme === -1 ? '跟随封面' : theme.name}</span>
        <Icon name="down" size={15} />
      </button>
      {panel === 'icon' && (
        <Dialog title="作品图标" close={close}>
          <div className="iconGrid">
            {icons.map((icon, i) => (
              <button
                key={icon}
                aria-pressed={work.icon === icon}
                onClick={() => {
                  apply({ icon })
                  close()
                }}
              >
                <Icon name={icon} size={24} />
                {['信封', '电台', '灯塔', '树叶', '太阳', '月亮', '雨滴', '书本'][i]}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {panel === 'theme' && (
        <Dialog
          className="themeDialog"
          title="手机配色"
          close={close}
          label="应用配色"
          confirm={() => {
            apply({ theme: choice })
            close()
          }}
        >
          <p>同时更换页面底色、选中状态和操作按钮。</p>
          <button className="autoTone" aria-pressed={choice === -1} onClick={() => choose(-1)}>
            <Icon name="palette" />
            跟随封面 · {themeFor({ ...work, theme: -1 }).name}
            <Icon name="check" />
          </button>
          <div className="themes">
            {palettes.map((p, i) => (
              <button
                className="tone"
                aria-pressed={choice === i}
                key={p.name}
                onClick={() => choose(i)}
              >
                <span className="sample" style={themeStyle(p)}>
                  <b>{work.title.slice(0, 8) || '我的作品'}</b>
                  <em>{labels[work.config.kind].action}</em>
                </span>
                <span className="toneName">
                  {p.name}
                  <Icon name="check" size={15} />
                </span>
              </button>
            ))}
          </div>
        </Dialog>
      )}
    </>
  )
}
