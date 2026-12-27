import type { fighters, MoveId } from '../game/moves'
import type { FootworkProfile } from '../game/footwork'
import type { sequence } from '../game/sequence'

export type Kit = (typeof fighters)['Lira'] & {
  footwork: FootworkProfile
  ultimate: ReturnType<typeof sequence>
  echo: MoveId
  trait: string
}
