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

// Presentation fixtures only. New IDs must not enter the live stage registry yet.
export const arenaCatalog = [
  { id: 'harbor', name: 'Lumang Pantalan', owner: 'Dangal', role: 'Harbor guard', portrait: dangal,
    mood: 'Rainy dusk waterfront', image: harbor, reference: '',
    description: 'Capiz-lit warehouses and moored outriggers frame a rain-darkened stone quay.' },
  { id: 'market', name: 'Pamilihan sa Gabi', owner: 'Kiko', role: 'River ferryman', portrait: kiko,
    mood: 'Lantern-lit night market', image: market, reference: '',
    description: 'Warm lanterns light the market lanes where the river’s evening deliveries arrive.' },
  { id: 'terraces', name: 'Hagdan ng Palayan', owner: 'Tala', role: 'Highland runner', portrait: tala,
    mood: 'Misty highland dawn', image: terraces, reference: '',
    description: 'Layered rice terraces recede into the mist beyond a firm highland path.' },
  { id: 'mill', name: 'Bakuran ng Gilingan', owner: 'Simo', role: 'Dock porter', portrait: simo,
    mood: 'Golden dusk sugar mill', image: mill, reference: '',
    description: 'The last light falls across the mill courtyard, stacked cargo and weathered machinery.' },
  { id: 'plaza', name: 'Plasa ng Bayan', owner: 'Ines', role: 'Procession drummer', portrait: ines,
    mood: 'Golden-hour fiesta square', image: plaza, reference: '',
    description: 'Fiesta bunting stretches above the open town square as the procession gathers.' },
  { id: 'courier', name: 'Daan ng Mensahero', owner: 'Lira', role: 'Port courier', portrait: lira,
    mood: 'First light on the courier route', image: plaza, reference: 'Plasa ng Bayan',
    description: 'A stone road passes a roadside dispatch station. Dawn light and wind-tugged pennants mark the route.' },
  { id: 'boatyard', name: 'Bakuran ng Bangkaan', owner: 'Sela', role: 'Boatwright', portrait: sela,
    mood: 'Sea breeze through the boatyard', image: harbor, reference: 'Lumang Pantalan',
    description: 'Unfinished bangka hulls, timber and folded sails surround a clear coastal work yard.' },
  { id: 'forge', name: 'Pandayan ng Bayan', owner: 'Belen', role: 'Blacksmith', portrait: belen,
    mood: 'Furnace glow over charcoal stone', image: mill, reference: 'Bakuran ng Gilingan',
    description: 'An anvil courtyard opens beside the charcoal forge, lit by a copper furnace glow and sparse embers.' },
  { id: 'weavery', name: 'Bahay ng Habi', owner: 'Mina', role: 'Night-market weaver', portrait: mina,
    mood: 'Filtered daylight in the weaving yard', image: market, reference: 'Pamilihan sa Gabi',
    description: 'Looms and hanging hablon textiles frame a sheltered courtyard filled with soft daylight.' },
  { id: 'watchtower', name: 'Bantayan sa Gabi', owner: 'Aris', role: 'Town night watchman', portrait: aris,
    mood: 'Moonlight at the watchhouse', image: plaza, reference: 'Plasa ng Bayan',
    description: 'Lanterns punctuate the stone walls of a moonlit watchhouse, with low mist beyond the courtyard.' },
] as const

export type ArenaPreview = typeof arenaCatalog[number]
export type ArenaPreviewId = ArenaPreview['id']
export type ArenaPreviewChoice = ArenaPreviewId | 'random'
export const fighterOrder = ['Lira', 'Dangal', 'Sela', 'Simo', 'Ines', 'Belen', 'Kiko', 'Mina', 'Aris', 'Tala'] as const
