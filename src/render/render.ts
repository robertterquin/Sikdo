import { choreography, illustration } from '../expansion/illustrations'
import { newcomer } from '../expansion/combatants'
import { attackDrawing } from '../expansion/motion'
import { paintLid } from '../expansion/styles/Badong'
import { paintSipa } from '../expansion/styles/Pio'
import type { HomeId } from '../expansion/catalog'
import { drawIncense, drawBellPulse, drawSalt, drawWatchLight, drawThread, drawTether, drawForgeHeat, drawBeatCue, drawDispatchTrail, drawGroundWake, drawRisingCut } from './technique-effects'
import { drawSukdulan, sukdulanFocus } from './sukdulan'
import { drawGroundBeat } from './arena-response'
import { contactPoint } from './contact-point'
import { arenaLights, type ArenaLight } from './arena-light'
import { backdropShift, cameraPan } from './stage-depth'
import { createArt, type Pose } from './art'
import { activeBellZone, SALT_RADIUS, THREAD_RADIUS, activeTwist, arena, attackPhase, createRound, echoLift, echoPosition, hurtbox, liveShot, projectileBox, strikeZone, type Fighter, type Projectile, type Rect, type Round } from '../game/combat'
import { footworkProfiles } from '../game/footwork'
import { fighters, type FighterName } from '../game/moves'
import {
  computeFighterMotion,
  computeMenuStance,
  computeNaturalStance,
  drawStrikeArc,
  weaponArcStyleFor,
  finishPose,
  impactCameraEmphasis,
  impactCameraShake,
  updateAndDrawFighterDust,
  updateAndDrawKomiksImpacts,
  ZERO_RIG,
} from './fighter-motion'
import { artDensity, camera, duelCamera, impactView, portraitCamera, type PortraitView } from './resolution'
import { drawKomiksFighter, drawKomiksShowcase, loadedTechnique, prewarmStageFighter, signatureEffectPosition } from './komiks'
import {
  drawAlingawngawAnchor,
  drawArenaWallSlamBurst,
  drawAttackTelegraph,
  drawImpactFlecks,
  drawKomiksClashBurst,
  drawKomiksGuardBreakBurst,
  drawKomiksParryBurst,
  drawSignatureSkillVfx,
  resolveAttackTelegraph,
} from './skill-vfx'
import { drawStage } from './stage-art'
import { setMotionViewport, type MotionViewport } from './motion-helpers'
import { computeFighterShadow, drawFightAtmosphere, stageLightingProfiles } from './stage-lighting'
import { drawStageForeground, updateAndDrawReactiveStageProps } from './stage-motion'
import type { StageId, StageTwist } from '../game/stages'
import { transitionOpacity, exchangeImage, drawExchangePanel, galleryZoom, menuArt, type HomeModeKey } from './exchange'
import { drawKomiksVfxSprite } from './vfx-sprites'

const ink = '#172834'
// Compare a grounded stance to the nearest human-scale prop on each painted floor.
const duelFigureScale: Record<StageId | HomeId, number> = {
  schoolyard: 1.49, theater: 1.51, kiln: 1.52, spring: 1.50, station: 1.49,
  harbor: 1.50,     // Quayside warehouse door
  market: 1.35,
  terraces: 1.35,
  mill: 1.35,
  plaza: 1.35,
  courier: 1.51,    // Dispatch station bench
  boatyard: 1.56,   // Slipway trestles
  forge: 1.53,      // Anvil and tool bench
  weavery: 1.85,    // Loom work surface and stool
  watchtower: 1.53, // Watchhouse door
  saltpans: 1.48,   // Coastal nipa salt-shed doorway
  canyon: 1.48,     // Suspension bridge anchor posts & cable height
  beacon: 1.48,     // Cliffside stone bell arch & terrace balustrade
  banyan: 1.48,     // Heritage courtyard altar wall & stone lanterns
  canefield: 1.48,  // Split-bamboo fence & wooden cane harvest cart
}
let sourceDensity = 0
let fallback: ReturnType<typeof createArt> | undefined
let lastRenderTime: number | undefined
let portraitView: PortraitView | undefined
const softShadowCache = new Map<string, HTMLCanvasElement>()

