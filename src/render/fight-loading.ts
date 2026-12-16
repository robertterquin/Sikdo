import type { FighterName } from '../game/moves'
import type { StageId } from '../game/stages'
import { preloadFighter } from './komiks'
import { preloadStage } from './stage-art'

/** Only the arena and two fighters are essential. Effects and extra poses can stream later. */
export async function loadFightArt(
  stage: StageId, left: FighterName, right: FighterName,
  progress: (loaded: number) => void,
): Promise<boolean> {
  let loaded = 0
  const assets = [preloadStage(stage), preloadFighter(left), preloadFighter(right)]
  const results = await Promise.all(assets.map(async asset => {
    const ready = await asset
    if (ready) progress(++loaded)
    return ready
  }))
  return results.every(Boolean)
}
