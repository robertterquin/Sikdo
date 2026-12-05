import { idleInput, type Input, type Round, type Strike } from './combat'
import { fighters, type MoveId } from './moves'

type Phase = 'parry' | 'strike' | 'retreat' | 'echo' | 'complete'
export type Drill = { phase: Phase; recordedBeforeParry: Strike | null }

export const startDrill = (): Drill => ({ phase: 'parry', recordedBeforeParry: null })

const retreated = (x: number, strike: Strike) => (x - strike.x) * strike.facing <= -32

export function updateDrill(drill: Drill, round: Round): Drill {
  const player = round.player
  if (drill.phase === 'parry') {
    return player.charge ? { phase: 'strike', recordedBeforeParry: player.latestStrike } : drill
  }
  if (drill.phase === 'complete') return drill
  if (!player.charge) {
    return player.echo && retreated(player.x, player.echo) && drill.phase !== 'strike'
      ? { ...drill, phase: 'complete' }
      : startDrill()
  }
  if (drill.phase === 'strike') {
    return player.latestStrike && player.latestStrike !== drill.recordedBeforeParry
      ? { ...drill, phase: 'retreat' }
      : drill
  }
  const phase = player.latestStrike && retreated(player.x, player.latestStrike) ? 'echo' : 'retreat'
  return phase === drill.phase ? drill : { ...drill, phase }
}

export function practiceInput(round: Round, drill: Drill): Input {
  if (drill.phase !== 'parry') return idleInput
  const { player, opponent } = round
  const move = fighters[opponent.name].moves.heavy
  const reach = move.reach + (fighters[player.name].width + fighters[opponent.name].width) / 2
  const distance = Math.abs(opponent.x - player.x)
  return {
    ...idleInput,
    move: distance > reach - 28 ? (player.x < opponent.x ? -1 : 1) : 0,
    attack: distance <= reach && round.elapsed % 98 === 50 ? 'heavy' : null,
  }
}

export type PracticeMode = 'guided' | 'stand' | 'guard' | 'repeat'

export function freePracticeInput(round: Round, mode: Exclude<PracticeMode, 'guided'>, id: MoveId): Input {
  if (mode === 'stand') return idleInput
  if (mode === 'guard') {
    const threat = round.player.projectile?.move ?? round.player.attack?.move
    return { ...idleInput, guard: true, crouch: threat?.guard === 'low' }
  }

  const { player, opponent } = round
  const { moves, width } = fighters[opponent.name]
  const attack = moves[id]
  const toward = player.x < opponent.x ? -1 : 1
  const reach = attack.reach + (width + fighters[player.name].width) / 2 + (attack.travel ?? 0)
  const beat = round.elapsed % 100
  const inRange = Math.abs(player.x - opponent.x) <= reach - 15
  if (id === 'air' && opponent.lift > 0) {
    return { ...idleInput, attack: beat === 71 ? 'light' : null }
  }
  if (!inRange) return { ...idleInput, move: toward }
  if (beat !== 45) return idleInput
  if (id === 'air') return { ...idleInput, jump: true }
  if (id === 'ability') return { ...idleInput, attack: 'ability' }
  if (id === 'special') return { ...idleInput, crouch: true, attack: 'ability' }
  return {
    ...idleInput,
    crouch: id === 'low' || id === 'antiAir',
    move: id === 'forward' ? toward : id === 'back' ? toward === 1 ? -1 : 1 : 0,
    attack: id === 'light' || id === 'low' ? 'light' : 'heavy',
  }
}
