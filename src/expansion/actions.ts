import type { Duelist } from '../game/combat'
import type { Move } from '../game/moves'
import { skillIntent, type SkillState } from './skills'

function state(f: Duelist): SkillState | null {
  const { name, tossAge } = f
  switch (name) {
    case 'Pio': return { name, sipa: tossAge === undefined ? 'held' : tossAge < 20 ? 'rising' : 'falling' }
    case 'Maya': return { name, deflected: Boolean(f.passiveTicks) }
    case 'Badong': return { name, lid: f.lidCooldown ? 'broken' : f.projectile ? 'rolling' : 'held' }
    case 'Isko': return { name, rushing: f.attack?.move.technique === 'rush' }
    case 'Nena': return { name }
    default: return null
  }
}

export function prepareSkill(f: Duelist, input: 'ability' | 'special', base: Move): Move | null {
  const current = state(f)
  if (!current) return base
  if (current.name === 'Pio' && f.projectile) return null
  const technique = skillIntent(current, input)
  if (!technique) return null
  if (technique === 'volley' || technique === 'spike') {
    const spike = technique === 'spike'
    return {
      ...base, technique, startup: spike ? 11 : 6, damage: spike ? 15 : 9,
      reach: spike ? 260 : 405, recovery: spike ? 22 : 16,
      projectile: { art: 'sipa', width: 26, height: 24, speed: spike ? 13 : 15, altitude: spike ? 114 : 75, dropPerUnit: spike ? .4 : 0 },
    }
  }
  if (technique === 'extendedThrust') return { ...base, technique, travel: 74 }
  if (technique === 'catchMid') {
    return { ...base, technique, counterStance: { window: f.passiveTicks ? 10 : 7, damage: 15, reach: 78 } }
  }
  if (technique === 'brake') return { ...base, technique, damage: 0, reach: 0, startup: 4, active: 1, recovery: 9 }
  return { ...base, technique }
}

// Spend on activation so a late Sukdulan chord cannot destroy a resource.
export function activateSkill(f: Duelist, action: Move['technique']) {
  switch (action) {
    case 'extendedThrust':
    case 'catchMid': f.passiveTicks = 0; break
    case 'shatter': f.lidCooldown = 120; break
    case 'toss': f.tossAge = 0; break
    case 'volley':
    case 'spike': f.tossAge = undefined; break
  }
}
