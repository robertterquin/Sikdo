import { afterEach, expect, it, vi } from 'vitest'
import { launchFullscreen } from '../src/fullscreen'

afterEach(() => vi.unstubAllGlobals())

function browser(installedFullscreen = false, enabled = true) {
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('document', Object.assign(new EventTarget(), { fullscreenEnabled: enabled, fullscreenElement: null }))
  vi.stubGlobal('navigator', { userActivation: { isActive: true } })
  return Object.assign(new EventTarget(), { matches: installedFullscreen }) as MediaQueryList
}

const click = () => window.dispatchEvent(new Event('click'))
const key = (key: string) => window.dispatchEvent(Object.assign(new Event('keydown'), { key }))

it('requests fullscreen immediately and stays out after a manual exit', async () => {
  const request = vi.fn(async () => {})
  launchFullscreen(request, browser())
  expect(request).toHaveBeenCalledOnce()
  await Promise.resolve()
  document.dispatchEvent(new Event('fullscreenchange'))
  click()
  expect(request).toHaveBeenCalledOnce()
})

it('skips a nested request in fullscreen display mode or when the API is unavailable', () => {
  const request = vi.fn(async () => {})
  launchFullscreen(request, browser(true))
  click()
  launchFullscreen(request, browser(false, false))
  key('Enter')
  expect(request).not.toHaveBeenCalled()
})

it('retries a blocked launch on click and a rejected click on Enter, then stops', async () => {
  const request = vi.fn(async () => {}).mockRejectedValueOnce(new Error()).mockRejectedValueOnce(new Error())
  launchFullscreen(request, browser())
  await Promise.resolve()
  key('Escape')
  key('F11')
  expect(request).toHaveBeenCalledOnce()
  click()
  expect(request).toHaveBeenCalledTimes(2)
  await Promise.resolve()
  key('Enter')
  expect(request).toHaveBeenCalledTimes(3)
  await Promise.resolve()
  click()
  expect(request).toHaveBeenCalledTimes(3)
})

it('uses the first gesture even when the launch request is still pending', () => {
  const request = vi.fn(() => new Promise<void>(() => {}))
  launchFullscreen(request, browser())
  click()
  key('Enter')
  expect(request).toHaveBeenCalledTimes(2)
})

it('leaves further requests to the manual toggle once it is used', () => {
  const request = vi.fn(async () => { throw new Error() })
  const stop = launchFullscreen(request, browser())
  stop()
  click()
  expect(request).toHaveBeenCalledOnce()
})
