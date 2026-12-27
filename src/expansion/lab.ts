// Standalone desktop practice entry. Its artwork is never imported by the release menu.
import { arena, createDuel, idleInput, stepRound, type Duelist, type Input } from '../game/combat'
import { readP2KeyboardInput } from '../game/keybinds'
import { sukdulanChord } from '../game/sukdulan'
import { newcomers, type NewFighter } from './catalog'
import { kits } from './combatants'
import { techniques } from './skills'
import { loadModel, paintFighter, type Model, type Style } from './motion'
import type { FighterArt } from './art'
import { paintSipa } from './styles/Pio'
import { paintLid } from './styles/Badong'
import { homeOf, homes, loadArena, paintArena, type Landscape } from './arenas'

const arts = import.meta.glob<FighterArt>('./art/*.ts', { eager: true, import: 'default' })
const styles = import.meta.glob<Style>('./styles/*.ts', { eager: true, import: 'default' })
const models = new Map<NewFighter, Promise<Model>>()
function model(name: NewFighter) {
  if (!models.has(name)) {
    models.set(name, loadModel(name, arts['./art/' + name + '.ts'], styles['./styles/' + name + '.ts']))
  }
  return models.get(name)!
}

const $ = <E extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<E>(selector)!
const canvas = $<HTMLCanvasElement>('#view')
const ctx = canvas.getContext('2d')!
let stage: Landscape | undefined
let previous: HTMLCanvasElement | undefined
let seconds = 0
let fade = 0
const venue = $<HTMLSelectElement>('#arena')
for (const owner of newcomers) if (homes[owner]) venue.add(new Option(homeOf(owner), owner))
venue.onchange = () => { venue.blur(); reset() }
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const mode = $<HTMLSelectElement>('#opponent')
const held = new Set<string>()
const pressed = new Set<string>()
const hud = $('#hud')
function slot(side: string, initial: NewFighter) {
  const box = document.createElement('div')
  box.className = 'slot'
  box.innerHTML = '<canvas width="160" height="160"></canvas><div><div class="row"><select></select><strong></strong></div><div class="bar"><i></i></div><small></small></div>'
  hud.append(box)
  const pick = box.querySelector('select')!
  pick.setAttribute('aria-label', side)
  for (const n of newcomers) pick.add(new Option(n, n))
  pick.value = initial
  pick.onchange = () => { pick.blur(); reset() }
  const hp = box.querySelector('strong')!
  const bar = box.querySelector('i')!
  const info = box.querySelector('small')!
  return {
    name: () => pick.value as NewFighter,
    init(m: Model) {
      const [x, y, r, b] = m.art.showcase.frames.portrait
      const port = box.querySelector('canvas')!.getContext('2d')!
      port.clearRect(0, 0, 160, 160)
      port.drawImage(m.textures.showcase, x, y, r - x, b - y, 0, 0, 160, 160)
      box.style.setProperty('--tint', kits[m.name].color)
    },
    update(f: Duelist) {
      hp.textContent = String(f.health)
      bar.style.transform = 'scaleX(' + f.health / 100 + ')'
      const note = f.lidCooldown ? 'Lid · ' + (f.lidCooldown / 60).toFixed(1) + 's'
        : f.projectile?.move.technique === 'roll' ? (f.projectile.pass ? 'Lid returning' : 'Lid rolling')
        : f.tossAge !== undefined ? (f.tossAge < 20 ? 'Volley' : 'Spike')
        : f.passiveTicks ? techniques[pick.value as NewFighter].passive : ''
      info.textContent = [f.charge ? '◆ Echo ready' : '◇ Echo', note, f.attack?.move.name].filter(Boolean).join(' · ')
    },
  }
}

const left = slot('Player one', 'Pio')
hud.insertAdjacentHTML('beforeend', '<span id="versus">VS</span>')
const right = slot('Rival', 'Maya')
let round = createDuel<NewFighter>('Pio', 'Maya', true)
let pair: [Model, Model] | undefined
let session = 0
let paused = false
let last = 0
let accumulator = 0
let zoom = 1
const pauseButton = $('#pause')
function pause(value: boolean) {
  paused = value
  pauseButton.textContent = paused ? 'Resume' : 'Pause'
  $('#status').textContent = paused ? 'Paused' : ''
  held.clear()
  pressed.clear()
  last = 0
}

