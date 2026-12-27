import { combatants as fighters, type CombatName } from '../expansion/combatants'
import { techniqueHint, roster, type FighterName, type Move, type MoveId } from './moves'

import { sukdulan } from './sukdulan'

const coreTrials = ['target', 'skill', 'echo', 'trait'] as const
export type TrialId = typeof coreTrials[number] | 'sukdulan'

export type FighterTrial = {
  id: TrialId
  title: string
  recipe: string
  hint: string
}

export type TrialCheckContext = {
  fighter: CombatName
  technique?: Move['technique']
  comboCount: number
  comboDamage: number
  comboEcho: boolean
  sukdulanBeat?: number
  comboFrom?: string
  lastHitMove: string | null
  lastFeedbackTrait: string | null
}

export type TrialProgress = Partial<Record<FighterName, TrialId[]>>

const STORAGE_KEY = 'sikdo:trials'
export const TRIALS_PER_FIGHTER = coreTrials.length + 1

type TraitTrialSpec = {
  title: string
  recipe: (keys: Record<MoveId, string>, moves: (typeof fighters)[FighterName]['moves']) => string
  hint: string
  check: (ctx: TrialCheckContext, moves: (typeof fighters)[FighterName]['moves']) => boolean
}

const fighterTraitTrials: Record<CombatName, TraitTrialSpec> = {
  Pio: {
    title: '4. Keep It Up',
    recipe: (k, m) => `${m.ability.name} (${k.ability}) → ${k.ability} again`,
    hint: 'Tap Skill again as the washer rises. Land the volley before it drops.',
    check: ctx => ctx.technique === 'volley',
  },
  Maya: {
    title: '4. Return to Sender',
    recipe: (k, m) => `${m.ability.name} (${k.ability}) → reflect a projectile`,
    hint: 'Record Lira throwing her baton. Open the fan just before contact and let the shot hit her.',
    check: ctx => ctx.technique === 'deflect',
  },
  Badong: {
    title: '4. Broken Clay',
    recipe: (k, m) => `${m.special.name} (${k.special}) · land the shards`,
    hint: 'Keep the lid in hand and break it at close range. Wait for a replacement before retrying.',
    check: ctx => ctx.technique === 'shatter',
  },
  Nena: {
    title: '4. Turn the Tables',
    recipe: (k, m) => `${m.special.name} (${k.special}) · catch a mid strike`,
    hint: 'Stand close and catch a grounded mid. A splash hit first gives you a wider catch window.',
    check: ctx => ctx.lastFeedbackTrait === 'counterStance',
  },
  Isko: {
    title: '4. Clear the Track',
    recipe: (k, m) => `${m.ability.name} (${k.ability}) · finish the rush`,
    hint: 'Take a step back and let the charge connect without braking.',
    check: ctx => ctx.technique === 'rush',
  },
  Lira: {
    title: '4. Courier’s Vault',
    recipe: (k, m) => `${m.special.name} (${k.special}) · clean leaping strike`,
    hint: 'Vault over low pokes with Huni ng Hangin to strike from above.',
    check: (ctx, m) => ctx.lastHitMove === m.special.name,
  },
  Dangal: {
    title: '4. Unyielding Guard',
    recipe: (k, m) => `${m.special.name} (${k.special}) · armor absorb or tremor hit`,
    hint: 'Set dummy to Reversal to armor through an attack, or land Tindig ng Bantay clean.',
    check: (ctx, m) => ctx.lastFeedbackTrait === 'armor' || ctx.lastHitMove === m.special.name,
  },
  Sela: {
    title: '4. Keel Counter',
    recipe: (k, m) => `${m.ability.name} (${k.ability}) counter · or ${m.special.name} (${k.special})`,
    hint: 'Counter with Agos ng Ilog, then press Heavy. Or vault in with Laktaw-Bangka.',
    check: (ctx, m) => (ctx.lastHitMove === m.ability.name && ctx.lastFeedbackTrait === 'counterHit') ||
      ctx.lastHitMove === m.special.name,
  },
  Simo: {
    title: '4. Heavy Throw',
    recipe: (k, m) => `${m.ability.name} (${k.ability}) throw · or ${m.special.name} (${k.special}) armor`,
    hint: 'Get close. Hold Back with Skill to throw behind you, or throw forward for a Wall Slam.',
    check: (ctx, m) =>
      ctx.lastHitMove === m.ability.name ||
      ctx.lastFeedbackTrait === 'armor' ||
      ctx.lastFeedbackTrait === 'wallBounce',
  },
  Ines: {
    title: '4. Drum Resonance',
    recipe: (k, m) => `${m.special.name} (${k.special}) · instant Echo charge`,
    hint: 'Land Tugtog ng Alingawngaw to charge your Echo straight off the drumbeat.',
    check: (ctx, m) => ctx.lastHitMove === m.special.name || ctx.lastFeedbackTrait === 'echoGrant',
  },
  Belen: {
    title: '4. Shatter the Guard',
    recipe: (k, m) => `${m.ability.name} (${k.ability}) vs Guard · or ${m.special.name} (${k.special})`,
    hint: 'Set dummy to Guard all and shatter their block with Pukpok sa Palihan, or land Bagang Bakal.',
    check: (ctx, m) =>
      ctx.lastFeedbackTrait === 'guardBreak' ||
      ctx.lastFeedbackTrait === 'armor' ||
      ctx.lastHitMove === m.special.name,
  },
  Kiko: {
    title: '4. Reel & Broadside',
    recipe: (k, m) => `${m.ability.name} (${k.ability}) net pull · or ${m.special.name} (${k.special})`,
    hint: 'Snare the dummy with your river net to reel them in, or punish with Hampas-Sagwan.',
    check: (ctx, m) => ctx.lastFeedbackTrait === 'pull' || ctx.lastHitMove === m.special.name,
  },
  Mina: {
    title: '4. Counter Weave',
    recipe: (k, m) => `${m.ability.name} (${k.ability}) counter · or ${m.special.name} (${k.special}) → ${m.heavy.name}`,
    hint: 'Catch a Reversal strike inside Balik-Sikdo stance, or chain Habi ng Sinulid into Cross Weave.',
    check: (ctx, m) =>
      ctx.lastFeedbackTrait === 'counterStance' ||
      (ctx.comboCount >= 2 && ctx.comboFrom === m.special.name && ctx.lastHitMove === m.heavy.name),
  },
  Aris: {
    title: '4. Lantern Break',
    recipe: (k, m) => `${m.special.name} (${k.special}) vs Guard · or ${m.ability.name} (${k.ability}) counter`,
    hint: 'Crack a guarding dummy with Ilaw ng Sereno, or interrupt a strike with Ronda.',
    check: (ctx, m) =>
      ctx.lastFeedbackTrait === 'guardBreak' ||
      ctx.lastFeedbackTrait === 'counterStance' ||
      (ctx.lastHitMove === m.ability.name && ctx.lastFeedbackTrait === 'counterHit'),
  },
  Tala: {
    title: '4. Terrace Leap',
    recipe: (k, m) => `${m.special.name} (${k.special}) vault kick · or ${m.antiAir.name} (${k.antiAir})`,
    hint: 'Vault into a strike with Talon sa Palayan, or intercept jumpers with High Harvest.',
    check: (ctx, m) => ctx.lastHitMove === m.special.name || ctx.lastHitMove === m.antiAir.name,
  },
  Tomas: {
    title: '4. Salt-Crust Snare',
    recipe: (k, m) => `${m.ability.name} (${k.ability}) snare · or ${m.special.name} (${k.special})`,
    hint: 'Drag the dummy off balance with Hila ng Asinan, or cleave through with Kalaykay-Salo.',
    check: (ctx, m) => ctx.lastFeedbackTrait === 'pull' || ctx.lastHitMove === m.special.name,
  },
  Dalisay: {
    title: '4. Canyon Whip',
    recipe: (k, m) => `${m.ability.name} (${k.ability}) whip pull · or ${m.special.name} (${k.special})`,
    hint: 'Reel the dummy from midrange with Hila ng Bangin, or zip overhead with Ligtas-Lubid.',
    check: (ctx, m) => ctx.lastFeedbackTrait === 'pull' || ctx.lastHitMove === m.special.name,
  },
  Nardo: {
    title: '4. Iron Beacon',
    recipe: (k, m) => `${m.special.name} (${k.special}) · armor or guard break`,
    hint: 'Crack a Guard dummy or power through an incoming hit with Tindig ng Parola.',
    check: ctx => ctx.lastFeedbackTrait === 'guardBreak' || ctx.lastFeedbackTrait === 'armor',
  },
  Pilar: {
    title: '4. Balete Ambush',
    recipe: (k, m) => `${m.special.name} (${k.special}) punish · or counter-hit strike`,
    hint: 'Land Bayo ng Tanso during recovery, or interrupt an incoming strike.',
    check: (ctx, m) => ctx.lastFeedbackTrait === 'counterHit' ||
      (ctx.lastHitMove === m.special.name && ctx.lastFeedbackTrait === 'punish'),
  },
  Ramon: {
    title: '4. Twin-Stick Counter',
    recipe: (k, m) => `${m.special.name} (${k.special}) counter · or 3-hit ${m.ability.branches!.light.name} / ${m.ability.branches!.heavy.name}`,
    hint: 'Deflect a Reversal strike with Salubong-Bahi, or chain Sinawali-Sigla / Light → Heavy → Light into a branch.',
    check: (ctx, m) =>
      ctx.lastFeedbackTrait === 'counterStance' ||
      (ctx.comboCount >= 2 && (
        ctx.lastHitMove === m.ability.branches!.light.name ||
        ctx.lastHitMove === m.ability.branches!.heavy.name ||
        ctx.lastHitMove === m.forward.name
      )),
  },
}

