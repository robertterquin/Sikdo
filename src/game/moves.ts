import { catchMid, rushTiming, sipaShots } from '../expansion/skills'
import { kits } from '../expansion/combatants'
import { newcomers } from '../expansion/catalog'

export type MoveId = 'light' | 'low' | 'heavy' | 'forward' | 'back' | 'air' | 'antiAir' | 'ability' | 'special'
export type GuardType = 'mid' | 'low' | 'overhead'
export type SkillVfx = 'wind' | 'wave' | 'water' | 'timber' | 'forge' | 'net' | 'loom' | 'lantern' | 'drum' | 'iron' | 'terrace' | 'salt' | 'rope' | 'bell' | 'incense' | 'bahi'
export type SignaturePose = import('../expansion/catalog').NewFighter | 'terrace-dive' | 'terrace-backflip' | 'lantern-hook' | 'net-cast'
  | 'courier-cast' | 'harbor-stamp' | 'boat-vault' | 'porter-rush' | 'drum-resonance' | 'forge-slam' | 'shuttle-rush'
  | 'salt-snare' | 'rope-lash' | 'bell-toll' | 'incense-dash' | 'sinawali-slash'

export type ProjectileProfile = {
  /** Reflections change the skill owner and effects, but keep the same object. */
  art: 'baton' | 'tremor' | 'net' | 'salt' | 'lid' | 'sipa'
  speed: number; width: number; height: number; altitude: number
  dropPerUnit?: number
  second?: { kind: 'return' | 'repeat'; delay: number; damage: number }
}

export type Move = {
  technique?: NonNullable<ReturnType<typeof import('../expansion/skills').skillIntent>>
  /** Zero-based beat in a confirmed Sukdulan sequence. */
  sukdulan?: number
  name: string
  guard: GuardType
  startup: number
  active: number
  recovery: number
  reach: number
  damage: number
  travel?: number
  combo?: 'heavy' | 'forward'
  /** A hit-confirmed branch can use its own drawing and frame data. */
  finisher?: Move
  branches?: Record<'light' | 'heavy', Move>
  towardSkill?: Move
  awaySkill?: Move
  decoy?: boolean
  trap?: boolean
  aftershock?: Move
  rising?: boolean
  /** One re-tap during startup. Early attempts consume the opportunity. */
  beat?: { open: number; close: number; bonus: number; radius: number }
  hitStun?: number
  trajectory?: 'air' | 'antiAir'
  projectile?: ProjectileProfile
  throwDistance?: number
  /** Absorbs 1 incoming non-throw hit during windup/active frames (reduced chip, no stun). */
  armor?: boolean
  /** Shatters a blocking opponent's guard for chip damage + heavy stagger. */
  guardBreak?: boolean
  /** Pulls a hit opponent inward by this many pixels (e.g. Kiko's weighted river net). */
  pullDistance?: number
  /** Pushes a hit or blocked opponent back to reclaim space. */
  pushback?: number
  /** Active counter-stance window (ticks from frame 1): deflects incoming strikes, grants Echo, fires riposte. */
  counterStance?: { window: number; damage: number; reach: number; sidestep?: number }
  /** Extra damage & hitstun when punishing a rival during attack windup or recovery. */
  counterBonus?: number
  /** Acrobatic leap arc during startup/active frames that hops over lows & ground projectiles. */
  vault?: { lift: number }
  /** Startup ticks when triggered as an aerial dive. */
  airStartup?: number
  /** Expanding radial shockwave centered on the fighter during active frames. */
  shockwave?: { radius: number }
  /** Grants an Alingawngaw Echo charge on clean hit. */
  echoGrant?: boolean
  /** Character-specific komiks visual effect style. */
  skillVfx?: SkillVfx
  signaturePose?: SignaturePose
  /** Short human-readable trait note for the move list. */
  summary?: string
}

export const roster = ['Lira', 'Dangal', 'Sela', 'Simo', 'Ines', 'Belen', 'Kiko', 'Mina', 'Aris', 'Tala', 'Tomas', 'Dalisay', 'Nardo', 'Pilar', 'Ramon', ...newcomers] as const
export type FighterName = typeof roster[number]

