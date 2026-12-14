import { arena, createRound, type Fighter } from '../game/combat'
import { fighters, type FighterName } from '../game/moves'
import { stageRivals, type StageId } from '../game/stages'
import { camera } from './resolution'
import { stageFloorPaletteFor } from './fighter-motion'
import { drawImpactFlecks, drawKomiksClashBurst } from './skill-vfx'
import courier from '../assets/cinematics/courier.webp'
import forge from '../assets/cinematics/forge.webp'
import watchtower from '../assets/cinematics/watchtower.webp'
import harbor from '../assets/cinematics/harbor.webp'
import survival from '../assets/cinematics/survival.webp'
import versus from '../assets/cinematics/versus.webp'
import online from '../assets/cinematics/online.webp'

export const EXCHANGE_SECONDS = 8
export type HomeShowcaseSpec = {
  hero: FighterName
  rival?: FighterName
  mode: 'solo' | 'vs' | 'echo' | 'gauntlet'
}
export const TITLE_SHOWCASE_STAGES: readonly StageId[] = ['courier', 'forge', 'watchtower', 'harbor']

// The contact point is measured within each painted impact panel, not the whole sheet.
const cuts = {
  courier: { src: courier, x: .59, y: .44 },
  forge: { src: forge, x: .61, y: .50 },
  watchtower: { src: watchtower, x: .58, y: .45 },
  harbor: { src: harbor, x: .63, y: .52 },
  survival: { src: survival, x: .59, y: .52 },
  versus: { src: versus, x: .61, y: .50 },
  online: { src: online, x: .64, y: .45 },
}

export function menuDuel(stage: StageId, mode?: HomeShowcaseSpec) {
  if (mode && !mode.rival) return null
  const [left, right] = mode?.rival
    ? mode.mode === 'gauntlet' ? [mode.hero, mode.rival] : [mode.rival, mode.hero]
    : stageRivals[stage]
  const [a, b] = stageRivals[stage]
  const mirrored = left === b && right === a
  let sheet = null
  if ((left === a && right === b) || mirrored) {
    if (stage === 'harbor' || stage === 'courier' || stage === 'forge' || stage === 'watchtower') sheet = cuts[stage]
  }
  if (stage === 'forge' && left === 'Belen' && right === 'Simo') sheet = cuts.survival
  if (stage === 'watchtower' && left === 'Tala' && right === 'Aris') sheet = cuts.versus
  if (stage === 'market' && left === 'Ines' && right === 'Kiko') sheet = cuts.online
  return { left, right, sheet, mirrored: sheet === cuts.harbor && mirrored }
}

const images = new Map<string, HTMLImageElement>()

export function exchangeImage(src?: string) {
  if (!src || typeof Image === 'undefined') return null
  let image = images.get(src)
  if (!image) {
    image = new Image()
    image.decoding = 'async'
    image.src = src
    images.set(src, image)
  }
  return image.complete && image.naturalWidth ? image : null
}

