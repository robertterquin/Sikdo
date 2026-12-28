import { echoLabel } from '../src/game/hud-state'
import { expect, it } from 'vitest'
import { newcomers } from '../src/expansion/catalog'
import { kits } from '../src/expansion/combatants'
import { createDuel, idleInput, stepRound } from '../src/game/combat'

it.each(newcomers)('%s confirms all finisher beats and spends once outside practice', name => {
  const round = createDuel(name, 'Dangal')
  const { player, opponent } = round
  player.health = 40
  opponent.x = player.x + 105
  stepRound(round, { ...idleInput, sukdulan: true })
  const hits = new Set<number>()
  for (let i = 0; i < 130; i++) {
    stepRound(round, idleInput)
    if (opponent.feedback?.sukdulanBeat !== undefined) hits.add(opponent.feedback.sukdulanBeat)
  }
  expect(hits.size).toBe(kits[name].ultimate.strikes.length)
  expect(opponent.health).toBeGreaterThanOrEqual(64)
  expect(opponent.health).toBeLessThanOrEqual(76)
  stepRound(round, { ...idleInput, sukdulan: true })
  expect(player.attack).toBeNull()
})

it.each(newcomers)('%s can be stopped on the first beat', name => {
  const r = createDuel('Lira', name, true)
  const guard = { ...idleInput, guard: true, crouch: kits[name].ultimate.strikes[0].guard === 'low' }
  for (let i = 0; i < 90; i++) stepRound(r, guard, i ? idleInput : { ...idleInput, sukdulan: true })
  expect(r.player.health).toBe(100)
  expect(r.opponent.attack).toBeNull()
})

const skill = { ...idleInput, attack: 'ability' } as const
const special = { ...skill, crouch: true }
function wait(r: Parameters<typeof stepRound>[0], ticks: number) {
  for (let i = 0; i < ticks; i++) stepRound(r, idleInput)
}

it.each([false, true])('Pio times a second input for a live shot (spike %s)', spike => {
  const r = createDuel('Pio', 'Maya', true)
  r.opponent.x += 150
  stepRound(r, skill)
  wait(r, spike ? 28 : 14)
  expect(r.player.latestStrike).toBeNull()
  stepRound(r, spike ? special : skill)
  wait(r, 12)
  expect(r.player.projectile?.move.technique).toBe(spike ? 'spike' : 'volley')
  wait(r, 30)
  expect(r.opponent.health).toBe(spike ? 85 : 91)
  expect(r.player.tossAge).toBeUndefined()
})

it('drops an idle washer and keeps the unprimed close kick', () => {
  const r = createDuel('Pio', 'Maya', true)
  stepRound(r, skill)
  wait(r, 49)
  stepRound(r, special)
  wait(r, 17)
  expect(r.opponent.health).toBe(89)
  expect(r.player.projectile).toBeNull()
})

it('Momentum rewards a clean projectile hit and expires in simulation time', () => {
  const r = createDuel('Pio', 'Badong', true)
  stepRound(r, skill)
  wait(r, 14)
  stepRound(r, skill)
  wait(r, 15)
  expect(r.player.passiveTicks).toBeGreaterThan(100)
  wait(r, 130)
  expect(r.player.passiveTicks).toBe(0)
})

it.each([true, false])('Bukás reflects one incoming shot without a repeat pass (P1 %s)', first => {
  const r = first ? createDuel('Maya', 'Lira', true) : createDuel('Lira', 'Maya', true)
  const [fan, rival] = first ? [r.player, r.opponent] : [r.opponent, r.player]
  stepRound(r, first ? idleInput : skill, first ? skill : idleInput)
  wait(r, 12)
  stepRound(r, first ? skill : idleInput, first ? idleInput : skill)
  wait(r, 5)
  expect(fan.feedback?.trait).toBe('deflect')
  expect(fan.charge).toBe(false)
  expect(fan.passiveTicks).toBeGreaterThan(0)
  expect(fan.projectile?.move.technique).toBe('deflect')
  expect(fan.projectile?.profile.second).toBeUndefined()
  wait(r, 40)
  expect(fan.health).toBe(100)
  expect(rival.health).toBe(91)
})

