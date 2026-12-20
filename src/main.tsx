import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { WorksDialog, ChangeDialog } from './editor/WorksDialog'
import { Editor } from './editor/Editor'
import { useStudio } from './editor/useStudio'
import { useSandbox } from './preview/useSandbox'
import { Preview } from './preview/Preview'
import { Brand, Icon } from './ui/graphics'
import { CreatorGuide } from './editor/CreatorGuide'
import { trialLabel } from './editor/Review'
import './styles/base.css'
import './styles/editor.css'
import './styles/preview.css'
import './styles/responsive.css'
import './styles/library.css'
import './styles/composer.css'
import './styles/playback.css'
import './styles/phone-letter.css'
import './styles/phone-radio.css'
import './styles/phone-story.css'
import './styles/story.css'
import './styles/review.css'
import './styles/guide.css'
import './styles/workspace.css'

function App() {
  const s = useStudio()
  const [mobile, setMobile] = useState(false)
  const [showWorks, setShowWorks] = useState(false)
  const [guide, setGuide] = useState(false)
  const sandbox = useSandbox(s.location, s.setLocation)
  function playDraft() {
    sandbox.play(s.kind)
    if (window.matchMedia('(max-width: 940px)').matches) setMobile(true)
    requestAnimationFrame(() =>
      document.getElementById('phone-screen')?.focus({ preventScroll: true }),
    )
  }
  return (
    <>
      <header>
        <Brand />
        <i />
        <strong>创作台</strong>
        <Icon name="right" size={14} />
        <span id="crumb">{s.work.title || '未命名作品'}</span>
        <div className="grow" />
        <span className="status">
          {s.dirty
            ? s.temporaryError
              ? '有未保存的修改'
              : '已暂存 · 未发布'
            : s.hasSaved
              ? '本机已保存'
              : '模板草稿'}
        </span>
        <button className="guide worksTrigger" onClick={() => setShowWorks(true)}>
          <Icon name="box" size={16} />
          我的作品
          {!!s.parked.length && <span className="draftDot" aria-hidden="true" />}
        </button>
        <button className="guide" onClick={() => setGuide(true)}>
          <Icon name="book" size={16} />
          创作指南
        </button>
      </header>
      <nav className="mobile">
        <button aria-pressed={!mobile} onClick={() => setMobile(false)}>
          编辑作品
        </button>
        <button aria-pressed={mobile} onClick={() => setMobile(true)}>
          手机预览
        </button>
      </nav>
      <main className={mobile ? 'work showphone' : 'work'}>
        <Editor s={s} hidden={mobile} play={playDraft} normal={sandbox.network === '正常'} />
        <Preview
          current={s.kind}
          works={s.works}
          location={s.location}
          sandbox={sandbox}
          stale={s.stale}
          session={s.session}
        />
      </main>
      {showWorks && (
        <WorksDialog
          studio={s}
          close={() => setShowWorks(false)}
          select={(kind) => {
            setShowWorks(false)
            if (!s.dirty || kind === s.kind) setMobile(false)
            s.request(kind)
          }}
        />
      )}
      <ChangeDialog
        s={s}
        confirm={() => {
          setMobile(false)
          s.confirm()
        }}
      />
      {guide && (
        <CreatorGuide
          kind={s.kind}
          title={s.work.title}
          step={s.step}
          stale={s.stale}
          action={trialLabel(sandbox.network === '正常', s.location === s.kind)}
          close={() => setGuide(false)}
          proceed={() => {
            setGuide(false)
            if (s.stale) {
              setMobile(false)
              s.showConfigIssue()
            } else playDraft()
          }}
        />
      )}
    </>
  )
}
createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
