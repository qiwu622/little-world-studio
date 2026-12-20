import type { Config, ConfigOf } from './model'
import type { FreeStory } from './story'

export const defaultTempo = 126
export function challenge(value: ConfigOf<'radio'>) {
  return value.reverse ? [...value.notes].reverse() : value.notes
}

export type Story = Exclude<ConfigOf<'harbor'>, FreeStory>
export function storyRoutes(value: Story): NonNullable<Story['routes']> {
  return (
    value.routes ?? [
      [0, 2],
      [1, 2],
    ]
  )
}
export function storyScenes(value: Story): NonNullable<Story['scenes']> {
  return (
    value.scenes ?? [
      '在旧档案中查到了船号。渡轮还在雾中，下一步怎么做？',
      '灯光穿过浓雾，船的来历仍是个谜。下一步怎么做？',
    ]
  )
}

export function toFreeStory(value: ConfigOf<'harbor'>): FreeStory {
  if ('nodes' in value) return value
  const routes = storyRoutes(value)
  const scenes = storyScenes(value)
  return {
    kind: 'harbor',
    mode: 'free',
    nodes: [
      {
        id: 1,
        title: '灯塔值班',
        body: value.intro,
        choices: value.first.map((label, i) => ({ label, to: i + 2 })),
      },
      ...scenes.map((body, i) => ({
        id: i + 2,
        title: value.first[i],
        body,
        choices: value.second.map((label, j) => ({ label, to: 4 + routes[i][j] })),
      })),
      ...value.endings.map((end, i) => ({ id: i + 4, ...end, choices: [] })),
    ],
  }
}

export function playRevision(config: Config) {
  if (config.kind !== 'harbor') return JSON.stringify(config)
  const story = toFreeStory(config)
  return JSON.stringify(story.nodes.map((n) => [n.id, n.choices.map((c) => c.to)]))
}