async function reset() {
  const request = ++session
  pair = undefined
  pause(false)
  const loading = window.setTimeout(() => { if (session === request) $('#status').textContent = 'Loading…' }, 200)
  const a = left.name(), b = right.name()
  venue.options[0].text = 'Home · ' + homeOf(a)
  const owner = (venue.value || a) as NewFighter
  try {
    const [first, second, next] = await Promise.all([
      model(a), model(b), stage?.owner === owner ? stage : loadArena(owner),
    ])
    if (request !== session) return
    if (stage !== next) {
      // Freeze the outgoing scenery once, with no fighter sprites in the fade.
      if (stage && !reduced) {
        previous = document.createElement('canvas')
        previous.width = canvas.width
        previous.height = canvas.height
        const surface = previous.getContext('2d')!
        paintArena(surface, stage, (round.player.x + round.opponent.x) / 2, seconds)
        fade = 1
      }
      seconds = 0
      stage = next
    }
    pair = [first, second]
    left.init(first)
    right.init(second)
    round = createDuel(a, b, true)
    zoom = accumulator = last = 0
    const { moves, trait } = kits[a]
    const names = techniques[a]
    $('#guide').innerHTML = [
      ['I · ' + names.ability, moves.ability.summary],
      ['S + I · ' + names.special, moves.special.summary],
      [names.passive, trait],
    ].map(([title, note]) => '<div><b>' + title + '</b>' + note + '</div>').join('')
    $('footer').innerHTML = mode.value === 'local'
      ? '<span><kbd>P1</kbd> WASD · J K L I · Space</span><span><kbd>P2</kbd> Arrows · , . / ′ · ;</span><span>Heavy + Skill for Sukdulan</span>'
      : '<span><kbd>WASD</kbd> Move</span><span><kbd>Shift</kbd> Dash</span><span><kbd>J</kbd> Light</span><span><kbd>K</kbd> Heavy</span><span><kbd>L</kbd> Guard</span><span><kbd>Space</kbd> Echo</span><span><kbd>I + K</kbd> ' + names.sukdulan + '</span>'
    held.clear()
    pressed.clear()
    $('#status').textContent = ''
  } catch {
    if (request === session) $('#status').textContent = 'Art unavailable. Reset to retry.'
    models.delete(a)
    models.delete(b)
  } finally {
    clearTimeout(loading)
  }
}

mode.onchange = () => { mode.blur(); reset() }
$('#reset').onclick = () => { $('#reset').blur(); reset() }
pauseButton.onclick = () => { pauseButton.blur(); if (pair) pause(!paused) }
window.onblur = () => { if (pair) pause(true) }
window.onkeydown = e => {
  if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return
  if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLSelectElement) return
  if (e.code === 'KeyP' && pair && !e.repeat) {
    pause(!paused)
    return
  }
  if (!pair || paused || e.repeat) return
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Quote', 'Slash'].includes(e.code)) e.preventDefault()
  pressed.add(e.code)
  held.add(e.code)
}
window.onkeyup = e => held.delete(e.code)
const down = (key: string) => held.has(key) || pressed.has(key)
function input(): Input {
  const move = down('KeyA') === down('KeyD') ? 0 : down('KeyA') ? -1 : 1
  const heavy = pressed.has('KeyK'), skill = pressed.has('KeyI')
  return {
    move, dash: pressed.has('ShiftLeft') ? move : 0, jump: pressed.has('KeyW'), crouch: down('KeyS'),
    guard: down('KeyL'), guardPressed: pressed.has('KeyL'), echo: pressed.has('Space'),
    attack: skill ? 'ability' : pressed.has('KeyJ') ? 'light' : heavy ? 'heavy' : null,
    ...sukdulanChord(skill, heavy, down('KeyI'), down('KeyK')),
  }
}

function rival(): Input {
  if (mode.value === 'local') {
    const dash = pressed.has('ShiftRight') ? (down('ArrowLeft') ? -1 : down('ArrowRight') ? 1 : 0) : 0
    return readP2KeyboardInput(held, pressed, dash)
  }
  if (mode.value === 'guard') return { ...idleInput, guard: true }
  if (!round.hitstop) {
    if (mode.value === 'mid' && round.elapsed % 64 === 40) return { ...idleInput, attack: 'light' }
    if (mode.value === 'skill' && (round.elapsed % 110 === 42 || (right.name() === 'Pio' && round.elapsed % 110 === 58))) {
      return { ...idleInput, attack: 'ability' }
    }
  }
  return idleInput
}

