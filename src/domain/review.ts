import type { Work, Config } from './model'
import { defaultTempo, toFreeStory } from './rules'
import { storyProgress } from './story'

export function wakeMatches(works: Work[], phrase: string) {
  const term = phrase.trim()
  return term ? works.filter((w) => w.wake.trim() === term) : []
}

const fields = {
  title: '名称',
  desc: '简介',
  category: '分区',
  icon: '图标',
  theme: '配色',
  wake: '唤醒词',
  config: '玩法',
} satisfies Record<keyof Work, string>

export function changedFields(work: Work, baseline: Work) {
  return (Object.keys(fields) as (keyof Work)[])
    .filter((k) => JSON.stringify(work[k]) !== JSON.stringify(baseline[k]))
    .map((k) => fields[k])
}

export function playSummary(config: Config): { detail: string; unused: string[] } {
  switch (config.kind) {
    case 'letter': {
      const moods = config.moods.length
      const letters = moods + config.moods.filter((m) => m.alternate).length
      return {
        detail: moods + ' 种心情 · ' + letters + ' 封回信 · 署名 ' + config.signature,
        unused: [],
      }
    }
    case 'radio':
      return {
        detail:
          config.notes.length +
          ' 拍 · ' +
          (config.bpm ?? defaultTempo) +
          ' BPM · ' +
          (config.reverse ? '倒序复奏' : '顺序复奏'),
        unused: [],
      }
    case 'harbor': {
      const { seen, unused, reachableEndings: endings } = storyProgress(toFreeStory(config).nodes)
      return {
        detail: seen.size - endings + ' 个场景 · ' + endings + ' 个可达结局',
        unused: unused.map((n) => n.title),
      }
    }
  }
}
