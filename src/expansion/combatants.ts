import type { FighterName } from '../game/moves'
import type { NewFighter } from './catalog'
import type { Kit } from './kit'
import Pio from './kits/Pio'
import Maya from './kits/Maya'
import Badong from './kits/Badong'
import Nena from './kits/Nena'
import Isko from './kits/Isko'

export const kits: Record<NewFighter, Kit> = { Pio, Maya, Badong, Nena, Isko }
export type CombatName = FighterName
export function newcomer(name: CombatName): name is NewFighter {
  return Object.hasOwn(kits, name)
}
