// npm run test:roster uses installed Chrome, or set CHROME_PATH for Chromium.
// To include two-player checks, start a local PeerJS server and set
// VITE_PEER_HOST=127.0.0.1 VITE_PEER_PORT=<port> VITE_PEER_SECURE=false.
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { build, preview } from 'vite'

const outDir = await mkdtemp(join(tmpdir(), 'sikdo-roster-'))
const errors = []
let browser, server
const button = (page, name) => page.getByRole('button', { name })
const tile = (page, name) => page.locator('button[data-fighter="' + name + '"]')
async function openMode(mode, mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 },
    hasTouch: mobile, isMobile: mobile,
  })
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(15000)
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await button(page, /Play Now/i).click()
  await button(page, mode).click()
  return page
}

async function checkPicker() {
  const page = await openMode(/Quick Match/i, true)
  await tile(page, 'Isko').tap()
  const portrait = page.locator('#preview-portrait')
  await portrait.waitFor()
  const picker = page.locator('#fighter-select')
  assert.equal(await picker.locator('button').count(), 20)
  for (const [width, height] of [[390, 844], [844, 390], [320, 568], [568, 320]]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(w => innerWidth === w, width)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    assert.equal(await portrait.getAttribute('data-fighter'), 'Isko')
    assert.equal(await page.locator('#preview-name').innerText(), 'Isko')
    const overflow = await page.locator('#round-overlay').evaluate(el => el.scrollWidth - el.clientWidth)
    assert.equal(overflow, 0, 'roster overflow at ' + width)
    assert.ok((await page.locator('#touch-confirm-fighter').boundingBox()).height >= 44)
  }
  // Count actual background repaints, independent of device frame rate.
  const paints = await page.evaluate(async () => {
    const ctx = document.querySelector('#arena').getContext('2d')
    const gradient = ctx.createRadialGradient
    let calls = 0
    ctx.createRadialGradient = (...args) => { calls++; return gradient.apply(ctx, args) }
    for (let i = 0; i < 30; i++) await new Promise(requestAnimationFrame)
    ctx.createRadialGradient = gradient
    return calls
  })
  assert.equal(paints, 0, 'static roster repainted while idle')
  await page.locator('#preview-home-button').tap()
  await page.locator('#arena[data-stage="station"]').waitFor()
  await tile(page, 'Isko').tap()
  await button(page, /Begin Duel/i).waitFor()
  await page.close()
  console.log('PASS touch selection, rotation, idle painting and arena switch')
}

async function checkPractice() {
  const page = await openMode(/^Practice/i)
  await tile(page, 'Isko').click()
  await button(page, /Start Drill/i).click()
  const rival = page.locator('#practice-fighter')
  const settings = async () => {
    await page.locator('#game-menu').click()
    await button(page, /^Settings$/i).click()
    await rival.waitFor()
  }
  const resume = async expected => {
    await button(page, /^Back$/i).last().click()
    await button(page, /^Resume$/i).click()
    await page.locator('#right-name').waitFor()
    assert.equal(await page.locator('#right-name').innerText(), expected)
  }
  await settings()
  const original = await rival.inputValue()
  await page.context().setOffline(true)
  await rival.selectOption('Maya')
  await page.locator('#practice-fighter-status').filter({ hasText: 'Could not load Maya' }).waitFor()
  assert.equal(await rival.inputValue(), original)
  await resume(original)
  await page.context().setOffline(false)
  await settings()
  await rival.selectOption('Maya')
  await page.waitForFunction(() => document.querySelector('#practice-fighter-status').textContent === '')
  await resume('Maya')
  await page.close()
  console.log('PASS offline rival failure, resume and retry')
}

async function checkLobby() {
  const host = await openMode(/Online Duel/i)
  const guest = await openMode(/Online Duel/i)
  await host.locator('#online-create').click()
  await host.locator('#online-code-display').waitFor()
  await guest.locator('#online-code-input').fill(await host.locator('#online-code-display').innerText())
  await guest.locator('#online-join').click()
  await Promise.all([host, guest].map(p => p.locator('#fighter-select').waitFor()))
  await tile(host, 'Isko').click()
  await tile(host, 'Pio').hover()
  assert.equal(await host.locator('#preview-name').innerText(), 'Isko')
  const leave = host.locator('.round-actions').getByRole('button', { name: /Leave room/i })
  await leave.focus()
  // A new remote choice and two periodic heartbeats must preserve the same focused node.
  await tile(guest, 'Nena').hover()
  await host.waitForTimeout(2200)
  assert.ok(await leave.evaluate(el => el === document.activeElement))
  await button(host, /Unlock fighter/i).click()
  assert.ok(await tile(host, 'Isko').evaluate(el => el === document.activeElement))
  await tile(host, 'Isko').click()
  await tile(guest, 'Pio').click()
  await Promise.all([host, guest].map(p => p.locator('#game-view[data-screen="playing"]').waitFor()))
  await guest.close()
  await host.close()
  console.log('PASS lobby lock, focus, unlock and connected match')
}

try {
  await build({ build: { outDir, emptyOutDir: false }, logLevel: 'error' })
  server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
  await checkPicker()
  await checkPractice()
  if (process.env.VITE_PEER_HOST === '127.0.0.1') await checkLobby()
  else console.log('SKIP lobby (no local PeerJS host configured)')
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server?.close()
  await rm(outDir, { recursive: true, force: true })
}
