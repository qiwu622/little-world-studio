import { changedFields, playSummary, wakeMatches } from '../src/domain/review'
import { loadDraft, writeDraft, draftKey, type Snapshot } from '../src/storage/drafts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultFor, kinds, templates } from '../src/domain/catalog'
import { validate, readConfig } from '../src/domain/validation'
import { loadSlot, saveSlot } from '../src/storage/publications'

import { toFreeStory, playRevision, type Story } from '../src/domain/rules'
import {
  insertNode,
  removeNode,
  storyProgress,
  freeStorySchema,
  type FreeStory,
} from '../src/domain/story'

function memory() {
  const entries = new Map<string, string>()
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    removeItem: (key: string) => {
      entries.delete(key)
    },
    setItem: (key: string, s: string) => {
      entries.set(key, s)
    },
  }
}
test('内置模板能通过校验，分区不决定玩法类型', () => {
  for (const k of kinds) assert.ok(validate({ ...templates[k], category: '游戏屋' }, k).ok)
  assert.ok(!validate(templates.letter, 'radio').ok)
  assert.ok(!validate({ ...templates.letter, title: '   ' }, 'letter').ok)
})
test('区分语法、重复标签、错误结构和键位范围', () => {
  const letter = defaultFor('letter')
  const malformed = readConfig('{"kind":', letter)
  assert.ok(!malformed.ok && malformed.issue.text.includes('语法'))
  assert.ok(!readConfig('null', letter).ok)
  if (letter.config.kind === 'letter') letter.config.moods[0].label = letter.config.moods[1].label
  assert.ok(!validate(letter, 'letter').ok)
  for (const notes of [
    [1, 2],
    [0, 1, 2],
    [1, 2, 5],
    [1, 2, 3.5],
    ['2', 2, 4],
  ]) {
    assert.ok(!readConfig(JSON.stringify({ kind: 'radio', notes }), templates.radio).ok)
  }
  assert.ok(readConfig('{"kind":"radio","notes":[2,2,4]}', templates.radio).ok)
})
test('已保存 A 后非法草稿 B 不覆盖 A，合法原文优先于预览', () => {
  const db = memory(),
    start = loadSlot('radio', db)
  const saved = saveSlot(
    'radio',
    start,
    { ...start.work, title: '版本 A' },
    '{"kind":"radio","notes":[1,1,1]}',
    db,
  )
  assert.deepEqual(saved.work.config, { kind: 'radio', notes: [1, 1, 1] })
  for (const raw of ['{', '{"kind":"radio","notes":[]}']) {
    assert.throws(() => saveSlot('radio', saved, { ...saved.work, title: 'B' }, raw, db))
  }
  assert.deepEqual(loadSlot('radio', db), saved)
  assert.equal(loadSlot('letter', db).token, null)
  assert.throws(() => saveSlot('radio', start, start.work, null, db), /更改/)
})
test('坏存档、未知版本、无写入权限均不返回成功', () => {
  for (const data of [
    '{',
    '{"version":2}',
    JSON.stringify({ version: 1, work: templates.radio }),
  ]) {
    const db = { getItem: () => data, setItem: () => assert.fail('不应写入') }
    const slot = loadSlot('letter', db)
    assert.ok(slot.warning)
    assert.throws(() => saveSlot('letter', slot, slot.work, null, db), /更改/)
  }
  const db = {
    getItem: () => null,
    setItem: () => {
      throw new Error('quota')
    },
  }
  const slot = loadSlot('letter', db)
  assert.throws(() => saveSlot('letter', slot, slot.work, null, db), /失败/)
})

test('兼容旧配置，限制新增心情数量、速度、轮换文案及路线下标', () => {
  for (const k of kinds) {
    const work = defaultFor(k)
    assert.deepEqual(
      loadSlot(k, {
        getItem: () => JSON.stringify({ version: 1, work }),
        setItem: () => assert.fail(),
      }).work,
      work,
    )
  }
  const m = templates.letter.config.moods
  for (const moods of [[m[0]], [...m, ...m], [{ ...m[0], alternate: ' ' }, m[1]]]) {
    assert.ok(
      !readConfig(JSON.stringify({ ...templates.letter.config, moods }), templates.letter).ok,
    )
  }
  for (const bpm of [0, 74, 181, 93.5]) {
    assert.ok(!readConfig(JSON.stringify({ ...templates.radio.config, bpm }), templates.radio).ok)
  }
  for (const routes of [
    [
      [0, 1],
      [0, 3],
    ],
    [[0, 0]],
    [
      [-1, 2],
      [0, 1],
    ],
  ]) {
    assert.ok(
      !readConfig(JSON.stringify({ ...templates.harbor.config, routes }), templates.harbor).ok,
    )
  }
})