function softShadowSprite(colorKey: string, r: number, g: number, b: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const cached = softShadowCache.get(colorKey)
  if (cached) return cached
  const c = document.createElement('canvas')
  c.width = 96
  c.height = 32
  const gCtx = c.getContext('2d')
  if (!gCtx) return null
  gCtx.save()
  gCtx.translate(48, 16)
  gCtx.scale(3, 1)
  const grad = gCtx.createRadialGradient(0, 0, 1, 0, 0, 15.5)
  grad.addColorStop(0, `rgba(${r},${g},${b},1)`)
  grad.addColorStop(.45, `rgba(${r},${g},${b},.72)`)
  grad.addColorStop(.78, `rgba(${r},${g},${b},.24)`)
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
  gCtx.fillStyle = grad
  gCtx.beginPath()
  gCtx.arc(0, 0, 16, 0, Math.PI * 2)
  gCtx.fill()
  gCtx.restore()
  softShadowCache.set(colorKey, c)
  return c
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function fallbackArt(ctx: CanvasRenderingContext2D) {
  const density = artDensity(ctx.getTransform().a)
  if (!fallback || density !== sourceDensity) {
    sourceDensity = density
    fallback = createArt(density)
  }
  return fallback
}

export type MovementSample = Pick<Fighter, 'x' | 'lift' | 'stride' | 'velocity'>

type RenderOptions = {
  hitboxes: boolean
  reduced: boolean
  stage: StageId
  randomArenaPreview?: boolean
  previousStage?: StageId
  stageReveal: number
  weatherTime?: number
  climax?: boolean
  koProgress?: number
  scene: 'title' | 'home' | 'select' | 'faceoff' | 'matchResult' | 'duel'
  featured?: FighterName | null
  homeMode?: HomeModeKey
  menuWidth?: number
  onDuelView?: (matrix: DOMMatrix, figureScale: number) => void
  portraitHeight?: number
  visibleHeight?: number
  labCaption?: boolean
  mobileHud?: boolean
  compact?: boolean
  stillBackdrop?: boolean
  exchangeTime?: number
  motion?: { previous: [MovementSample, MovementSample]; progress: number }
}

function line(ctx: CanvasRenderingContext2D, points: [number, number][], color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i])
  ctx.stroke()
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  ghost: boolean,
  figureScale = 1,
  fraction = 1,
  reduced = false,
  timeSeconds = 0,
  hitstop = 0,
  phaseOffset = 0,
  slot = 'p',
  dtSeconds = 1 / 60,
  stage?: StageId,
  alternatePalette = false,
  tightening = false,
  compact = false,
) {
  const motion = computeFighterMotion(fighter, timeSeconds, fraction, reduced, hitstop, phaseOffset, slot, dtSeconds)
  const { pose, lean, tilt, height: heightScale, width: widthScale, offset, liftOffset, hitShakeX, hitShakeY, rig } = motion
  const positioned = hitShakeX || hitShakeY
    ? { ...fighter, x: fighter.x + hitShakeX, lift: fighter.lift - hitShakeY }
    : fighter

  // Subtle speed-trail afterimages during fast dash bursts, acrobatic vaults, and lunging active strikes.
  if (!ghost && !reduced) {
    if (fighter.dash && fighter.dash.age >= 2 && fighter.dash.age <= fighter.dash.duration - 2) {
      const dir = fighter.dash.direction
      for (const [step, alpha] of [[18, .22], [34, .11]] as const) {
        ctx.save()
        ctx.globalAlpha *= alpha
        drawKomiksFighter(
          ctx, { ...positioned, x: positioned.x - dir * step }, pose, false, figureScale,
          lean, heightScale, widthScale, offset, tilt, liftOffset, timeSeconds, phaseOffset, reduced, rig, stage, alternatePalette, false, true,
        )
        ctx.restore()
      }
    } else if (fighter.attack && (fighter.attack.move.vault || (pose === 'strike' && Math.abs(fighter.attack.move.travel ?? 0) >= 42))) {
      const travelSign = (fighter.attack.move.travel ?? 0) < 0 ? -fighter.facing : fighter.facing
      const liftTrail = fighter.attack.move.vault && fighter.lift > 10 ? 8 : 0
      ctx.save()
      ctx.globalAlpha *= .15
      drawKomiksFighter(
        ctx, { ...positioned, x: positioned.x - travelSign * 16, lift: Math.max(0, positioned.lift - liftTrail) },
        pose, false, figureScale, lean, heightScale, widthScale, offset, tilt, liftOffset, timeSeconds, phaseOffset, reduced, rig, stage, alternatePalette, false, true,
      )
      ctx.restore()
    }
  }

  if (drawKomiksFighter(
    ctx, positioned, pose, ghost, figureScale,
    lean, heightScale, widthScale, offset, tilt, liftOffset, timeSeconds, phaseOffset, reduced, rig, stage, alternatePalette, tightening, compact,
  )) return

  const art = fallbackArt(ctx)
  const scale = fighters[fighter.name].height / 220 * figureScale
  const sprite = art.sprite(fighter.name, pose, ghost, ctx.getTransform().a * scale)
  const { width, height, x, y } = art.cell
  const foot = arena.floor - positioned.lift - liftOffset
  const heavyBuild = fighter.name === 'Dangal' || fighter.name === 'Simo' || fighter.name === 'Belen'
  const inkColor = ghost ? '#57426a' : ink

  ctx.save()
  ctx.translate(positioned.x, foot)
  if (tilt) ctx.rotate(tilt)
  ctx.transform(widthScale, 0, lean, heightScale, offset, 0)
  ctx.scale(fighter.facing, 1)
  ctx.drawImage(sprite, -x * scale, -y * scale, width * scale, height * scale)
  ctx.scale(scale, scale)

  // The hand and weapon track the combat pose so a windup anticipates its contact height.
  const attack = fighter.attack
  const rising = attack?.move.trajectory === 'antiAir'
  const guard = rising ? 'overhead' : attack?.move.guard ?? 'mid'
  const armHeight = heavyBuild ? -145 : -134
  const shoulder: [number, number] = [pose === 'strike' ? 39 : 25, armHeight + (pose === 'crouch' ? 43 : 3)]
  const hands: Record<Pose, [number, number]> = {
    ready: [45, -111], step: [59, -98], crouch: [43, -70], jump: [60, -108],
    guard: [53, fighter.crouching ? -70 : -125], hurt: [28, -98],
    windup: guard === 'low' ? [42, -70] : guard === 'overhead' ? [21, -200] : [22, -117],
    strike: [heavyBuild ? 104 : 92, guard === 'low' ? -60 : guard === 'overhead' ? -127 : -121],
    recover: [64, -102],
  }
  const hand: [number, number] = rising && pose === 'strike' ? [56, -163] : hands[pose]
  const angle = pose === 'windup' ? (guard === 'low' ? .24 : -1.62)
    : pose === 'strike' ? (rising ? -1.08 : guard === 'low' ? .06 : guard === 'overhead' ? .38 : -.05)
    : pose === 'guard' ? -1.13 : fighter.name === 'Kiko' || fighter.name === 'Dangal' ? -.18 : -.72
  const weaponReach: Partial<Record<FighterName, [front: number, rear: number]>> = {
    Simo: [0, 0],
    Dangal: [153, 113],
    Belen: [72, 18],
    Kiko: [132, 92],
    Mina: [64, 16],
    Aris: [88, 18],
    Tala: [112, 42],
    Tomas: [128, 72],
    Dalisay: [108, 16],
    Nardo: [124, 68],
    Pilar: [62, 18],
    Ramon: [84, 16],
  }
  const [front, rear] = weaponReach[fighter.name] ?? [75, 14]
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
  const tipX = hand[0] + dx * front
  const tipY = hand[1] + dy * front
  const weapon: [number, number][] = [
    [hand[0] - dx * rear, hand[1] - dy * rear], [tipX, tipY],
  ]
  if (front > 0) {
    const shaftColor = ghost ? '#d4bbef'
      : fighter.name === 'Aris' || fighter.name === 'Ramon' ? '#4a3531'
      : fighter.name === 'Belen' || fighter.name === 'Nardo' ? '#7a5840'
      : fighter.name === 'Tala' || fighter.name === 'Tomas' ? '#bfa265'
      : fighter.name === 'Pilar' ? '#c9a458'
      : '#c7a170'
    line(ctx, weapon, inkColor, heavyBuild ? 13 : 10.5)
    line(ctx, weapon, shaftColor, heavyBuild ? 6.5 : 5)

    // Fighter-specific authentic trade weapon heads
    if (fighter.name === 'Belen') {
      // Forged blacksmith hammer head perpendicular to shaft
      const px = -dy * 18
      const py = dx * 18
      line(ctx, [[tipX - px * .85, tipY - py * .85], [tipX + px, tipY + py]], inkColor, 20)
      line(ctx, [[tipX - px * .8, tipY - py * .8], [tipX + px * .95, tipY + py * .95]], ghost ? '#cbb2eb' : '#58626b', 12)
      line(ctx, [[tipX - px * .4, tipY - py * .4], [tipX + px * .8, tipY + py * .8]], ghost ? '#e6d7fa' : '#9aa6af', 3.2)
    } else if (fighter.name === 'Kiko') {
      // Wide flat wooden bangka paddle blade
      ctx.save()
      ctx.translate(tipX - dx * 22, tipY - dy * 22)
      ctx.rotate(angle)
      ctx.beginPath()
      ctx.moveTo(-26, -5)
      ctx.quadraticCurveTo(10, -18, 34, -10)
      ctx.lineTo(38, 0)
      ctx.lineTo(34, 10)
      ctx.quadraticCurveTo(10, 18, -26, 5)
      ctx.closePath()
      ctx.fillStyle = ghost ? '#cbb2eb' : '#b78c5c'
      ctx.strokeStyle = inkColor
      ctx.lineWidth = 3.6
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    } else if (fighter.name === 'Mina') {
      // Tapered wooden loom shuttle with brass tip
      line(ctx, [[tipX - dx * 14, tipY - dy * 14], [tipX + dx * 6, tipY + dy * 6]], ghost ? '#e6d7fa' : '#e0b873', 4.5)
    } else if (fighter.name === 'Aris') {
      // Brass end-cap and nightstick collar
      line(ctx, [[tipX - dx * 14, tipY - dy * 14], [tipX, tipY]], inkColor, 13)
      line(ctx, [[tipX - dx * 13, tipY - dy * 13], [tipX - dx * 1, tipY - dy * 1]], ghost ? '#e6d7fa' : '#e3b96f', 6.5)
    } else if (fighter.name === 'Tala') {
      // Curved highland harvesting pole hook
      const px = -dy * 22
      const py = dx * 22
      const hookTipX = tipX - dx * 10 + px
      const hookTipY = tipY - dy * 10 + py
      line(ctx, [[tipX - dx * 4, tipY - dy * 4], [tipX + dx * 8 + px * .55, tipY + dy * 8 + py * .55], [hookTipX, hookTipY]], inkColor, 10)
      line(ctx, [[tipX - dx * 4, tipY - dy * 4], [tipX + dx * 8 + px * .55, tipY + dy * 8 + py * .55], [hookTipX, hookTipY]], ghost ? '#e6d7fa' : '#d6b66f', 4.5)
    } else if (fighter.name === 'Tomas') {
      // Bamboo salt-harvesting rake crossbar & tines
      const px = -dy * 20
      const py = dx * 20
      line(ctx, [[tipX - px, tipY - py], [tipX + px, tipY + py]], inkColor, 11)
      line(ctx, [[tipX - px, tipY - py], [tipX + px, tipY + py]], ghost ? '#e6d7fa' : '#ccb072', 5)
    } else if (fighter.name === 'Dalisay') {
      // Weighted woven tether pendulum at the rope tip
      ctx.beginPath()
      ctx.arc(tipX, tipY, 9, 0, Math.PI * 2)
      ctx.fillStyle = ghost ? '#e6d7fa' : '#a8875a'
      ctx.strokeStyle = inkColor
      ctx.lineWidth = 3.2
      ctx.fill()
      ctx.stroke()
    } else if (fighter.name === 'Nardo') {
      // Cylindrical cast-brass storm-bell striker head
      line(ctx, [[tipX - dx * 20, tipY - dy * 20], [tipX + dx * 4, tipY + dy * 4]], inkColor, 19)
      line(ctx, [[tipX - dx * 18, tipY - dy * 18], [tipX + dx * 2, tipY + dy * 2]], ghost ? '#e6d7fa' : '#d4ae58', 11)
    } else if (fighter.name === 'Pilar') {
      // Flared brass mortar pestle end-caps
      line(ctx, [[tipX - dx * 10, tipY - dy * 10], [tipX, tipY]], inkColor, 15)
      line(ctx, [[tipX - dx * 9, tipY - dy * 9], [tipX - dx * 1, tipY - dy * 1]], ghost ? '#e6d7fa' : '#dfc074', 8)
    } else if (fighter.name === 'Ramon') {
      // Off-hand twin bahi stick crossed in arnis guard
      const ox = hand[0] - 18
      const oy = hand[1] + 10
      const a2 = angle - .78
      line(ctx, [[ox - Math.cos(a2) * 14, oy - Math.sin(a2) * 14], [ox + Math.cos(a2) * 66, oy + Math.sin(a2) * 66]], inkColor, 10)
      line(ctx, [[ox - Math.cos(a2) * 14, oy - Math.sin(a2) * 14], [ox + Math.cos(a2) * 66, oy + Math.sin(a2) * 66]], ghost ? '#d4bbef' : '#4a3531', 4.8)
    }
  }
  const sleeveColors: Partial<Record<FighterName, string>> = {
    Lira: '#608498',
    Dangal: '#b9533c',
    Belen: '#525960',
    Kiko: '#5e9e8b',
    Mina: '#93a96e',
    Aris: '#dfd2b8',
    Tala: '#cfa85f',
    Tomas: '#ded0b4',
    Dalisay: '#e4d8c0',
    Nardo: '#dfd4bc',
    Pilar: '#7d987e',
    Ramon: '#ece2cc',
  }
  const sleeveColor = ghost ? '#9e82bc' : sleeveColors[fighter.name] ?? '#608498'
  const elbow: [number, number] = [hand[0] * .57 + shoulder[0] * .43 - 6, hand[1] * .45 + shoulder[1] * .55 + 18]
  line(ctx, [shoulder, elbow, hand], inkColor, heavyBuild ? 33 : 26)
  line(ctx, [shoulder, elbow, hand], ghost ? '#b799d3' : heavyBuild ? '#b77b58' : '#c78e65', heavyBuild ? 24 : 18)
  line(ctx, [shoulder, [elbow[0] - 4, elbow[1] - 4]], sleeveColor, heavyBuild ? 29 : 23)
  ctx.restore()
}

const IMPACT_RAYS: ReadonlyArray<readonly [angle: number, length: number, width: number, dark: boolean]> = [
  [-2.72, 26, 2.4, false],
  [-1.95, 16, 1.5, true],
  [-1.18, 30, 2.7, false],
  [-0.38, 22, 1.9, false],
  [0.42, 28, 2.5, false],
  [1.32, 17, 1.5, true],
  [2.18, 24, 2.2, false],
]

