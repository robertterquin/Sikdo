import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('serves a share card without requiring a crawler to run the game', () => {
  const head = readFileSync('index.html', 'utf8').split('</head>')[0]
  const meta = Object.fromEntries(
    Array.from(head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)"/g), m => [m[1], m[2]]),
  )
  const site = new URL(meta['og:url'])
  const image = new URL(meta['og:image'])
  expect(site.protocol).toBe('https:')
  expect(image.origin).toBe(site.origin)
  expect(meta['og:title']).toContain('Sikdo')
  expect(meta['twitter:card']).toBe('summary_large_image')
  for (const key of ['title', 'description', 'image', 'image:alt']) {
    expect(meta['og:' + key]).toBeTruthy()
    expect(meta['twitter:' + key]).toBe(meta['og:' + key])
  }
  expect(readFileSync('public' + image.pathname).readUInt16BE()).toBe(0xffd8)
})