test('旧剧本四条自定义路线转换前后等价，未发布时不改写存档', () => {
  const db = memory()
  const story: Story = {
    ...templates.harbor.config,
    scenes: ['海雾', '星光'],
    routes: [
      [2, 1],
      [0, 2],
    ],
  }
  const saved = saveSlot(
    'harbor',
    loadSlot('harbor', db),
    { ...templates.harbor, config: story },
    null,
    db,
  )
  const free = toFreeStory(story)
  assert.equal(playRevision(story), playRevision(free))
  const end = [2, 1, 0, 2]
  for (const edge of free.nodes[0].choices) {
    const next = free.nodes.find((n) => n.id === edge.to)!
    assert.equal(next.body, edge.to === 2 ? '海雾' : '星光')
    for (const c of next.choices)
      assert.equal(free.nodes.find((n) => n.id === c.to)!.body, story.endings[end.shift()!].body)
  }
  assert.deepEqual(loadSlot('harbor', db), saved)
  const updated = saveSlot('harbor', saved, { ...saved.work, config: free }, null, db)
  assert.notEqual(saved.token, updated.token)
  assert.deepEqual(loadSlot('harbor', db).work.config, free)
})
test('插入与删除不破坏相邻分支，合流可用并识别备用内容', () => {
  const from = toFreeStory(templates.harbor.config)
  const { next, selected } = insertNode(from, 1, 0, false)
  assert.equal(next.nodes[0].choices[1].to, 3)
  assert.equal(next.nodes.at(-1)!.choices[0].to, 2)
  assert.equal(storyProgress(next.nodes).unused.length, 0)
  assert.throws(() => removeNode(next, selected, 1))
  assert.throws(() => removeNode(next, 1, 2))
  assert.deepEqual(removeNode(next, selected, 2), from)
  const { next: branch } = insertNode(from, 1, 0, true)
  const { unused, totalEndings, reachableEndings } = storyProgress(branch.nodes)
  assert.deepEqual(
    unused.map((n) => n.id),
    [2, 4],
  )
  assert.equal(totalEndings, 4)
  assert.equal(reachableEndings, 3)
  assert.equal(toFreeStory(branch), branch)
  assert.ok(freeStorySchema.safeParse(branch).success)
})
test('JSON 与发布入口拦截循环、断链、重复和数量越界，保留原作品', () => {
  const db = memory()
  const stored = saveSlot('harbor', loadSlot('harbor', db), templates.harbor, null, db)
  const bad: Array<[(f: FreeStory) => void, RegExp]> = [
    [(s) => (s.nodes[1].choices[0].to = 1), /循环/],
    [(s) => (s.nodes[2].choices[1].to = 999), /找不到/],
    [(s) => (s.nodes[1].id = 1), /编号重复/],
    [(s) => (s.nodes[0].choices[1].label = s.nodes[0].choices[0].label), /同名/],
    [(s) => (s.nodes[0].choices = []), /开场/],
    [(s) => s.nodes[0].choices.push({ label: '三', to: 4 }, { label: '四', to: 5 }), /最多 3/],
    [(s) => s.nodes.push(...structuredClone(s.nodes), s.nodes[0]), /最多 12/],
  ]
  for (const [change, error] of bad) {
    const free = toFreeStory(templates.harbor.config)
    change(free)
    const raw = JSON.stringify(free)
    const check = readConfig(raw, templates.harbor)
    assert.ok(!check.ok)
    assert.match(check.issue.text, error)
    assert.throws(() => saveSlot('harbor', stored, stored.work, raw, db), error)
    assert.deepEqual(loadSlot('harbor', db), stored)
  }
})

