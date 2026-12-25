import { attackPhase, type Fighter, type Round } from './combat'

export function sampleExchange(f: Fighter) {
  return { health: f.health, feedback: f.feedback, echo: f.echo, phase: attackPhase(f.attack) }
}

export type Exchange = {
  slot: number
  feedback: Fighter['feedback']
  echoStarted: boolean
  windup: boolean
  damage: number
  comboHits: number
}

// Compare references only within one simulation tick, never across a restored snapshot.
export function collectExchanges(round: Round, before: ReturnType<typeof sampleExchange>[]): Exchange[] {
  const events: Exchange[] = []
  const fighters = [round.player, round.opponent]
  fighters.forEach((fighter, slot) => {
    const previous = before[slot]
    const feedback = fighter.feedback !== previous.feedback ? fighter.feedback : null
    const echoStarted = Boolean(fighter.echo && fighter.echo !== previous.echo)
    if (!feedback && !echoStarted) return
    const attacker = fighters[1 - slot]
    const delta = previous.health - fighter.health
    // Practice refills health immediately when a strike would finish the round.
    const damage = delta > 0 ? delta : !round.practice ? 0 : feedback?.damage !== undefined
      ? feedback.damage
      : feedback?.echo
        ? Math.round((attacker.echo?.move.damage ?? 0) * .55)
        : attacker.attack?.move.damage ?? 0
    events.push({
      slot, feedback: feedback && { ...feedback }, echoStarted, damage,
      windup: previous.phase === 'windup', comboHits: Math.max(1, fighter.comboHits),
    })
  })
  return events
}