export function defaultRival(fighter: FighterName): FighterName {
  if (fighter === 'Pio') return 'Maya'
  if (fighter === 'Maya') return 'Badong'
  if (fighter === 'Badong') return 'Nena'
  if (fighter === 'Nena') return 'Isko'
  if (fighter === 'Isko') return 'Pio'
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
  ...kits,
  Lira: {
    width: 50, height: 116, speed: 4.8, dashSpeed: 13.4, strideLength: 47, jumpSpeed: 17.4, airSpeed: 7.8, color: '#5c94ac',
    role: 'Courier · Close range', quote: 'May liham akong kailangang maihatid.',
    moves: {
      light: { name: 'Quick Tap', guard: 'mid', startup: 6, active: 2, recovery: 13, reach: 86, damage: 7, combo: 'heavy', hitStun: 16 },
      low: { name: 'Low Sweep', guard: 'low', startup: 11, active: 3, recovery: 15, reach: 91, damage: 9 },
      heavy: { name: 'Crosscut', guard: 'mid', startup: 13, active: 3, recovery: 19, reach: 92, damage: 13 },
      forward: { name: 'Courier’s Rush', guard: 'mid', startup: 16, active: 3, recovery: 22, reach: 98, damage: 14, travel: 62 },
      back: { name: 'Slipstrike', guard: 'mid', startup: 17, active: 3, recovery: 19, reach: 113, damage: 12, travel: -34 },
      air: { name: 'Crosswind', guard: 'overhead', trajectory: 'air', startup: 5, active: 7, recovery: 10, reach: 66, damage: 10 },
      antiAir: { name: 'Rising Tap', guard: 'mid', trajectory: 'antiAir', startup: 7, active: 4, recovery: 16, reach: 65, damage: 12 },
      ability: {
        name: 'Liham ng Hangin', guard: 'mid', startup: 16, active: 4, recovery: 28, reach: 380, damage: 9,
        projectile: { art: 'baton', speed: 13, width: 44, height: 22, altitude: 85, second: { kind: 'return', delay: 12, damage: 5 } },
        skillVfx: 'wind', signaturePose: 'courier-cast', summary: 'Baton returns for 5 damage · block both passes or parry to stop it',
      },
      special: {
        name: 'Huni ng Hangin', guard: 'mid', startup: 14, active: 4, recovery: 26, reach: 106, damage: 10, hitStun: 27,
        travel: 82, vault: { lift: 52 }, echoGrant: true,
        skillVfx: 'wind', summary: 'Low-evading wind dash · grants Echo on hit',
      },
    },
  },
  Dangal: {
    width: 65, height: 130, speed: 3.7, dashSpeed: 10.7, strideLength: 51, jumpSpeed: 16.4, airSpeed: 7.3, color: '#cb7858',
    role: 'Harbor guard · Long reach', quote: 'Sarado na ang pantalan.',
    moves: {
      light: { name: 'Staff Check', guard: 'mid', startup: 8, active: 3, recovery: 15, reach: 127, damage: 7, combo: 'forward', hitStun: 20 },
      low: { name: 'Dock Sweep', guard: 'low', startup: 13, active: 3, recovery: 18, reach: 136, damage: 11 },
      heavy: { name: 'Harbor Drop', guard: 'overhead', startup: 18, active: 3, recovery: 21, reach: 115, damage: 18 },
      forward: { name: 'Gatekeeper', guard: 'mid', startup: 14, active: 4, recovery: 22, reach: 153, damage: 17, travel: 26 },
      back: { name: 'Return Swing', guard: 'mid', startup: 16, active: 3, recovery: 20, reach: 157, damage: 15, travel: -37 },
      air: { name: 'Falling Beam', guard: 'overhead', trajectory: 'air', startup: 9, active: 7, recovery: 14, reach: 103, damage: 15 },
      antiAir: { name: 'Tidebreaker', guard: 'mid', trajectory: 'antiAir', startup: 11, active: 5, recovery: 21, reach: 111, damage: 16 },
      ability: {
        name: 'Yanig ng Pantalan', guard: 'low', startup: 22, active: 5, recovery: 28, reach: 390, damage: 10, hitStun: 11,
        projectile: { art: 'tremor', speed: 9, width: 57, height: 28, altitude: 28, second: { kind: 'repeat', delay: 16, damage: 5 } },
        skillVfx: 'wave', summary: 'Two low tremors · crouch guard both or jump the pair',
      },
      special: {
        name: 'Tindig ng Bantay', guard: 'low', startup: 16, active: 5, recovery: 26, reach: 132, damage: 14,
        armor: true, shockwave: { radius: 132 }, pushback: 110,
        skillVfx: 'wave', signaturePose: 'harbor-stamp', summary: 'Armored staff-butt seismic ring · heavy pushback',
      },
    },
  },
  Sela: {
    width: 49, height: 110, speed: 4.6, dashSpeed: 12.8, strideLength: 44, jumpSpeed: 17.3, airSpeed: 7.75,
    color: '#8bb6a5', role: 'Boatwright · Mid-range footwork', quote: 'May daan pa sa ilog.',
    moves: {
      light: { name: 'Magaan', guard: 'mid', startup: 7, active: 2, recovery: 13, reach: 92, damage: 7, combo: 'forward', hitStun: 17 },
      low: { name: 'Low Knock', guard: 'low', startup: 11, active: 3, recovery: 15, reach: 98, damage: 9 },
      heavy: { name: 'Plank Break', guard: 'overhead', startup: 20, active: 3, recovery: 19, reach: 100, damage: 15 },
      forward: { name: 'Gangplank', guard: 'mid', startup: 13, active: 3, recovery: 19, reach: 102, damage: 14, travel: 49 },
      back: { name: 'Tide Step', guard: 'mid', startup: 16, active: 3, recovery: 19, reach: 112, damage: 12, travel: -39 },
      air: { name: 'Keel Drop', guard: 'overhead', trajectory: 'air', startup: 6, active: 7, recovery: 12, reach: 75, damage: 11 },
      antiAir: { name: 'Raise the Keel', guard: 'mid', trajectory: 'antiAir', startup: 8, active: 4, recovery: 17, reach: 78, damage: 12 },
      ability: {
        name: 'Agos ng Ilog', guard: 'low', startup: 14, active: 4, recovery: 22, reach: 114, damage: 13,
        travel: 68, counterBonus: 4, combo: 'heavy', hitStun: 16,
        finisher: {
          name: 'Angat ng Agos', guard: 'mid', startup: 8, active: 4, recovery: 22, reach: 114,
          damage: 8, travel: 18, rising: true, pushback: 56, skillVfx: 'timber',
        },
        skillVfx: 'timber', summary: 'Slide low · press Heavy on hit for a rising mallet (+8)',
      },
      special: {
        name: 'Laktaw-Bangka', guard: 'overhead', startup: 15, active: 4, recovery: 21, reach: 108, damage: 15, hitStun: 26,
        travel: 92, vault: { lift: 68 },
        skillVfx: 'timber', signaturePose: 'boat-vault', summary: 'Vaulting mallet drop · hops lows & projectiles',
      },
    },
  },
  Simo: {
    width: 69, height: 123, speed: 3.6, dashSpeed: 10.8, strideLength: 51, jumpSpeed: 16.5, airSpeed: 7.15,
    color: '#dcb477', role: 'Dock porter · Grappler', quote: 'May kargang naghihintay sa amin.',
    moves: {
      light: { name: 'Palm Check', guard: 'mid', startup: 8, active: 3, recovery: 15, reach: 70, damage: 8, combo: 'heavy', hitStun: 20 },
      low: { name: 'Dock Kick', guard: 'low', startup: 13, active: 3, recovery: 19, reach: 72, damage: 10 },
      heavy: { name: 'Shoulder Check', guard: 'mid', startup: 17, active: 4, recovery: 24, reach: 78, damage: 18, hitStun: 26 },
      forward: { name: 'Load Bearer', guard: 'mid', startup: 20, active: 4, recovery: 23, reach: 67, damage: 17, travel: 34, hitStun: 25 },
      back: { name: 'Braced Palm', guard: 'mid', startup: 18, active: 3, recovery: 20, reach: 80, damage: 13, travel: -24 },
      air: { name: 'Dock Drop', guard: 'overhead', trajectory: 'air', startup: 8, active: 6, recovery: 14, reach: 65, damage: 13 },
      antiAir: { name: 'Rising Forearm', guard: 'mid', trajectory: 'antiAir', startup: 10, active: 4, recovery: 20, reach: 68, damage: 15 },
      ability: {
        name: 'Buhat ng Higante', guard: 'mid', startup: 14, active: 3, recovery: 31, reach: 26, damage: 18,
        throwDistance: 58,
        skillVfx: 'iron', summary: 'Close throw · hold Back with Skill to toss behind you if space allows',
      },
      special: {
        name: 'Balikat ng Pantalan', guard: 'mid', startup: 19, active: 5, recovery: 29, reach: 92, damage: 16,
        travel: 104, armor: true, pushback: 118,
        skillVfx: 'iron', signaturePose: 'porter-rush', summary: 'Armored bull-rush shoulder charge',
      },
    },
  },
  Ines: {
    width: 51, height: 128, speed: 4.1, dashSpeed: 11.4, strideLength: 49, jumpSpeed: 17.0, airSpeed: 7.65,
    color: '#cba3c9', role: 'Procession drummer · Delayed strikes', quote: 'Hindi pa tapos ang tugtog.',
    moves: {
      light: { name: 'First Beat', guard: 'mid', startup: 7, active: 3, recovery: 15, reach: 96, damage: 7, combo: 'forward', hitStun: 19 },
      low: { name: 'Offbeat', guard: 'low', startup: 14, active: 4, recovery: 19, reach: 93, damage: 10 },
      heavy: { name: 'Downbeat', guard: 'overhead', startup: 21, active: 4, recovery: 22, reach: 111, damage: 15 },
      forward: { name: 'Procession Step', guard: 'mid', startup: 14, active: 3, recovery: 19, reach: 114, damage: 15, travel: 27 },
      back: { name: 'Rest Beat', guard: 'mid', startup: 16, active: 3, recovery: 21, reach: 110, damage: 12, travel: -30 },
      air: { name: 'Falling Beat', guard: 'overhead', trajectory: 'air', startup: 8, active: 7, recovery: 13, reach: 88, damage: 12 },
      antiAir: { name: 'Upbeat', guard: 'mid', trajectory: 'antiAir', startup: 10, active: 4, recovery: 19, reach: 83, damage: 14 },
      ability: {
        name: 'Tibok ng Bayan', guard: 'overhead', startup: 26, active: 5, recovery: 21, reach: 144, damage: 18,
        travel: 18, shockwave: { radius: 144 },
        beat: { open: 12, close: 23, bonus: 3, radius: 168 },
        skillVfx: 'drum', signaturePose: 'drum-resonance', summary: 'Tap Skill again on the gold ring for a wider beat (+3)',
      },
      special: {
        name: 'Tugtog ng Alingawngaw', guard: 'mid', startup: 12, active: 5, recovery: 22, reach: 156, damage: 12,
        shockwave: { radius: 156 }, pushback: 92, echoGrant: true,
        skillVfx: 'drum', summary: 'Wide sonic drum ring · grants Echo on hit',
      },
    },
  },
  Belen: {
    width: 61, height: 124, speed: 3.6, dashSpeed: 10.6, strideLength: 50, jumpSpeed: 16.5, airSpeed: 7.25,
    color: '#c97848', role: 'Blacksmith · Heavy counter-hitter', quote: 'Mainit pa ang bakal sa palihan.',
    moves: {
      light: { name: 'Tongs Check', guard: 'mid', startup: 8, active: 3, recovery: 15, reach: 94, damage: 7, combo: 'heavy', hitStun: 20 },
      low: { name: 'Anvil Sweep', guard: 'low', startup: 13, active: 3, recovery: 18, reach: 98, damage: 10 },
      heavy: { name: 'Hammer Blow', guard: 'mid', startup: 16, active: 3, recovery: 20, reach: 102, damage: 17 },
      forward: { name: 'Forge Drive', guard: 'mid', startup: 17, active: 4, recovery: 22, reach: 106, damage: 18, travel: 44 },
      back: { name: 'Quench Step', guard: 'mid', startup: 18, active: 3, recovery: 21, reach: 114, damage: 14, travel: -34 },
      air: { name: 'Drop Hammer', guard: 'overhead', trajectory: 'air', startup: 8, active: 7, recovery: 13, reach: 82, damage: 14 },
      antiAir: { name: 'Rising Tongs', guard: 'mid', trajectory: 'antiAir', startup: 9, active: 5, recovery: 19, reach: 84, damage: 15 },
      ability: {
        name: 'Pukpok sa Palihan', guard: 'overhead', startup: 19, active: 4, recovery: 24, reach: 112, damage: 19, hitStun: 29,
        travel: 30, guardBreak: true,
        skillVfx: 'forge', signaturePose: 'forge-slam', summary: 'Init ng Pandayan · bank two Heavy hits for +3 each on the next guard break',
      },
      special: {
        name: 'Bagang Bakal', guard: 'mid', startup: 14, active: 4, recovery: 22, reach: 106, damage: 16, hitStun: 27,
        travel: 36, armor: true, counterBonus: 6,
        skillVfx: 'forge', summary: 'Armored forge blow · powers through 1 hit',
      },
    },
  },
  Kiko: {
    width: 54, height: 122, speed: 4.3, dashSpeed: 12.2, strideLength: 49, jumpSpeed: 17.1, airSpeed: 7.6,
    color: '#5ea3b6', role: 'Ferryman · Paddle & net zoner', quote: 'Hindi ka makakatawid nang walang pahintulot.',
    moves: {
      light: { name: 'Oar Tap', guard: 'mid', startup: 7, active: 3, recovery: 15, reach: 110, damage: 7, combo: 'forward', hitStun: 19 },
      low: { name: 'River Skim', guard: 'low', startup: 12, active: 3, recovery: 17, reach: 126, damage: 10 },
      heavy: { name: 'Broadside Oar', guard: 'mid', startup: 15, active: 3, recovery: 19, reach: 132, damage: 15 },
      forward: { name: 'Current Push', guard: 'mid', startup: 14, active: 4, recovery: 20, reach: 138, damage: 15, travel: 36 },
      back: { name: 'Backwater', guard: 'mid', startup: 17, active: 3, recovery: 20, reach: 140, damage: 13, travel: -38 },
      air: { name: 'Splash Arc', guard: 'overhead', trajectory: 'air', startup: 7, active: 7, recovery: 12, reach: 92, damage: 12 },
      antiAir: { name: 'High Oar', guard: 'mid', trajectory: 'antiAir', startup: 9, active: 5, recovery: 18, reach: 98, damage: 14 },
      ability: {
        name: 'Hila ng Lambat', guard: 'mid', startup: 16, active: 4, recovery: 25, reach: 385, damage: 13,
        projectile: { art: 'net', speed: 12, width: 52, height: 26, altitude: 64 }, pullDistance: 125, hitStun: 20,
        skillVfx: 'net', signaturePose: 'net-cast', summary: 'Bitag ng Ilog · tap Skill again on catch to tighten the net',
      },
      special: {
        name: 'Hampas-Sagwan', guard: 'mid', startup: 14, active: 4, recovery: 22, reach: 148, damage: 14,
        pushback: 126,
        skillVfx: 'water', summary: 'Wide paddle sweep · blasts rivals back',
      },
    },
  },
  Mina: {
    width: 47, height: 113, speed: 5.0, dashSpeed: 13.8, strideLength: 44, jumpSpeed: 17.5, airSpeed: 7.9,
    color: '#93a96e', role: 'Weaver · Fast shuttles & parries', quote: 'Bawat galaw mo, hinabi ko na.',
    moves: {
      light: { name: 'Shuttle Jab', guard: 'mid', startup: 5, active: 2, recovery: 14, reach: 78, damage: 5, combo: 'heavy', hitStun: 15 },
      low: { name: 'Thread Trip', guard: 'low', startup: 11, active: 3, recovery: 15, reach: 86, damage: 8 },
      heavy: { name: 'Cross Weave', guard: 'mid', startup: 13, active: 3, recovery: 18, reach: 88, damage: 13 },
      forward: { name: 'Loom Lunge', guard: 'mid', startup: 14, active: 3, recovery: 20, reach: 96, damage: 15, travel: 60 },
      back: { name: 'Unwind', guard: 'mid', startup: 14, active: 3, recovery: 17, reach: 104, damage: 11, travel: -42 },
      air: { name: 'Needle Drop', guard: 'overhead', trajectory: 'air', startup: 5, active: 7, recovery: 10, reach: 66, damage: 10 },
      antiAir: { name: 'Spindle Rise', guard: 'mid', trajectory: 'antiAir', startup: 6, active: 4, recovery: 15, reach: 68, damage: 13 },
      ability: {
        name: 'Balik-Sikdo', guard: 'mid', startup: 16, active: 4, recovery: 28, reach: 96, damage: 10,
        travel: 16, counterStance: { window: 8, damage: 15, reach: 120 },
        towardSkill: {
          name: 'Habi ng Tadhana', guard: 'low', startup: 15, active: 3, recovery: 21, reach: 130,
          damage: 7, hitStun: 16, trap: true, skillVfx: 'loom', signaturePose: 'shuttle-rush',
        },
        skillVfx: 'loom', summary: 'Counter stance · Forward + Skill lays a trip thread',
      },
      special: {
        name: 'Habi ng Sinulid', guard: 'mid', startup: 12, active: 4, recovery: 24, reach: 96, damage: 9,
        travel: 68, hitStun: 20, combo: 'heavy',
        skillVfx: 'loom', signaturePose: 'shuttle-rush', summary: 'Rapid twin-shuttle rush · chains into heavy',
      },
    },
  },
  Aris: {
    width: 53, height: 125, speed: 4.2, dashSpeed: 12.6, strideLength: 48, jumpSpeed: 17.0, airSpeed: 7.55,
    color: '#b97580', role: 'Watchman · Whiff-punish & reach', quote: 'Gising ang bayan hanggang madaling-araw.',
    moves: {
      light: { name: 'Batuta Tap', guard: 'mid', startup: 7, active: 2, recovery: 14, reach: 102, damage: 7, combo: 'forward', hitStun: 18 },
      low: { name: 'Curb Sweep', guard: 'low', startup: 12, active: 3, recovery: 16, reach: 104, damage: 9 },
      heavy: { name: 'Lantern Hook', guard: 'mid', startup: 14, active: 3, recovery: 19, reach: 112, damage: 15 },
      forward: { name: 'Curfew Thrust', guard: 'mid', startup: 14, active: 3, recovery: 21, reach: 122, damage: 16, travel: 52 },
      back: { name: 'Watchman’s Check', guard: 'mid', startup: 16, active: 3, recovery: 19, reach: 118, damage: 13, travel: -34 },
      air: { name: 'Bell Strike', guard: 'overhead', trajectory: 'air', startup: 6, active: 7, recovery: 11, reach: 78, damage: 11 },
      antiAir: { name: 'Hook Catch', guard: 'mid', trajectory: 'antiAir', startup: 7, active: 5, recovery: 17, reach: 86, damage: 14 },
      ability: {
        name: 'Ronda', guard: 'mid', startup: 14, active: 4, recovery: 28, reach: 138, damage: 16, hitStun: 32,
        travel: 78, counterBonus: 6, counterStance: { window: 4, damage: 18, reach: 138, sidestep: 9 },
        skillVfx: 'lantern', summary: 'Mata ng Gabi · catch melee in the first 4 frames for an 18-damage riposte, otherwise lunge',
      },
      special: {
        name: 'Ilaw ng Sereno', guard: 'mid', trajectory: 'antiAir', startup: 11, active: 5, recovery: 23, reach: 108, damage: 13,
        guardBreak: true, hitStun: 22,
        skillVfx: 'lantern', signaturePose: 'lantern-hook', summary: 'Blinding lantern hook · anti-air & guard break',
      },
    },
  },
  Tala: {
    width: 48, height: 115, speed: 4.9, dashSpeed: 13.6, strideLength: 46, jumpSpeed: 18.6, airSpeed: 8.6,
    color: '#d4b16a', role: 'Terrace runner · Aerial & speed', quote: 'Mas mabilis ang hangin sa kabundukan.',
    moves: {
      light: { name: 'Reed Flick', guard: 'mid', startup: 6, active: 2, recovery: 15, reach: 92, damage: 6, combo: 'heavy', hitStun: 18 },
      low: { name: 'Terrace Slide', guard: 'low', startup: 11, active: 3, recovery: 15, reach: 104, damage: 9, travel: 34 },
      heavy: { name: 'Sickle Arc', guard: 'overhead', startup: 16, active: 3, recovery: 20, reach: 108, damage: 14 },
      forward: { name: 'Ridge Vault', guard: 'mid', startup: 15, active: 3, recovery: 21, reach: 110, damage: 15, travel: 76 },
      back: { name: 'Slope Retreat', guard: 'mid', startup: 15, active: 3, recovery: 18, reach: 114, damage: 12, travel: -48 },
      air: { name: 'Wind Dive', guard: 'overhead', trajectory: 'air', startup: 5, active: 8, recovery: 10, reach: 88, damage: 12 },
      antiAir: { name: 'High Harvest', guard: 'mid', trajectory: 'antiAir', startup: 7, active: 4, recovery: 16, reach: 82, damage: 13 },
      ability: {
        name: 'Laktaw-Hagdan', guard: 'overhead', startup: 16, active: 4, recovery: 25, reach: 128, damage: 14, hitStun: 29,
        travel: 84, vault: { lift: 76 }, airStartup: 8, counterBonus: 4,
        skillVfx: 'terrace', signaturePose: 'terrace-dive', summary: 'Lundag ng Agila · jump again to redirect once in midair, then use Skill to dive',
      },
      special: {
        name: 'Talon sa Palayan', guard: 'mid', startup: 10, active: 4, recovery: 20, reach: 112, damage: 12,
        travel: -86, vault: { lift: 64 }, pushback: 72,
        skillVfx: 'terrace', signaturePose: 'terrace-backflip', summary: 'Evasive backflip pole kick · creates space',
      },
    },
  },
  Tomas: {
    width: 58, height: 124, speed: 4.1, dashSpeed: 11.4, strideLength: 49, jumpSpeed: 16.6, airSpeed: 7.4, color: '#d5b983',
    role: 'Salt harvester · Space control', quote: 'Bawat butil ng asin, pinaghirapan sa araw.',
    moves: {
      light: { name: 'Rake Jab', guard: 'mid', startup: 7, active: 3, recovery: 14, reach: 106, damage: 7, combo: 'heavy', hitStun: 18 },
      low: { name: 'Salt Scrape', guard: 'low', startup: 11, active: 3, recovery: 16, reach: 118, damage: 10 },
      heavy: { name: 'Rake Sweep', guard: 'mid', startup: 14, active: 3, recovery: 20, reach: 126, damage: 15 },
      forward: { name: 'Dike Lunge', guard: 'mid', startup: 15, active: 4, recovery: 21, reach: 122, damage: 14, travel: 42 },
      back: { name: 'Tide Step', guard: 'mid', startup: 16, active: 3, recovery: 19, reach: 116, damage: 12, travel: -34 },
      air: { name: 'Sun Rake', guard: 'overhead', trajectory: 'air', startup: 6, active: 7, recovery: 11, reach: 86, damage: 12 },
      antiAir: { name: 'High Tines', guard: 'mid', trajectory: 'antiAir', startup: 8, active: 5, recovery: 17, reach: 94, damage: 14 },
      ability: {
        name: 'Hila ng Asinan', guard: 'low', startup: 15, active: 4, recovery: 26, reach: 360, damage: 11,
        projectile: { art: 'salt', speed: 10.5, width: 58, height: 24, altitude: 22 }, pullDistance: 44,
        skillVfx: 'salt', signaturePose: 'salt-snare', summary: 'Bakas ng Asin · the wave leaves salt for 2s that slows enemy steps and dashes. Jump to escape.',
      },
      special: {
        name: 'Kalaykay-Salo', guard: 'low', startup: 14, active: 4, recovery: 24, reach: 134, damage: 13, hitStun: 26,
        pushback: 72, echoGrant: true,
        skillVfx: 'salt', signaturePose: 'salt-snare', summary: 'Wide bamboo-rake ground sweep · grants Echo & space',
      },
    },
  },
  Dalisay: {
    width: 52, height: 118, speed: 4.5, dashSpeed: 12.2, strideLength: 50, jumpSpeed: 17.4, airSpeed: 8.2, color: '#b85046',
    role: 'Bridge tether · Whip control', quote: 'Hawak ko ang lubid—hindi ka makakalayo sa bangin.',
    moves: {
      light: { name: 'Rope Snap', guard: 'mid', startup: 6, active: 3, recovery: 13, reach: 96, damage: 6, combo: 'forward', hitStun: 16 },
      low: { name: 'Ankle Coil', guard: 'low', startup: 10, active: 3, recovery: 15, reach: 112, damage: 9 },
      heavy: { name: 'Pendulum Lash', guard: 'mid', startup: 13, active: 3, recovery: 19, reach: 122, damage: 14 },
      forward: { name: 'Bridge Whip', guard: 'mid', startup: 13, active: 4, recovery: 20, reach: 120, damage: 13, travel: 36 },
      back: { name: 'Slip Knot', guard: 'mid', startup: 15, active: 3, recovery: 18, reach: 112, damage: 11, travel: -36 },
      air: { name: 'Gorge Swing', guard: 'overhead', trajectory: 'air', startup: 6, active: 7, recovery: 11, reach: 88, damage: 12 },
      antiAir: { name: 'High Lasso', guard: 'mid', trajectory: 'antiAir', startup: 8, active: 5, recovery: 17, reach: 98, damage: 14 },
      ability: {
        name: 'Hila ng Bangin', guard: 'mid', startup: 14, active: 4, recovery: 25, reach: 142, damage: 12, hitStun: 30,
        pullDistance: 62,
        skillVfx: 'rope', signaturePose: 'rope-lash', summary: 'Kapit ng Bangin · reel them in, or hold Toward to pull yourself in',
      },
      special: {
        name: 'Ligtas-Lubid', guard: 'mid', startup: 13, active: 4, recovery: 23, reach: 118, damage: 12,
        travel: 54, vault: { lift: 54 }, echoGrant: true,
        skillVfx: 'rope', signaturePose: 'rope-lash', summary: 'Vaulting canyon tether swing · hops lows & grants Echo',
      },
    },
  },
  Nardo: {
    width: 60, height: 126, speed: 3.9, dashSpeed: 10.9, strideLength: 50, jumpSpeed: 16.2, airSpeed: 7.0, color: '#c8a35a',
    role: 'Beacon keeper · Shockwave zoner', quote: 'Bago dumating ang bagyo, ako ang unang maririnig mo.',
    moves: {
      light: { name: 'Bell Tap', guard: 'mid', startup: 7, active: 3, recovery: 14, reach: 104, damage: 7, combo: 'heavy', hitStun: 18 },
      low: { name: 'Reef Sweep', guard: 'low', startup: 12, active: 3, recovery: 16, reach: 116, damage: 10 },
      heavy: { name: 'Clapper Thrust', guard: 'mid', startup: 14, active: 3, recovery: 21, reach: 126, damage: 16 },
      forward: { name: 'Tide Drive', guard: 'mid', startup: 15, active: 4, recovery: 21, reach: 122, damage: 14, travel: 40 },
      back: { name: 'Watch Step', guard: 'mid', startup: 16, active: 3, recovery: 20, reach: 116, damage: 13, travel: -32 },
      air: { name: 'Gale Drop', guard: 'overhead', trajectory: 'air', startup: 7, active: 7, recovery: 11, reach: 86, damage: 13 },
      antiAir: { name: 'Tower Toll', guard: 'mid', trajectory: 'antiAir', startup: 8, active: 5, recovery: 18, reach: 98, damage: 15 },
      ability: {
        name: 'Batingaw ng Bagyo', guard: 'mid', startup: 15, active: 5, recovery: 26, reach: 144, damage: 13, hitStun: 18,
        shockwave: { radius: 136 }, pushback: 88,
        aftershock: {
          name: 'Huling Batingaw', guard: 'low', startup: 24, active: 3, recovery: 8,
          damage: 5, reach: 216, hitStun: 9, echoGrant: true, shockwave: { radius: 216 }, skillVfx: 'bell',
        },
        skillVfx: 'bell', signaturePose: 'bell-toll', summary: 'The delayed low ring deals 5 and grants Echo on hit. Jump or crouch guard.',
      },
      special: {
        name: 'Tindig ng Parola', guard: 'mid', startup: 16, active: 4, recovery: 25, reach: 122, damage: 17, hitStun: 30,
        armor: true, guardBreak: true,
        skillVfx: 'bell', signaturePose: 'bell-toll', summary: 'Sea-braced armored bell slam · shatters guard',
      },
    },
  },
  Pilar: {
    width: 50, height: 116, speed: 4.7, dashSpeed: 13.0, strideLength: 48, jumpSpeed: 17.5, airSpeed: 8.2, color: '#7ea882',
    role: 'Herbalist · Cross-up trickster', quote: 'Usok ng kamangyan muna—bago mo maramdaman ang bayo.',
    moves: {
      light: { name: 'Pestle Tap', guard: 'mid', startup: 6, active: 2, recovery: 13, reach: 88, damage: 6, combo: 'heavy', hitStun: 16 },
      low: { name: 'Root Trip', guard: 'low', startup: 10, active: 3, recovery: 15, reach: 98, damage: 9 },
      heavy: { name: 'Mortar Crack', guard: 'mid', startup: 13, active: 3, recovery: 20, reach: 106, damage: 13 },
      forward: { name: 'Kamangyan Step', guard: 'mid', startup: 15, active: 4, recovery: 22, reach: 104, damage: 12, travel: 58 },
      back: { name: 'Herb Slip', guard: 'mid', startup: 15, active: 3, recovery: 19, reach: 98, damage: 11, travel: -40 },
      air: { name: 'Canopy Drop', guard: 'overhead', trajectory: 'air', startup: 5, active: 7, recovery: 10, reach: 78, damage: 11 },
      antiAir: { name: 'Bough Lift', guard: 'mid', trajectory: 'antiAir', startup: 7, active: 5, recovery: 16, reach: 86, damage: 13 },
      ability: {
        name: 'Usok ng Balete', guard: 'mid', startup: 14, active: 4, recovery: 26, reach: 112, damage: 10, hitStun: 30,
        travel: 80, vault: { lift: 52 }, echoGrant: true,
        decoy: true,
        awaySkill: {
          name: 'Anino ng Balete', guard: 'mid', startup: 14, active: 1, recovery: 12,
          reach: 0, damage: 0, travel: -94, vault: { lift: 52 }, decoy: true,
        },
        skillVfx: 'incense', signaturePose: 'incense-dash', summary: 'Smoke dash grants Echo on hit · Away + Skill feints backward behind a decoy',
      },
      special: {
        name: 'Bayo ng Tanso', guard: 'mid', startup: 14, active: 4, recovery: 25, reach: 110, damage: 12,
        counterBonus: 4, pushback: 62,
        skillVfx: 'incense', signaturePose: 'incense-dash', summary: 'Heavy brass pestle counter-crack · bonus counter damage',
      },
    },
  },
  Ramon: {
    width: 52, height: 118, speed: 4.8, dashSpeed: 13.2, strideLength: 49, jumpSpeed: 17.5, airSpeed: 8.1, color: '#d4a66a',
    role: 'Arnisador · Twin-stick rushdown', quote: 'Dalawang bahi, walang puwang—sabayan mo ang sinawali.',
    moves: {
      light: { name: 'Sinawali Tap', guard: 'mid', startup: 6, active: 2, recovery: 13, reach: 90, damage: 6, combo: 'heavy', hitStun: 16 },
      low: { name: 'Ankle Cut', guard: 'low', startup: 10, active: 3, recovery: 15, reach: 96, damage: 9 },
      heavy: { name: 'Cross Bahi', guard: 'mid', startup: 13, active: 3, recovery: 20, reach: 106, damage: 13 },
      forward: { name: 'Double Snap', guard: 'mid', startup: 14, active: 4, recovery: 21, reach: 108, damage: 13, travel: 54 },
      back: { name: 'Weave Step', guard: 'mid', startup: 15, active: 3, recovery: 19, reach: 102, damage: 11, travel: -38 },
      air: { name: 'Twin Dive', guard: 'overhead', trajectory: 'air', startup: 5, active: 7, recovery: 10, reach: 80, damage: 11 },
      antiAir: { name: 'High X-Cut', guard: 'mid', trajectory: 'antiAir', startup: 7, active: 5, recovery: 16, reach: 88, damage: 13 },
      ability: {
        name: 'Sinawali-Sigla', guard: 'overhead', startup: 15, active: 4, recovery: 25, reach: 114, damage: 12,
        travel: 48, echoGrant: true,
        branches: {
          light: {
            name: 'Sikad ng Bahi', guard: 'low', startup: 8, active: 3, recovery: 17,
            damage: 7, reach: 112, travel: 14, skillVfx: 'bahi',
          },
          heavy: {
            name: 'Bagsak ng Bahi', guard: 'overhead', startup: 12, active: 3, recovery: 23,
            damage: 9, reach: 111, travel: 16, pushback: 48, skillVfx: 'bahi',
          },
        },
        skillVfx: 'bahi', signaturePose: 'sinawali-slash', summary: 'Sayaw ng Sinawali · follow contact with Light for low or Heavy for overhead',
      },
      special: {
        name: 'Salubong-Bahi', guard: 'mid', startup: 14, active: 4, recovery: 24, reach: 108, damage: 11,
        counterStance: { window: 11, damage: 15, reach: 114 },
        skillVfx: 'bahi', summary: 'Crossed doble-baston parry stance · deflects & ripostes',
      },
    },
  },
}

