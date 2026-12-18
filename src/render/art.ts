import { arena } from '../game/combat'
import type { FighterName } from '../game/moves'
import { artDensity } from './resolution'

export type Pose = 'ready' | 'step' | 'crouch' | 'jump' | 'guard' | 'hurt' | 'windup' | 'strike' | 'recover'
const cell = { width: 300, height: 249, x: 147, y: 239 }

function surface(width: number, height: number, density: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * density)
  canvas.height = Math.round(height * density)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Sikdo requires Canvas 2D.')
  context.scale(canvas.width / width, canvas.height / height)
  return { canvas, context }
}

export function createArt(density: number) {
  const scene = surface(arena.width, arena.height, density)
  const frames = new Map<string, { canvas: HTMLCanvasElement; density: number }>()
  let g = scene.context
  const ink = '#172834'
  const rust = '#b34e36'
  const draw = (path: string, fill: string | null, stroke?: string, width = 2) => {
    const shape = new Path2D(path)
    if (fill) {
      g.fillStyle = fill
      g.fill(shape)
    }
    if (stroke) {
      g.strokeStyle = stroke
      g.lineWidth = width
      g.lineJoin = 'round'
      g.lineCap = 'round'
      g.stroke(shape)
    }
  }
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  const oval = (x: number, y: number, rx: number, ry: number, color: string) => {
    g.beginPath()
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    g.fillStyle = color
    g.fill()
  }
  const type = (
    label: string,
    x: number,
    y: number,
    size: number,
    color: string,
    weight: number,
    align: CanvasTextAlign,
  ) => {
    g.font = weight + ' ' + size + 'px "Avenir Next Condensed", sans-serif'
    g.fillStyle = color
    g.textAlign = align
    g.fillText(label, x, y)
  }
  const layer = (x: number, y: number, sx: number, sy: number, fn: () => void) => {
    g.save()
    g.translate(x, y)
    g.scale(sx, sy)
    fn()
    g.restore()
  }
  const rand = (index: number) => {
    const number = Math.sin(index * 73.733 + 4) * 8376.23
    return number - Math.floor(number)
  }
  const path = (d: string, fill: string) => draw(d, fill, ink, 4)
  const thread = (d: string, color = '#e5a975', width = 2) => draw(d, null, color, width)

  function windowAt(x: number, y: number, w: number, h: number) {
    box(x - 3, y - 3, w + 6, h + 6, '#342c2a')
    box(x, y, w, h, '#dba467')
    for (let i = 1; i < 4; i++) box(x + (w * i) / 4, y, 1.4, h, '#70584a')
    for (let i = 1; i < 3; i++) box(x, y + (h * i) / 3, w, 1.4, '#70584a')
  }
  function hut(x: number, y: number, w: number, h: number, color: string) {
    const top = y - h
    draw(`M${x} ${top + 22}l${w * 0.53} -28 ${w * 0.48} 20v${h - 14}h-${w}Z`, color)
    draw(`M${x - 6} ${top + 25}l${w * 0.54} -35 ${w * 0.6} 25-5 7-${w * 0.62} -14-${w * 0.45} 25Z`, '#5a695f')
    box(x + w * 0.21, top + 32, w * 0.16, 11, '#b4a587')
    box(x + w * 0.55, top + 32, w * 0.16, 11, '#b4a587')
  }
  function weave(x: number, y: number, w: number, h: number, base: string) {
    box(x, y, w, h, base)
    for (let i = 0; i < h; i += 5)
      thread(`M${x} ${y + i}h${w}`, i % 15 === 0 ? '#d6b075' : '#725e44', i % 15 === 0 ? 1.5 : 0.5)
    for (let i = 2; i < w; i += 5) thread(`M${x + i} ${y}v${h}`, i % 10 === 0 ? '#e2bd82' : '#654f39', 0.55)
  }
  function crate(x: number, y: number, w: number, h: number, bag = false) {
    if (bag) {
      draw(
        `M${x + 6} ${y + h}q-9-${h * 0.5} -2-${h - 4}l${w - 11} -2q10 ${h * 0.4} 6 ${h - 3}Z`,
        '#a08a62',
        '#625c47',
        2.8,
      )
      thread(`M${x + 6} ${y + h * 0.65}q${w * 0.4} 6 ${w - 10} 0 M${x + 15} ${y + 2}h${w - 26}`, '#6d634e', 1.3)
    } else {
      box(x, y, w, h, '#736450')
      box(x + 3, y + 2, w - 6, h - 4, '#ab895d')
      for (let i = 7; i < h; i += 9) thread(`M${x + 4} ${y + i}h${w - 8}`, '#705a43', 1.4)
      thread(`M${x + 7} ${y + h - 4}L${x + w - 7} ${y + 4}`, '#806649', 3)
    }
  }
  function bangka(x: number, y: number, s: number, side: number) {
    layer(x, y, s * side, s, () => {
      draw('M-158 0 Q-127 15 -102 16 L107 18 Q142 14 168 -9 L136 3 Q24 12 -158 0Z', '#314849', '#273a3e', 2.5)
      thread('M-130 7Q14 21 135 9', '#d5a66c', 3.3)
      draw('M-67 3 H51 L36 -22-49 -28Z', '#826c52', '#43544c', 2.5)
      thread('M-47 -24L-51 4 M36 -19L41 8 M-100 12L-129 29 M65 16L86 34', '#b1966d', 3)
      draw('M-148 30Q-29 35 116 33L96 39-126 38Z', '#405651')
      thread('M-51 -28H34 M-131 30l11 5 M84 34l10 3', '#c5a67d', 2)
      crate(69, -8, 28, 14, true)
      crate(101, -9, 25, 15, true)
    })
  }
  function iloiloPort() {
    box(0, 0, 1280, 720, '#c8b59c')
    oval(965, 215, 76, 76, '#dec091')
    draw('M0 316Q178 253 354 317Q582 254 712 330Q914 241 1066 298L1280 277V474H0Z', '#999983')
    draw('M0 354Q138 311 321 352Q464 320 601 359Q734 318 876 345Q1068 306 1280 348V470H0Z', '#89988a')
    for (let i = 0; i < 25; i++) {
      const x = 336 + i * 38,
        y = 370 + rand(i + 49) * 24,
        w = 17 + rand(i + 18) * 29,
        h = 23 + rand(i + 10) * 26
      hut(x, y, w, h, i % 3 === 0 ? '#a29175' : '#75877a')
    }
    box(0, 405, 1280, 171, '#62827c')
    draw('M0 405Q228 391 427 406Q689 389 938 401L1280 391V412H0Z', '#697b6f')
    for (let i = 0; i < 130; i++) {
      const x = rand(i + 9) * 1280,
        y = 409 + rand(i + 20) * 165
      box(x, y, 10 + 60 * rand(i + 4), 1.2, i % 4 === 0 ? '#91a191' : '#526e68')
    }
    bangka(879, 444, 0.53, 1)
    bangka(625, 474, 0.74, -1)
    bangka(1093, 486, 0.91, 1)
    draw('M0 129 L310 155 298 494 0 520Z', '#aba184', ink, 3)
    draw('M0 92L320 136 335 163 0 126Z', '#6c4d3f', ink, 3.5)
    for (let i = 0; i < 18; i++) thread(`M${i * 17} ${93 + i * 2.4}l13 37`, '#a17957', 1.6)
    draw('M0 147L307 173 298 286 0 269Z', '#7d705a')
    thread('M0 145L307 171 M0 274L299 291', '#3b4039', 5)
    for (const [x, y, w] of [
      [22, 159, 66],
      [111, 167, 72],
      [208, 178, 65],
    ])
      windowAt(x, y, w, 58)
    box(34, 289, 228, 35, '#354a41')
    type('BIGAS  AT  ASUKAL', 148, 315, 26, '#edcb91', 800, 'center')
    draw('M0 333L307 349 302 369 0 349Z', '#ad7950', ink, 3)
    draw('M24 489V410Q71 356 122 417V489 M155 489V411Q205 366 252 429V489', '#4e5e52', '#766f58', 3.3)
    for (const [x, y, w, h, b] of [
      [22, 435, 59, 54, true],
      [72, 446, 47, 45, true],
      [125, 431, 58, 62, false],
      [189, 450, 62, 43, true],
      [247, 421, 52, 73, false],
    ] as const)
      crate(x, y, w, h, b)
    weave(219, 391, 49, 42, '#aa8960')
    draw('M0 489L272 480 343 521 525 534 765 527 1025 545 1280 521V720H0Z', '#a4a083', ink, 3)
    draw('M0 596L245 571 496 580 763 569 957 583 1280 567V720H0Z', '#818b74')
    for (let i = 0; i < 84; i++) {
      const x = rand(i + 64) * 1280,
        y = 561 + rand(i + 128) * 145
      thread(`M${x} ${y}h${15 + rand(i + 35) * 58}`, i % 4 === 0 ? '#a89c79' : '#6e795f', 1)
    }
    thread(
      'M0 573L249 561 540 570 761 560 962 570 1280 548 M0 630L328 615 568 625 879 610 1280 613 M0 688L322 665 678 672 989 665 1280 650',
      '#62725f',
      2,
    )
    for (const [x, y] of [
      [298, 536],
      [1181, 545],
    ]) {
      draw(`M${x - 11} ${y}l2 -75q10 -10 23 0l5 75Z`, '#555c47', ink, 2.2)
      thread(`M${x - 9} ${y - 64}q10 7 21 0 M${x - 9} ${y - 59}q10 7 22 0 M${x - 9} ${y - 54}q10 7 23 0`, '#c3a16f', 2)
    }
    for (let i = 0; i < 100; i++) {
      const x = rand(i + 139) * 1280,
        y = 110 + rand(i + 24) * 419,
        k = 7 + rand(i + 53) * 13
      thread(`M${x} ${y}l-${k / 4} ${k}`, '#dad0ab70', 0.9)
    }
  }

  function liraBody() {
    const f = {
      blue: '#33576c',
      lit: '#608498',
      skin: '#c1865e',
      dark: '#243746',
      ink,
      trim: '#f1bc7b',
      sash: '#ad503f',
    }
    const q = (d: string, fill: string) => draw(d, fill, f.ink, 3.8)
    q('M-9 -159 L9 -159 42 -142 35 -112 28 -87 21 -74 2 -82 -33 -63 -55 -75 -34 -116 -31 -140Z', f.blue)
    q('M-33 -137 Q-45 -123 -49 -106 L-68 -94 -90 -101 -104 -96 -102 -88 -75 -77 -60 -80 -31 -92 -20 -112Z', f.skin)
    q('M-34 -142 Q-47 -137 -52 -119 L-43 -112 -27 -109 -16 -131Z', f.lit)
    q('M-25 -93 Q-7 -92 24 -111 L24 -102 Q4 -87 -26 -78 L-47 -73 -46 -80Z', f.trim)
    q('M-24 -87 L-50 -79 Q-68 -75 -102 -94 L-105 -82 Q-59 -60 -40 -70 L-18 -80Z', f.sash)
    q('M-27 -97 L24 -102 25 -93 -30 -85Z', f.sash)
    q('M-8 -171 L-10 -149 3 -141 20 -149 14 -172Z', f.skin)
    q('M-24 -196 Q-15 -218 9 -209 Q25 -205 27 -189 L38 -181 30 -176 28 -167 Q26 -157 12 -158 L0 -166 -20 -166Z', f.skin)
    q('M-25 -177 Q-42 -206 -18 -213 Q12 -229 29 -198 L20 -201 16 -192 6 -199 5 -183 -6 -184 -9 -167 -23 -165Z', f.dark)
    q('M-25 -190 Q-48 -201 -58 -182 Q-70 -158 -94 -169 Q-83 -147 -61 -152 Q-42 -154 -32 -175 L-21 -174Z', f.dark)
    thread('M-25 -192l-8 12 M12 -183l9-2', f.trim, 2)
    thread('M18 -187l9 2 M21 -171h7', f.ink, 2)
    oval(-2, -172, 3, 3, f.trim)
    thread('M-27 -106l9 1 4-5 8 1 4-5 8 1 4-5 M-71 -7h12 M81 -8h12 M35 -58l12 15', f.trim, 1.8)
    q('M13 -149 L18 -143 -20 -84 -27 -84Z', '#bb8b61')
    q('M-45 -86 L-18 -82 -21 -56 -49 -58 -54 -64Z', '#756443')
    q('M-48 -85 L-18 -82 -21 -71 -51 -71Z', '#b39567')
    thread('M-46 -77h23 M-44 -65h17', f.trim, 1.3)
  }

  function dangalBody() {
    const q = path
    q(
      'M-49 -171 L17 -166 45 -151 63 -110 86 -67 68 -61 92 -28 60 -29 46 -39 24 -34 4 -54 -18 -44 -40 -57 -69 -47 -75 -67 -62 -102 -69 -140Z',
      rust,
    )
    q('M23 -152 Q44 -138 48 -116 L62 -83 78 -62 60 -58 82 -35 69 -36 42 -53 28 -69 10 -100Z', '#883c33')
    q('M-50 -176 Q-20 -193 27 -164 Q47 -156 50 -139 L35 -116 Q9 -125 -12 -117 L-37 -111 -66 -124 -74 -143Z', '#c56845')
    q('M-20 -169 L-18 -149 4 -134 23 -150 20 -176Z', '#a76f51')
    q('M-27 -190 Q-19 -214 10 -207 Q31 -203 32 -184 L28 -162 15 -148 -5 -149 -17 -158 -25 -174Z', '#bd815d')
    q('M-30 -192 Q-20 -218 8 -218 Q30 -218 36 -194 L31 -183 20 -184 15 -196 -6 -190 -19 -181 -25 -182Z', '#26313a')
    q('M-28 -205 Q-5 -218 26 -211 L34 -197 Q9 -197 -26 -188 L-34 -192Z', '#d5a15f')
    q('M20 -212 Q34 -219 44 -209 L64 -220 67 -210 46 -197 33 -200Z', '#be8050')
    q('M-14 -164 Q-4 -171 9 -165 L16 -163 12 -158 2 -160 -9 -158Z', '#29313a')
    thread('M-19 -179l10 -2 M8 -182l9 2 M-7 -178l-6 8 7 1 M-4 -153h10', '#44312c', 2.3)
    thread('M-27 -198Q3 -207 26 -204', '#f0c687', 2.1)
    thread(
      'M-65 -130 Q-28 -112 -2 -124 Q31 -130 43 -123 M-64 -138 Q-32 -122 -3 -132 Q30 -140 46 -132 M-69 -68 Q-54 -57 -40 -70 L-18 -61 2 -70 24 -57 40 -61 68 -43',
      '#e3a170',
      2,
    )
    for (let i = 0; i < 8; i++) thread(`M${-62 + 12 * i} ${-133 + 4 * Math.sin(i * 0.7)}l4-4 4 4-4 4Z`, '#eeb681', 1.3)
    oval(-13, -122, 8, 8, ink)
    oval(-13, -122, 5, 5, '#d8a16c')
  }

  function belenBody() {
    // Sugar-mill blacksmith (Panday): charcoal linen tunic, heavy scorched leather apron, burnt-copper sash.
    const q = (d: string, fill: string) => draw(d, fill, ink, 3.8)
    const skin = '#b67d59'
    const darkHair = '#252930'
    // Broad rolled-sleeve charcoal tunic + rear arm
    q('M-34 -146 Q-52 -136 -58 -114 L-76 -98 -96 -104 -105 -94 -82 -78 -56 -82 -34 -99 -22 -122Z', skin)
    q('M-38 -156 L22 -156 48 -138 42 -96 34 -68 -46 -64 -54 -102 -49 -138Z', '#3b4046')
    q('M-40 -150 Q-54 -142 -58 -120 L-42 -112 -28 -122 -24 -144Z', '#525960')
    // Scorched heavy leather smithing apron & chest strap
    q('M-26 -148 L18 -148 26 -96 34 -46 -32 -44 -36 -94Z', '#5d3e31')
    q('M-20 -146 L12 -146 18 -96 22 -52 -18 -50 -24 -94Z', '#744e3c')
    q('M-24 -154 L-12 -154 -8 -118 -20 -118Z', '#3e2922')
    q('M8 -154 L20 -154 22 -118 10 -118Z', '#3e2922')
    // Burnt-copper waist sash & iron tongs tucked at hip
    q('M-44 -96 L36 -98 38 -84 -46 -80Z', '#c97848')
    q('M-42 -88 L-68 -74 -62 -60 -32 -76Z', '#a85d34')
    q('M-50 -92 L-64 -52 -56 -50 -42 -90Z', '#626d75')
    thread('M-38 -90 L32 -92 M-22 -72 L20 -72', '#eab783', 1.8)
    oval(-15, -132, 4, 4, '#d9a466')
    oval(14, -132, 4, 4, '#d9a466')
    // Neck, resolute face, tied hair with copper sweatband
    q('M-14 -172 L-14 -148 4 -138 22 -148 18 -172Z', skin)
    q('M-25 -194 Q-16 -215 11 -208 Q29 -202 30 -184 L38 -176 31 -171 27 -158 Q22 -150 6 -152 L-10 -158 -24 -172Z', skin)
    q('M-28 -184 Q-38 -210 -12 -218 Q18 -224 33 -196 L22 -198 14 -190 2 -196 -12 -184 -20 -174Z', darkHair)
    q('M-28 -188 Q-46 -190 -52 -172 Q-42 -162 -28 -170Z', darkHair)
    q('M-27 -198 Q2 -208 29 -198 L28 -190 Q2 -198 -28 -190Z', '#c97848')
    thread('M10 -183l11 -1 M15 -168h10 M-24 -195Q3 -204 26 -195', ink, 2.2)
  }

  function kikoBody() {
    // River ferryman (Bankero): muted sea-pine wrap shirt, sun-weathered waist tie, coiled net over shoulder.
    const q = (d: string, fill: string) => draw(d, fill, ink, 3.8)
    const skin = '#b57c56'
    const hair = '#222d34'
    // Rear arm + sea-pine wrap tunic
    q('M-30 -142 Q-44 -132 -48 -110 L-68 -96 -90 -100 -94 -89 -68 -80 -44 -86 -28 -106Z', skin)
    q('M-18 -158 L16 -158 42 -140 36 -104 28 -74 -34 -70 -44 -102 -36 -140Z', '#3b6a64')
    q('M-14 -154 L14 -154 28 -114 -10 -94 -32 -116Z', '#52877d')
    q('M-34 -144 Q-48 -134 -52 -114 L-38 -108 -24 -120 -18 -142Z', '#5e9e8b')
    // Coiled river net draped diagonally across chest
    q('M-36 -146 L-18 -156 34 -88 18 -76Z', '#9a8969')
    thread('M-32 -140L24 -84 M-22 -146L30 -90 M-28 -126L-8 -138 M-14 -108L6 -122 M0 -92L18 -106', '#5e5340', 1.6)
    // Weathered hemp rope waist tie
    q('M-36 -94 L32 -96 34 -82 -38 -78Z', '#b8986b')
    q('M-30 -84 L-44 -54 -32 -50 -20 -82Z', '#9c7d54')
    thread('M-34 -88L30 -90', '#e5cba0', 1.7)
    // Neck, weathered face, swept hair with dark-teal tie
    q('M-11 -172 L-12 -148 4 -140 20 -148 16 -172Z', skin)
    q('M-23 -194 Q-14 -215 10 -208 Q26 -202 27 -184 L36 -177 29 -171 26 -159 Q21 -151 7 -153 L-8 -160 -21 -172Z', skin)
    q('M-26 -182 Q-38 -206 -14 -216 Q16 -225 32 -198 L24 -198 16 -192 4 -198 -10 -186 -18 -174Z', hair)
    q('M-26 -196 Q2 -206 28 -197 L27 -190 Q2 -198 -27 -190Z', '#d6b47e')
    thread('M10 -182l11 0 M14 -167h9', ink, 2.1)
  }

  function minaBody() {
    // Night-market weaver (Manghahabi): moss-olive wrap blouse, woven hablon sash, braided bun with wooden pin.
    const q = (d: string, fill: string) => draw(d, fill, ink, 3.8)
    const skin = '#c48c64'
    const hair = '#232831'
    // Rear arm + moss-olive wrap blouse
    q('M-28 -138 Q-40 -128 -44 -108 L-64 -96 -86 -102 -90 -92 -66 -80 -40 -86 -24 -108Z', skin)
    q('M-12 -158 L12 -158 38 -142 32 -108 26 -78 -32 -68 -48 -80 -34 -116 -30 -140Z', '#5d6e45')
    q('M-12 -154 L14 -152 24 -112 -10 -96 -26 -116Z', '#788d59')
    q('M-30 -142 Q-42 -135 -46 -116 L-34 -110 -20 -116 -14 -138Z', '#93a96e')
    // Long flowing woven hablon loom sash with diamond pattern
    q('M-26 -96 L28 -100 30 -88 -28 -82Z', '#b8644d')
    q('M-24 -86 L-56 -78 Q-78 -72 -106 -86 L-108 -74 Q-72 -56 -44 -66 L-16 -78Z', '#b8644d')
    q('M-26 -88 L-10 -50 12 -52 2 -88Z', '#d7b579')
    thread('M-24 -92l8 -2 4 4 8 -2 4 4 8 -2 4 4', '#f1d49c', 1.6)
    // Neck, calm face, braided bun + wooden hairpin
    q('M-8 -170 L-10 -148 3 -140 18 -148 13 -170Z', skin)
    q('M-22 -194 Q-13 -214 9 -207 Q24 -202 25 -186 L34 -179 27 -174 25 -163 Q22 -154 9 -156 L-4 -164 -19 -168Z', skin)
    q('M-24 -180 Q-36 -206 -14 -214 Q14 -224 29 -196 L18 -198 11 -190 0 -195 -10 -182 -16 -168Z', hair)
    oval(-34, -196, 13, 12, hair)
    thread('M-50 -204 L-16 -188', '#d7ab71', 3.4)
    thread('M12 -183l10 1 M16 -169h8', ink, 2)
  }

  function arisBody() {
    // Town night watchman (Sereno): bone-cream camisa de chino, muted wine-brown vest, braided leather belt & brass hook.
    const q = (d: string, fill: string) => draw(d, fill, ink, 3.8)
    const skin = '#b8815d'
    const hair = '#262932'
    // Rear arm (bone-cream rolled sleeve + skin forearm)
    q('M-32 -142 Q-46 -130 -50 -108 L-68 -96 -90 -100 -94 -89 -68 -80 -44 -86 -28 -108Z', skin)
    q('M-34 -146 Q-48 -138 -52 -118 L-36 -112 -22 -124 -18 -144Z', '#dfd2b8')
    // Camisa de chino collar & body + wine-brown watchman vest
    q('M-16 -160 L18 -160 40 -142 34 -76 -36 -74 -40 -140Z', '#dfd2b8')
    q('M-24 -158 L-4 -158 6 -126 16 -158 34 -144 30 -82 -34 -80 -36 -142Z', '#6e3d47')
    q('M-18 -154 L-4 -154 6 -126 16 -154 24 -142 20 -86 -24 -86Z', '#854b57')
    // Brass vest buttons + braided leather belt + brass lantern hook
    oval(5, -118, 3.2, 3.2, '#e2b772')
    oval(5, -104, 3.2, 3.2, '#e2b772')
    q('M-36 -90 L32 -90 32 -78 -36 -78Z', '#3b2c27')
    q('M-6 -91 L10 -91 10 -77 -6 -77Z', '#d6a862')
    thread('M-32 -82 Q-44 -70 -38 -58 Q-30 -52 -24 -62', '#e2b772', 3.2)
    // Neck, composed face, neat parted hair
    q('M-11 -172 L-12 -150 4 -142 20 -150 16 -172Z', skin)
    q('M-22 -194 Q-13 -215 11 -208 Q26 -202 27 -184 L36 -177 29 -171 26 -159 Q21 -151 6 -153 L-9 -160 -20 -174Z', skin)
    q('M-25 -184 Q-32 -212 -8 -218 Q18 -222 32 -198 L22 -198 14 -192 2 -197 -12 -186 -18 -174Z', hair)
    thread('M10 -183l11 -1 M15 -168h9', ink, 2.1)
  }

  function talaBody() {
    // Highland rice-terrace runner (Tagapag-ani): clay-gold & slate-green rain-cape wrap, agile stance.
    const q = (d: string, fill: string) => draw(d, fill, ink, 3.8)
    const skin = '#bd845e'
    const hair = '#242930'
    // Rear arm + slate-green tunic
    q('M-28 -140 Q-42 -128 -46 -108 L-66 -94 -88 -100 -92 -90 -68 -78 -42 -84 -24 -106Z', skin)
    q('M-14 -158 L14 -158 36 -140 30 -78 -34 -74 -36 -138Z', '#496357')
    // Clay-gold highland rain-cape wrap draped dynamically over shoulders
    q('M-38 -156 Q-6 -172 30 -152 L44 -128 24 -112 -12 -106 -52 -108 -68 -124Z', '#cfa85f')
    q('M-54 -116 L36 -120 42 -112 -58 -106Z', '#5e7a68')
    thread('M-50 -111 L34 -115 M-46 -122 L32 -126', '#f2d99e', 1.7)
    // Bound cloth waist wrap + trailing sash
    q('M-32 -94 L30 -96 32 -84 -34 -80Z', '#9e623f')
    q('M-28 -84 L-64 -68 -58 -56 -20 -76Z', '#d4b16a')
    // Neck, sharp runner face, high wind-swept hair tie
    q('M-9 -170 L-10 -148 3 -140 18 -148 13 -170Z', skin)
    q('M-22 -194 Q-13 -214 9 -207 Q24 -202 25 -186 L34 -179 27 -174 25 -163 Q21 -154 8 -156 L-5 -164 -20 -168Z', skin)
    q('M-25 -180 Q-38 -206 -14 -214 Q14 -225 30 -196 L19 -198 11 -191 0 -196 -11 -184 -18 -170Z', hair)
    q('M-26 -196 Q-52 -214 -72 -194 Q-58 -182 -42 -186 Q-32 -188 -22 -182Z', hair)
    thread('M-26 -196 L-34 -188', '#d4b16a', 3)
    thread('M12 -183l10 1 M16 -169h8', ink, 2)
  }

  function tomasBody() {
    // Coastal salt harvester: conical salakot resting behind shoulders, cream tunic, knotted headscarf.
    const q = (d: string, fill: string) => draw(d, fill, ink, 3.8)
    const skin = '#b57b56'
    const hair = '#26292e'
    q('M-70 -164 Q-32 -208 2 -166 Q-26 -138 -70 -164Z', '#b99562')
    q('M-28 -144 Q-44 -128 -48 -106 L-72 -92 -92 -98 -94 -88 -70 -76 -42 -84 -24 -106Z', skin)
    q('M-18 -160 L18 -160 38 -138 32 -76 -36 -74 -40 -138Z', '#ded0b4')
    q('M-34 -94 L32 -96 34 -82 -36 -80Z', '#5a4a3c')
    q('M-9 -172 L-10 -148 3 -140 18 -148 14 -172Z', skin)
    q('M-22 -196 Q-12 -215 10 -208 Q25 -202 26 -186 L34 -179 27 -174 25 -162 Q20 -153 7 -156 L-6 -164 -20 -168Z', skin)
    q('M-24 -188 Q-12 -216 14 -212 Q26 -208 28 -194 L-20 -186Z', hair)
    q('M-26 -194 L27 -198 28 -188 -25 -184Z', '#e8dcc2')
    thread('M11 -183l10 1 M15 -168h9', ink, 2.1)
  }

  function dalisayBody() {
    // Canyon bridge tether fighter: cream tunic under crimson woven vest, low ponytail.
    const q = (d: string, fill: string) => draw(d, fill, ink, 3.8)
    const skin = '#be845d'
    const hair = '#24262b'
    q('M-26 -140 Q-40 -126 -44 -106 L-66 -94 -86 -100 -88 -90 -66 -78 -40 -84 -22 -106Z', skin)
    q('M-16 -158 L16 -158 34 -138 28 -78 -32 -74 -36 -138Z', '#e4d8c0')
    q('M-28 -156 L-6 -156 -8 -86 -32 -84Z M8 -156 L28 -148 26 -86 6 -86Z', '#9a433d')
    q('M-30 -92 L28 -94 30 -82 -32 -80Z', '#78322e')
    q('M-9 -170 L-10 -148 3 -140 18 -148 13 -170Z', skin)
    q('M-22 -194 Q-13 -214 9 -207 Q24 -202 25 -186 L34 -179 27 -174 25 -163 Q21 -154 8 -156 L-5 -164 -20 -168Z', skin)
    q('M-25 -180 Q-36 -206 -12 -214 Q14 -223 30 -196 L18 -198 10 -191 -1 -196 -12 -184 -18 -170Z', hair)
    q('M-24 -182 Q-52 -186 -66 -166 Q-50 -158 -36 -166 Q-26 -170 -20 -174Z', hair)
    thread('M12 -183l10 1 M16 -169h8', ink, 2)
  }

  function nardoBody() {
    // Broad-shouldered lighthouse keeper: cream work shirt under slate-navy vest, salt-and-pepper beard.
    const q = (d: string, fill: string) => draw(d, fill, ink, 4.1)
    const skin = '#b47a56'
    const hair = '#7d858c'
    q('M-34 -146 Q-52 -130 -56 -106 L-82 -90 -104 -98 -106 -86 -80 -72 -48 -80 -28 -106Z', skin)
    q('M-22 -164 L22 -164 44 -140 38 -74 -42 -72 -46 -140Z', '#dfd4bc')
    q('M-36 -162 L-8 -162 -10 -84 -40 -82Z M10 -162 L36 -152 34 -84 8 -84Z', '#3b4f64')
    q('M-38 -94 L36 -96 38 -82 -40 -80Z', '#383432')
    q('M-11 -174 L-12 -150 4 -140 20 -150 16 -174Z', skin)
    q('M-24 -198 Q-14 -218 11 -211 Q27 -205 28 -188 L37 -180 29 -174 26 -162 Q20 -152 6 -156 L-8 -164 -22 -168Z', skin)
    q('M-26 -184 Q-28 -216 0 -220 Q24 -222 32 -198 L20 -198 10 -194 -4 -196 -16 -186Z', hair)
    q('M-14 -176 Q-10 -156 12 -154 Q26 -154 28 -168 L14 -170 2 -168 -8 -174Z', '#b8bec2')
    thread('M12 -185l11 0 M16 -169h9', ink, 2.2)
  }

  function pilarBody() {
    // Herbalist trickster: sage-green wrapped kimona blouse, terracotta sash, neat low bun.
    const q = (d: string, fill: string) => draw(d, fill, ink, 3.8)
    const skin = '#c18760'
    const hair = '#23262b'
    q('M-26 -140 Q-40 -126 -44 -106 L-64 -94 -84 -100 -88 -90 -64 -78 -40 -84 -22 -106Z', skin)
    q('M-18 -158 L18 -158 34 -138 30 -74 -34 -72 -38 -138Z', '#7d987e')
    q('M-32 -94 L30 -96 32 -84 -34 -80Z', '#b55c42')
    q('M-24 -84 L-44 -58 -32 -54 -14 -80Z', '#b55c42')
    thread('M-16 -156 L22 -94', '#8f724d', 4.5)
    q('M-9 -170 L-10 -148 3 -140 18 -148 13 -170Z', skin)
    q('M-22 -194 Q-13 -214 9 -207 Q24 -202 25 -186 L34 -179 27 -174 25 -163 Q21 -154 8 -156 L-5 -164 -20 -168Z', skin)
    q('M-25 -182 Q-34 -208 -10 -216 Q16 -222 30 -196 L18 -198 10 -191 -1 -196 -12 -184 -18 -172Z', hair)
    q('M-34 -180 Q-44 -172 -34 -162 Q-22 -160 -20 -174Z', hair)
    thread('M12 -183l10 0 M16 -169h8', ink, 2)
  }

  function ramonBody() {
    // Technical doble-baston arnisador: crisp cream open-collar tunic, black waist sash, brushed-back hair.
    const q = (d: string, fill: string) => draw(d, fill, ink, 3.8)
    const skin = '#be845d'
    const hair = '#20242a'
    q('M-28 -142 Q-42 -128 -46 -106 L-68 -92 -88 -98 -90 -88 -66 -76 -40 -84 -24 -106Z', skin)
    q('M-18 -160 L18 -160 36 -138 30 -74 -34 -72 -38 -138Z', '#ece2cc')
    q('M-34 -94 L32 -96 34 -82 -36 -80Z', '#26292e')
    q('M8 -84 L18 -54 28 -58 18 -84Z', '#26292e')
    q('M-9 -172 L-10 -148 3 -140 18 -148 13 -172Z', skin)
    q('M-22 -196 Q-12 -215 10 -208 Q25 -202 26 -186 L34 -179 27 -174 25 -162 Q20 -154 8 -156 L-6 -164 -20 -168Z', skin)
    q('M-25 -184 Q-32 -214 -6 -218 Q18 -222 32 -198 L20 -198 11 -192 0 -196 -12 -186 -18 -174Z', hair)
    thread('M11 -183l10 0 M15 -168h9', ink, 2.1)
  }

  function legs(name: FighterName, pose: Pose) {
    const wide = name === 'Dangal' || name === 'Simo' || name === 'Belen' || name === 'Nardo' ? 1.15 : 1
    const legColors: Partial<Record<FighterName, string>> = {
      Lira: '#33576c',
      Belen: '#32363b',
      Kiko: '#2f4548',
      Mina: '#3c4536',
      Aris: '#3a3438',
      Tala: '#425247',
      Tomas: '#4d463e',
      Dalisay: '#33363b',
      Nardo: '#3d3935',
      Pilar: '#46413c',
      Ramon: '#34363a',
    }
    const blue = legColors[name] ?? '#514542'
    const skin = name === 'Lira' || name === 'Mina' ? '#c1865e' : '#ad7656'
    const stride = pose === 'strike' ? 24 : pose === 'step' ? -22 : 0
    const knee = pose === 'jump' ? -32 : 0
    const ankle = pose === 'jump' ? -13 : 0
    const hip = pose === 'crouch' ? -59 : -86
    layer(0, 0, wide, 1, () => {
      path(
        `M-27 ${hip}L12 ${hip + 4} -18 ${-42 + knee} ${-50 - stride + 13} ${-14 + ankle}
        ${-46 - stride} ${-5 + ankle} ${-69 - stride} ${-4 + ankle} ${-69 - stride} ${-15 + ankle} -46 -52Z`,
        '#253740',
      )
      path(
        `M-2 ${hip - 4}L31 ${hip} 46 ${-52 + knee} ${56 + stride} -15 ${74 + stride} -14 ${83 + stride} -3 ${79 + stride} 2
        ${47 + stride} 2 33 -12 9 ${-34 + knee}Z`,
        blue,
      )
      path(
        `M${-69 - stride} ${-12 + ankle}L${-48 - stride} ${-14 + ankle} ${-43 - stride} ${-4 + ankle}
        ${-50 - stride} ${1 + ankle} ${-73 - stride} ${1 + ankle}Z`,
        name === 'Belen' ? '#463229' : skin,
      )
      path(`M${56 + stride} -14L${72 + stride} -13 ${83 + stride} -5 ${81 + stride} 2 ${53 + stride} 2Z`, name === 'Belen' ? '#463229' : skin)
      if (name === 'Tala') {
        thread(`M${34 + stride * .6} -36l16 4 M${38 + stride * .7} -26l16 4`, '#d4b16a', 2.4)
      } else {
        thread('M19 -57l10 14', '#a28b72', 1.8)
      }
    })
  }

  g.save()
  const scale = arena.width / 1280
  g.translate(0, arena.floor - 560 * scale)
  g.scale(scale, scale)
  iloiloPort()
  g.restore()

  const poseShifts: Record<Pose, [number, number, number]> = {
    ready: [0, 0, 0],
    step: [5, 3, 0.025],
    crouch: [9, 44, 0.05],
    jump: [3, -3, -0.04],
    guard: [-2, 9, -0.055],
    hurt: [-8, 5, -0.12],
    windup: [-7, 6, -0.085],
    strike: [9, 2, 0.11],
    recover: [2, 6, 0.045],
  }

  function drawFighterBody(name: FighterName) {
    if (name === 'Belen') belenBody()
    else if (name === 'Kiko') kikoBody()
    else if (name === 'Mina') minaBody()
    else if (name === 'Aris') arisBody()
    else if (name === 'Tala') talaBody()
    else if (name === 'Tomas') tomasBody()
    else if (name === 'Dalisay') dalisayBody()
    else if (name === 'Nardo') nardoBody()
    else if (name === 'Pilar') pilarBody()
    else if (name === 'Ramon') ramonBody()
    else if (name === 'Dangal' || name === 'Simo') dangalBody()
    else liraBody()
  }

  function sprite(name: FighterName, pose: Pose, ghost: boolean, minimumDensity: number) {
    const key = `${name}:${pose}:${ghost}`
    const density = artDensity(minimumDensity)
    const cached = frames.get(key)
    if (cached && cached.density >= density) return cached.canvas

    const { canvas, context } = surface(cell.width, cell.height, density)
    if (ghost) {
      context.drawImage(sprite(name, pose, false, density), 0, 0, cell.width, cell.height)
      context.globalCompositeOperation = 'source-atop'
      context.fillStyle = '#caa4ff88'
      context.fillRect(0, 0, cell.width, cell.height)
    } else {
      g = context
      context.translate(cell.x, cell.y)
      legs(name, pose)
      // The legs stay planted while the torso leans into a strike or a recoil.
      const [x, y, lean] = poseShifts[pose]
      context.translate(x, y)
      context.transform(1, 0, -lean, 1, 0, 0)
      drawFighterBody(name)
    }
    frames.set(key, { canvas, density })
    return canvas
  }

  return { harbor: scene.canvas, cell, sprite }
}
