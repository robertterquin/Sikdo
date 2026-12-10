import harbor from '../assets/stages/lumang-pantalan-komiks.webp'
import market from '../assets/stages/pamilihan-sa-gabi-komiks.webp'
import terraces from '../assets/stages/hagdan-ng-palayan-komiks.webp'
import mill from '../assets/stages/bakuran-ng-gilingan-komiks.webp'
import plaza from '../assets/stages/plasa-ng-bayan-komiks.webp'
import lira from '../assets/fighters/lira-portrait.webp'
import dangal from '../assets/fighters/dangal-portrait.webp'
import sela from '../assets/fighters/sela-portrait.webp'
import simo from '../assets/fighters/simo-portrait.webp'
import ines from '../assets/fighters/ines-portrait.webp'
import belen from '../assets/fighters/belen-portrait.webp'
import kiko from '../assets/fighters/kiko-portrait.webp'
import mina from '../assets/fighters/mina-portrait.webp'
import aris from '../assets/fighters/aris-portrait.webp'
import tala from '../assets/fighters/tala-portrait.webp'
import { stageNames } from '../game/stages'

// Presentation fixtures only. New IDs must not enter the live stage registry yet.
export const arenaCatalog = [
  { id: 'harbor', name: stageNames.harbor, owner: 'Dangal', role: 'Harbor guard', portrait: dangal,
    mood: 'Rainy dusk waterfront', image: harbor, referenceId: null,
    description: 'Capiz-lit warehouses and moored outriggers frame a rain-darkened stone quay.' },
  { id: 'market', name: stageNames.market, owner: 'Kiko', role: 'River ferryman', portrait: kiko,
    mood: 'Lantern-lit night market', image: market, referenceId: null,
    description: 'Warm lanterns light the market lanes where the river’s evening deliveries arrive.' },
  { id: 'terraces', name: stageNames.terraces, owner: 'Tala', role: 'Highland runner', portrait: tala,
    mood: 'Misty highland dawn', image: terraces, referenceId: null,
    description: 'Layered rice terraces recede into the mist beyond a firm highland path.' },
  { id: 'mill', name: stageNames.mill, owner: 'Simo', role: 'Dock porter', portrait: simo,
    mood: 'Golden dusk sugar mill', image: mill, referenceId: null,
    description: 'The last light falls across the mill courtyard, stacked cargo and weathered machinery.' },
  { id: 'plaza', name: stageNames.plaza, owner: 'Ines', role: 'Procession drummer', portrait: ines,
    mood: 'Golden-hour fiesta square', image: plaza, referenceId: null,
    description: 'Fiesta bunting stretches above the open town square as the procession gathers.' },
  { id: 'courier', name: 'Unang Sikat', owner: 'Lira', role: 'Port courier', portrait: lira,
    mood: 'First light on the courier route', image: plaza, referenceId: 'plaza',
    description: 'A stone road passes a roadside dispatch station. Dawn light and wind-tugged pennants mark the route.' },
  { id: 'boatyard', name: 'Alon at Kahoy', owner: 'Sela', role: 'Boatwright', portrait: sela,
    mood: 'Sea breeze through the boatyard', image: harbor, referenceId: 'harbor',
    description: 'Unfinished bangka hulls, timber and folded sails surround a clear coastal work yard.' },
  { id: 'forge', name: 'Alab ng Bakal', owner: 'Belen', role: 'Blacksmith', portrait: belen,
    mood: 'Furnace glow over charcoal stone', image: mill, referenceId: 'mill',
    description: 'An anvil courtyard opens beside the charcoal forge, lit by a copper furnace glow and sparse embers.' },
  { id: 'weavery', name: 'Hibla ng Liwanag', owner: 'Mina', role: 'Night-market weaver', portrait: mina,
    mood: 'Filtered daylight in the weaving yard', image: market, referenceId: 'market',
    description: 'Looms and hanging hablon textiles frame a sheltered courtyard filled with soft daylight.' },
  { id: 'watchtower', name: 'Tahimik na Ronda', owner: 'Aris', role: 'Town night watchman', portrait: aris,
    mood: 'Moonlight at the watchhouse', image: plaza, referenceId: 'plaza',
    description: 'Lanterns punctuate the stone walls of a moonlit watchhouse, with low mist beyond the courtyard.' },
] as const

export type ArenaPreview = typeof arenaCatalog[number]
export type ArenaPreviewId = ArenaPreview['id']
export type ArenaPreviewChoice = ArenaPreviewId | 'random'
export const fighterOrder = ['Lira', 'Dangal', 'Sela', 'Simo', 'Ines', 'Belen', 'Kiko', 'Mina', 'Aris', 'Tala'] as const
