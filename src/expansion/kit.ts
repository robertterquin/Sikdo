import type { fighters, MoveId } from '../game/moves'
import type { FootworkProfile } from '../game/footwork'
import type { sequence } from '../game/sukdulan'

export type Kit = (typeof fighters)['Lira'] & {
  footwork: FootworkProfile
  ultimate: ReturnType<typeof sequence>
  echo: MoveId
  trait: string
}
