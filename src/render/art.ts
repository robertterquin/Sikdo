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

  function legs(name: FighterName, pose: Pose) {
    const wide = name === 'Dangal' || name === 'Simo' ? 1.15 : 1
    const blue = name === 'Lira' ? '#33576c' : '#514542'
    const skin = name === 'Lira' ? '#c1865e' : '#ad7656'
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
        skin,
      )
      path(`M${56 + stride} -14L${72 + stride} -13 ${83 + stride} -5 ${81 + stride} 2 ${53 + stride} 2Z`, skin)
      thread('M19 -57l10 14', '#a28b72', 1.8)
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
      if (name !== 'Dangal' && name !== 'Simo') liraBody()
      else dangalBody()
    }
    frames.set(key, { canvas, density })
    return canvas
  }

  return { harbor: scene.canvas, cell, sprite }
}
