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
}

export type FighterName = 'Lira' | 'Dangal'

export const fighters: Record<FighterName, {
  width: number
  height: number
  speed: number
  dashSpeed: number
  strideLength: number
  jumpSpeed: number
  airSpeed: number
  color: string
  moves: Record<MoveId, Move>
}> = {
  Lira: {
    width: 50, height: 116, speed: 4.8, dashSpeed: 13.4, strideLength: 47, jumpSpeed: 17.4, airSpeed: 7.8, color: '#5c94ac',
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
}
