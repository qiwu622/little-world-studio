import { HistoryButtons } from '../ui/HistoryButtons'
import { Review, type TrialProps, type Jump } from './Review'
import { useLayoutEffect, useRef, useState } from 'react'
import { labels } from '../abilities'
import { IssueContext } from '../ui/Field'
import { Dialog } from '../ui/Dialog'
import { Icon } from '../ui/graphics'
import { Basic, Gameplay } from './StepForms'
import type { Studio } from './useStudio'

export function Editor({ s, hidden, play, normal }: { s: Studio; hidden: boolean } & TrialProps) {
  const [jump, setJump] = useState<Jump | null>(null)
  const { step, issue, go } = s
  const scroll = useRef<HTMLDivElement>(null)
  const view = s.kind + '-' + step
  const previous = useRef(view),
    positions = useRef(new Map<string, number>()),
    offset = useRef(0)
  useLayoutEffect(() => {
    const node = scroll.current!
    if (hidden && !node.clientHeight) return
    if (previous.current !== view) {
      positions.current.set(previous.current, offset.current)
      offset.current = positions.current.get(view) ?? 0
      previous.current = view
      document.getElementById('step-' + step)?.focus({ preventScroll: true })
    }
    // 保留滚动容器，只在切步骤或从窄屏预览返回时恢复位置。
    node.scrollTop = offset.current
  }, [view, step, hidden])
  useLayoutEffect(() => {
    if (!issue && !jump) return
    // 嵌套编辑区先切换到出错的心情或场景，再把焦点交给实际字段。
    const frame = requestAnimationFrame(() => {
      const el = document.getElementById('field-' + (issue?.field ?? jump))
      el?.focus({ preventScroll: true })
      el?.closest('.field,.raw,.beats')?.scrollIntoView({ block: 'nearest' })
      if (jump) setJump(null)
    })
    return () => cancelAnimationFrame(frame)
  }, [issue, jump])
  function jumpTo(field: Jump) {
    setJump(field)
    go(field === 'wake' ? 1 : 0)
  }
  const steps = [
    { title: '选择模板与外观', panel: <Basic s={s} /> },
    {
      title: labels[s.kind].step,
      panel: (
        <Gameplay key={s.session + '-' + s.history.revision} s={s} focusWake={jump === 'wake'} />
      ),
    },
    { title: '检查并发布', panel: <Review s={s} play={play} normal={normal} jump={jumpTo} /> },
  ]
  return (
    <IssueContext.Provider value={issue}>
      <section className="edit" onBlur={s.history.separate} aria-label="创建互动能力">
        {s.recovered && (
          <div className="resumeBar">
            <span role="status">
              {s.conflict ? '草稿已恢复，本机版本有更新' : '已恢复本页未发布的草稿'}
            </span>
            <button onClick={s.discard}>放弃草稿</button>
          </div>
        )}
        <div
          className="scroll"
          ref={scroll}
          onScroll={(e) => {
            if (e.currentTarget.clientHeight) offset.current = e.currentTarget.scrollTop
          }}
        >
          <div className="inner">
            <div className="ctitle">
              <h1>创建互动能力</h1>
              <div className="historyTools">
                <small>
                  第 {step + 1} 步，共 {steps.length} 步
                </small>
                <HistoryButtons subject="上次编辑" history={s.history} travel={s.history.travel} />
              </div>
            </div>
            {steps.map(({ title, panel }, i) => (
              <div key={i} className={'part ' + (step === i ? 'active' : '')}>
                <button
                  className="acc"
                  id={'step-' + i}
                  aria-expanded={i === step}
                  aria-disabled={step === i}
                  aria-controls={'form' + i}
                  onClick={() => go(i)}
                >
                  <span>{step > i ? <Icon name="check" size={16} /> : i + 1}</span>
                  {title}
                  <div className="grow" />
                  <Icon name={step === i ? 'down' : 'right'} size={17} />
                </button>
                <div id={'form' + i} className="form" hidden={step !== i}>
                  {step === i && panel}
                </div>
              </div>
            ))}
          </div>
        </div>
        <footer>
          <div className="inner">
            {s.status && (
              <div className="notice" role="alert">
                {s.status}
              </div>
            )}
            <div className="row">
              <button className="reset" onClick={s.reset}>
                <Icon name="reset" size={16} />
                重置模板
              </button>
              <div className="grow" />
              {step > 0 && (
                <button className="prev" onClick={() => go(step - 1)}>
                  上一步
                </button>
              )}
              <button
                className="primary"
                onKeyDown={(event) => {
                  if (event.repeat && event.key === 'Enter') event.preventDefault()
                }}
                onClick={(event) => {
                  // 主按钮在相邻步骤位置相同。一次双击只前进一步，键盘激活的 detail 为 0。
                  if (event.detail <= 1) go(step + 1)
                }}
              >
                {step === 2 ? '发布到本机' : steps[step + 1].title}
                <Icon name={step === 2 ? 'send' : 'arrow'} size={17} />
              </button>
            </div>
          </div>
        </footer>
        {s.dialog === 'overwrite' && (
          <Dialog
            title="本机版本已更改"
            close={s.dismiss}
            label="确认覆盖"
            confirm={s.confirmOverwrite}
          >
            <p>
              恢复的草稿基于更早的版本。继续发布会将此模板的本机版本替换为「{s.work.title}
              」。取消可保留草稿。
            </p>
          </Dialog>
        )}
        {s.dialog === 'published' && (
          <Dialog title="已发布到本机" close={s.dismiss}>
            <p>「{s.work.title}」已保存在当前浏览器。可以从「我的作品」继续编辑。</p>
            <div className="publishActions">
              <button
                onClick={() => {
                  s.dismiss()
                  go(0)
                }}
              >
                继续编辑
              </button>
              <button
                className="primary"
                onClick={() => {
                  s.dismiss()
                  play()
                }}
              >
                <Icon name="play" size={16} />
                {normal ? '试玩发布版' : '恢复正常并试玩'}
              </button>
            </div>
          </Dialog>
        )}
      </section>
    </IssueContext.Provider>
  )
}
