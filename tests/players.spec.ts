import { expect, test, type Page } from '@playwright/test'
import type { Config } from '../src/domain/model'
import { kinds } from '../src/domain/catalog'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const phone = (p: Page, name: string) =>
  p.locator('.phone').getByRole('button', { name, exact: true })
async function play(p: Page, config: Config) {
  await p.goto('/')
  await p.locator('.cards button').nth(kinds.indexOf(config.kind)).click()
  await p.locator('footer .primary').click()
  await button(p, '编辑 JSON').click()
  await p.locator('#field-raw').fill(JSON.stringify(config))
  await expect(p.locator('#rawError')).toBeEmpty()
  if (await button(p, '手机预览').isVisible()) await button(p, '手机预览').click()
  await p.locator('.featured').click()
}
test('长信可提前读完，轮换编号、五种心情和深色模式保持一致', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 })
  const reply = '一封回信'.repeat(25)
  await play(p, {
    kind: 'letter',
    signature: '来自海边的小宁',
    moods: ['很累', '想念', '兴奋', '下班了', '期待'].map((label) => ({
      label,
      reply,
      alternate: '又见面了',
    })),
  })
  const paper = p.locator('.replyPaper')
  const start = (await phone(p, '期待').boundingBox())!.y
  await phone(p, '收一封回信').click()
  await expect(paper).toHaveAttribute('aria-busy', 'true')
  await phone(p, '显示全文').click()
  await expect(paper).toHaveAttribute('aria-busy', 'false')
  await expect(paper).toContainText(reply)
  await expect(p.locator('.postHeading')).toContainText('第 1 / 2 封')
  await button(p, '切换到深色').click()
  await expect(p.locator('.dark .replyPaper')).toContainText('来自海边的小宁')
  expect(await paper.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
  await paper.press('End')
  await expect(paper.locator('.sign')).toBeInViewport()
  expect((await phone(p, '期待').boundingBox())!.y).toBeCloseTo(start, 0)
  await phone(p, '收下一封').click()
  await expect(p.locator('.postHeading')).toContainText('第 2 / 2 封')
  await expect(paper).toContainText('又见面了')
  await expect(p.locator('.event').filter({ hasText: 'readLetter' })).toHaveCount(2)
  await expect(p.locator('.eventList')).not.toContainText('又见面了')
})

test('电台静音不中断六拍示范，倒序答题时不提前显示答案', async ({ page: p }) => {
  await p.addInitScript(() => {
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (when) {
      const el = document.documentElement
      el.dataset.tones = String(Number(el.dataset.tones ?? 0) + 1)
      start.call(this, when)
    }
  })
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await play(p, { kind: 'radio', notes: [2, 2, 4, 1, 3, 4], bpm: 120, reverse: true })
  // 高亮只持续一拍的 70%，逐次记录变化以免断言轮询漏掉中间拍。
  await p.locator('.pulseTrack').evaluate((track) => {
    const sequence: string[] = []
    new MutationObserver(() => {
      const lit = track.querySelector('.onAir')
      if (!lit) return
      sequence.push(Array.from(track.children).indexOf(lit) + ':' + lit.textContent)
      track.setAttribute('data-sequence', sequence.join(','))
    }).observe(track, { subtree: true, attributes: true, attributeFilter: ['class'] })
  })
  await phone(p, '开始挑战').click()
  await expect(p.locator('.pulseTrack')).toHaveAttribute('data-sequence', /^0:2/)
  await phone(p, '静音电台').click()
  const tones = () => p.locator('html').getAttribute('data-tones')
  const before = await tones()
  expect(Number(before)).toBeGreaterThan(0)
  await expect(p.locator('.pulseTrack')).toHaveAttribute('data-sequence', '0:2,1:2,2:4,3:1,4:3,5:4')
  await expect(phone(p, '4')).toBeEnabled()
  await expect(p.locator('.pulseTrack span')).toHaveText(Array(6).fill('–'))
  expect(await tones()).toBe(before)
  await phone(p, '4').click()
  expect(await tones()).toBe(before)
  await button(p, '切换到深色').click()
  await phone(p, '打开电台声音').click()
  for (const key of '31422') await p.keyboard.press(key)
  await expect(p.locator('.radioStatus')).toContainText('合拍！')
  await expect(p.locator('.pulseTrack .hit')).toHaveText('431422'.split(''))
  expect(Number(await tones())).toBe(Number(before) + 5)
  for (const event of ['playPattern', 'finishPattern'])
    await expect(p.locator('.event').filter({ hasText: event })).toHaveCount(1)
})

