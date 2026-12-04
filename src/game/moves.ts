export type MoveId = 'light' | 'low' | 'heavy' | 'forward' | 'back' | 'air' | 'antiAir' | 'ability'
export type GuardType = 'mid' | 'low' | 'overhead'

export type ProjectileProfile = { speed: number; width: number; height: number; altitude: number }

export type Move = {
  name: string
  guard: GuardType
  startup: number
  active: number
  recovery: number
  reach: number
  damage: number
  travel?: number
  combo?: 'heavy' | 'forward'
  hitStun?: number
  trajectory?: 'air' | 'antiAir'
  projectile?: ProjectileProfile
  throwDistance?: number
}

export const roster = ['Lira', 'Dangal', 'Sela', 'Simo', 'Ines'] as const
export type FighterName = typeof roster[number]

export function defaultRival(fighter: FighterName): FighterName {
  return fighter === 'Dangal' ? 'Lira' : 'Dangal'
}

export const fighters: Record<FighterName, {
  width: number
  height: number
  speed: number
  dashSpeed: number
  strideLength: number
  jumpSpeed: number
  airSpeed: number
  color: string
  role: string
  quote: string
  moves: Record<MoveId, Move>
}> = {
  Lira: {
    width: 50, height: 116, speed: 4.8, dashSpeed: 13.4, strideLength: 47, jumpSpeed: 17.4, airSpeed: 7.8, color: '#5c94ac',
    role: 'Courier · Close range', quote: 'May liham akong kailangang maihatid.',
    moves: {
      light: { name: 'Quick Tap', guard: 'mid', startup: 6, active: 2, recovery: 9, reach: 86, damage: 7, combo: 'heavy', hitStun: 20 },
      low: { name: 'Low Sweep', guard: 'low', startup: 11, active: 3, recovery: 15, reach: 91, damage: 9 },
      heavy: { name: 'Crosscut', guard: 'mid', startup: 13, active: 3, recovery: 18, reach: 92, damage: 14 },
      forward: { name: 'Courier’s Rush', guard: 'mid', startup: 16, active: 3, recovery: 22, reach: 98, damage: 16, travel: 70 },
      back: { name: 'Slipstrike', guard: 'mid', startup: 17, active: 3, recovery: 19, reach: 113, damage: 12, travel: -34 },
      air: { name: 'Crosswind', guard: 'overhead', trajectory: 'air', startup: 5, active: 7, recovery: 10, reach: 66, damage: 10 },
      antiAir: { name: 'Rising Tap', guard: 'mid', trajectory: 'antiAir', startup: 7, active: 4, recovery: 16, reach: 65, damage: 12 },
      ability: {
        name: 'Wind Dispatch', guard: 'mid', startup: 13, active: 4, recovery: 25, reach: 455, damage: 11,
        projectile: { speed: 16, width: 44, height: 22, altitude: 85 },
      },
    },
  },
  Dangal: {
    width: 65, height: 130, speed: 3.7, dashSpeed: 10.7, strideLength: 51, jumpSpeed: 16.4, airSpeed: 7.3, color: '#cb7858',
    role: 'Harbor guard · Long reach', quote: 'Sarado na ang pantalan.',
    moves: {
      light: { name: 'Staff Check', guard: 'mid', startup: 8, active: 3, recovery: 11, reach: 127, damage: 7, combo: 'forward', hitStun: 24 },
      low: { name: 'Dock Sweep', guard: 'low', startup: 15, active: 3, recovery: 20, reach: 136, damage: 11 },
      heavy: { name: 'Harbor Drop', guard: 'overhead', startup: 22, active: 3, recovery: 24, reach: 115, damage: 18 },
      forward: { name: 'Gatekeeper', guard: 'mid', startup: 17, active: 4, recovery: 25, reach: 153, damage: 17, travel: 26 },
      back: { name: 'Return Swing', guard: 'mid', startup: 19, active: 3, recovery: 22, reach: 157, damage: 15, travel: -37 },
      air: { name: 'Falling Beam', guard: 'overhead', trajectory: 'air', startup: 9, active: 7, recovery: 14, reach: 103, damage: 15 },
      antiAir: { name: 'Tidebreaker', guard: 'mid', trajectory: 'antiAir', startup: 11, active: 5, recovery: 21, reach: 111, damage: 16 },
      ability: {
        name: 'Harbor Surge', guard: 'low', startup: 25, active: 5, recovery: 32, reach: 390, damage: 16,
        projectile: { speed: 9, width: 57, height: 28, altitude: 28 },
      },
    },
  },
  Sela: {
    width: 49, height: 110, speed: 4.6, dashSpeed: 12.8, strideLength: 44, jumpSpeed: 17.3, airSpeed: 7.75,
    color: '#8bb6a5', role: 'Boatwright · Mid-range footwork', quote: 'May daan pa sa ilog.',
    moves: {
      light: { name: 'Magaan', guard: 'mid', startup: 7, active: 2, recovery: 9, reach: 82, damage: 7, combo: 'forward', hitStun: 22 },
      low: { name: 'Low Knock', guard: 'low', startup: 11, active: 3, recovery: 15, reach: 98, damage: 9 },
      heavy: { name: 'Plank Break', guard: 'overhead', startup: 20, active: 3, recovery: 21, reach: 100, damage: 15 },
      forward: { name: 'Gangplank', guard: 'mid', startup: 14, active: 3, recovery: 21, reach: 91, damage: 14, travel: 49 },
      back: { name: 'Tide Step', guard: 'mid', startup: 16, active: 3, recovery: 19, reach: 112, damage: 12, travel: -39 },
      air: { name: 'Keel Drop', guard: 'overhead', trajectory: 'air', startup: 6, active: 7, recovery: 12, reach: 75, damage: 11 },
      antiAir: { name: 'Raise the Keel', guard: 'mid', trajectory: 'antiAir', startup: 8, active: 4, recovery: 17, reach: 78, damage: 12 },
      ability: { name: 'Alon', guard: 'low', startup: 18, active: 4, recovery: 26, reach: 114, damage: 17, travel: 68 },
    },
  },
  Simo: {
    width: 69, height: 123, speed: 3.4, dashSpeed: 10.2, strideLength: 51, jumpSpeed: 16.5, airSpeed: 7.15,
    color: '#dcb477', role: 'Dock porter · Grappler', quote: 'May kargang naghihintay sa amin.',
    moves: {
      light: { name: 'Palm Check', guard: 'mid', startup: 8, active: 3, recovery: 11, reach: 61, damage: 8, combo: 'heavy', hitStun: 23 },
      low: { name: 'Dock Kick', guard: 'low', startup: 13, active: 3, recovery: 19, reach: 72, damage: 10 },
      heavy: { name: 'Shoulder Check', guard: 'mid', startup: 17, active: 4, recovery: 24, reach: 78, damage: 18 },
      forward: { name: 'Load Bearer', guard: 'mid', startup: 20, active: 4, recovery: 23, reach: 67, damage: 17, travel: 34 },
      back: { name: 'Braced Palm', guard: 'mid', startup: 18, active: 3, recovery: 20, reach: 80, damage: 13, travel: -24 },
      air: { name: 'Dock Drop', guard: 'overhead', trajectory: 'air', startup: 8, active: 6, recovery: 14, reach: 65, damage: 13 },
      antiAir: { name: 'Rising Forearm', guard: 'mid', trajectory: 'antiAir', startup: 10, active: 4, recovery: 20, reach: 68, damage: 15 },
      ability: { name: 'Karga', guard: 'mid', startup: 13, active: 3, recovery: 31, reach: 26, damage: 22, throwDistance: 58 },
    },
  },
  Ines: {
    width: 51, height: 128, speed: 4.1, dashSpeed: 11.4, strideLength: 49, jumpSpeed: 17.0, airSpeed: 7.65,
    color: '#cba3c9', role: 'Procession drummer · Delayed strikes', quote: 'Hindi pa tapos ang tugtog.',
    moves: {
      light: { name: 'First Beat', guard: 'mid', startup: 7, active: 3, recovery: 10, reach: 87, damage: 7, combo: 'forward', hitStun: 23 },
      low: { name: 'Offbeat', guard: 'low', startup: 14, active: 4, recovery: 19, reach: 93, damage: 10 },
      heavy: { name: 'Downbeat', guard: 'overhead', startup: 21, active: 4, recovery: 22, reach: 111, damage: 15 },
      forward: { name: 'Procession Step', guard: 'mid', startup: 16, active: 3, recovery: 19, reach: 106, damage: 15, travel: 27 },
      back: { name: 'Rest Beat', guard: 'mid', startup: 16, active: 3, recovery: 21, reach: 110, damage: 12, travel: -30 },
      air: { name: 'Falling Beat', guard: 'overhead', trajectory: 'air', startup: 8, active: 7, recovery: 13, reach: 88, damage: 12 },
      antiAir: { name: 'Upbeat', guard: 'mid', trajectory: 'antiAir', startup: 10, active: 4, recovery: 19, reach: 83, damage: 14 },
      ability: { name: 'Huling Kumpas', guard: 'overhead', startup: 30, active: 5, recovery: 25, reach: 144, damage: 20, travel: 18 },
    },
  },
}