/** Builds the core trials and a bonus Sukdulan trial for a given fighter using live keybind labels. */
export function buildFighterTrials(name: FighterName, moveKeys: Record<MoveId, string>): FighterTrial[] {
  const { moves } = fighters[name]
  const followupId = moves.light.combo ?? 'heavy'
  const followupMove = moves[followupId]
  const trait = fighterTraitTrials[name]
  return [
    {
      id: 'target',
      title: '1. Target Combo',
      recipe: `${moves.light.name} (${moveKeys.light}) → ${followupMove.name} (${moveKeys[followupId]})`,
      hint: 'Press the follow-up right as the light strike connects.',
    },
    {
      id: 'skill',
      title: '2. Signature Skill',
      recipe: `${moves.ability.name} (${moveKeys.ability}) or ${moves.special.name} (${moveKeys.special})`,
      hint: techniqueHint(moves.ability, moveKeys) || 'Connect cleanly with either signature skill.',
    },
    {
      id: 'echo',
      title: '3. Alingawngaw Finisher',
      recipe: '2+ hit Echo combo · or 22+ dmg chain',
      hint: 'Use +Echo in Free Practice, leave an Echo, or chain a heavy combo.',
    },
    {
      id: 'trait',
      title: trait.title,
      recipe: trait.recipe(moveKeys, moves),
      hint: trait.hint,
    },
    {
      id: 'sukdulan',
      title: '5. ' + sukdulan[name].name,
      recipe: moveKeys.ability + ' + ' + moveKeys.heavy + ' together',
      hint: 'Start close to a standing dummy. Land the final hit. Unlimited uses in Practice.',
    },
  ]
}

