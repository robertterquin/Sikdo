import { createArt, type Pose } from './art'
import { arena, attackPhase, createRound, echoLift, echoPosition, hurtbox, LANDING_TICKS, projectileBox, strikeZone, type Fighter, type Projectile, type Rect, type Round } from './combat'
import { fighters, type FighterName } from './moves'
import { artDensity, camera, duelCamera } from './resolution'
import { drawKomiksFighter, drawKomiksShowcase } from './komiks'
import { drawStage } from './stage-art'
import type { StageId } from './stages'

const ink = '#172834'
const duelFighterScale = 1.35
let sourceDensity = 0
let fallback: ReturnType<typeof createArt> | undefined

function fallbackArt(ctx: CanvasRenderingContext2D) {
  const density = artDensity(ctx.getTransform().a)
  if (!fallback || density !== sourceDensity) {
    sourceDensity = density
    fallback = createArt(density)
  }
  return fallback
}

export type MovementSample = Pick<Fighter, 'x' | 'lift' | 'stride'>

type RenderOptions = {
  hitboxes: boolean
  reduced: boolean
  stage: StageId
  stageReveal: number
  weatherTime?: number
  scene: 'title' | 'home' | 'select' | 'faceoff' | 'matchResult' | 'duel'
  featured?: FighterName | null
  motion?: { previous: [MovementSample, MovementSample]; progress: number }
}

