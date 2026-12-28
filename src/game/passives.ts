import { fighters } from './moves'
import type { Move, MoveId } from './moves'
import { kits, type CombatName } from '../expansion/combatants'
import { techniques } from '../expansion/skills'

export function bonusWindow(name: CombatName) {
  if (name === 'Pio') return 120
  if (name === 'Nena') return 110
  if (name === 'Maya') return 90
  return name === 'Mina' ? 60 : name === 'Sela' ? 90 : 100
}

type Passive = { name: string; effect: string; echo: MoveId }

// Pick a recordable attack for each fighter. Strike copies (air dives,
// timed beats) still qualify, while follow-up moves have distinct names.
export const passives: Record<CombatName, Passive> = {
  Pio: { name: techniques.Pio.passive, effect: kits.Pio.trait, echo: kits.Pio.echo },
  Maya: { name: techniques.Maya.passive, effect: kits.Maya.trait, echo: kits.Maya.echo },
  Badong: { name: techniques.Badong.passive, effect: kits.Badong.trait, echo: kits.Badong.echo },
  Nena: { name: techniques.Nena.passive, effect: kits.Nena.trait, echo: kits.Nena.echo },
  Isko: { name: techniques.Isko.passive, effect: kits.Isko.trait, echo: kits.Isko.echo },
  Lira: { name: 'Swift Delivery', effect: 'Rushes and retreating strikes recover 3 frames faster on hit.', echo: 'forward' },
  Dangal: { name: 'Unshaken', effect: 'Take 20% less horizontal knockback while grounded.', echo: 'heavy' },
  Sela: { name: 'River Flow', effect: 'Backdash out of a strike. Land the sliding sweep within 1.5 s for +2 damage.', echo: 'ability' },
  Simo: { name: 'Heavyweight', effect: 'Shoulder armor takes 30% of the absorbed hit instead of 40%.', echo: 'special' },
  Ines: { name: 'Rhythm', effect: 'An on-beat hit adds 2 damage to the next drum skill within 100 frames.', echo: 'ability' },
  Belen: { name: 'Forge Heat', effect: 'Heavy hits bank up to two embers. The next hammer slam spends each for +3 damage.', echo: 'heavy' },
  Kiko: { name: 'River Mastery', effect: 'Catch a rival in the net. Your next paddle hit within 100 frames deals +2 damage.', echo: 'special' },
  Mina: { name: 'Perfect Weave', effect: 'Parry a live attack. Your next direct hit within 1 s deals +2 damage.', echo: 'special' },
  Aris: { name: 'Vigilance', effect: 'Hit a rival recovering from a missed strike for +2 damage.', echo: 'back' },
  Tala: { name: 'Lightfoot', effect: 'Steer faster in midair and jump again to redirect once.', echo: 'air' },
  Tomas: { name: 'Salt Harvest', effect: 'Walk and dash 12% faster inside your own salt patch.', echo: 'special' },
  Dalisay: { name: 'Rope Tension', effect: 'Land a grounded normal at the outer fifth of its reach for +2 damage.', echo: 'heavy' },
  Nardo: { name: 'Resonance', effect: 'The delayed low toll charges Echo on hit.', echo: 'ability' },
  Pilar: { name: 'Incense Veil', effect: 'Backdash clear of a strike to leave a brief smoke double.', echo: 'back' },
  Ramon: { name: 'Sinawali', effect: 'Connect Light then Heavy. Tap Light again to finish low.', echo: 'forward' },
}

export function echoPlus(name: CombatName, move: Move) {
  return fighters[name].moves[passives[name].echo].name === move.name
}
