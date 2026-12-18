import { arena, type Fighter } from '../game/combat'
import { fighters } from '../game/moves'

type Box = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

// Project the painted body through both the combat camera and CSS object-fit.
// Measure the DOM only when controls appear, change size or move.
export function canvasPlacement(view: Box, width: number, height: number, cover: boolean, anchor: number) {
  const scale = (cover ? Math.max : Math.min)(view.width / width, view.height / height)
  return {
    scale, x: view.left + (view.width - width * scale) / 2,
    y: view.top + (view.height - height * scale) * anchor,
  }
}

export function projectedBody(
  fighter: Fighter, scale: number, matrix: Pick<DOMMatrix, 'a' | 'd' | 'e' | 'f'>,
  placement: ReturnType<typeof canvasPlacement>,
) {
  const { width, height } = fighters[fighter.name]
  const x = placement.x + (fighter.x * matrix.a + matrix.e) * placement.scale
  const feet = placement.y + ((arena.floor - fighter.lift) * matrix.d + matrix.f) * placement.scale
  const reach = width * .85 * scale * matrix.a * placement.scale
  const tall = height * (fighter.crouching ? .68 : 1) * scale * matrix.d * placement.scale
  return { left: x - reach, right: x + reach, top: feet - tall, bottom: feet }
}

export function coversBody(button: Box, body: ReturnType<typeof projectedBody>) {
  const radius = button.width / 2
  const x = button.left + radius
  const y = button.top + button.height / 2
  const dx = Math.max(0, body.left - x, x - body.right)
  const dy = Math.max(0, body.top - y, y - body.bottom)
  return dx * dx + dy * dy < (radius + 6) ** 2
}