function ease(start: number, end: number, time: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

export const CONTACT = 2.05
export const COUNTER = 3.16
export const PARRY = 5.04

// Cut on action. The two wide shots run on the same clock as the painted close-ups.
export function exchangeShot(seconds: number, reduced: boolean) {
  const t = reduced ? CONTACT : seconds % EXCHANGE_SECONDS
  const panel = t < 1.24 ? 0 : t < CONTACT ? null : t < COUNTER ? 1
    : t < 3.87 ? 2 : t < 6.36 ? null : 3
  const impact = t - CONTACT
  const recoil = reduced ? 0 : 1 - ease(0, .29, impact)
  // Diagonal comic panel reveals between the wide and close cameras. Cut at full contact.
  const reveal = reduced ? 1 : panel === 0 ? 1 - ease(.98, 1.24, t)
    : panel === 2 ? 1 - ease(3.67, 3.87, t) : panel === 3 ? ease(6.36, 6.64, t) : 1
  return {
    t, panel, reveal,
    shake: impact > 0 ? recoil * Math.sin(impact * 95) * 5 : 0,
    zoom: reduced ? 1 : panel === 0 ? 1 + .065 * ease(0, 1.24, t)
      : panel === 1 ? 1.08 - .08 * ease(.09, 1.06, impact)
      : panel === 2 ? 1 + .06 * ease(COUNTER, 3.87, t)
      : panel === 3 ? 1 + .045 * (1 - ease(6.36, EXCHANGE_SECONDS, t)) : 1,
  }
}

// Render-only samples. Never step a match or touch its input, spring slots or rollback history.
const neutral = createRound('Lira').player
export function exchangeFighter(name: FighterName, facing: 1 | -1, t: number, center: number, spacing: number, mirrored = false): Fighter {
  const lead = mirrored ? facing === -1 : facing === 1
  const closing = ease(1.26, 1.94, t)
  const duck = ease(3.94, 4.42, t)
  const drive = ease(4.7, PARRY, t)
  const release = ease(PARRY + .09, 5.34, t)
  const distance = 1 - .23 * closing + .16 * duck - .2 * drive + .19 * release + .08 * ease(5.46, 5.94, t)
  const x = center - facing * spacing * distance
  const fighter = { ...neutral, name, facing, x }
  fighter.crouching = lead && t >= COUNTER && t < 4.3
  fighter.guarding = !lead && ((t >= 1.75 && t < 2.76) || (t >= 4.82 && t < 5.52))
  fighter.walking = (t > 1.26 && t < 1.73) || (t > 5.5 && t < 5.94)
  fighter.stride = (1 - distance) * spacing
  const strikeTime = lead ? (t < COUNTER ? CONTACT : PARRY) : COUNTER
  const move = fighters[name].moves[lead ? 'light' : 'heavy']
  // Hold contact briefly, then play the character's authored recovery poses.
  const age = t < strikeTime ? move.startup * (1 - (strikeTime - t) / .32)
    : move.startup + Math.max(0, t - strikeTime - .075) * 42
  if (age >= 0 && age < move.startup + move.active + move.recovery) {
    fighter.attack = { move, x, facing, age, contact: null, comboQueued: false }
  }
  if (!lead && t >= PARRY && t < PARRY + .24) {
    fighter.feedback = { kind: 'parry', ticks: Math.ceil((PARRY + .24 - t) * 50), heavy: true }
  }
  return fighter
}

// Keep showcase footfalls independent of the live match's persistent particle pool.
export function drawFootfall(ctx: CanvasRenderingContext2D, fighter: Fighter, stage: StageId, t: number, scale: number) {
  const p = (t - (t < PARRY ? 1.63 : PARRY + .08)) / .46
  if (p < 0 || p >= 1) return
  const palette = stageFloorPaletteFor(stage)
  ctx.save()
  ctx.translate(fighter.x, arena.floor)
  ctx.scale(-fighter.facing * scale, scale)
  ctx.globalAlpha *= Math.sin(p * Math.PI) * .34
  for (let i = 0; i < 9; i++) {
    const x = 30 + (i * 13 % 29) + (14 + i * 3) * p
    const y = -3 - (9 + i * 5 % 15) * p * (1 - p * .7)
    ctx.fillStyle = 'rgb(' + (i % 2 ? palette.dustPrimary : palette.dustSecondary) + ')'
    ctx.beginPath()
    ctx.ellipse(x, y, 1 + p * (i + 4), 1 + p * (i % 5), -.18, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// The 16:9 canvas uses object-fit: cover on menus. Frame faces inside the visible crop.
export function panelLayout(visible: number, title: boolean) {
  const width = camera.width * visible
  const stacked = visible <= .675
  const w = stacked ? Math.max(width * 1.05, Math.min(width * 1.22, camera.height * .71))
    : width * (title ? .85 : .748)
  const center = (camera.width - width) / 2 + width * (stacked ? .5 : title ? .68 : .716)
  return { center, w, h: w / 1.5, stacked }
}

export function drawExchangePanel(
  ctx: CanvasRenderingContext2D, duel: NonNullable<ReturnType<typeof menuDuel>>,
  shot: ReturnType<typeof exchangeShot>, title: boolean, visible: number, reduced: boolean,
) {
  const { panel, t, shake, zoom, reveal } = shot
  const { sheet, mirrored } = duel
  const image = exchangeImage(sheet?.src)
  if (!sheet || !image || panel === null) return false

  const { center, w, h, stacked } = panelLayout(visible, title)
  const { width, height } = camera
  const sw = image.naturalWidth / 2
  const sh = image.naturalHeight / 2
  const gutter = 5
  const ink = '#061b22'
  const top = stacked && title ? Math.max(0, (height * .49 - h) * .72) : 0
  ctx.save()
  const cut = (width + 160) * (1 - reveal)
  if (reveal < 1) {
    ctx.beginPath()
    ctx.moveTo(cut, 0)
    ctx.lineTo(width, 0)
    ctx.lineTo(width, height)
    ctx.lineTo(cut - 160, height)
    ctx.clip()
  }
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.translate(center + shake, top + Math.min(h, height) / 2 + shake * .42)
  ctx.scale(mirrored ? -zoom : zoom, zoom)
  ctx.drawImage(image, (panel % 2) * sw + gutter, Math.floor(panel / 2) * sh + gutter,
    sw - 2 * gutter, sh - 2 * gutter, -w / 2, -h / 2, w, h)
  if (!reduced && panel === 1) {
    const age = t - CONTACT
    const x = w * (sheet.x - .5)
    const y = h * (sheet.y - .5)
    if (age < .23) drawKomiksClashBurst(ctx, x, y, age / .23, w / 950, false)
    drawImpactFlecks(ctx, x, y, age / .66, w / 640)
  } else if (!reduced && panel === 2) {
    const p = (t - COUNTER) / .51
    if (p < 1) {
      ctx.globalAlpha = .73 * (1 - p)
      ctx.translate(w * (.2 - .44 * p), -h * .23)
      ctx.fillStyle = '#e7c2ff'
      ctx.beginPath()
      ctx.moveTo(-w * .27, h * .12)
      ctx.quadraticCurveTo(-w * .12, -h * .12, w * .26, -h * .058)
      ctx.quadraticCurveTo(-w * .11, -h * .085, -w * .27, h * .12)
      ctx.fill()
    }
  }
  ctx.restore()
  if (!stacked) {
    const edge = center - w / 2
    const fade = ctx.createLinearGradient(edge + 6, 0, edge + w * .23, 0)
    fade.addColorStop(0, ink)
    fade.addColorStop(1, 'rgba(6,27,34,0)')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, width, height)
  }
  if (top > 0) {
    const fade = ctx.createLinearGradient(0, top + 2, 0, top + h * .19)
    fade.addColorStop(0, ink)
    fade.addColorStop(1, 'rgba(6,27,34,0)')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, width, height)
  }
  if (h < height) {
    const fade = ctx.createLinearGradient(0, top + h * .74, 0, top + h - 5)
    fade.addColorStop(0, 'rgba(6,27,34,0)')
    fade.addColorStop(1, ink)
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, width, height)
  }
  if (reveal < 1) {
    ctx.beginPath()
    ctx.moveTo(cut, 0)
    ctx.lineTo(cut - 160, height)
    ctx.strokeStyle = ink
    ctx.lineWidth = 16
    ctx.stroke()
    ctx.strokeStyle = '#ffc363'
    ctx.lineWidth = 4
    ctx.stroke()
  }
  ctx.restore()
  return true
}
