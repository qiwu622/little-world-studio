import { HistoryButtons } from '../ui/HistoryButtons'
import { useState, useLayoutEffect, useContext } from 'react'
import type { ConfigOf, EditorProps } from '../domain/model'
import { templates } from '../domain/catalog'
import { storyRoutes, storyScenes, toFreeStory, type Story } from '../domain/rules'
import { InlineField } from '../ui/InlineField'
import { IssueContext } from '../ui/Field'
import { Icon, Art } from '../ui/graphics'
import { useHistory, type Direction } from '../ui/useHistory'
import { StoryEditor } from './StoryEditor'
import { storyProgress } from '../domain/story'

type Version = { story: ConfigOf<'harbor'>; selected: number }
export function HarborEditor({ value, update }: EditorProps<'harbor'>) {
  const [selected, select] = useState('nodes' in value ? value.nodes[0].id : 1)
  const history = useHistory<Version>()
  const current = { story: value, selected }
  function commit(story: ConfigOf<'harbor'>, id: number, key?: string) {
    history.record(current, key)
    select(id)
    update(story)
  }
  function travel(direction: Direction) {
    const entry = history.travel(direction, () => current)
    if (!entry) return
    select(entry.selected)
    update(entry.story)
  }
  const free = 'nodes' in value
  const progress = free ? storyProgress(value.nodes) : null
  const unused = progress?.unused ?? []
  return (
    <div className="storyDesk" onBlur={history.separate}>
      <div className="storyTop">
        {free ? (
          <strong>自由编排</strong>
        ) : (
          <button className="openFree" onClick={() => commit(toFreeStory(value), 1)}>
            <Icon name="film" size={16} />
            自由编排
            <Icon name="right" size={14} />
          </button>
        )}
        {free ? (
          <small>
            {value.nodes.length} 段 · {progress?.totalEndings} 个结局
            {unused.length > 0 && ' · ' + unused.length + ' 段未接入'}
          </small>
        ) : (
          <small>沿用当前内容，增添场景与结局</small>
        )}
        {(free || history.canRedo) && (
          <div className="storyHistory">
            <HistoryButtons subject="剧情修改" history={history} travel={travel} size={15} />
          </div>
        )}
      </div>
      {free ? (
        <StoryEditor
          story={value}
          unused={unused}
          selected={selected}
          select={select}
          commit={commit}
        />
      ) : (
        <ClassicEditor
          value={value}
          update={(v) => {
            history.clear()
            update(v)
          }}
        />
      )}
    </div>
  )
}

