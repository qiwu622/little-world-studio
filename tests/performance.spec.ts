import { expect, test, type Page } from '@playwright/test'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const phoneWidth = (p: Page) =>
  p.locator('.phone').evaluate((el) => el.getBoundingClientRect().width)
const scrollTop = (p: Page) => p.locator('.device').evaluate((el) => el.scrollTop)

test('窄屏编辑只下载缩略图，预览与进入玩法分开取图', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const images: string[] = []
  page.on('request', (req) => {
    if (req.resourceType() === 'image') images.push(new URL(req.url()).pathname)
  })
  await page.goto('/')
  await page
    .locator('.cards img')
    .evaluateAll((list) => Promise.all(list.map((el) => (el as HTMLImageElement).decode())))
  expect(images.sort()).toEqual([
    '/art/harbor-small.webp',
    '/art/letter-small.webp',
    '/art/radio-small.webp',
  ])
  await button(page, '手机预览').click()
  await page.locator('.bg').evaluate((el) => (el as HTMLImageElement).decode())
  expect(images.slice(3)).toEqual(['/art/coast.webp'])
  await page.locator('.featured').click()
  await page.locator('.hero img').evaluate((el) => (el as HTMLImageElement).decode())
  expect(images.slice(4)).toEqual(['/art/letter.webp'])
})

test('封面大图失败时复用缩略图，全部失败时仍然能试玩', async ({ page }) => {
  await page.route('**/art/letter.webp', (route) => route.abort())
  await page.goto('/')
  const card = page.locator('.featured')
  const bounds = await card.boundingBox()
  await card.click()
  await expect(page.locator('.hero img')).toHaveAttribute('src', /\.?\/art\/letter-small\.webp$/)
  await page.route('**/art/letter-small.webp', (route) => route.abort())
  await page.reload()
  await expect(card.locator('.missingArt')).toBeVisible()
  expect(await card.boundingBox()).toEqual(bounds)
  await card.click()
  await expect(page.locator('.hero .missingArt')).toBeVisible()
  await button(page, '收一封回信').click()
  await expect(page.locator('.eventList')).not.toBeEmpty()
})

test('横屏可滚动到最后一张卡，换页回到开头，工具和日志都留在屏内', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await button(page, '手机预览').click()
  const device = page.locator('.device')
  for (const [width, height] of [
    [844, 390],
    [667, 320],
    [320, 564],
  ]) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => phoneWidth(page)).toBeGreaterThan(width > 600 ? 240 : 210)
    await expect(page.locator('.tools')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.log')).toBeInViewport({ ratio: 1 })
    await expect.poll(() => device.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
    await device.evaluate((e) => (e.scrollTop = e.scrollHeight))
    await expect(page.locator('.wakeTest input')).toBeInViewport()
    await page.locator('.library button').nth(2).click()
    await expect(page.locator('[data-player="harbor"]')).toBeVisible()
    await expect.poll(() => scrollTop(page)).toBe(0)
    await button(page, '返回入口').click()
  }
})

test('原尺寸跨过窄屏断点后可退出，编辑和导航恢复且试玩不中断', async ({ page }) => {
  await page.goto('/')
  await page.locator('.featured').click()
  await button(page, '收一封回信').click()
  await button(page, '按原尺寸查看').click()
  await page.setViewportSize({ width: 390, height: 844 })
  const exit = button(page, '退出原尺寸')
  await expect(exit).toBeInViewport()
  await exit.click()
  await expect(page.locator('header[inert], nav[inert], .edit[inert]')).toHaveCount(0)
  await page.locator('[data-key="title"]').fill('继续创作')
  await button(page, '手机预览').click()
  await expect(page.locator('.copy h2')).toHaveText('继续创作')
  await expect(button(page, '再读一次')).toBeVisible()
  await button(page, '按原尺寸查看').click()
  await page.setViewportSize({ width: 1440, height: 900 })
  await exit.click()
  await expect(button(page, '按原尺寸查看')).toBeFocused()
})

test('原尺寸保留底层编辑区和手机滚动位置，Esc 回到放大按钮', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 560 })
  await page.goto('/')
  const zoom = button(page, '按原尺寸查看')
  await page.locator('.device').evaluate((e) => (e.scrollTop = 75))
  const top = await scrollTop(page)
  expect(top).toBeGreaterThan(0)
  await zoom.click()
  expect(await phoneWidth(page)).toBe(375)
  await expect(page.locator('.phone')).toHaveCSS('height', '812px')
  await expect(page.locator('.edit')).toHaveJSProperty('inert', true)
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Shift+Tab')
    expect(
      await page.evaluate(() => !!document.activeElement?.closest('.edit,header,.mobile')),
    ).toBe(false)
  }
  await button(page, '作品信息').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect(button(page, '退出原尺寸')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(zoom).toBeFocused()
  await expect(page.locator('.edit')).toHaveJSProperty('inert', false)
  await expect.poll(() => scrollTop(page)).toBe(top)
})

test('按下操作按钮热区固定，减少动态效果时关闭跟随光斑', async ({ page }) => {
  await page.goto('/')
  const control = page.locator('footer .primary')
  const bounds = await control.boundingBox()
  await control.hover()
  await page.mouse.down()
  await control.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished))
  })
  expect(await control.boundingBox()).toEqual(bounds)
  await page.mouse.up()
  const x = () =>
    page.locator('.light').evaluate((e) => (e as HTMLElement).style.getPropertyValue('--x'))
  await page.mouse.move(1050, 380)
  await expect.poll(x).not.toBe('')
  const before = await x()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.mouse.move(1250, 400)
  await expect(page.locator('.light')).toBeHidden()
  expect(await x()).toBe(before)
})
