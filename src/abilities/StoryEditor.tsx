import { useContext, useLayoutEffect, useRef, useState } from 'react'
import {
  destinations,
  insertNode,
  makeNode,
  removeNode,
  nodeLimit,
  choiceLimit,
  type FreeStory,
  type Scene,
} from '../domain/story'
import { InlineField } from '../ui/InlineField'
import { IssueContext } from '../ui/Field'
import { Icon, Art } from '../ui/graphics'
import { Dialog } from '../ui/Dialog'

interface Props {
  story: FreeStory
  unused: Scene[]
  selected: number
  select: (id: number) => void
  commit: (next: FreeStory, id: number, key?: string) => void
}
function caption(node: Scene) {
  return node.id + ' · ' + (node.title.trim() || '未命名')
}

export function StoryEditor({ story, unused, selected, select, commit }: Props) {
  const { nodes } = story
  const index = nodes.findIndex((n) => n.id === selected)
  const active = nodes[index]
  const issue = useContext(IssueContext)
  const outline = useRef<HTMLDivElement>(null)
  const [remove, setRemove] = useState<'scene' | number | null>(null)
  const [replace, setReplace] = useState(0)
  const targets = destinations(nodes, selected)
  const full = nodes.length >= nodeLimit
  const incoming = nodes.flatMap((n) => n.choices).filter((c) => c.to === selected)
  const canRemove = index > 0 && nodes.length > 2 && (!incoming.length || targets.length > 0)
  const field = 'config.nodes.' + index + '.'
  useLayoutEffect(() => {
    if (!issue?.field.startsWith('config.nodes.')) return
    const n = nodes[Number(issue.field.split('.')[2])]
    if (n) select(n.id)
  }, [issue, nodes, select])
  useLayoutEffect(() => {
    const box = outline.current
    const item = box?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (!box || !item) return
    const bounds = box.getBoundingClientRect(),
      button = item.getBoundingClientRect()
    if (button.bottom > bounds.bottom) box.scrollTop += button.bottom - bounds.bottom + 2
    if (button.top < bounds.top) box.scrollTop += button.top - bounds.top - 2
  }, [selected])
  const targetOptions = targets.map((n) => (
    <option key={n.id} value={n.id}>
      {caption(n)}
    </option>
  ))
  function edit(change: (node: Scene) => void, key?: string) {
    const next = structuredClone(story)
    change(next.nodes[index])
    commit(next, selected, key)
  }
  function link(i: number, destination: string) {
    if (destination === 'insert' || destination === 'ending') {
      const result = insertNode(story, selected, i, destination === 'ending')
      commit(result.next, result.selected)
    } else
      edit((n) => {
        n.choices[i].to = Number(destination)
      })
  }
  function add() {
    const next = structuredClone(story)
    const choices = next.nodes[index].choices
    const label = ['回应呼叫', '查看信号', '转身离开'].find(
      (l) => !choices.some((c) => c.label.trim() === l),
    )!
    if (!full) {
      const ending = makeNode(nodes)
      next.nodes.push(ending)
      choices.push({ label, to: ending.id })
    } else if (targets.length) choices.push({ label, to: targets[0].id })
    commit(next, selected)
  }
  function confirm() {
    if (remove === 'scene') {
      const next = removeNode(story, selected, replace)
      commit(next, next.nodes[0].id)
    } else if (remove !== null)
      edit((n) => {
        n.choices.splice(remove, 1)
      })
    setRemove(null)
  }
  return (
    <div className="storyGrid">
      <aside className="outline">
        <strong>场景目录</strong>
        <div ref={outline} className="nodeList">
          {nodes.map((n, i) => (
            <button
              key={n.id}
              aria-pressed={n.id === selected}
              onClick={() => select(n.id)}
              title={caption(n)}
            >
              <span>{String(n.id).padStart(2, '0')}</span>
              <span>
                {n.title.trim() || '未命名'}
                <small>
                  {unused.includes(n)
                    ? '未接入'
                    : !i
                      ? '开场'
                      : n.choices.length
                        ? n.choices.length + ' 个选项'
                        : '结局'}
                </small>
              </span>
            </button>
          ))}
        </div>
        <select
          aria-label="切换场景"
          value={selected}
          onChange={(e) => select(Number(e.target.value))}
        >
          {nodes.map((n) => (
            <option key={n.id} value={n.id}>
              {caption(n)}
              {unused.includes(n) ? '（未接入）' : ''}
            </option>
          ))}
        </select>
      </aside>
      <div key={selected} className="nodeSheet">
        <div className="nodeTitle">
          <Art kind="harbor" />
          <div className="sceneHeading">
            <small>
              {index === 0 ? '开场' : active.choices.length ? '场景' : '结局'} ·{' '}
              {String(selected).padStart(2, '0')}
            </small>
            <InlineField
              id={field + 'title'}
              label={active.choices.length ? '场景名' : '结局名'}
              limit={10}
              value={active.title}
              onChange={(v) =>
                edit((n) => {
                  n.title = v
                }, 'title')
              }
            />
          </div>
          {index > 0 && (
            <button
              className="plain"
              aria-label="删除当前段落"
              title={canRemove ? '删除当前段落' : '需保留开场和一个可达结局'}
              disabled={!canRemove}
              onClick={() => {
                setReplace(
                  targets.find((n) => n.id === active.choices[0]?.to)?.id ?? targets[0]?.id ?? 0,
                )
                setRemove('scene')
              }}
            >
              <Icon name="trash" size={16} />
            </button>
          )}
        </div>
        <InlineField
          id={field + 'body'}
          label={active.choices.length ? '场景正文' : '结局正文'}
          limit={90}
          value={active.body}
          area
          onChange={(v) =>
            edit((n) => {
              n.body = v
            }, 'body')
          }
        />
        {active.choices.length > 0 && (
          <div className="branchHeader">
            <strong>玩家选项</strong>
            <strong>前往</strong>
          </div>
        )}
        {active.choices.map((c, i) => (
          <div className="branchRow" key={active.choices.length + '-' + i}>
            <span className="branchLetter" aria-hidden="true">
              {'ABC'[i]}
            </span>
            <InlineField
              id={field + 'choices.' + i + '.label'}
              label={'选项 ' + (i + 1)}
              value={c.label}
              limit={10}
              onChange={(v) =>
                edit((n) => {
                  n.choices[i].label = v
                }, 'label' + i)
              }
            />
            <Icon name="arrow" size={14} />
            <select
              aria-label={'选项 ' + (i + 1) + ' 的去向'}
              value={c.to}
              onChange={(e) => link(i, e.target.value)}
            >
              <optgroup label="扩展这条路线">
                <option disabled={full} value="insert">
                  ＋ 插入场景
                </option>
                <option disabled={full} value="ending">
                  ＋ 新建结局
                </option>
              </optgroup>
              <optgroup label="连接已有内容">{targetOptions}</optgroup>
            </select>
            <button
              aria-label={'删除选项 ' + (i + 1)}
              className="plain"
              disabled={!index && active.choices.length === 1}
              onClick={() => setRemove(i)}
            >
              <Icon name="x" size={15} />
            </button>
          </div>
        ))}
        {active.choices.length < choiceLimit && (
          <button className="addBranch" disabled={full && !targets.length} onClick={add}>
            {active.choices.length ? '＋ 添加选项' : '＋ 续写这个结局'}
          </button>
        )}
        <small>
          {full
            ? `已达 ${nodeLimit} 段上限，可连接已有场景。`
            : active.choices.length
              ? '点文字编辑，点去向插入场景或连接结局。'
              : '续写后，这个结局会变成可选择的场景。'}
        </small>
      </div>
      {remove !== null && (
        <Dialog
          title={remove === 'scene' ? '删除「' + active.title + '」？' : '删除这个选项？'}
          close={() => setRemove(null)}
          label="确认删除"
          confirm={confirm}
        >
          {remove === 'scene' ? (
            incoming.length ? (
              <div className="reconnect">
                <label htmlFor="replacement">
                  有 {incoming.length} 条路线通往这里，删除后改为前往
                </label>
                <select
                  id="replacement"
                  value={replace}
                  onChange={(e) => setReplace(Number(e.target.value))}
                >
                  {targetOptions}
                </select>
              </div>
            ) : (
              <p>这个段落会从草稿中移除。</p>
            )
          ) : (
            <p>
              将移除「{active.choices[remove].label}」。
              {active.choices.length === 1 ? '本段将成为结局。' : ''}原先指向的段落会保留。
            </p>
          )}
        </Dialog>
      )}
    </div>
  )
}