function poseFor(fighter: Fighter): Pose {
  if (fighter.feedback?.kind === 'hit') return 'hurt'
  if (fighter.crouching) return 'crouch'
  if (fighter.guarding || fighter.parry > 0) return 'guard'
  const phase = attackPhase(fighter.attack)
  if (phase === 'recovery' && fighter.lift > 0) return 'jump'
  if (phase) return phase === 'active' ? 'strike' : phase === 'recovery' ? 'recover' : 'windup'
  if (fighter.lift > 0) return 'jump'
  if (fighter.dash) return 'step'
  if (fighter.walking && (fighter.stride / fighters[fighter.name].strideLength) % 1 < .56) return 'step'
  return 'ready'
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

function drawCharacter(ctx: CanvasRenderingContext2D, fighter: Fighter, ghost: boolean, figureScale = 1) {
  const pose = poseFor(fighter)
  const gait = fighter.stride / fighters[fighter.name].strideLength
  const lean = fighter.dash ? -fighter.dash.direction * .12 * Math.sin(Math.PI * fighter.dash.age / fighter.dash.duration)
    : fighter.walking ? -.045 * fighter.lateralSpeed / fighters[fighter.name].speed : 0
  const compression = fighter.landing > 0 ? .10 * fighter.landing / LANDING_TICKS
    : fighter.walking ? .025 * Math.sin(Math.PI * (gait % 1)) : 0
  if (drawKomiksFighter(ctx, fighter, pose, ghost, figureScale, lean, 1 - compression)) return

  const art = fallbackArt(ctx)
  const scale = fighters[fighter.name].height / 220 * figureScale
  const sprite = art.sprite(fighter.name, pose, ghost, ctx.getTransform().a * scale)
  const { width, height, x, y } = art.cell
  const foot = arena.floor - fighter.lift
  const isLira = fighter.name !== 'Dangal' && fighter.name !== 'Simo'
  const inkColor = ghost ? '#57426a' : ink

  ctx.save()
  ctx.translate(fighter.x, foot)
  ctx.transform(1, 0, lean, 1 - compression, 0, 0)
  ctx.scale(fighter.facing, 1)
  ctx.drawImage(sprite, -x * scale, -y * scale, width * scale, height * scale)
  ctx.scale(scale, scale)

  // The hand and weapon track the combat pose so a windup anticipates its contact height.
  const attack = fighter.attack
  const rising = attack?.move.trajectory === 'antiAir'
  const guard = rising ? 'overhead' : attack?.move.guard ?? 'mid'
  const armHeight = isLira ? -134 : -145
  const shoulder: [number, number] = [pose === 'strike' ? 39 : 25, armHeight + (pose === 'crouch' ? 43 : 3)]
  const hands: Record<Pose, [number, number]> = {
    ready: [45, -111], step: [59, -98], crouch: [43, -70], jump: [60, -108],
    guard: [53, fighter.crouching ? -70 : -125], hurt: [28, -98],
    windup: guard === 'low' ? [42, -70] : guard === 'overhead' ? [21, -200] : [22, -117],
    strike: [isLira ? 91 : 106, guard === 'low' ? -60 : guard === 'overhead' ? -127 : -121],
    recover: [64, -102],
  }
  const hand: [number, number] = rising && pose === 'strike' ? [56, -163] : hands[pose]
  const angle = pose === 'windup' ? (guard === 'low' ? .24 : -1.62)
    : pose === 'strike' ? (rising ? -1.08 : guard === 'low' ? .06 : guard === 'overhead' ? .38 : -.05)
    : pose === 'guard' ? -1.13 : isLira ? -.72 : -.13
  const front = fighter.name === 'Simo' ? 0 : isLira ? 75 : 153
  const rear = fighter.name === 'Simo' ? 0 : isLira ? 14 : 113
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
  const weapon: [number, number][] = [
    [hand[0] - dx * rear, hand[1] - dy * rear], [hand[0] + dx * front, hand[1] + dy * front],
  ]
  if (front > 0) {
    line(ctx, weapon, inkColor, isLira ? 11 : 14)
    line(ctx, weapon, ghost ? '#d4bbef' : '#c7a170', isLira ? 5 : 7)
  }
  const elbow: [number, number] = [hand[0] * .57 + shoulder[0] * .43 - 6, hand[1] * .45 + shoulder[1] * .55 + 18]
  line(ctx, [shoulder, elbow, hand], inkColor, isLira ? 26 : 34)
  line(ctx, [shoulder, elbow, hand], ghost ? '#b799d3' : isLira ? '#c78e65' : '#b77b58', isLira ? 18 : 25)
  line(ctx, [shoulder, [elbow[0] - 4, elbow[1] - 4]], ghost ? '#9e82bc' : isLira ? '#608498' : '#b9533c', isLira ? 23 : 30)
  ctx.restore()
}

const impactSpark = new Path2D('M-20 0 -6 -4 0 -19 4 -6 17 -11 10 0 19 8 5 6 0 16 -6 5Z')

function flash(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  ctx.fillStyle = color
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.8
  ctx.fill(impactSpark)
  ctx.stroke(impactSpark)
  ctx.restore()
}

const dispatchShape = new Path2D('M-30 6 Q-5 -13 22 -3 L12 5 Q-5 12 -26 10 L-12 2Z')
const surgeShape = new Path2D('M-32 12 Q-17 7 -11 -7 L-3 -3 Q5 -15 18 -12 L29 4 Q13 13 -32 12Z')

function drawProjectile(ctx: CanvasRenderingContext2D, projectile: Projectile, reduced: boolean) {
  const { x, facing, profile } = projectile
  const low = projectile.move.guard === 'low'
  ctx.save()
  ctx.translate(x, arena.floor - profile.altitude)
  ctx.scale(facing, 1)
  ctx.fillStyle = low ? '#bf744b' : '#649cad'
  ctx.strokeStyle = low ? '#ffcf99' : '#cef3f4'
  ctx.lineWidth = 2
  const shape = low ? surgeShape : dispatchShape
  ctx.fill(shape)
  ctx.stroke(shape)
  if (!reduced) {
    const streak = low ? '#e1a575be' : '#a9e8eacf'
    line(ctx, [[-40, 9], [-25, 5], [-7, 2]], streak, 2.5)
    line(ctx, [[-53, low ? 15 : -3], [-34, low ? 15 : -5]], streak, 1.5)
  }
  ctx.restore()
}

function effects(ctx: CanvasRenderingContext2D, fighter: Fighter, reduced: boolean) {
  const contact = fighter.feedback
  const frontOffset = fighter.facing * (fighters[fighter.name].width / 2 + 12)
  const front = fighter.x + frontOffset
  const guardFront = fighter.x + frontOffset * duelFighterScale
  const y = arena.floor - fighter.lift - (fighter.crouching ? 49 : 79) * duelFighterScale
  if (fighter.guarding || fighter.parry > 0) {
    const direction = fighter.facing
    ctx.beginPath()
    ctx.strokeStyle = '#e3eee0'
    ctx.lineWidth = 2
    ctx.moveTo(guardFront, y - 18)
    ctx.quadraticCurveTo(guardFront + 24 * direction, y, guardFront, y + 20)
    ctx.stroke()
  }
  if (!reduced && fighter.attack?.move.trajectory === 'antiAir' && attackPhase(fighter.attack) === 'active') {
    ctx.beginPath()
    ctx.strokeStyle = fighters[fighter.name].color + 'd6'
    ctx.lineWidth = 3
    const arc = fighter.attack.move.reach * fighter.facing
    ctx.moveTo(front + arc * .2, arena.floor - 134)
    ctx.quadraticCurveTo(front + arc, arena.floor - 176, front + arc * .45, arena.floor - 214)
    ctx.stroke()
  }
  const cast = fighter.attack
  if (!reduced && cast?.move.projectile && cast.age >= cast.move.startup - 5 && attackPhase(cast) === 'windup') {
    const height = arena.floor - cast.move.projectile.altitude
    flash(ctx, front, height, fighter.name === 'Lira' ? '#a9e8ea' : '#efb57b', .38)
  }
  if (contact?.kind === 'parry' && contact.ticks > 5) {
    flash(ctx, guardFront, y, '#ffdb80', reduced ? .54 : 1.15)
  } else if (contact?.kind === 'block' && contact.ticks > 5) {
    const direction = fighter.facing
    const span = reduced ? 10 : 18
    line(ctx, [[guardFront, y - span], [guardFront + span * direction, y], [guardFront, y + span]], '#bce7ef', reduced ? 2 : 3)
  } else if (contact?.kind === 'hit' && !reduced && contact.ticks > 7) {
    flash(ctx, fighter.x, y, contact.heavy ? '#ffc388' : '#f6e4bd', contact.heavy ? 1.15 : .63)
  }
}

export function drawArena(ctx: CanvasRenderingContext2D, round: Round, options: RenderOptions) {
  const cameraOffset = camera.height - arena.height
  const roster = options.scene === 'duel' ? renderFighters(round, options) : null

  ctx.save()
  if (roster && !options.reduced) {
    const { zoom, left, top } = duelCamera(roster[0].x, roster[1].x)
    ctx.scale(zoom, zoom)
    ctx.translate(-left, -top)
  }
  if (!drawStage(ctx, options.stage, options.weatherTime, options.stageReveal)) {
    ctx.fillStyle = '#b7aa8b'
    ctx.fillRect(0, 0, camera.width, camera.height)
    ctx.drawImage(fallbackArt(ctx).harbor, 0, cameraOffset, arena.width, arena.height)
  }

  ctx.translate(0, cameraOffset)
  if (options.scene === 'title' || options.scene === 'home') {
    drawMenuCast(ctx, options.scene === 'title')
  } else if (options.scene === 'faceoff') {
    for (const [fighter, position] of [[round.player, .21], [round.opponent, .79]] as const) {
      drawShowcase(ctx, {
        ...fighter, x: arena.width * position, lift: -198, guarding: fighter.name === 'Lira',
      }, fighter.name === 'Lira' ? 4.25 : 4.05)
    }
  } else if (options.scene === 'select' || options.scene === 'matchResult') {
    const name = options.featured ?? round.player.name
    const selection = options.scene === 'select'
    drawShowcase(ctx, {
      ...titleLira, name, x: arena.width * (selection ? .69 : .29), lift: -48,
      facing: selection && name !== 'Lira' ? -1 : 1,
    }, 2.9)
  } else if (roster) {
    drawCombatants(ctx, roster, options)
  }
  ctx.restore()
}

const titleFighters = createRound('Lira')
const titleLira = { ...titleFighters.player, x: 491, lift: -18, guarding: true }
const titleDangal = { ...titleFighters.opponent, x: 856, lift: -19 }
const titleEcho: Fighter = {
  ...titleFighters.player, x: 634, lift: -18,
  attack: {
    move: fighters.Lira.moves.light, x: 634, facing: 1,
    age: fighters.Lira.moves.light.startup, contact: null, comboQueued: false,
  },
}

function drawShowcase(ctx: CanvasRenderingContext2D, fighter: Fighter, scale: number, ghost = false) {
  if (!drawKomiksShowcase(ctx, fighter, scale, ghost)) drawCharacter(ctx, fighter, ghost, scale)
}

function drawMenuCast(ctx: CanvasRenderingContext2D, echo: boolean) {
  ctx.save()
  for (const fighter of [titleLira, titleDangal]) {
    ctx.beginPath()
    ctx.fillStyle = '#17262b68'
    ctx.ellipse(fighter.x, arena.floor - fighter.lift, fighter.name === 'Lira' ? 80 : 98, 7, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  if (echo) {
    ctx.beginPath()
    ctx.strokeStyle = '#d3b1f6a8'
    ctx.lineWidth = 1.5
    ctx.ellipse(titleEcho.x, arena.floor - titleEcho.lift + 1, 61, 7, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = .66
    drawShowcase(ctx, titleEcho, 2.05, true)
  }
  ctx.restore()
  drawShowcase(ctx, titleLira, 2.12)
  drawShowcase(ctx, titleDangal, 2.04)
}

function renderFighters(round: Round, options: RenderOptions) {
  return [round.player, round.opponent].map((fighter, index) => {
    if (!options.motion || options.hitboxes) return fighter
    const { previous, progress } = options.motion
    const sample = previous[index]
    return {
      ...fighter,
      x: sample.x + (fighter.x - sample.x) * progress,
      lift: sample.lift + (fighter.lift - sample.lift) * progress,
      stride: sample.stride + (fighter.stride - sample.stride) * progress,
    }
  }).sort((a, b) => a.lift - b.lift)
}

function drawCombatants(ctx: CanvasRenderingContext2D, roster: Fighter[], options: RenderOptions) {
  for (const edge of [arena.left, arena.right]) {
    line(ctx, [[edge - 9, arena.floor + 3], [edge + 9, arena.floor + 3]], '#e2cfaa', 3)
  }

  for (const fighter of roster) {
    const echo = fighter.echo
    const x = echoPosition(fighter)
    if (!echo || x === null) continue
    ctx.beginPath()
    ctx.strokeStyle = '#efd8ff'
    ctx.lineWidth = 3
    ctx.ellipse(x, arena.floor + 3, fighters[fighter.name].width * .88 * duelFighterScale, 8 * duelFighterScale, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.save()
    ctx.globalAlpha = options.reduced ? .71 : echo.age < 0 ? .49 : .79
    drawCharacter(ctx, {
      ...fighter, x, lift: echoLift(fighter), facing: echo.facing, attack: echo, guarding: false,
      crouching: false, walking: false, dash: null, landing: 0, parry: 0, feedback: null,
    }, true, duelFighterScale)
    ctx.restore()
  }

  for (const fighter of roster) {
    ctx.beginPath()
    ctx.fillStyle = '#35453c88'
    ctx.ellipse(fighter.x, arena.floor + 3, fighters[fighter.name].width * .77 * duelFighterScale, 5 * duelFighterScale, 0, 0, Math.PI * 2)
    ctx.fill()
    drawCharacter(ctx, fighter, false, duelFighterScale)
    effects(ctx, fighter, options.reduced)
  }
  for (const fighter of roster) {
    if (fighter.projectile) drawProjectile(ctx, fighter.projectile, options.reduced)
  }
  if (!options.hitboxes) return

  const drawBox = (rect: Rect, fill: string, stroke: string) => {
    const { x, y, width, height } = rect
    ctx.fillStyle = fill
    ctx.fillRect(x, y, width, height)
    ctx.strokeStyle = stroke
    ctx.lineWidth = 1.5
    ctx.strokeRect(x, y, width, height)
  }
  for (const fighter of roster) {
    drawBox(hurtbox(fighter), '#a0fff638', '#b2eee6')
    if (fighter.attack && !fighter.attack.move.projectile && attackPhase(fighter.attack) === 'active') {
      drawBox(strikeZone(fighter.name, fighter.x, fighter.attack, fighter.lift), '#ffb26b58', '#ffe19c')
    }
    if (fighter.projectile) drawBox(projectileBox(fighter.projectile), '#ffb26b58', '#ffe19c')
    const x = echoPosition(fighter)
    if (fighter.echo && x !== null && attackPhase(fighter.echo) === 'active') {
      drawBox(strikeZone(fighter.name, x, fighter.echo, echoLift(fighter)), '#dfb8ff58', '#f1dbff')
    }
  }
}
