import { arena, echoLift, echoPosition, type Duelist } from '../game/combat'
import { getStep, movementPose } from '../game/footwork'
import type { GuardType, Move } from '../game/moves'
import { newcomer, kits } from './combatants'
import { combatDrawing, poses, type FighterArt, type Sheet } from './art'
import type { Frame } from '../render/komiks'
import type { NewFighter } from './catalog'

export type Gesture = GuardType | 'ability' | 'special'
type Attack = NonNullable<Duelist['attack']>
type Context = CanvasRenderingContext2D
export type Stroke = {
  move: Move
  gesture: Gesture
  // Progress of the impact stroke, then its fading tail. Units are arena pixels.
  phase: number
  alpha: number
  reduced: boolean
}
export type Style = {
  breath: number
  anticipation: number
  recoil: number
  beats: Gesture[]
  gesture: (move: Move) => Gesture
  paint: (ctx: Context, stroke: Stroke) => void
}
export type Textures = Record<Sheet, HTMLImageElement>
export type Model = { name: NewFighter; art: FighterArt; textures: Textures; style: Style }

export async function loadModel(name: NewFighter, art: FighterArt, style: Style): Promise<Model> {
  const textures = {} as Textures
  await Promise.all((Object.keys(art) as Sheet[]).map(async sheet => {
    const image = new Image()
    image.src = art[sheet].url
    await image.decode()
    textures[sheet] = image
  }))
  return { name, art, textures, style }
}

type Drawing = { sheet: Sheet; frame: Frame; scaleHeight: number }

export function attackDrawing(art: FighterArt, style: Style, attack: Attack, fraction: number) {
  const { move } = attack
  const age = attack.age + fraction
  const gesture = move.sukdulan === undefined ? style.gesture(move) : style.beats[move.sukdulan]
  const t = age - move.startup
  const recovery = Math.max(0, t - move.active) / move.recovery
  // Defensive poses communicate live windows. A missed catch and a cancelled
  // charge must never show the contact drawing of a throw or a lantern hit.
  const fan = move.technique === 'deflect'
  const feint = move.technique === 'brake' ||
    (move.technique === 'catchMid' && attack.contact !== 'hit')
  const windup = feint || (fan ? age < 1 || t >= 1 : t < 0)
  const settling = recovery > .48
  let drawing: Drawing
  if (settling) drawing = combatDrawing(art, recovery > .72 || feint ? 'ready' : 'step')
  else if (gesture === 'ability' || gesture === 'special') {
    const key = `${gesture}${windup ? 'Windup' : 'Contact'}` as const
    const frame = art.signature.frames[key]
    drawing = { sheet: 'signature', frame, scaleHeight: art.signature.scaleHeight }
  } else drawing = combatDrawing(art, windup ? `windup-${gesture}` : `strike-${gesture}`)
  const coil = t < 0 ? Math.sin(Math.PI * Math.max(0, age) / move.startup) : 0
  const drive = t < 0 ? 0 : Math.max(0, 1 - recovery * 2.4)
  const phase = Math.min(1, Math.max(0, (t + 2) / (move.active + 3)))
  const miss = move.technique === 'catchMid' && feint
  const alpha = miss || t < -2 ? 0 : Math.max(0, 1 - recovery * 3)
  return { drawing, gesture, phase, coil, drive, alpha }
}

// Walk distance determines the drawing. A stationary or paused simulation cannot slide its feet.
export function groundedDrawing(f: Duelist, art: FighterArt, fraction: number, reduced: boolean): Drawing {
  if (f.stun && !f.guardStun || f.thrown || !f.health) return combatDrawing(art, 'hurt')
  if (f.guardStun || f.guarding || f.parry) return combatDrawing(art, f.crouching ? 'crouch' : 'guard')
  if (f.crouching) return combatDrawing(art, 'crouch')
  if (f.walking && !f.lift && newcomer(f.name)) {
    const profile = kits[f.name]
    const { index, phase } = getStep(profile.footwork, profile.strideLength, f.stride)
    const tick = (index % 2) * 3 + Math.floor(phase * 3)
    const reverse = f.facing * f.lateralSpeed < 0
    const frame = art.walk.frames[poses.walk[reverse ? (6 - tick) % 6 : tick]]
    return { sheet: 'walk', frame, scaleHeight: art.walk.scaleHeight }
  }
  return combatDrawing(art, movementPose(f, fraction, reduced).pose)
}

export function paintFighter(ctx: Context, model: Model, f: Duelist, tick: number, fraction: number, reduced: boolean, ghost = false) {
  const { art, textures, style, name } = model
  const attack = ghost ? f.echo : f.attack
  if (ghost && (!attack || attack.age < 0)) return
  const motion = attack && attackDrawing(art, style, attack, fraction)
  const { sheet, frame, scaleHeight } = motion?.drawing ?? groundedDrawing(f, art, fraction, reduced)
  const [x, y, r, b, cx, foot = b] = frame
  const movement = movementPose(f, fraction, reduced)
  const strength = reduced ? .2 : 1
  const size = kits[name].height / scaleHeight
  const lift = ghost ? echoLift(f) : f.lift
  const dir = ghost && attack ? attack.facing : f.facing
  const idle = !attack && !f.stun && !f.walking && !f.dash && !lift && !f.guarding
  const breath = idle ? Math.sin((tick + fraction) * style.breath) * .008 * strength : 0
  ctx.save()
  ctx.translate(ghost ? echoPosition(f) ?? f.x : f.x + movement.offset, arena.floor - lift)
  ctx.scale(dir, 1)
  if (ghost) ctx.globalAlpha *= .36
  ctx.save()
  if (motion) {
    const lean = (motion.coil * style.anticipation - motion.drive * style.recoil) * strength
    ctx.transform(1, 0, lean, 1 - .035 * motion.coil * strength, 0, 0)
  } else ctx.transform(movement.width, 0, movement.lean * dir, movement.height + breath, 0, 0)
  ctx.drawImage(textures[sheet], x, y, r - x, b - y, (x - cx) * size, (y - foot) * size, (r - x) * size, (b - y) * size)
  ctx.restore()
  if (attack && motion && motion.alpha > 0 && (attack.move.technique || attack.move.sukdulan !== undefined)) {
    ctx.globalAlpha *= motion.alpha
    style.paint(ctx, { ...motion, move: attack.move, reduced })
  }
  ctx.restore()
}