test('草稿允许未完成表单，损坏记录与错误类型不可播放，拒绝覆盖新值', () => {
  const db = memory()
  const work = defaultFor('letter')
  const runnable = structuredClone(work.config)
  if (work.config.kind !== 'letter') assert.fail()
  work.config.moods[0].reply = ''
  const snap: Snapshot = {
    version: 1,
    step: 1,
    baseline: null,
    draft: { work, raw: null, runnable },
  }
  const token = writeDraft(snap, null, db)
  assert.deepEqual(loadDraft(db).snapshot, snap)
  assert.ok(!validate(work, 'letter').ok)
  for (const data of [
    '{',
    JSON.stringify({ ...snap, version: 2 }),
    JSON.stringify({ ...snap, draft: { ...snap.draft, runnable: templates.radio.config } }),
    JSON.stringify({ ...snap, draft: { ...snap.draft, runnable: work.config } }),
  ]) {
    db.setItem(draftKey, data)
    assert.ok(loadDraft(db).warning)
    assert.throws(() => writeDraft(null, token, db))
    assert.equal(db.getItem(draftKey), data)
  }
})

test('发布核对使用实际玩法，备用段落不计入可达结局', () => {
  const letter = defaultFor('letter')
  assert.equal(letter.config.kind, 'letter')
  letter.config.moods[1].alternate = '第二封'
  assert.match(playSummary(letter.config).detail, /3 种心情 · 4 封回信/)
  assert.deepEqual(changedFields(letter, templates.letter), ['玩法'])
  assert.deepEqual(changedFields(defaultFor('radio'), templates.radio), [])
  assert.match(playSummary(templates.radio.config).detail, /3 拍 · 126 BPM · 顺序复奏/)
  const story: Story = {
    ...templates.harbor.config,
    routes: [
      [0, 0],
      [0, 0],
    ],
  }
  const summary = playSummary(story)
  assert.equal(summary.detail, '3 个场景 · 1 个可达结局')
  assert.deepEqual(summary.unused, ['空港', '天亮'])
  const free = toFreeStory(story)
  assert.deepEqual(playSummary(free), summary)
  free.nodes[0].choices.splice(1, 1)
  assert.equal(playSummary(free).detail, '2 个场景 · 1 个可达结局')
  assert.equal(playSummary(free).unused.length, 3)
})
test('唤醒词整句匹配，支持重名和空白反例', () => {
  const works = [
    templates.letter,
    { ...templates.radio, wake: ' ' + templates.letter.wake + ' ' },
    { ...templates.harbor, wake: '' },
  ]
  assert.equal(wakeMatches(works, templates.letter.wake + ' ').length, 2)
  assert.deepEqual(wakeMatches(works, '  '), [])
  assert.deepEqual(wakeMatches(works, templates.letter.wake.slice(1)), [])
})

test('旧版快照可并入多稿，重复模板和损坏的非当前稿都拒绝写入', () => {
  const store = memory()
  const work = defaultFor('letter')
  work.title = '迁移前的标题'
  const legacy: Snapshot = {
    version: 1,
    step: 1,
    baseline: null,
    draft: { work, runnable: work.config, raw: '{' },
  }
  const old = writeDraft(legacy, null, store)
  const loaded = loadDraft(store)
  assert.deepEqual(loaded.snapshot, legacy)
  const radio = defaultFor('radio')
  const second: Snapshot = {
    version: 1,
    step: 0,
    baseline: null,
    draft: { work: radio, runnable: radio.config, raw: null },
  }
  const token = writeDraft(
    { version: 2, active: 'radio', drafts: [loaded.snapshot!, second] },
    old,
    store,
  )
  assert.deepEqual(loadDraft(store).parked, [legacy])
  assert.deepEqual(loadDraft(store).snapshot, second)
  for (const invalid of [
    second,
    { ...legacy, step: 2 },
    { ...legacy, draft: { ...legacy.draft, runnable: radio.config } },
  ]) {
    assert.throws(() =>
      writeDraft({ version: 2, active: 'radio', drafts: [second, invalid] }, token, store),
    )
    assert.equal(store.getItem(draftKey), token)
  }
  assert.throws(() => writeDraft(null, old, store))
  assert.equal(store.getItem(draftKey), token)
})