function flash(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size: number, rotation?: number) {
  const s = Math.max(.35, size)
  // Hand-painted Filipino komiks kinetic impact burst (falls back cleanly to radiant needles if decoding)
  const w = 86 * s
  const h = 79 * s
  const tilt = rotation ?? 0
  if (drawKomiksVfxSprite(ctx, 'hit', x, y, w, h, { rotation: tilt, alpha: .94 })) {
    return
  }
  ctx.save()
  ctx.translate(x, y)
  // Soft painterly warm radial glow core (zero cartoon 5-point star sticker)
  if (typeof ctx.createRadialGradient === 'function') {
    const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, 28 * s)
    gr.addColorStop(0, '#fffaf0cc')
    gr.addColorStop(.38, color + '99')
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = gr
    ctx.beginPath()
    ctx.arc(0, 0, 28 * s, 0, Math.PI * 2)
    ctx.fill()
  }
  // Asymmetric razor-tapered kinetic slash needles radiating from impact center
  for (const [ang, len, width, dark] of IMPACT_RAYS) {
    const cos = Math.cos(ang)
    const sin = Math.sin(ang)
    const l = len * s
    const hw = width * s * .55
    const mx = cos * (l * .32)
    const my = sin * (l * .32)
    const nx = -sin * hw
    const ny = cos * hw
    ctx.fillStyle = dark ? 'rgba(20,34,44,.65)' : color
    ctx.beginPath()
    ctx.moveTo(cos * 3 * s, sin * 3 * s)
    ctx.lineTo(mx + nx, my + ny)
    ctx.lineTo(cos * l, sin * l)
    ctx.lineTo(mx - nx, my - ny)
    ctx.closePath()
    ctx.fill()
  }
  // Crisp bright core speck
  ctx.fillStyle = '#fffcf2'
  ctx.beginPath()
  ctx.arc(0, 0, 4.2 * s, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawProjectile(ctx: CanvasRenderingContext2D, projectile: Projectile, stage: StageId, reduced: boolean) {
  const { x, facing, profile } = projectile
  const low = projectile.move.guard === 'low'
  const isSalt = projectile.move.skillVfx === 'salt'
  const isNet = projectile.move.skillVfx === 'net'
  const isDispatch = !isNet && !isSalt && !low

  // Ground shadow directly beneath the flying projectile so it reads inside the 3D arena space
  const [sr, sg, sb] = stageLightingProfiles[stage].shadowRgb
  const shadowSprite = softShadowSprite(`s:${sr},${sg},${sb}`, sr, sg, sb)
  if (shadowSprite) {
    const heightFactor = Math.max(.35, 1 - profile.altitude / 170)
    const rx = profile.width * (.68 + (1 - heightFactor) * .28)
    const ry = Math.max(4, 9.5 * heightFactor)
    ctx.save()
    ctx.globalAlpha = (low ? .46 : .28) * heightFactor
    ctx.drawImage(shadowSprite, x - rx, arena.floor + 1 - ry, rx * 2, ry * 2)
    ctx.restore()
  }

  ctx.save()
  ctx.translate(x, arena.floor - profile.altitude)
  ctx.scale(facing, 1)

  const technique = projectile.move.technique
  if (technique === 'roll') paintLid(ctx, 0, 0, reduced ? 0 : x / 19)
  else if (technique === 'spike' || technique === 'volley') paintSipa(ctx, 0, 0, -.4)
  else if (isDispatch) {
    // Hand-painted spinning rattan courier baton with fluttering ribbon & ink spin trails
    const turning = projectile.delay ?? 0
    const spinAngle = reduced ? -.18 : -projectile.remaining * .041 + turning * .32
    if (turning && !reduced) {
      const turn = turning / (profile.second?.delay || 1)
      ctx.translate(0, -Math.sin(Math.PI * turn) * 22)
    }
    drawDispatchTrail(ctx, projectile, reduced)
    if (drawKomiksVfxSprite(ctx, 'baton', 0, 0, 92, 53, { rotation: spinAngle, alpha: .98 })) {
      ctx.restore()
      return
    }
    // Sleek spinning courier rattan baton fallback while WebP decodes
    if (!reduced) {
      const wave = Math.sin(projectile.remaining * .7) * 3.5
      // Two tapered translucent motion-blur wake ribbons
      for (const [oy, peak, col] of [[-5, 4.2, 'rgba(220,238,236,.42)'], [4, 3.0, 'rgba(241,223,186,.38)']] as const) {
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.moveTo(-48, oy + wave)
        ctx.quadraticCurveTo(-24, oy - peak, -4, oy)
        ctx.quadraticCurveTo(-24, oy + peak * .35, -48, oy + wave)
        ctx.closePath()
        ctx.fill()
      }
      // Subtle circular spin blur halo around the tumbling baton
      ctx.strokeStyle = 'rgba(232,208,166,.26)'
      ctx.lineWidth = 4.2
      ctx.beginPath()
      ctx.arc(0, 0, 17, 0, Math.PI * 2)
      ctx.stroke()
    }
    // Spinning wooden rattan stick + subtle dark twine center grip
    ctx.save()
    ctx.rotate(spinAngle)
    const grad = ctx.createLinearGradient(-19, -3, 19, 3)
    grad.addColorStop(0, '#96683a')
    grad.addColorStop(.5, '#dfb574')
    grad.addColorStop(1, '#8c5d32')
    ctx.fillStyle = grad
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.9
    ctx.beginPath()
    ctx.roundRect(-20, -3.2, 40, 6.4, 3)
    ctx.fill()
    ctx.stroke()
    // Center leather/twine grip wrap
    ctx.fillStyle = '#5c4230'
    ctx.fillRect(-5, -3.3, 10, 6.6)
    ctx.strokeStyle = '#e7cfa0'
    ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.moveTo(-3, -3)
    ctx.lineTo(3, 3)
    ctx.moveTo(3, -3)
    ctx.lineTo(-3, 3)
    ctx.stroke()
    ctx.restore()
  } else if (isSalt) {
    // Painterly coastal salt-crust ground wave using hand-painted komiks wave atlas + crisp airborne salt grains
    if (drawKomiksVfxSprite(ctx, 'wave', -2, -8, 122, 76, { alpha: .94 })) {
      if (!reduced) {
        ctx.fillStyle = 'rgba(255,255,255,.88)'
        for (const [cx, cy, r] of [[-24, -10, 2.0], [-6, -20, 2.4], [14, -14, 1.9], [-36, -2, 1.6], [24, -6, 1.7]] as const) {
          ctx.beginPath()
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.restore()
      return
    }
    // Soft painterly fallback while VFX atlas decodes
    const grad = ctx.createRadialGradient(2, -4, 4, 0, -2, 34)
    grad.addColorStop(0, 'rgba(255,255,255,.92)')
    grad.addColorStop(.6, 'rgba(208,232,244,.65)')
    grad.addColorStop(1, 'rgba(208,232,244,0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.ellipse(0, -2, 36, 16, 0, 0, Math.PI * 2)
    ctx.fill()
  } else if (isNet) {
    if (!reduced) ctx.scale(1, .4 + .6 * Math.min(1, (projectile.move.reach - projectile.remaining) / 80))
    if (drawKomiksVfxSprite(ctx, 'net', 0, -2, 108, 86, { alpha: .96 })) {
      ctx.restore()
      return
    }
    // Draped braided river-net crescent with weighted sinkers & misty trailing wake
    if (!reduced) {
      ctx.fillStyle = 'rgba(154,204,196,.24)'
      ctx.beginPath()
      ctx.moveTo(-44, 2)
      ctx.quadraticCurveTo(-18, -14, 14, -8)
      ctx.quadraticCurveTo(-12, 12, -44, 2)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillStyle = 'rgba(72,118,108,.48)'
    ctx.strokeStyle = ink
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-24, 2)
    ctx.quadraticCurveTo(-4, -18, 22, -6)
    ctx.quadraticCurveTo(14, 14, -12, 12)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    // Fine braided twine mesh
    ctx.strokeStyle = 'rgba(235,216,174,.75)'
    ctx.lineWidth = 1.2
    for (const [x0, y0, x1, y1] of [[-14, -7, 8, 9], [-12, 8, 12, -8], [-2, -11, 2, 11]] as const) {
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.stroke()
    }
    // Small lead hem sinkers along leading curve
    ctx.fillStyle = '#38464c'
    for (const [sx, sy] of [[18, -6], [14, 3], [5, 10]] as const) {
      ctx.beginPath()
      ctx.arc(sx, sy, 2.3, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    const follow = projectile.pass === 'repeat'
    drawGroundWake(ctx, projectile, reduced)
    if (drawKomiksVfxSprite(ctx, 'tremor', 0, 10, follow ? 100 : 128, follow ? 64 : 88, { anchorY: .82, alpha: .97 })) {
      ctx.restore()
      return
    }
    // Dangal's Yanig ng Pantalan: painterly ground-tremor dust plume + kicked-up pier stone splinters
    if (typeof ctx.createRadialGradient === 'function') {
      for (const [ox, oy, rad, col] of [
        [-14, 6, 22, 'rgba(182,134,88,.48)'],
        [4, 2, 24, 'rgba(222,172,116,.58)'],
        [18, 6, 16, 'rgba(245,214,162,.52)'],
      ] as const) {
        const gr = ctx.createRadialGradient(ox, oy, 2, ox, oy, rad)
        gr.addColorStop(0, col)
        gr.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = gr
        ctx.beginPath()
        ctx.arc(ox, oy, rad, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    // Tapered leading dust crest hugging the floor
    ctx.fillStyle = 'rgba(235,186,126,.72)'
    ctx.beginPath()
    ctx.moveTo(-34, 14)
    ctx.quadraticCurveTo(4, -10, 28, 12)
    ctx.quadraticCurveTo(0, 6, -34, 14)
    ctx.closePath()
    ctx.fill()
    // Angular dark-inked timber & cobblestone splinters kicked up by the staff tremor
    const spin = reduced ? 0 : projectile.remaining * .25
    for (const [cx, cy, s, rot] of [[14, -4, 1.0, .4], [-2, -9, .85, -.6], [-18, -2, .75, .9]] as const) {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(rot + spin)
      ctx.fillStyle = '#c89b66'
      ctx.strokeStyle = ink
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(-6 * s, -2 * s)
      ctx.lineTo(7 * s, 0)
      ctx.lineTo(-4 * s, 3.2 * s)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
  }
  ctx.restore()
}

function effects(ctx: CanvasRenderingContext2D, fighter: Fighter, source: Fighter, reduced: boolean, figureScale: number, twist: StageTwist) {
  if (!reduced && typeof fighter.airStep === 'number' && fighter.airStep > 0) {
    const t = 1 - fighter.airStep / 12
    ctx.save()
    ctx.translate(fighter.x, arena.floor - fighter.lift)
    ctx.globalAlpha *= 1 - t
    for (const side of [-1, 1]) {
      drawTether(ctx, side * 6, 9, side * (25 + 49 * t), 18 * t, 10 + 22 * t, '#ffe4a2')
    }
    ctx.restore()
  }
  if (fighter.field?.kind === 'bell') drawBellPulse(ctx, fighter.field, reduced)
  if (fighter.field?.kind === 'salt') drawSalt(ctx, fighter.field, source, reduced)
  if (fighter.field?.kind === 'thread') drawThread(ctx, fighter.field, reduced)
  const contact = fighter.feedback
  const frontOffset = fighter.facing * (fighters[fighter.name].width / 2 + 12)
  const front = fighter.x + frontOffset
  const guardFront = fighter.x + frontOffset * figureScale
  const y = arena.floor - fighter.lift - (fighter.crouching ? 49 : 79) * figureScale
  if (fighter.guarding || fighter.parry > 0) {
    const direction = fighter.facing
    ctx.save()
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(guardFront, y - 19)
    ctx.quadraticCurveTo(guardFront + 24 * direction, y, guardFront, y + 21)
    ctx.strokeStyle = ink
    ctx.lineWidth = fighter.parry > 0 ? 5.6 : 4.6
    ctx.stroke()
    ctx.strokeStyle = fighter.parry > 0 ? '#ffe79e' : '#e3eee0'
    ctx.lineWidth = fighter.parry > 0 ? 2.8 : 2.1
    ctx.stroke()
    ctx.restore()
  }
  const cast = fighter.attack
  if (fighter.tossAge !== undefined) {
    const p = fighter.tossAge / 40
    paintSipa(ctx, fighter.x + fighter.facing * 54 * figureScale,
      arena.floor - (54 + 400 * p * (1 - p)) * figureScale, reduced ? 0 : p * Math.PI * 2)
  }
  if (cast && newcomer(fighter.name) && (cast.move.technique || cast.move.sukdulan !== undefined)) {
    const style = choreography(fighter.name)
    const stroke = attackDrawing(illustration(fighter.name), style, cast, 0)
    if (stroke.alpha > 0) {
      ctx.save()
      ctx.translate(fighter.x, arena.floor - fighter.lift)
      ctx.scale(fighter.facing * figureScale, figureScale)
      ctx.globalAlpha *= stroke.alpha
      style.paint(ctx, { ...stroke, move: cast.move, reduced })
      ctx.restore()
    }
  }
  const phase = attackPhase(cast)
  if (fighter.name === 'Kiko' && (fighter.projectile || source.feedback?.net)) {
    const net = source.feedback?.net
    const x = fighter.projectile?.x ?? source.x
    const endY = fighter.projectile ? arena.floor - fighter.projectile.profile.altitude : arena.floor - source.lift - 58 * figureScale
    const hand = fighter.x + fighter.facing * 19 * figureScale
    drawTether(ctx, hand, y + 18, x, endY, net === 'tight' ? 0 : net ? 14 : 31, '#dfc08c')
    if (net) drawKomiksVfxSprite(ctx, 'net', x, endY, net === 'tight' ? 76 : 100, 98, { alpha: .84 })
  }
  if (fighter.name === 'Belen') {
    const swinging = phase === 'windup' && Boolean(loadedTechnique(fighter, 'windup'))
    drawForgeHeat(ctx, fighter, figureScale, reduced, swinging)
  }
  if (cast?.move.skillVfx === 'rope' && cast.move.pullDistance) {
    const t = cast.age - cast.move.startup
    const linked = cast.contact === 'hit' && source.feedback?.trait === 'pull'
    if (linked || (t >= -6 && t < 0)) {
      const end = linked ? source.x : guardFront + fighter.facing * cast.move.reach * (1 + t / 6)
      const sag = reduced ? 8 : linked ? Math.max(0, t - 6) * 5 : -30 * Math.sin(-t * Math.PI / 6)
      const pulling = linked && loadedTechnique(fighter, phase === 'active' ? 'strike' : 'recover')
      const hand = pulling ? fighter.x + fighter.facing * (cast.selfPull ? 56 : 14) * figureScale : guardFront
      const handY = pulling ? y + (cast.selfPull ? 0 : 14) * figureScale : y + 12
      drawTether(ctx, hand, handY, end, arena.floor - source.lift - 66 * figureScale, sag, cast.selfPull ? '#ffbb75' : '#e1c6a2')
    }
  }
  if (cast?.move.counterStance?.sidestep && cast.age <= cast.move.counterStance.window) {
    const guard = loadedTechnique(fighter, 'windup')
    const lanternX = guard ? fighter.x - fighter.facing * 25 * figureScale : guardFront
    drawWatchLight(ctx, lanternX, guard ? y + 27 * figureScale : y, cast.age, reduced)
  }
  if (cast && phase === 'windup') {
    if (cast.move.beat) {
      drawBeatCue(ctx, cast, fighter.x + fighter.facing * 6 * figureScale, arena.floor - 68 * figureScale, reduced)
    }
    const telegraph = resolveAttackTelegraph(cast.move)
    if (telegraph) {
      const progress = cast.age / Math.max(1, cast.move.startup)
      drawAttackTelegraph(ctx, telegraph, fighter.x, front, arena.floor - fighter.lift, fighter.facing, progress, reduced)
    }
  }
  if (cast && !reduced) {
    const move = cast.move
    // Super armor bronze brace brackets during windup/active (hand-inked contour + warm bronze core)
    if (move.armor && !cast.armorUsed && (phase === 'windup' || phase === 'active')) {
      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (const side of [-1, 1] as const) {
        const bx = fighter.x + side * (fighters[fighter.name].width * .68 * figureScale)
        ctx.beginPath()
        ctx.moveTo(bx - side * 8, y - 34)
        ctx.lineTo(bx + side * 6, y - 16)
        ctx.lineTo(bx + side * 6, y + 16)
        ctx.lineTo(bx - side * 8, y + 34)
        ctx.strokeStyle = ink
        ctx.lineWidth = 6.2
        ctx.stroke()
        ctx.strokeStyle = '#e7bd74'
        ctx.lineWidth = 3.0
        ctx.stroke()
      }
      ctx.restore()
    }
    // Counter stance (Mina's Balik-Sikdo) woven hablon diamond sigil during stance window
    if (move.counterStance && !move.counterStance.sidestep && cast.age >= 1 && cast.age <= move.counterStance.window) {
      const pulse = 1 + Math.sin(cast.age * .9) * .12
      const sx = fighter.x + fighter.facing * 26
      const r = 24 * pulse
      ctx.save()
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(sx, y - r)
      ctx.lineTo(sx + r * .72, y)
      ctx.lineTo(sx, y + r)
      ctx.lineTo(sx - r * .72, y)
      ctx.closePath()
      ctx.strokeStyle = ink
      ctx.lineWidth = 5.4
      ctx.stroke()
      ctx.strokeStyle = '#c8de92'
      ctx.lineWidth = 2.6
      ctx.stroke()
      line(ctx, [[sx - 18, y - 18], [sx + 18, y + 18]], ink, 4.4)
      line(ctx, [[sx - 18, y + 18], [sx + 18, y - 18]], ink, 4.4)
      line(ctx, [[sx - 18, y - 18], [sx + 18, y + 18]], '#f1dfba', 2.1)
      line(ctx, [[sx - 18, y + 18], [sx + 18, y - 18]], '#f1dfba', 2.1)
      ctx.restore()
    }
    // Radial shockwave (Ines's drum rings, Dangal's Tindig ng Bantay ground tremor)
    if (move.shockwave && phase === 'active') {
      const progress = Math.min(1, (cast.age - move.startup + 1) / Math.max(1, move.active))
      const radius = move.shockwave.radius * (.45 + progress * .55)
      const fade = Math.max(0, 1 - progress * .45)
      ctx.save()
      if (move.skillVfx === 'drum') {
        ctx.globalAlpha = fade
        ctx.beginPath()
        ctx.ellipse(fighter.x, y + 12, radius, radius * .42, 0, 0, Math.PI * 2)
        ctx.strokeStyle = ink
        ctx.lineWidth = 6.0
        ctx.stroke()
        ctx.strokeStyle = cast.timing === 'onBeat' ? '#ffd069' : '#e3b8ef'
        ctx.lineWidth = 3.0
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(fighter.x, y + 12, radius * .72, radius * .28, 0, 0, Math.PI * 2)
        ctx.strokeStyle = ink
        ctx.lineWidth = 3.8
        ctx.stroke()
        ctx.strokeStyle = '#f1dfba'
        ctx.lineWidth = 1.8
        ctx.stroke()
      } else {
        ctx.globalAlpha = fade
        ctx.beginPath()
        ctx.ellipse(fighter.x, arena.floor - 6, radius, 16, 0, Math.PI, Math.PI * 2)
        ctx.strokeStyle = ink
        ctx.lineWidth = 7.0
        ctx.stroke()
        ctx.strokeStyle = '#ebb070'
        ctx.lineWidth = 3.8
        ctx.stroke()
        line(ctx, [[fighter.x - radius, arena.floor - 4], [fighter.x + radius, arena.floor - 4]], ink, 4.8)
        line(ctx, [[fighter.x - radius, arena.floor - 4], [fighter.x + radius, arena.floor - 4]], '#f2d2a0', 2.4)
      }
      ctx.restore()
    }
    // Signature active skill flourishes (tailored per fighter craft identity; skip only Kiko's projectile net which renders in drawProjectiles)
    if (!newcomer(fighter.name) && phase === 'active' && !move.throwDistance && !move.trap && move.skillVfx && !(move.signaturePose === 'net-cast' && move.projectile)) {
      const tipX = front + fighter.facing * Math.min(move.reach, 130)
      const progress = Math.min(1, (cast.age - move.startup + 1) / Math.max(1, move.active))
      const origin = cast.move.signaturePose === 'forge-slam'
        ? { x: fighter.x + fighter.facing * 51.5 * figureScale, y: arena.floor - 43.3 * figureScale }
        : signatureEffectPosition(fighter, figureScale)
      const effectY = move.skillVfx === 'lantern' ? y - 20
        : move.guard === 'low' ? arena.floor - 24 * figureScale : y
      const tethered = move.pullDistance && move.skillVfx === 'rope' && cast.contact === 'hit'
      if (move.skillVfx === 'bahi' && !move.signaturePose && !move.counterStance) {
        ctx.save()
        ctx.translate(fighter.x, arena.floor)
        ctx.scale(fighter.facing * figureScale, figureScale)
        const low = move.guard === 'low'
        const height = low ? -19 : -95
        const reach = low ? 57 : 62
        ctx.globalAlpha *= reduced ? .45 : 1 - .45 * progress
        // Finish at the extended stick. The second, shorter stroke trails it.
        drawTether(ctx, 9, height - (low ? 18 : 52) * (1 - progress), reach, height, low ? 12 : -20, '#efb368')
        drawTether(ctx, 18, height - (low ? 12 : 43) * (1 - progress), reach - 6, height + 2, low ? 11 : -17, '#ffe5a4')
        ctx.restore()
      } else if (move.rising) drawRisingCut(ctx, fighter.x, arena.floor, fighter.facing, figureScale, progress)
      else if (!tethered && move.skillVfx !== 'drum') {
        drawSignatureSkillVfx(ctx, fighter, move.skillVfx, front, origin?.x ?? tipX, origin?.y ?? effectY, progress)
      }
    }
  }
  if (!reduced && cast?.move.projectile && cast.age >= cast.move.startup - 5 && phase === 'windup') {
    const height = arena.floor - cast.move.projectile.altitude
    const castColor = fighter.name === 'Lira' ? '#f2d9a4' : fighter.name === 'Kiko' ? '#9fdac4' : '#efb57b'
    flash(ctx, front, height, castColor, .38)
  }
  if (contact?.kind === 'parry' && contact.ticks > 5) {
    const point = contactPoint(fighter, source, figureScale)
    const isCounter = contact.trait === 'counterStance'
    const p = 1 - (contact.ticks - 5) / (isCounter ? 9 : 7)
    drawKomiksParryBurst(ctx, point.x, point.y, fighter.facing, p, isCounter, reduced)
  } else if (contact?.kind === 'block' && contact.ticks > 5) {
    const point = contactPoint(fighter, source, figureScale)
    const direction = fighter.facing
    if (contact.trait === 'guardBreak') {
      const p = 1 - (contact.ticks - 5) / 9
      drawKomiksGuardBreakBurst(ctx, point.x, point.y, direction, p, reduced)
    } else if (contact.trait === 'armor') {
      flash(ctx, fighter.x, y, '#e7bd74', reduced ? .5 : 1.0)
      if (!reduced) {
        const s = 22
        line(ctx, [[fighter.x, y - s], [fighter.x + s, y], [fighter.x, y + s], [fighter.x - s, y], [fighter.x, y - s]], '#f4deb6', 2.6)
      }
    } else if (contact.trait !== 'clash' && contact.trait !== 'throwTech') {
      // A block sheds two cool glints back toward the weapon. Keep the
      // existing gold radial burst exclusive to the tighter parry window.
      const p = reduced ? 0 : 1 - (contact.ticks - 5) / 7
      const span = reduced ? 10 : 14 + 7 * p
      const { x, y: center } = point
      ctx.save()
      ctx.globalAlpha *= 1 - p * p
      line(ctx, [[x, center - span], [x + span * direction, center], [x, center + span]], '#bce7ef', reduced ? 2 : 3)
      if (!reduced) {
        for (const side of [-1, 1]) {
          const dx = direction * (12 + 24 * p)
          const dy = side * (8 + 25 * p)
          line(ctx, [[x + dx, center + dy], [x + dx * 1.45, center + dy * 1.6]], '#e3fbff', 2.1 - p)
        }
      }
      ctx.restore()
    }
  } else if (contact?.kind === 'hit' && contact.trait !== 'wallBounce' && !reduced && contact.ticks > 6) {
    const point = contactPoint(fighter, source, figureScale)
    const p = Math.max(0, 1 - (contact.ticks - 6) / 6)
    drawImpactFlecks(ctx, point.x, point.y, p, contact.heavy ? .84 : .48, point, weaponArcStyleFor(source.name))
    ctx.save()
    ctx.globalAlpha *= 1 - p * p
    flash(ctx, point.x, point.y, contact.heavy ? '#ffc388' : '#f6e4bd', (contact.heavy ? 1 : .58) * (1 - .35 * p), point.rise * point.direction)
    ctx.restore()
    if (contact.trait === 'pull') {
      const dir = fighter.facing
      line(ctx, [[fighter.x - dir * 12, y - 10], [fighter.x + dir * 56, y - 2]], '#e5d0a3', 2.4)
      line(ctx, [[fighter.x - dir * 10, y + 12], [fighter.x + dir * 52, y + 6]], '#9ed8d0', 2.0)
    }
    if (contact.heavy) {
      ctx.save()
      ctx.strokeStyle = `rgba(255,212,158,${(1 - p) * .68})`
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.ellipse(point.x, point.y, 14 + p * 34, 10 + p * 24, point.rise * point.direction, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
  }
  // Diegetic arena-twist trigger cues (parry heal shimmer & heavy-block chip embers)
  if (contact && twist.parryHeal > 0 && contact.kind === 'parry' && !contact.echo && contact.ticks > 1) {
    const p = 1 - contact.ticks / 12
    const alpha = Math.sin(Math.min(1, p * 1.15) * Math.PI)
    const rise = reduced ? 8 : p * 30
    ctx.save()
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha * .95))
    if (!reduced) {
      ctx.strokeStyle = '#9fe2bf'
      ctx.lineWidth = 2.1
      ctx.beginPath()
      ctx.ellipse(fighter.x, arena.floor - fighter.lift - 18 - rise * .4, 24 + p * 22, 8 + p * 7, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.font = '800 13px "Avenir Next", system-ui, sans-serif'
    ctx.textAlign = 'center'
    const labelY = y - 62 * figureScale - rise
    ctx.lineWidth = 3.5
    ctx.strokeStyle = ink
    ctx.strokeText(`+${twist.parryHeal} HP`, fighter.x, labelY)
    ctx.fillStyle = '#9ff0c4'
    ctx.fillText(`+${twist.parryHeal} HP`, fighter.x, labelY)
    ctx.restore()
  } else if (contact && twist.heavyBlockChip > 0 && contact.kind === 'block' && contact.heavy && contact.trait !== 'armor' && contact.ticks > 2) {
    const p = 1 - contact.ticks / 12
    const alpha = Math.max(0, 1 - p * .95)
    const rise = reduced ? 6 : p * 22
    ctx.save()
    ctx.globalAlpha = alpha
    if (!reduced) {
      const dir = -fighter.facing
      line(ctx, [[guardFront, y - 12], [guardFront + dir * (16 + p * 18), y - 22 - p * 8]], '#ffad66', 2.4)
      line(ctx, [[guardFront, y + 10], [guardFront + dir * (14 + p * 16), y + 18 + p * 6]], '#ffd38a', 2.0)
    }
    ctx.font = '800 12px "Avenir Next", system-ui, sans-serif'
    ctx.textAlign = 'center'
    const labelY = y - 48 * figureScale - rise
    ctx.lineWidth = 3.2
    ctx.strokeStyle = ink
    ctx.strokeText(`-${twist.heavyBlockChip} CHIP`, guardFront, labelY)
    ctx.fillStyle = '#ffb873'
    ctx.fillText(`-${twist.heavyBlockChip} CHIP`, guardFront, labelY)
    ctx.restore()
  }
}

// Keep a single snapshot only while blending menu cuts. Interruptions start from
// the last composited frame, including any transition already in progress.
let menuFrame: HTMLCanvasElement | undefined
let lastMenuShot = ''
let lastMenuSurfaceW = 0
let lastMenuSurfaceH = 0
let fadeStarted = 0
let fadeDuration = 0

export function drawArena(ctx: CanvasRenderingContext2D, round: Round, options: RenderOptions) {
  const animTime = options.weatherTime ?? round.elapsed / 60
  const dt = lastRenderTime === undefined ? 1 / 60 : Math.max(0, Math.min(.05, animTime - lastRenderTime))
  lastRenderTime = animTime
  if (!options.portraitHeight || options.scene !== 'duel' || options.reduced) portraitView = undefined

  const title = options.scene === 'title'
  const art = title || options.homeMode ? menuArt(options.stage, options.homeMode) : null
  const image = exchangeImage(art?.src)
  const surface = ctx.canvas
  const surfaceW = surface?.width ?? 0
  const surfaceH = surface?.height ?? 0
  const surfaceResized = surfaceW !== lastMenuSurfaceW || surfaceH !== lastMenuSurfaceH
  // Keep the previous painting on screen during a cold load unless a canvas resize cleared the buffer.
  if (art && !image && lastMenuShot && !surfaceResized) return
  lastMenuSurfaceW = surfaceW
  lastMenuSurfaceH = surfaceH
  const key = art && image
    ? [options.scene, art.src, art.mirrored].join('/')
    : ''
  if (!key || options.reduced || (menuFrame && (menuFrame.width !== surface.width || menuFrame.height !== surface.height))) {
    menuFrame = undefined
  } else if (lastMenuShot && key !== lastMenuShot) {
    menuFrame ??= document.createElement('canvas')
    if (menuFrame.width !== surface.width) menuFrame.width = surface.width
    if (menuFrame.height !== surface.height) menuFrame.height = surface.height
    menuFrame.getContext('2d')!.drawImage(surface, 0, 0)
    fadeStarted = animTime
    fadeDuration = title ? .46 : .25
  }
  lastMenuShot = key

  if (art) {
    if (image) {
      const zoom = galleryZoom(options.exchangeTime ?? 0, options.reduced)
      drawExchangePanel(ctx, image, art, zoom, title, options.menuWidth ?? 1)
      if (!options.reduced) drawStageForeground(ctx, art.stage, animTime, false, Boolean(options.compact))
    } else {
      ctx.save()
      ctx.fillStyle = '#061b22'
      ctx.fillRect(0, 0, camera.width, camera.height)
      ctx.restore()
    }
  } else {
    drawWideScene(ctx, round, options, animTime, dt)
  }
  if (menuFrame) {
    const opacity = transitionOpacity(animTime - fadeStarted, fadeDuration)
    if (opacity > 0) {
      ctx.save()
      ctx.resetTransform()
      ctx.globalAlpha = opacity
      ctx.drawImage(menuFrame, 0, 0)
      ctx.restore()
    } else menuFrame = undefined
  }
}

function drawPreviewWeather(ctx: CanvasRenderingContext2D, options: RenderOptions, time: number, offset: number) {
  const { previousStage, stage, stageReveal, compact } = options
  ctx.save()
  ctx.translate(0, -offset)
  const alpha = ctx.globalAlpha
  if (previousStage && previousStage !== stage && stageReveal < 1) {
    ctx.globalAlpha = alpha * (1 - stageReveal)
    drawStageForeground(ctx, previousStage, time, false, compact)
    ctx.globalAlpha = alpha * stageReveal
  }
  if (ctx.globalAlpha > 0) drawStageForeground(ctx, stage, time, false, compact)
  ctx.restore()
}

function drawWideScene(
  ctx: CanvasRenderingContext2D, round: Round, options: RenderOptions, animTime: number, dt: number,
) {
  const cameraOffset = camera.height - arena.height
  const roster = options.scene === 'duel' ? renderFighters(round, options) : null
  const ultimate = roster && options.koProgress === undefined ? sukdulanFocus(round) : null
  const emphasis = roster ? impactCameraEmphasis(round, options.reduced) : null

  ctx.save()
  const height = options.portraitHeight ?? camera.height
  let pan = 0
  const struck = roster?.find(({ fighter }) => fighter.health <= 0) ?? roster?.find(({ fighter }) => fighter.feedback)
  const contact = struck && roster && (emphasis || options.koProgress !== undefined)
    ? contactPoint(struck.fighter, roster[0] === struck ? roster[1].fighter : roster[0].fighter, duelFigureScale[options.stage])
    : undefined
  const focusX = round.clash?.x ?? contact?.x ?? (round.player.x + round.opponent.x) / 2
  const focusY = cameraOffset + (stageLightingProfiles[options.stage].floorOffset ?? 0) +
    (round.clash?.y ?? contact?.y ?? arena.floor - 105)
  let screenX = focusX
  let screenY = focusY
  let motionViewport: MotionViewport | null = null
  if (roster && options.portraitHeight) {
    ctx.clearRect(0, 0, camera.width, height)
    const inset = activeTwist(round).wallInset
    const subjects = roster.flatMap(({ fighter }) => [
      fighter.x, echoPosition(fighter, inset) ?? fighter.x, fighter.projectile?.x ?? fighter.x,
      liveShot(fighter.followShot)?.x ?? fighter.x,
    ])
    // Reduced motion keeps the whole field in sight without tracking.
    portraitView = options.reduced ? { zoom: 1, left: 0 } : portraitCamera(subjects, height, portraitView, dt)
    const { zoom, left } = portraitView
    pan = cameraPan(left, zoom)
    const shift = backdropShift(options.stage, pan)
    motionViewport = [left - shift, 0, left - shift + camera.width / zoom, camera.height]
    screenX = (focusX - left) * zoom
    screenY = (height - camera.height * zoom) / 2 + focusY * zoom
    ctx.translate(0, (height - camera.height * zoom) / 2)
    ctx.scale(zoom, zoom)
    ctx.translate(-left, 0)
    ctx.beginPath()
    ctx.rect(0, 0, camera.width, camera.height)
    ctx.clip()
  } else if (roster && !options.reduced) {
    const floor = cameraOffset + arena.floor + (stageLightingProfiles[options.stage].floorOffset ?? 0)
    // Include raised hands and weapons above the standing pose.
    const highestPoint = Math.min(...roster.map(({ fighter }) =>
      floor - fighter.lift - (fighters[fighter.name].height + 18) * duelFigureScale[options.stage],
    ))
    const base = duelCamera(
      roster[0].fighter.x, roster[1].fighter.x, highestPoint, floor, options.visibleHeight ?? camera.height,
    )
    const finish = options.koProgress
    const p = Math.max(0, Math.min(1, (finish ?? 0) / .78))
    const boost = finish === undefined ? Math.max(emphasis?.zoomBoost ?? 0, ultimate?.zoom ?? 0) : .065 * p * p * (3 - 2 * p)
    const shake = impactCameraShake(round, finish !== undefined)
    pan = cameraPan(base.left, base.zoom)
    const shift = backdropShift(options.stage, pan)
    const { zoom, left, top } = impactView(base, boost, focusX, focusY, shake, shift)
    const cropTop = Math.max(0, camera.height - (options.visibleHeight ?? camera.height))
    motionViewport = [
      left - shift,
      top + cropTop / zoom,
      left - shift + camera.width / zoom,
      top + camera.height / zoom,
    ]
    screenX = (focusX - left) * zoom
    screenY = (focusY - top) * zoom
    ctx.scale(zoom, zoom)
    ctx.translate(-left, -top)
  } else if (options.scene === 'home' && !options.reduced) {
    // Gentle atmospheric panorama drift across the living Philippine world.
    const drift = .5 - .5 * Math.cos(animTime * .24)
    const zoom = 1 + drift * .032
    const panX = (zoom - 1) * camera.width * (.42 + drift * .16)
    const panY = (zoom - 1) * camera.height * .42
    ctx.scale(zoom, zoom)
    ctx.translate(-panX / zoom, -panY / zoom)
  }
  // Landscape cover hides the top of the painting. Use part of that crop to
  // clear the HUD with the lantern, keeping the surf above the fighters' feet.
  const beaconInset = roster && options.stage === 'beacon' && !options.portraitHeight
    ? Math.min(24, Math.max(0, camera.height - (options.visibleHeight ?? camera.height)) * .26)
    : 0
  if (beaconInset) {
    ctx.translate(0, beaconInset)
    if (motionViewport) {
      motionViewport = [motionViewport[0], motionViewport[1] - beaconInset, motionViewport[2], motionViewport[3] - beaconInset]
    }
  }
  setMotionViewport(motionViewport)
  try {
    if (options.randomArenaPreview) {
      const glow = ctx.createRadialGradient(camera.width * .7, camera.height * .54, 0,
        camera.width * .7, camera.height * .54, camera.width * .65)
      glow.addColorStop(0, '#3b5155')
      glow.addColorStop(1, '#12252d')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, camera.width, camera.height)
    } else if (!drawStage(ctx, options.stage, options.stillBackdrop ? undefined : options.weatherTime, options.stageReveal, options.previousStage, Boolean(options.climax && !options.reduced), options.compact, pan)) {
      ctx.fillStyle = '#b7aa8b'
      ctx.fillRect(0, 0, camera.width, camera.height)
      ctx.drawImage(fallbackArt(ctx).harbor, 0, cameraOffset, arena.width, arena.height)
    }
  } finally {
    setMotionViewport(null)
  }

  if (beaconInset) ctx.translate(0, -beaconInset)
  ctx.translate(0, cameraOffset)
  if (options.scene === 'faceoff') {
    const mirror = round.player.name === round.opponent.name
    prewarmStageFighter(round.player.name, options.stage, 1, false)
    prewarmStageFighter(round.opponent.name, options.stage, -1, mirror)
    for (const [index, [fighter, position]] of ([[round.player, .21], [round.opponent, .79]] as const).entries()) {
      drawShowcase(ctx, {
        ...fighter, x: arena.width * position, lift: -198, guarding: fighter.name === 'Lira',
      }, fighter.name === 'Lira' ? 4.25 : 4.05, false, animTime, options.reduced, index * 1.9, options.stage, undefined, mirror && index === 1)
    }
    if (!options.reduced && options.weatherTime !== undefined) {
      drawPreviewWeather(ctx, options, options.weatherTime, cameraOffset)
    }
  } else if (options.scene === 'select' || options.scene === 'matchResult') {
    const name = options.featured ?? round.player.name
    const selection = options.scene === 'select'
    const showcaseFighter: Fighter = {
      ...showcaseTemplate, name, x: arena.width * (selection ? .69 : .29), lift: -48,
      facing: selection && name !== 'Lira' ? -1 : 1,
    }
    drawGroundedShadow(ctx, { ...showcaseFighter, lift: 0 }, options.stage, 2.55, arena.floor + 48)
    // A combat frame is too small for a full-screen preview. Animate the painted stance throughout.
    const rig = selection ? computeMenuStance(name, animTime, showcaseFighter.facing, options.reduced, false) : undefined
    drawShowcase(ctx, showcaseFighter, 2.9, false, animTime, options.reduced, 0, options.stage, rig)
    if (!options.randomArenaPreview && !options.reduced && options.weatherTime !== undefined) {
      drawPreviewWeather(ctx, options, options.weatherTime, cameraOffset)
    }
  } else if (roster) {
    const floorShift = stageLightingProfiles[options.stage].floorOffset ?? 0
    ctx.save()
    if (floorShift) ctx.translate(0, floorShift)
    options.onDuelView?.(ctx.getTransform(), duelFigureScale[options.stage])
    drawFightAtmosphere(ctx, options.stage, arena.width, arena.floor)
    const lights = arenaLights(options.stage, options.reduced ? undefined : options.weatherTime, backdropShift(options.stage, pan))
    drawCombatants(ctx, round, roster, options, animTime, dt, lights)
    ctx.restore()
    if (!options.reduced && options.weatherTime !== undefined) {
      ctx.save()
      ctx.translate(0, -cameraOffset)
      drawStageForeground(ctx, options.stage, options.weatherTime, Boolean(options.climax), Boolean(options.compact), pan)
      ctx.restore()
    }
    if (options.portraitHeight) {
      // Blend only the top 12% sky and bottom 8% edge into the static backdrop without touching the middle 80%.
      ctx.translate(0, -cameraOffset)
      ctx.globalCompositeOperation = 'destination-out'
      const topH = camera.height * .12
      const topFade = ctx.createLinearGradient(0, 0, 0, topH)
      topFade.addColorStop(0, '#000')
      topFade.addColorStop(1, 'transparent')
      ctx.fillStyle = topFade
      ctx.fillRect(0, 0, camera.width, topH)
      const bottomY = camera.height * .92
      const bottomFade = ctx.createLinearGradient(0, bottomY, 0, camera.height)
      bottomFade.addColorStop(0, 'transparent')
      bottomFade.addColorStop(1, '#000')
      ctx.fillStyle = bottomFade
      ctx.fillRect(0, bottomY, camera.width, camera.height - bottomY)
    }
  }
  ctx.restore()

  if (ultimate) drawSukdulan(ctx, ultimate, height, options.portraitHeight ?? options.visibleHeight ?? height,
    options.reduced, Boolean(options.compact), options.mobileHud, options.labCaption)

  // Keep the vignette clear of faces and project its vanishing point into
  // the visible portion of the stage, including portrait letterboxing.
  const cx = Math.max(camera.width * .24, Math.min(camera.width * .76, screenX))
  const cy = Math.max(height * .33, Math.min(height * .66, screenY))
  const corner = Math.hypot(Math.max(cx, camera.width - cx), Math.max(cy, height - cy))
  // Crisp mid-fight komiks emphasis flash & peripheral ink lines on SALAG!, PINGKIAN!, GUARD BREAK!, & ALINGAWNGAW!
  if (options.koProgress === undefined && emphasis && !options.reduced) {
    ctx.save()
    // On portrait phones, keep flashes/vignettes strictly inside the faded arena alpha instead of painting hard box edges.
    if (options.portraitHeight) ctx.globalCompositeOperation = 'source-atop'
    if (emphasis.flashAlpha > .01) {
      ctx.fillStyle = `rgba(${emphasis.tintRgb},${emphasis.flashAlpha})`
      ctx.fillRect(0, 0, camera.width, height)
    }
    if (emphasis.vignetteAlpha > .01) {
      const gr = ctx.createRadialGradient(
        cx, cy, camera.width * .28,
        cx, cy, camera.width * .68,
      )
      gr.addColorStop(0, 'rgba(10,22,28,0)')
      gr.addColorStop(1, `rgba(10,22,28,${emphasis.vignetteAlpha})`)
      ctx.fillStyle = gr
      ctx.fillRect(0, 0, camera.width, height)
    }
    if (emphasis.focusLinesAlpha > .03) {
      const outerR = corner + 20
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 + .18
        const innerR = 320 + (i % 3) * 34
        const cos = Math.cos(ang)
        const sin = Math.sin(ang)
        const perpX = -sin * (i % 2 === 0 ? 3.2 : 1.9)
        const perpY = cos * (i % 2 === 0 ? 3.2 : 1.9)
        ctx.fillStyle = i % 2 === 0
          ? `rgba(${emphasis.tintRgb},${emphasis.focusLinesAlpha * .68})`
          : `rgba(8,20,26,${emphasis.focusLinesAlpha * .74})`
        ctx.beginPath()
        ctx.moveTo(cx + cos * innerR, cy + sin * innerR)
        ctx.lineTo(cx + cos * outerR + perpX, cy + sin * outerR + perpY)
        ctx.lineTo(cx + cos * outerR - perpX, cy + sin * outerR - perpY)
        ctx.closePath()
        ctx.fill()
      }
    }
    ctx.restore()
  }

  // Crisp komiks dramatic finish lighting + radial ink speed-lines during slow-mo K.O.
  if (options.koProgress !== undefined && !options.reduced) {
    const p = Math.max(0, Math.min(1, options.koProgress))
    ctx.save()
    if (options.portraitHeight) ctx.globalCompositeOperation = 'source-atop'
    if (p < .24) {
      const flashAlpha = Math.sin((p / .24) * Math.PI) * .18
      ctx.fillStyle = `rgba(241,223,186,${flashAlpha})`
      ctx.fillRect(0, 0, camera.width, height)
    }
    const vignette = Math.sin(Math.min(1, p * 1.15) * Math.PI * .5) * .36
    const gr = ctx.createRadialGradient(
      cx, cy, camera.width * .24,
      cx, cy, camera.width * .66,
    )
    gr.addColorStop(0, 'rgba(16,35,41,0)')
    gr.addColorStop(1, `rgba(16,35,41,${vignette})`)
    ctx.fillStyle = gr
    ctx.fillRect(0, 0, camera.width, height)

    // 28 radial hand-inked komiks speed-lines converging from screen corners toward the K.O. climax
    const lineFade = Math.sin(Math.min(1, p * 1.15) * Math.PI) * .72
    if (lineFade > .02) {
      const outerR = corner + 24
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2 + p * .08
        const innerR = (235 + (i % 4) * 38) * (1 - p * .12)
        const cos = Math.cos(ang)
        const sin = Math.sin(ang)
        const perpX = -sin * (i % 3 === 0 ? 3.8 : 2.1)
        const perpY = cos * (i % 3 === 0 ? 3.8 : 2.1)
        ctx.fillStyle = i % 4 === 0 ? `rgba(245,226,186,${lineFade * .52})` : `rgba(8,20,26,${lineFade * .78})`
        ctx.beginPath()
        ctx.moveTo(cx + cos * innerR, cy + sin * innerR)
        ctx.lineTo(cx + cos * outerR + perpX, cy + sin * outerR + perpY)
        ctx.lineTo(cx + cos * outerR - perpX, cy + sin * outerR - perpY)
        ctx.closePath()
        ctx.fill()
      }
    }

    // Subtle cinematic komiks ink letterbox bars (skip in portrait where the blurred backdrop frames top/bottom)
    if (!options.portraitHeight) {
      const barH = Math.sin(Math.min(1, p * 1.4) * Math.PI * .5) * 18
      ctx.fillStyle = 'rgba(7, 19, 24, 0.86)'
      ctx.fillRect(0, 0, camera.width, barH)
      ctx.fillRect(0, height - barH, camera.width, barH)
    }
    ctx.restore()
  }
}

const showcaseTemplate = createRound('Lira').player

function drawShowcase(
  ctx: CanvasRenderingContext2D, fighter: Fighter, scale: number, ghost = false,
  timeSeconds = 0, reduced = false, phaseOffset = 0, stage?: StageId,
  rig = reduced || ghost ? ZERO_RIG : computeNaturalStance(fighter.name, timeSeconds, phaseOffset, .7),
  alternatePalette = false,
) {
  if (!drawKomiksShowcase(ctx, fighter, scale, ghost, rig, stage, reduced ? undefined : timeSeconds, alternatePalette)) {
    drawCharacter(ctx, fighter, ghost, scale, 1, reduced, timeSeconds, 0, phaseOffset, 'p', 1 / 60, stage, alternatePalette)
  }
}

function drawGroundedShadow(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  stage: StageId,
  figureScale: number,
  floorY = arena.floor,
  lights?: ArenaLight[],
) {
  const shadow = computeFighterShadow(
    stage,
    fighter.x,
    fighters[fighter.name].width,
    fighter.lift,
    fighter.crouching,
    fighter.landing,
    figureScale,
    footworkProfiles[fighter.name].landing.ticks,
    lights,
  )
  const [sr, sg, sb] = shadow.rgb
  const castSprite = softShadowSprite(`s:${sr},${sg},${sb}`, sr, sg, sb)
  const contactSprite = softShadowSprite('c:10,18,24', 10, 18, 24)
  ctx.save()
  if (castSprite && contactSprite) {
    if (shadow.wetReflectionAlpha > .01) {
      const [fr, fg, fb] = hexToRgb(fighters[fighter.name].color)
      const wetSprite = softShadowSprite(`w:${fr},${fg},${fb}`, fr, fg, fb)
      if (wetSprite) {
        ctx.globalAlpha = shadow.wetReflectionAlpha
        const wRx = shadow.castRadiusX * .82
        const wRy = shadow.castRadiusY * 1.45
        ctx.drawImage(wetSprite, fighter.x - wRx, floorY + 2 - wRy * .45, wRx * 2, wRy * 2)
      }
    }
    ctx.globalAlpha = shadow.castAlpha * 1.15
    ctx.drawImage(
      castSprite,
      shadow.castX - shadow.castRadiusX,
      floorY + 1.5 - shadow.castRadiusY,
      shadow.castRadiusX * 2,
      shadow.castRadiusY * 2,
    )
    if (shadow.contactAlpha > .01) {
      ctx.globalAlpha = shadow.contactAlpha * .62
      ctx.drawImage(
        contactSprite,
        shadow.contactX - shadow.contactRadiusX,
        floorY + .5 - shadow.contactRadiusY,
        shadow.contactRadiusX * 2,
        shadow.contactRadiusY * 2,
      )
      ctx.globalAlpha = shadow.contactAlpha * .95
      for (const side of [-1, 1] as const) {
        const fx = fighter.x + side * shadow.footSpan
        ctx.drawImage(
          contactSprite,
          fx - shadow.footRadiusX,
          floorY - .5 - shadow.footRadiusY,
          shadow.footRadiusX * 2,
          shadow.footRadiusY * 2,
        )
      }
    }
  } else {
    ctx.beginPath()
    ctx.fillStyle = `rgba(${sr},${sg},${sb},${shadow.castAlpha})`
    ctx.ellipse(shadow.castX, floorY + 2, shadow.castRadiusX, shadow.castRadiusY, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

type SlottedFighter = { fighter: Fighter; slot: 'p' | 'o' }

function renderFighters(round: Round, options: RenderOptions): SlottedFighter[] {
  return ([round.player, round.opponent] as const).map((fighter, index): SlottedFighter => {
    const slot: 'p' | 'o' = index === 0 ? 'p' : 'o'
    if (!options.reduced && options.koProgress !== undefined && !options.hitboxes) {
      return { fighter: finishPose(fighter, options.koProgress), slot }
    }
    if (!options.motion || options.hitboxes) return { fighter, slot }
    const { previous, progress } = options.motion
    const sample = previous[index]
    return {
      slot,
      fighter: {
        ...fighter,
        x: sample.x + (fighter.x - sample.x) * progress,
        lift: sample.lift + (fighter.lift - sample.lift) * progress,
        velocity: sample.lift === 0 ? fighter.velocity : sample.velocity + (fighter.velocity - sample.velocity) * progress,
        stride: sample.stride + (fighter.stride - sample.stride) * progress,
      },
    }
  }).sort((a, b) => a.fighter.lift - b.fighter.lift)
}

function drawCombatants(
  ctx: CanvasRenderingContext2D,
  round: Round,
  roster: SlottedFighter[],
  options: RenderOptions,
  timeSeconds: number,
  dtSeconds: number,
  lights: ArenaLight[],
) {
  const figureScale = duelFigureScale[options.stage]
  if (lights.length) {
    const tint = stageLightingProfiles[options.stage].rimColor
    const glow = softShadowSprite('light:' + tint, ...hexToRgb(tint))
    if (glow) {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (const { x, radius, intensity } of lights) {
        ctx.globalAlpha = intensity
        ctx.drawImage(glow, x - radius, arena.floor - 57, radius * 2, 110)
      }
      ctx.restore()
    }
  }
  const mirrorMatch = round.player.name === round.opponent.name
  // During the pre-fight countdown and Practice intro, finish warming core poses (including crossup facings)
  // one frame at a time so the first exchanges never hitch on synchronous sprite lighting.
  if (round.elapsed === 0) {
    if (!prewarmStageFighter(round.player.name, options.stage, 1, false)) {
      prewarmStageFighter(round.player.name, options.stage, -1, false, true)
    }
    if (!prewarmStageFighter(round.opponent.name, options.stage, -1, mirrorMatch)) {
      prewarmStageFighter(round.opponent.name, options.stage, 1, mirrorMatch, true)
    }
  }
  const twist = activeTwist(round)
  const { wallInset } = twist
  for (const edge of [arena.left + wallInset, arena.right - wallInset]) {
    line(ctx, [[edge - 9, arena.floor + 3], [edge + 9, arena.floor + 3]], '#e2cfaa', 3)
    if (wallInset > 0) {
      ctx.save()
      const pillar = ctx.createLinearGradient(0, arena.floor - 128, 0, arena.floor + 4)
      pillar.addColorStop(0, 'rgba(226, 207, 170, 0)')
      pillar.addColorStop(.7, 'rgba(226, 207, 170, 0.24)')
      pillar.addColorStop(1, 'rgba(245, 224, 178, 0.52)')
      ctx.strokeStyle = pillar
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.moveTo(edge, arena.floor - 128)
      ctx.lineTo(edge, arena.floor + 3)
      ctx.stroke()
      ctx.restore()
    }
  }

  for (const { fighter, slot } of roster) {
    const smoke = fighter.field
    if (smoke?.kind === 'smoke') {
      ctx.save()
      ctx.globalAlpha *= .72 * Math.min(1, (smoke.duration - smoke.age) / 20)
      const decoy = { ...fighter, x: smoke.x, facing: smoke.facing, lift: 0, attack: null, feedback: null, parry: 0, dash: null, footwork: null }
      drawKomiksFighter(ctx, decoy, 'ready', false, figureScale, 0, 1, 1, 0, 0, 0, timeSeconds, 0, true, undefined, options.stage, mirrorMatch && slot !== 'p')
      drawIncense(ctx, smoke, figureScale, options.reduced)
      ctx.restore()
    }
    const echo = fighter.echo
    const x = echoPosition(fighter, wallInset)
    if (echo && x !== null) {
      drawAlingawngawAnchor(
        ctx, fighter.x, fighter.lift, x, echoLift(fighter),
        fighters[fighter.name].width, figureScale, timeSeconds,
        true, echo.age < 0, options.reduced, fighters[fighter.name].moves.special.skillVfx,
      )
      ctx.save()
      ctx.globalAlpha = options.reduced ? .71 : echo.age < 0 ? .49 : .79
      drawCharacter(ctx, {
        ...fighter, x, lift: echoLift(fighter), velocity: 0, facing: echo.facing, attack: echo, guarding: false,
        crouching: false, walking: false, dash: null, footwork: null, thrown: null, airStep: undefined,
        stun: 0, guardStun: false, landing: 0, parry: 0, feedback: null,
      }, true, figureScale, options.motion?.progress ?? 1, options.reduced, timeSeconds, 0, 1.3, slot + 'e', dtSeconds)
      ctx.restore()
    } else if (fighter.charge && fighter.latestStrike) {
      drawAlingawngawAnchor(
        ctx, fighter.x, fighter.lift, fighter.latestStrike.x, fighter.latestStrike.airborne?.lift ?? 0,
        fighters[fighter.name].width, figureScale, timeSeconds,
        false, false, options.reduced, fighters[fighter.name].moves.special.skillVfx,
      )
    }
  }

  // Both shadows belong on the ground, including during a jump across a rival.
  for (const { fighter } of roster) drawGroundedShadow(ctx, fighter, options.stage, figureScale, arena.floor, lights)
  updateAndDrawFighterDust(ctx, round, dtSeconds, options.reduced, options.stage)
  if (!options.reduced) {
    for (const { fighter } of roster) drawGroundBeat(ctx, fighter, options.stage, figureScale)
  }

  for (const { fighter, slot } of roster) {
    const isPlayer = slot === 'p'
    const phaseOffset = isPlayer ? 0 : 2.15
    const alternatePalette = mirrorMatch && !isPlayer

    drawCharacter(
      ctx, fighter, false, figureScale,
      options.motion?.progress ?? 1, options.reduced, timeSeconds, round.hitstop, phaseOffset,
      slot, dtSeconds, options.stage, alternatePalette,
      (isPlayer ? round.opponent : round.player).feedback?.net === 'tight',
      Boolean(options.compact),
    )
  }
  // Render weapon slashes and painted skill/impact VFX cleanly above both combatants
  for (const { fighter } of roster) {
    drawStrikeArc(ctx, fighter, figureScale, options.motion?.progress ?? 1, options.reduced)
    effects(ctx, fighter, roster[0].fighter === fighter ? roster[1].fighter : roster[0].fighter, options.reduced, figureScale, twist)
  }
  for (const { fighter } of roster) {
    if (fighter.projectile) drawProjectile(ctx, fighter.projectile, options.stage, options.reduced)
    const follow = liveShot(fighter.followShot)
    if (follow) drawProjectile(ctx, follow, options.stage, options.reduced)
  }
  if (round.clash) {
    const { x, y, ticks } = round.clash
    const progress = 1 - ticks / 14
    drawKomiksClashBurst(ctx, x, y, progress, figureScale, options.reduced)
  }
  if (round.wallBounce) {
    const { x, y, side, ticks } = round.wallBounce
    const progress = 1 - ticks / 14
    drawArenaWallSlamBurst(ctx, x, y, side, progress, options.stage, options.reduced)
  }
  updateAndDrawReactiveStageProps(ctx, round, options.stage, dtSeconds, options.reduced)
  updateAndDrawKomiksImpacts(ctx, round, dtSeconds, options.reduced)
  if (!options.hitboxes) return

  const drawBox = (rect: Rect, fill: string, stroke: string) => {
    const { x, y, width, height } = rect
    ctx.fillStyle = fill
    ctx.fillRect(x, y, width, height)
    ctx.strokeStyle = stroke
    ctx.lineWidth = 1.5
    ctx.strokeRect(x, y, width, height)
  }
  for (const { fighter } of roster) {
    const pulse = activeBellZone(fighter)
    if (pulse) drawBox(pulse, '#ffb26b58', '#ffe19c')
    const field = fighter.field
    if (field && !field.spent && (field.kind === 'salt' || (field.kind === 'thread' && field.age >= 8))) {
      const radius = field.kind === 'salt' ? SALT_RADIUS : THREAD_RADIUS
      drawBox({ x: field.x - radius, y: arena.floor - 15, width: radius * 2, height: 15 }, '#b0df8838', '#c8ec95')
    }
    drawBox(hurtbox(fighter), '#a0fff638', '#b2eee6')
    if (fighter.attack && fighter.attack.move.damage && !fighter.attack.move.trap && !fighter.attack.move.projectile && attackPhase(fighter.attack) === 'active') {
      drawBox(strikeZone(fighter.name, fighter.x, fighter.attack, fighter.lift), '#ffb26b58', '#ffe19c')
    }
    for (const shot of [liveShot(fighter.projectile), liveShot(fighter.followShot)]) {
      if (shot) drawBox(projectileBox(shot), '#ffb26b58', '#ffe19c')
    }
    const x = echoPosition(fighter, wallInset)
    if (fighter.echo && x !== null && attackPhase(fighter.echo) === 'active') {
      drawBox(strikeZone(fighter.name, x, fighter.echo, echoLift(fighter)), '#dfb8ff58', '#f1dbff')
    }
  }
}
