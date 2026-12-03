export type MoveId = 'light' | 'low' | 'heavy' | 'forward' | 'back'
export type GuardType = 'mid' | 'low' | 'overhead'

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
}

export type FighterName = 'Lira' | 'Dangal'

export const fighters: Record<FighterName, {
  width: number
  height: number
  speed: number
  color: string
  moves: Record<MoveId, Move>
}> = {
  Lira: {
    width: 50, height: 116, speed: 4.8, color: '#5c94ac',
    moves: {
      light: { name: 'Quick Tap', guard: 'mid', startup: 6, active: 2, recovery: 9, reach: 86, damage: 7, combo: 'heavy', hitStun: 20 },
      low: { name: 'Low Sweep', guard: 'low', startup: 11, active: 3, recovery: 15, reach: 91, damage: 9 },
      heavy: { name: 'Crosscut', guard: 'mid', startup: 13, active: 3, recovery: 18, reach: 92, damage: 14 },
      forward: { name: 'Courier’s Rush', guard: 'mid', startup: 16, active: 3, recovery: 22, reach: 98, damage: 16, travel: 70 },
      back: { name: 'Slipstrike', guard: 'mid', startup: 17, active: 3, recovery: 19, reach: 113, damage: 12, travel: -34 },
    },
  },
  Dangal: {
    width: 65, height: 130, speed: 3.7, color: '#cb7858',
    moves: {
      light: { name: 'Staff Check', guard: 'mid', startup: 8, active: 3, recovery: 11, reach: 127, damage: 7, combo: 'forward', hitStun: 24 },
      low: { name: 'Dock Sweep', guard: 'low', startup: 15, active: 3, recovery: 20, reach: 136, damage: 11 },
      heavy: { name: 'Harbor Drop', guard: 'overhead', startup: 22, active: 3, recovery: 24, reach: 115, damage: 18 },
      forward: { name: 'Gatekeeper', guard: 'mid', startup: 17, active: 4, recovery: 25, reach: 153, damage: 17, travel: 26 },
      back: { name: 'Return Swing', guard: 'mid', startup: 19, active: 3, recovery: 22, reach: 157, damage: 15, travel: -37 },
    },
  },
}