export type CommandEntry = {
  id: MoveId
  name: string
  input: string
  category: 'Mid' | 'Low' | 'Overhead' | 'Anti-Air' | 'Throw' | 'Setup' | 'Reflect' | 'Counter'
  stats: string
  damage: number
  startup: number
  tags: string[]
  summary: string
}

const COMMAND_ORDER: readonly MoveId[] = [
  'light', 'low', 'heavy', 'forward', 'back', 'antiAir', 'air', 'ability', 'special',
]

/** Builds a structured command list for any fighter with dynamic key labels, frame startup, damage, and property tags. */
export function buildFighterCommandList(
  name: FighterName,
  moveKeys: Record<MoveId, string>,
): CommandEntry[] {
  const { moves } = fighters[name]
  return COMMAND_ORDER.map((id) => {
    const move = moves[id]
    let category: CommandEntry['category'] =
      id === 'antiAir' ? 'Anti-Air'
        : move.throwDistance ? 'Throw'
          : move.guard === 'low' ? 'Low'
            : move.guard === 'overhead' ? 'Overhead'
              : 'Mid'
    const tags: string[] = []
    if (move.branches) tags.push('Low / Overhead')
    if (move.combo) tags.push('Target Combo')
    if (move.projectile) tags.push('Projectile')
    const second = move.projectile?.second
    if (second?.kind === 'return' && !second.damage) tags.push('Safe return')
    else if (second) tags.push((second.kind === 'return' ? 'Return +' : 'Aftershock +') + second.damage)
    if (move.beat) tags.push('On beat +' + move.beat.bonus)
    if (move.finisher) tags.push(move.finisher.name + ' +' + move.finisher.damage)
    if (move.armor) tags.push('Armor')
    if (move.guardBreak) tags.push('Guard Break')
    if (move.counterStance) tags.push('Counter')
    if (move.counterBonus) tags.push(`+${move.counterBonus} Counter`)
    if (move.pullDistance) tags.push('Pull')
    if (move.vault) tags.push('Vault')
    if (move.airStartup) tags.push('Air Dive')
    if (move.echoGrant) tags.push('Charges Echo')
    if (move.aftershock?.echoGrant) tags.push('Second hit charges Echo')
    if (move.shockwave) tags.push('Shockwave')
    let stats = `${move.damage} dmg · S${move.startup}f`
    if (name === 'Pio' && id === 'ability') {
      category = 'Setup'
      stats = `Toss · S${move.startup}f`
      tags.push(`Volley · ${sipaShots.volley.damage} dmg · S${sipaShots.volley.startup}f`)
    } else if (name === 'Pio' && id === 'special') {
      tags.push(`Spike · ${sipaShots.spike.damage} dmg · S${sipaShots.spike.startup}f`)
    } else if (name === 'Maya' && id === 'ability') {
      category = 'Reflect'
      stats = `Frames 1–${move.startup} · Returns shot damage`
    } else if (name === 'Nena' && id === 'special') {
      category = 'Counter'
      stats = `${catchMid.damage} dmg · Frames 1–${catchMid.window}`
      tags.push(`Firm Grip · 1–${catchMid.boosted}f`)
    } else if (name === 'Isko' && id === 'ability') {
      tags.push(`Full Steam · ${move.damage + rushTiming.bonus} dmg`)
    } else if (name === 'Isko' && id === 'special') {
      tags.push(`Brake · 0 dmg · ${rushTiming.brakeFrom}–${rushTiming.brakeThrough}f`)
    }
    return {
      id, stats,
      name: move.name,
      input: moveKeys[id],
      category,
      damage: move.damage,
      startup: move.startup,
      tags,
      summary: techniqueHint(move, moveKeys),
    }
  })
}

