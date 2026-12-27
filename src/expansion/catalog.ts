// Preparation only. Move each pair into the playable catalogs together once its
// art, moves and home stage are ready. Do not expose drafts to matchmaking.
export const expansion = {
  Pio: { role: 'Sipa player', stage: 'schoolyard', arena: 'Recess at Mayon', surface: 'earth' },
  Maya: { role: 'Zarzuela dancer', stage: 'theater', arena: 'The Last Zarzuela', surface: 'timber' },
  Badong: { role: 'Burnay potter', stage: 'kiln', arena: 'Burnay Yard', surface: 'earth' },
  Nena: { role: 'Laundress', stage: 'spring', arena: 'The Washing Stones', surface: 'wetStone' },
  Isko: { role: 'Railway brakeman', stage: 'station', arena: 'The Night Express', surface: 'wetStone' },
} as const satisfies Record<string, {
  role: string
  stage: string
  arena: string
  surface: import('../game/stages').Surface
}>

export type NewFighter = keyof typeof expansion
export type HomeId = typeof expansion[NewFighter]['stage']
export const newcomers = Object.keys(expansion) as NewFighter[]
