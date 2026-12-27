import { fighters, type FighterName } from '../game/moves'
import type { NewFighter } from './catalog'
import type { Kit } from './kit'
import Pio from './kits/Pio'
import Maya from './kits/Maya'
import Badong from './kits/Badong'
import Nena from './kits/Nena'
import Isko from './kits/Isko'

// Simulation knows the new kits. Menus, saves and network validation continue
// to use the released roster until the arenas and modes are ready.
export const kits: Record<NewFighter, Kit> = { Pio, Maya, Badong, Nena, Isko }
export type CombatName = FighterName | NewFighter
export function newcomer(name: CombatName): name is NewFighter {
  return Object.hasOwn(kits, name)
}
export const combatants: Record<CombatName, typeof fighters.Lira> = { ...fighters, ...kits }