function props(f: Duelist) {
  const shot = f.projectile
  if (shot) {
    const y = arena.floor - shot.profile.altitude
    if (shot.move.technique === 'roll') paintLid(ctx, shot.x, y, shot.x / 19)
    else paintSipa(ctx, shot.x, y, shot.facing === 1 ? -.4 : 2.7)
  }
  if (f.tossAge !== undefined) {
    const t = f.tossAge / 40
    paintSipa(ctx, f.x + f.facing * 54, arena.floor - 54 - 400 * t * (1 - t), t * 6.28)
  }
  const hit = f.feedback
  if (!hit || reduced) return
  ctx.save()
  ctx.translate(f.x + f.facing * 19, arena.floor - f.lift - (f.crouching ? 32 : 71))
  ctx.fillStyle = hit.kind === 'hit' ? '#ffdd89' : '#abedff'
  ctx.globalAlpha = Math.min(1, hit.ticks / 10)
  for (let i = 0; i < 9; i++) {
    ctx.rotate(2.4)
    ctx.beginPath()
    ctx.moveTo(5, -1.8)
    ctx.lineTo(8 + hit.ticks * (i % 3 + 1), 0)
    ctx.lineTo(5, 1.8)
    ctx.fill()
  }
  ctx.restore()
}

function draw(models: [Model, Model], fraction: number, dt: number) {
  const { player: p, opponent: q, elapsed } = round
  const w = canvas.width, h = canvas.height
  const fit = Math.min(w / (Math.abs(p.x - q.x) + 225), h / (280 + Math.max(0, Math.max(p.lift, q.lift) - 55)))
  zoom = zoom ? Math.min(fit, zoom + (fit - zoom) * (1 - Math.exp(-dt / 145))) : fit
  const mid = (p.x + q.x) / 2
  ctx.resetTransform()
  if (!reduced) seconds += dt / 1000
  paintArena(ctx, stage!, mid, seconds)
  if (previous) {
    fade = Math.max(0, fade - dt / 360)
    ctx.globalAlpha = fade * fade * (3 - 2 * fade)
    ctx.drawImage(previous, 0, 0, w, h)
    ctx.globalAlpha = 1
    if (!fade) previous = undefined
  }
  ctx.fillStyle = '#071a202a'
  ctx.fillRect(0, 0, w, h)
  ctx.setTransform(zoom, 0, 0, zoom, w / 2 - mid * zoom, h * .86 - arena.floor * zoom)
  for (const f of [p, q]) {
    ctx.fillStyle = 'rgba(12,21,19,' + Math.max(.12, .52 - f.lift * .002) + ')'
    ctx.beginPath()
    ctx.ellipse(f.x, arena.floor, 48, 5.5, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  if (p.echo) paintFighter(ctx, models[0], p, elapsed, fraction, reduced, true)
  if (q.echo) paintFighter(ctx, models[1], q, elapsed, fraction, reduced, true)
  const front = p.attack && !q.attack ? 0 : 1
  for (const index of [1 - front, front]) {
    paintFighter(ctx, models[index], index ? q : p, elapsed, fraction, reduced)
  }
  props(p)
  props(q)
  left.update(p)
  right.update(q)
}

function resize() {
  const density = Math.min(devicePixelRatio, 3840 / canvas.clientWidth, 2160 / canvas.clientHeight)
  canvas.width = Math.round(canvas.clientWidth * density)
  canvas.height = Math.round(canvas.clientHeight * density)
  zoom = 0
  if (pair) draw(pair, 0, 0)
}

new ResizeObserver(resize).observe(canvas)
function frame(now: number) {
  if (pair && !paused) {
    const dt = last ? Math.min(100, now - last) : 0
    last = now
    accumulator += dt * .06
    while (accumulator >= 1) {
      stepRound(round, input(), rival())
      pressed.clear()
      accumulator--
    }
    draw(pair, round.hitstop ? 0 : accumulator, dt)
  }
  requestAnimationFrame(frame)
}
resize()
reset()
requestAnimationFrame(frame)