/** Evaluates which of the fighter's trials are satisfied by the latest combat exchange. */
export function evaluateCompletedTrials(ctx: TrialCheckContext): TrialId[] {
  const { moves } = fighters[ctx.fighter]
  // Automatic follow-ups cannot substitute for the player's manual combo.
  if (ctx.sukdulanBeat !== undefined) {
    const profile = sukdulan[ctx.fighter]
    return ctx.lastHitMove === profile.name && ctx.sukdulanBeat === profile.strikes.length - 1 ? ['sukdulan'] : []
  }
  const completed: TrialId[] = []
  const followup = moves[moves.light.combo ?? 'heavy']
  if (ctx.comboCount >= 2 && ctx.comboFrom === moves.light.name && ctx.lastHitMove === followup.name) {
    completed.push('target')
  }
  if (
    ctx.technique === 'deflect' ||
    ctx.lastHitMove === moves.ability.name ||
    ctx.lastHitMove === moves.ability.towardSkill?.name ||
    ctx.lastHitMove === moves.ability.aftershock?.name ||
    ctx.lastHitMove === moves.ability.branches?.light.name ||
    ctx.lastHitMove === moves.ability.branches?.heavy.name ||
    ctx.lastHitMove === moves.special.name ||
    ctx.lastFeedbackTrait === 'counterStance' ||
    ctx.lastFeedbackTrait === 'guardBreak'
  ) {
    completed.push('skill')
  }
  if (ctx.comboCount >= 2 && (ctx.comboEcho || ctx.comboDamage >= 22)) {
    completed.push('echo')
  }
  if (fighterTraitTrials[ctx.fighter].check(ctx, moves)) {
    completed.push('trait')
  }
  return completed
}

export function markTrialComplete(progress: TrialProgress, fighter: FighterName, trialId: TrialId): { progress: TrialProgress; added: boolean } {
  const existing = progress[fighter] ?? []
  if (existing.includes(trialId)) return { progress, added: false }
  return {
    progress: { ...progress, [fighter]: [...existing, trialId] },
    added: true,
  }
}

export function fighterTrialCount(progress: TrialProgress, fighter: FighterName): number {
  return (progress[fighter] ?? []).length
}

export function isFighterMastered(progress: TrialProgress, fighter: FighterName): boolean {
  // Keep previously earned mastery. The bonus cannot replace a core trial.
  return coreTrials.every(id => progress[fighter]?.includes(id))
}

export function loadTrialProgress(storage?: Pick<Storage, 'getItem'> | null): TrialProgress {
  try {
    const store = storage === undefined ? globalThis.localStorage : storage
    const raw = store?.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const result: TrialProgress = {}
    const validIds = new Set<string>([...coreTrials, 'sukdulan'])
    for (const name of roster) {
      const list = parsed[name]
      if (Array.isArray(list)) {
        const clean = Array.from(new Set(list.filter((id): id is TrialId => typeof id === 'string' && validIds.has(id))))
        if (clean.length > 0) result[name] = clean
      }
    }
    return result
  } catch {
    return {}
  }
}

export function saveTrialProgress(progress: TrialProgress, storage?: Pick<Storage, 'setItem'> | null) {
  try {
    const store = storage === undefined ? globalThis.localStorage : storage
    store?.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // Progress stays in memory when storage access is denied or full.
  }
}
