import { useLayoutEffect, useRef, useState } from 'react'
import type { PlayerProps } from '../domain/model'
import { storyProgress, type Scene } from '../domain/story'
import { toFreeStory } from '../domain/rules'
import { Icon } from '../ui/graphics'
import { SessionReader } from './SessionReader'

function follow(nodes: Scene[], path: number[]) {
  let current = nodes[0]
  const trail: string[] = []
  for (const index of path) {
    const choice = current.choices[index]
    trail.push(choice.label)
    current = nodes.find((n) => n.id === choice.to)!
  }
  return { current, trail }
}
function Trail({
  labels,
  locked,
  onRewind,
}: {
  labels: string[]
  locked: boolean
  onRewind: (index: number) => void
}) {
  return (
    <div className="trail">
      <small>点击下方任一步，回到该幕改选</small>
      <ol>
        {labels.map((label, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={locked}
              aria-label={'回到第 ' + (i + 1) + ' 幕，改选「' + label + '」'}
              onClick={() => onRewind(i)}
            >
              <span data-step={String(i + 1).padStart(2, '0')} aria-hidden="true" />
              {label}
              <Icon name="undo" size={16} />
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function HarborPlayer({ value, emit }: PlayerProps<'harbor'>) {
  const free = 'nodes' in value
  const { nodes } = toFreeStory(value)
  // 按选项序号记路线，允许多条分支汇合到同一段。文字更新时从当前作品重读。
  const [path, setPath] = useState<number[]>([])
  const { current, trail } = follow(nodes, path)
  const [endings, setEndings] = useState<{ id: number; path: number[] }[]>([])
  const [visited, setVisited] = useState<Set<string>>(() => new Set())
  const { reachableEndings: total } = storyProgress(nodes)
  const [locked, setLocked] = useState(false)
  const guard = useRef(false)
  const sceneBody = useRef<HTMLHeadingElement>(null)
  const focusScene = useRef(false)
  useLayoutEffect(() => {
    if (!focusScene.current) return
    focusScene.current = false
    sceneBody.current?.focus({ preventScroll: true })
    sceneBody.current?.scrollIntoView({ block: 'nearest' })
  }, [path])
  useLayoutEffect(() => {
    if (!locked) return
    const timer = setTimeout(() => {
      guard.current = false
      setLocked(false)
    }, 280)
    return () => clearTimeout(timer)
  }, [locked])
  function move(choices: number[]) {
    guard.current = true
    setLocked(true)
    setPath(choices)
  }
  function rewind(route: number[], index: number, closeReader?: () => void) {
    if (guard.current) return
    focusScene.current = true
    closeReader?.()
    move(route.slice(0, index))
    emit('rewindStory', { chapter: index + 1, fromArchive: !!closeReader })
  }
  function choose(i: number) {
    if (guard.current) return
    const next = nodes.find((n) => n.id === current.choices[i].to)!
    emit('chooseBranch', { sceneId: free ? current.id : path.length + 1, choiceId: i })
    const route = [...path, i]
    setVisited((prev) => new Set(prev).add(current.id + '-' + i))
    move(route)
    if (!next.choices.length) {
      setEndings((prev) => [{ id: next.id, path: route }, ...prev.filter((x) => x.id !== next.id)])
      emit('reachEnding', { endingId: free ? next.id : next.id - 4 })
    }
  }
  return (
    <SessionReader
      label="结局"
      title="已解锁结局"
      count={endings.length}
      total={total}
      onOpen={() => emit('openEndings', { count: endings.length, total })}
      renderPage={(index, closeReader) => {
        const ending = follow(nodes, endings[index].path)
        return (
          <>
            <h3>{ending.current.title}</h3>
            <p>{ending.current.body}</p>
            <Trail
              labels={ending.trail}
              locked={locked}
              onRewind={(i) => rewind(endings[index].path, i, closeReader)}
            />
          </>
        )
      }}
    >
      {(bookButton) => (
        <>
          <div className="activity storyActivity">
            <div className="scene" key={current.id} aria-live="polite">
              {current.choices.length ? (
                <>
                  <div className="chapter">
                    <span>{'第 ' + (path.length + 1) + ' 幕'}</span>
                    <strong>{current.title}</strong>
                  </div>
                  <h3 ref={sceneBody} tabIndex={0}>
                    {current.body}
                  </h3>
                  <div className="storyChoices">
                    {current.choices.map((c, i) => (
                      <button
                        key={i}
                        aria-label={c.label}
                        aria-description={visited.has(current.id + '-' + i) ? '已选过' : undefined}
                        disabled={locked}
                        onClick={() => choose(i)}
                      >
                        <span aria-hidden="true">{'ABC'[i]}</span>
                        {c.label}
                        {visited.has(current.id + '-' + i) ? (
                          <span className="explored" aria-label="已选过" role="img">
                            <Icon name="check" size={17} />
                          </span>
                        ) : (
                          <Icon name="right" size={18} />
                        )}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="message" tabIndex={0}>
                  <div className="endingTitle">
                    <small>故事结局</small>
                    <strong>{current.title}</strong>
                  </div>
                  <p>{current.body}</p>
                  <Trail labels={trail} locked={locked} onRewind={(i) => rewind(path, i)} />
                </div>
              )}
            </div>
          </div>
          <div className="phonebottom storyNav">
            <button
              className="action"
              disabled={!path.length || locked}
              onClick={() => {
                if (guard.current) return
                move(path.slice(0, -1))
                emit('backScene', { depth: path.length })
              }}
            >
              上一步
            </button>
            {bookButton}
            <button
              className="action"
              disabled={!path.length || locked}
              onClick={() => {
                if (guard.current) return
                move([])
                emit('restartStory', {})
              }}
            >
              重新开始
            </button>
          </div>
        </>
      )}
    </SessionReader>
  )
}