test('三条长分支合流时保留真实选择，回退改选、文字更新和重新开始', async ({ page: p }) => {
  const labels = ['从北面登上雾中的灯塔', '从南面登上雾中的灯塔', '从西面登上雾中的灯塔']
  const story: Config = {
    kind: 'harbor',
    mode: 'free',
    nodes: [
      {
        id: 9,
        title: '守夜',
        body: '夜色中传来汽笛声。'.repeat(10),
        choices: labels.map((label) => ({ label, to: 4 })),
      },
      { id: 4, title: '归航', body: '船入港了。', choices: [] },
    ],
  }
  await play(p, story)
  const frame = p.locator('.phone')
  const choices = frame.locator('.storyChoices button')
  await expect(choices).toHaveCount(3)
  expect(await frame.locator('.scene h3').evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(
    true,
  )
  for (const b of await choices.all()) {
    // 缩放屏幕的交集比例有浮点舍入，另查边缘是否真的在手机内。
    await expect(b).toBeInViewport({ ratio: 0.99999 })
    expect(
      await b.evaluate((el) => {
        const r = el.getBoundingClientRect()
        const phone = el.closest('.phone')!.getBoundingClientRect()
        return (
          r.left >= phone.left &&
          r.right <= phone.right &&
          r.top >= phone.top &&
          r.bottom <= phone.bottom
        )
      }),
    ).toBe(true)
    expect(
      await b.evaluate((el) => el.scrollWidth <= el.clientWidth && el.clientHeight >= 44),
    ).toBe(true)
  }
  await phone(p, labels[2]).click()
  await expect(frame.locator('.trail li')).toHaveText([labels[2]])
  await phone(p, '上一步').click()
  await phone(p, labels[0]).click()
  await expect(frame.locator('.trail li')).toHaveText([labels[0]])
  story.nodes[0].choices[0].label = '从北面出发'
  await p.locator('#field-raw').fill(JSON.stringify(story))
  await expect(frame.locator('.trail li')).toHaveText(['从北面出发'])
  await expect(p.locator('.eventList')).not.toContainText('灯塔')
  await phone(p, '重新开始').click()
  await expect(frame.locator('.trail')).toHaveCount(0)
  await expect(phone(p, '从北面出发')).toBeVisible()
  await expect(phone(p, '上一步')).toBeDisabled()
})

test('同一心情的两封信去重，回看不打乱轮换或泄露正文，回到入口即清空', async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 680 })
  await play(p, {
    kind: 'letter',
    signature: '远处的船长',
    moods: [
      { label: '等风', reply: '第一封私人信件', alternate: '第二封私人信件' },
      { label: '归来', reply: '秘密内容' },
    ],
  })
  await expect(phone(p, '信匣 0')).toBeDisabled()
  await phone(p, '收一封回信').click()
  await phone(p, '收下一封').click()
  await phone(p, '收下一封').click()
  await phone(p, '信匣 2').click()
  const page = p.locator('.sessionReader article')
  await expect(page).toContainText('第一封私人信件')
  await expect(phone(p, '返回试玩')).toBeFocused()
  await phone(p, '下一页').click()
  await expect(page).toContainText('第二封私人信件')
  await expect(phone(p, '下一页')).toBeDisabled()
  await p.keyboard.press('ArrowLeft')
  await expect(page).toContainText('第一封私人信件')
  await p.keyboard.press('Escape')
  await expect(phone(p, '信匣 2')).toBeFocused()
  await expect(p.locator('.replyPaper')).toContainText('第一封私人信件')
  await phone(p, '收下一封').click()
  await expect(p.locator('.replyPaper')).toContainText('第二封私人信件')
  await expect(p.locator('.event').filter({ hasText: 'readLetter' })).toHaveCount(4)
  await expect(p.locator('.eventList')).not.toContainText('私人信件')
  await phone(p, '返回入口').click()
  await p.locator('.featured').click()
  await expect(phone(p, '信匣 0')).toBeDisabled()
})