const sections = ['第一幕', '第二幕', '结局', '路线']
function ClassicEditor({ value, update }: { value: Story; update: (v: Story) => void }) {
  const [tab, setTab] = useState(0)
  const [entry, setEntry] = useState(0)
  const [ending, setEnding] = useState(0)
  const issue = useContext(IssueContext)
  useLayoutEffect(() => {
    if (!issue?.field.startsWith('config.')) return
    const [, field, i] = issue.field.split('.')
    if (field === 'endings') {
      setTab(2)
      setEnding(+i)
    } else if (field === 'scenes' || field === 'second') {
      setTab(1)
      if (field === 'scenes') setEntry(+i)
    } else setTab(0)
  }, [issue])
  const initial = templates.harbor.config
  const scenes = storyScenes(value)
  const routes = storyRoutes(value)
  const scene = tab === 0 ? 'first' : 'second'
  function edit(change: (draft: Story) => void) {
    const draft = structuredClone(value)
    change(draft)
    update(draft)
  }
  return (
    <div className="composer">
      <div className="switches storyTabs" role="group" aria-label="编辑场景">
        {sections.map((title, i) => (
          <button key={title} aria-pressed={tab === i} onClick={() => setTab(i)}>
            {title}
          </button>
        ))}
      </div>
      {tab < 2 ? (
        <div key={tab} className="storyForm">
          {tab === 0 ? (
            <div className="opening">
              <Art kind="harbor" />
              <div>
                <small>第一幕 · 开场白</small>
                <InlineField
                  id="config.intro"
                  label="开场白"
                  value={value.intro}
                  original={initial.intro}
                  limit={70}
                  area
                  onChange={(intro) => update({ ...value, intro })}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="switches choiceTabs">
                <strong>上一幕选了</strong>
                {value.first.map((label, i) => (
                  <button key={i} aria-pressed={entry === i} onClick={() => setEntry(i)}>
                    {label || '选项 ' + (i + 1)}
                  </button>
                ))}
              </div>
              <InlineField
                key={entry}
                id={'config.scenes.' + entry}
                label="接下来发生的事"
                value={scenes[entry]}
                original={storyScenes(initial)[entry]}
                limit={70}
                area
                onChange={(v) =>
                  edit((draft) => {
                    draft.scenes ??= storyScenes(draft)
                    draft.scenes[entry] = v
                  })
                }
              />
            </>
          )}
          <div className="storyOptions">
            <strong>{tab ? '共同选项' : '玩家选项'}</strong>
            {value[scene].map((v, i) => (
              <div className="storyOption" key={i}>
                <span className="branchLetter" aria-hidden="true">
                  {'AB'[i]}
                </span>
                <InlineField
                  label={(tab ? '共同选项 ' : '选项 ') + 'AB'[i]}
                  id={`config.${scene}.${i}`}
                  limit={10}
                  value={v}
                  original={initial[scene][i]}
                  onChange={(text) =>
                    edit((draft) => {
                      draft[scene][i] = text
                    })
                  }
                />
              </div>
            ))}
          </div>
          <div className="line storyNext">
            <small>{tab ? '两次选择共同决定结局' : '每个选项都能写一段后续'}</small>
            <button onClick={() => setTab(tab ? 3 : 1)}>
              {tab ? '设定路线' : '写第二幕'}
              <Icon name="arrow" size={15} />
            </button>
          </div>
        </div>
      ) : tab === 2 ? (
        <div className="storyForm">
          <div className="switches choiceTabs">
            {value.endings.map((v, i) => (
              <button key={i} aria-pressed={ending === i} onClick={() => setEnding(i)}>
                {v.title.trim() || '结局 ' + (i + 1)}
              </button>
            ))}
          </div>
          {(['title', 'body'] as const).map((k) => (
            <InlineField
              key={ending + k}
              label={k === 'title' ? '结局标题' : '结局正文'}
              id={`config.endings.${ending}.${k}`}
              area={k === 'body'}
              value={value.endings[ending][k]}
              original={initial.endings[ending][k]}
              limit={k === 'title' ? 10 : 90}
              onChange={(v) =>
                edit((draft) => {
                  draft.endings[ending][k] = v
                })
              }
            />
          ))}
          <div className="line storyNext">
            <small>{routes.flat().filter((id) => id === ending).length} 条路线通向这个结局</small>
            <button onClick={() => setTab(3)}>
              设定路线
              <Icon name="arrow" size={15} />
            </button>
          </div>
        </div>
      ) : (
        <div className="routes">
          <div className="routeTitle">
            <strong>第一幕</strong>
            <strong>第二幕</strong>
            <strong>到达结局</strong>
          </div>
          {value.first.map((a, i) => (
            <div className="routeGroup" key={i}>
              <strong>{a || '选项 ' + (i + 1)}</strong>
              {value.second.map((b, j) => (
                <div className="routePath" key={j}>
                  <span>{b || '选项 ' + (j + 1)}</span>
                  <Icon name="arrow" size={15} />
                  <select
                    aria-label={a + '、' + b + ' 的结局'}
                    value={routes[i][j]}
                    onChange={(e) =>
                      edit((draft) => {
                        draft.routes ??= storyRoutes(draft)
                        draft.routes[i][j] = Number(e.target.value)
                      })
                    }
                  >
                    {value.endings.map((x, n) => (
                      <option key={n} value={n}>
                        {n + 1} · {x.title || '未命名'}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          ))}
          <small>在手机里按顺序选择两次，检查结局是否符合预期。</small>
        </div>
      )}
    </div>
  )
}
