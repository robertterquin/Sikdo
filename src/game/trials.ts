import { fighters, roster, type FighterName, type MoveId } from './moves'

export type TrialId = 'target' | 'skill' | 'echo'

export type FighterTrial = {
  id: TrialId
  title: string
  recipe: string
  hint: string
}

export type TrialCheckContext = {
  fighter: FighterName
  comboCount: number
  comboDamage: number
  comboEcho: boolean
  lastHitMove: string | null
  lastFeedbackTrait: string | null
}

export type TrialProgress = Partial<Record<FighterName, TrialId[]>>

const STORAGE_KEY = 'sikdo:trials'
export const TRIALS_PER_FIGHTER = 3

/** Builds the 3 progressive mastery combo trials for a given fighter using live keybind labels. */
export function buildFighterTrials(name: FighterName, moveKeys: Record<MoveId, string>): FighterTrial[] {
  const { moves } = fighters[name]
  const followupId = moves.light.combo ?? 'heavy'
  const followupMove = moves[followupId]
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
      hint: moves.ability.summary ?? 'Connect cleanly with either signature skill.',
    },
    {
      id: 'echo',
      title: '3. Alingawngaw Finisher',
      recipe: '2+ hit Echo combo · or 22+ dmg chain',
      hint: 'Use +Echo in Free Practice, leave an Echo, or chain a heavy combo.',
    },
  ]
}

/** Evaluates which of the fighter's 3 trials are satisfied by the latest combat exchange. */
export function evaluateCompletedTrials(ctx: TrialCheckContext): TrialId[] {
  const { moves } = fighters[ctx.fighter]
  const completed: TrialId[] = []
  if (ctx.comboCount >= 2) {
    completed.push('target')
  }
  if (
    ctx.lastHitMove === moves.ability.name ||
    ctx.lastHitMove === moves.special.name ||
    ctx.lastFeedbackTrait === 'counterStance' ||
    ctx.lastFeedbackTrait === 'guardBreak'
  ) {
    completed.push('skill')
  }
  if (ctx.comboCount >= 2 && (ctx.comboEcho || ctx.comboDamage >= 22)) {
    completed.push('echo')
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
  return fighterTrialCount(progress, fighter) >= TRIALS_PER_FIGHTER
}

export function loadTrialProgress(storage?: Pick<Storage, 'getItem'> | null): TrialProgress {
  try {
    const store = storage === undefined ? globalThis.localStorage : storage
    const raw = store?.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const result: TrialProgress = {}
    const validIds = new Set<string>(['target', 'skill', 'echo'])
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