test('倒序跟练允许重复音和纠错，正式挑战不显示提示，切换取消未完示范', async ({ page: p }) => {
  await play(p, { kind: 'radio', notes: [1, 4, 4], reverse: true, bpm: 150 })
  await phone(p, '静音电台').click()
  await phone(p, '开始挑战').click()
  await phone(p, '逐拍跟练').click()
  await expect(p.locator('.pulseTrack .onAir')).toHaveText('4')
  await phone(p, '1').click()
  await expect(p.locator('.radioStatus')).toContainText('第 1 拍请弹 4')
  await p.keyboard.press('4')
  await expect(p.locator('.pulseTrack span')).toHaveText(['4', '4', '–'])
  // 跨过原先整段示范，旧回调不得把练习变回正式答题。
  await p.waitForTimeout(1350)
  await expect(p.locator('.receiver')).toHaveAttribute('data-phase', 'practice')
  await p.keyboard.press('4')
  await phone(p, '1').click()
  await expect(p.locator('.event').filter({ hasText: 'finishPractice' })).toHaveCount(1)
  await expect(p.locator('.event').filter({ hasText: 'finishPattern' })).toHaveCount(0)
  await phone(p, '开始挑战').click()
  await expect(phone(p, '1')).toBeEnabled()
  await expect(p.locator('.pulseTrack span')).toHaveText(['–', '–', '–'])
  await expect(p.locator('.piano .picked')).toHaveCount(0)
  await phone(p, '1').click()
  await expect(p.locator('.radioStatus')).toContainText('第 1 拍弹了 1，应弹 4')
  await expect(p.locator('.event').filter({ hasText: 'finishPattern' })).toHaveCount(1)
})

test('结局仅统计可达项，合流保存最近路线，改文字同步，改去向失效', async ({ page: p }) => {
  const story: Config = {
    kind: 'harbor',
    mode: 'free',
    nodes: [
      {
        id: 7,
        title: '路口',
        body: '决定方向',
        choices: [
          { label: '沿岸', to: 3 },
          { label: '入海', to: 3 },
          { label: '返航', to: 1 },
        ],
      },
      { id: 3, title: '灯火', body: '夜深了', choices: [] },
      { id: 1, title: '藏起来的结局', body: '还没读到', choices: [] },
      { id: 8, title: '备用', body: '断开', choices: [] },
    ],
  }
  await play(p, story)
  await expect(phone(p, '结局 0/2')).toBeDisabled()
  await phone(p, '沿岸').click()
  await phone(p, '重新开始').click()
  await expect(phone(p, '沿岸')).toHaveAccessibleDescription('已选过')
  await phone(p, '入海').click()
  await phone(p, '结局 1/2').click()
  const log = p.locator('.sessionReader')
  await expect(log).toContainText('入海')
  await expect(log).not.toContainText('沿岸')
  await expect(log).not.toContainText('藏起来的结局')
  story.nodes[0].choices[1].label = '乘船出海'
  await p.locator('#field-raw').fill(JSON.stringify(story))
  await expect(log).toContainText('乘船出海')
  await phone(p, '返回试玩').click()
  await phone(p, '上一步').click()
  await phone(p, '返航').click()
  await phone(p, '结局 2/2').click()
  await phone(p, '下一页').click()
  await expect(log).toContainText('灯火')
  await expect(p.locator('.event').filter({ hasText: 'reachEnding' })).toHaveCount(3)
  await expect(p.locator('.eventList')).not.toContainText('乘船出海')
  story.nodes[0].choices[1].to = 8
  await p.locator('#field-raw').fill(JSON.stringify(story))
  await expect(log).toHaveCount(0)
  await expect(phone(p, '结局 0/3')).toBeDisabled()
})

test('珍藏按轮换信分别保存，翻阅时取消不跳页，下次按最新收取顺序打开', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 })
  const reply = '风过长街。'.repeat(20)
  await play(p, {
    kind: 'letter',
    signature: '小宁',
    moods: ['一场太阳雨', '有风', '平静', '期待', '归来'].map((label) => ({
      label,
      reply,
      alternate: '第二封信的内容',
    })),
  })
  await button(p, '切换到深色').click()
  const pin = phone(p, '珍藏这封信')
  const inbox = phone(p, '信匣 2')
  const article = p.locator('.sessionReader article')
  await expect(pin).toHaveCount(0)
  await phone(p, '收一封回信').click()
  await pin.click()
  await expect(pin).toHaveAttribute('aria-pressed', 'true')
  await phone(p, '显示全文').click()
  await phone(p, '收下一封').click()
  await expect(pin).toHaveAttribute('aria-pressed', 'false')
  await inbox.click()
  await expect(article).toContainText(reply)
  await pin.click()
  await expect(article).toContainText(reply)
  await expect(article.locator('h3')).toBeInViewport()
  await phone(p, '下一页').click()
  await expect(article).toContainText('第二封信的内容')
  await phone(p, '返回试玩').click()
  await inbox.click()
  await expect(article).toContainText('第二封信的内容')
  await phone(p, '返回试玩').click()
  await expect(p.locator('.event').filter({ hasText: 'readLetter' })).toHaveCount(2)
  await expect(p.locator('.event').filter({ hasText: 'favoriteLetter' })).toHaveCount(2)
  await expect(p.locator('.eventList')).not.toContainText('风过长街')
  await pin.click()
  await phone(p, '返回入口').click()
  await p.locator('.featured').click()
  await phone(p, '收一封回信').click()
  await phone(p, '收下一封').click()
  await expect(pin).toHaveAttribute('aria-pressed', 'false')
})