it('Graceful Step spends the longer lunge once', () => {
  const r = createDuel('Maya', 'Lira', true)
  r.player.passiveTicks = 60
  stepRound(r, special)
  expect(r.player.attack?.move.travel).toBe(74)
  wait(r, 47)
  stepRound(r, special)
  expect(r.player.attack?.move.travel).toBe(35)
})

it('Badong cannot shatter a rolling lid or hit on its return', () => {
  const r = createDuel('Badong', 'Maya', true)
  stepRound(r, skill)
  wait(r, 51)
  stepRound(r, special)
  expect(r.player.attack).toBeNull()
  wait(r, 68)
  expect(r.player.projectile).toBeNull()
  expect(r.opponent.health).toBe(89)
  stepRound(r, special)
  wait(r, 63)
  expect(r.player.lidCooldown).toBeGreaterThan(0)
  stepRound(r, skill)
  expect(r.player.attack).toBeNull()
  wait(r, 90)
  stepRound(r, skill)
  expect(r.player.attack?.move.technique).toBe('roll')
})

it.each([0, 100])('Hardened Clay protects a guarded fighter only with a lid (%i)', cd => {
  const r = createDuel('Badong', 'Badong', true, 'forge')
  r.player.lidCooldown = cd
  for (let i = 0; i < 25; i++) stepRound(r, { ...idleInput, guard: true }, i ? idleInput : { ...idleInput, attack: 'heavy', move: -1 })
  expect(r.player.health).toBe(cd ? 97 : 99)
})

it.each([true, false])('Baligtad catches a close mid, never a sweep (crouch %s)', crouch => {
  const r = createDuel('Nena', 'Lira', true)
  stepRound(r, idleInput, { ...idleInput, attack: 'light', crouch })
  wait(r, crouch ? 6 : 1)
  stepRound(r, special)
  wait(r, 32)
  expect(r.player.health).toBe(crouch ? 91 : 100)
  expect(r.opponent.health).toBe(crouch ? 100 : 85)
  expect(r.opponent.x < r.player.x).toBe(!crouch)
})

it('Firm Grip widens one catch after a confirmed splash', () => {
  const r = createDuel('Nena', 'Maya', true)
  stepRound(r, skill)
  wait(r, 45)
  stepRound(r, special)
  expect(r.player.attack?.move.counterStance?.window).toBe(10)
  wait(r, 35)
  stepRound(r, special)
  expect(r.player.attack?.move.counterStance?.window).toBe(7)
})

it('Preno cancels the rush early without a free hit and commits late', () => {
  for (const early of [true, false]) {
    const r = createDuel('Isko', 'Pio', true)
    r.opponent.x += 102
    stepRound(r, skill)
    wait(r, early ? 9 : 18)
    const x = r.player.x
    stepRound(r, special)
    expect(r.player.attack?.move.technique).toBe(early ? 'brake' : 'rush')
    wait(r, 18)
    if (early) expect(r.player.x).toBe(x)
    expect(r.opponent.health === 100).toBe(early)
  }
})

it('Full Steam requires runway before a shoulder lands', () => {
  for (const far of [false, true]) {
    const r = createDuel('Isko', 'Maya', true)
    if (far) r.opponent.x += 113
    else {
      r.opponent.x = 914
      r.player.x = 856
    }
    stepRound(r, skill)
    wait(r, 25)
    expect(r.opponent.health).toBe(far ? 84 : 88)
  }
})

it('spends a primed fan even while a reflected shot is still flying', () => {
  const r = createDuel('Maya', 'Lira', true)
  r.player.passiveTicks = 90
  const shot = kits.Badong.moves.ability
  r.player.projectile = { x: 200, facing: -1, profile: shot.projectile!, move: shot, remaining: 180 }
  stepRound(r, special)
  wait(r, 12)
  expect(r.player.passiveTicks).toBe(0)
})

it('uses simulation ticks for the toss prompt and lid timer without hiding Echo', () => {
  const { player, opponent } = createDuel('Pio', 'Badong')
  player.tossAge = 19
  expect(echoLabel(player)).toBe('Volley')
  player.tossAge++
  expect(echoLabel(player)).toBe('Spike')
  opponent.lidCooldown = 90
  expect(echoLabel(opponent)).toBe('Lid · 1.5s')
  opponent.charge = true
  expect(echoLabel(opponent)).toBe('Strike first')
})