export function techniqueHint(move: Move, keys: Record<MoveId, string>) {
  if (move.branches) return 'After a hit or block, press ' + keys.light + ' for low (+7) or ' + keys.heavy + ' for overhead (+9).'
  if (move.awaySkill?.decoy) return 'Dash behind smoke for Echo on hit, or hold Away + ' + keys.ability + ' to retreat behind a harmless decoy.'
  if (move.skillVfx === 'rope' && move.pullDistance) return 'Use ' + keys.ability + ' to reel them in, or Toward + ' + keys.ability + ' to pull yourself in on hit.'
  if (move.airStartup) return 'Jump again with a direction to redirect once. Press ' + keys.ability + ' in the air to dive.'
  if (move.towardSkill?.trap) return 'Counter a strike, or hold Toward + ' + keys.ability + ' to set a thread against grounded advances.'
  if (move.skillVfx === 'net') return 'Tap ' + keys.ability + ' again while the rival is caught to reel them closer.'
  if (move.signaturePose === 'forge-slam') return 'Land ' + keys.heavy + ' to heat the hammer (+3 each, up to +6). ' + keys.ability + ' spends the heat and breaks guard.'
  if (move.beat) return 'Tap ' + keys.ability + ' again on the gold ring for a wider, stronger beat.'
  if (move.finisher && move.combo) return 'On a clean sweep, press ' + keys[move.combo] + ' for a rising mallet.'
  if (move.throwDistance) return 'Up close, hold Away + ' + keys.ability + ' to throw behind you if space allows.'
  return move.summary ?? ''
}