test('慢放与原速使用各自的节拍，重播取消旧时钟，倒序复奏只结算一次', async ({ page: p }) => {
  await p.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await play(p, { kind: 'radio', notes: [2, 2, 4], bpm: 120, reverse: true })
  await phone(p, '静音电台').click()
  await p.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
  const slow = phone(p, '慢放示范')
  const track = p.locator('.pulseTrack span')
  const receiver = p.locator('.receiver')
  await slow.click()
  await expect(receiver).toContainText('90 BPM')
  await expect(track).toHaveText(['2', '–', '–'])
  await p.clock.runFor(550)
  await expect(track).toHaveText(['–', '–', '–'])
  await p.clock.runFor(150)
  await expect(track).toHaveText(['–', '2', '–'])
  await phone(p, '原速重播').click()
  await expect(receiver).toContainText('120 BPM')
  await p.clock.runFor(550)
  await expect(track).toHaveText(['–', '2', '–'])
  await p.clock.runFor(800)
  await expect(receiver).toHaveAttribute('data-phase', 'playing')
  await p.clock.runFor(200)
  await expect(receiver).toHaveAttribute('data-phase', 'input')
  await expect(track).toHaveText(['–', '–', '–'])
  await p.keyboard.press('4')
  await slow.click()
  await p.clock.runFor(2050)
  await expect(receiver).toHaveAttribute('data-phase', 'input')
  await expect(track).toHaveText(['–', '–', '–'])
  await expect(p.locator('.piano .picked')).toHaveCount(0)
  for (const k of '4222') await p.keyboard.press(k)
  await expect(receiver).toHaveAttribute('data-phase', 'won')
  await expect(p.locator('.event').filter({ hasText: 'finishPattern' })).toHaveCount(1)
  await expect(p.locator('.event').filter({ hasText: '"slow":true' })).toHaveCount(2)
  await slow.click()
  await phone(p, '逐拍跟练').click()
  await p.clock.runFor(2200)
  await expect(receiver).toHaveAttribute('data-phase', 'practice')
})

test('从较早结局改选时使用该页路线，回到当前结局首幕时仍保留发现记录', async ({ page: p }) => {
  await p.goto('/')
  await p.locator('.library button').nth(2).click()
  const log = p.locator('.event')
  const route = p.locator('.scene .trail li')
  await phone(p, '核对船号').click()
  await phone(p, '引船入港').click()
  await expect(route).toHaveText(['核对船号', '引船入港'])
  expect(
    await p.locator('.scene .message').evaluate((e) => e.scrollHeight - e.clientHeight),
  ).toBeLessThanOrEqual(1)
  await phone(p, '重新开始').click()
  await phone(p, '直接开灯').click()
  await phone(p, '引船入港').click()
  await phone(p, '结局 2/3').click()
  await phone(p, '下一页').click()
  const jump = phone(p, '回到第 2 幕，改选「引船入港」')
  await jump.click()
  await expect(p.locator('.scene h3')).toBeFocused()
  await expect(p.locator('.scene h3')).toContainText('船长说')
  await expect(log.filter({ hasText: 'reachEnding' })).toHaveCount(2)
  await expect(log.filter({ hasText: 'chooseBranch' })).toHaveCount(4)
  await phone(p, '让它等待').click()
  await expect(route).toHaveText(['核对船号', '让它等待'])
  await phone(p, '回到第 1 幕，改选「核对船号」').click()
  await expect(phone(p, '核对船号')).toHaveAccessibleDescription('已选过')
  await expect(phone(p, '结局 3/3')).toBeEnabled()
  await expect(log.filter({ hasText: 'rewindStory' })).toHaveCount(2)
  await expect(log.filter({ hasText: 'reachEnding' })).toHaveCount(3)
  await expect(p.locator('.eventList')).not.toContainText('引船入港')
})