it('spends Firm Grip even when Baligtad catches a strike before startup', () => {
  const r = createDuel('Nena', 'Lira', true)
  stepRound(r, skill)
  wait(r, 45)
  stepRound(r, idleInput, { ...idleInput, attack: 'light' })
  wait(r, 1)
  stepRound(r, special)
  expect(r.player.attack?.move.counterStance?.window).toBe(10)
  wait(r, 13)
  expect(r.opponent.health).toBe(75)
  expect(r.player.passiveTicks).toBe(0)
  wait(r, 35)
  stepRound(r, special)
  expect(r.player.attack?.move.counterStance?.window).toBe(7)
})

it.each([19, 20, 39])('accepts the displayed Pio follow-up at toss age %i', age => {
  const r = createDuel('Pio', 'Maya', true)
  stepRound(r, skill)
  wait(r, kits.Pio.moves.ability.startup + age)
  expect(r.player.tossAge).toBe(age)
  const volley = age < 20
  expect(echoLabel(r.player)).toBe(volley ? 'Volley' : 'Spike')
  stepRound(r, volley ? skill : special)
  expect(r.player.attack?.move.technique).toBe(volley ? 'volley' : 'spike')
  expect(echoLabel(r.player)).toBe('Echo empty')
  wait(r, 18)
  expect(r.opponent.health).toBe(volley ? 91 : 85)
})

it('keeps a spiked washer descending after Maya turns it around', () => {
  const r = createDuel('Maya', 'Pio', true)
  r.opponent.x += 70
  stepRound(r, idleInput, skill)
  wait(r, 28)
  stepRound(r, idleInput, special)
  wait(r, 15)
  stepRound(r, skill)
  for (let t = 0; t < 15 && !r.player.projectile; t++) stepRound(r, idleInput)
  const shot = r.player.projectile!
  expect(shot.move.technique).toBe('deflect')
  expect(shot.profile.art).toBe('sipa')
  const height = shot.profile.altitude
  wait(r, r.hitstop + 1)
  expect(shot.profile.altitude).toBeLessThan(height)
  expect(shot.profile.second).toBeUndefined()
})

it.each([
  ['Kiko', 'net', 7],
  ['Tomas', 'salt', 5],
  ['Badong', 'lid', 9],
  ['Lira', 'baton', 12],
] as const)('keeps the artwork of a reflected %s projectile without copying its owner effects', (name, art, gap) => {
  const r = createDuel('Maya', name, true)
  stepRound(r, idleInput, skill)
  wait(r, gap)
  stepRound(r, skill)
  for (let t = 0; t < 15 && !r.player.projectile; t++) stepRound(r, idleInput)
  const shot = r.player.projectile!
  expect(shot.profile.art).toBe(art)
  expect(shot.profile.second).toBeUndefined()
  expect(shot.move.skillVfx).toBeUndefined()
  expect(shot.move.technique).toBe('deflect')
})

it('shows the brake window until commitment and Full Steam only after enough travel', () => {
  const r = createDuel('Isko', 'Lira')
  stepRound(r, skill)
  wait(r, 3)
  expect(echoLabel(r.player)).toBe('Echo empty')
  wait(r, 1)
  expect(echoLabel(r.player)).toBe('Brake')
  wait(r, 12)
  expect(echoLabel(r.player)).toBe('Brake')
  wait(r, 1)
  expect(echoLabel(r.player)).toBe('Full Steam')
})

it.each([['Pio', 'Air kick+'], ['Maya', 'Tiklop+'], ['Nena', 'Firm Grip']] as const)(
  'identifies the primed %s follow-up without replacing Echo', (name, cue) => {
    const r = createDuel(name, 'Lira')
    r.player.passiveTicks = 30
    expect(echoLabel(r.player)).toBe(cue)
    r.player.charge = true
    expect(echoLabel(r.player)).toBe('Strike first')
    r.player.charge = false
    wait(r, 30)
    expect(echoLabel(r.player)).toBe('Echo empty')
  },
)
