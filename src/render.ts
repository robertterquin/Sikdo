import { arena, attackPhase, echoPosition, hurtbox, strikeZone, type Fighter, type Rect, type Round } from './combat'
import { fighters } from './moves'

const ink = '#243b3c'

export function drawArena(ctx: CanvasRenderingContext2D, round: Round, hitboxes: boolean) {
  const rect = ({ x, y, width, height }: Rect, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, width, height)
  }
  const polygon = (points: [number, number][], color: string, outline?: string) => {
    ctx.beginPath()
    ctx.moveTo(...points[0])
    for (const point of points.slice(1)) ctx.lineTo(...point)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    if (outline) {
      ctx.strokeStyle = outline
      ctx.lineWidth = 3
      ctx.stroke()
    }
  }

  rect({ x: 0, y: 0, width: arena.width, height: arena.height }, '#cdbb96')
  ctx.fillStyle = '#ebcc89'
  ctx.beginPath()
  ctx.arc(770, 92, 45, 0, Math.PI * 2)
  ctx.fill()
  polygon([[0, 177], [124, 118], [239, 150], [380, 111], [524, 151], [686, 123], [823, 160], [1000, 134], [1000, 264], [0, 264]], '#8e9d82')
  rect({ x: 0, y: 195, width: arena.width, height: 150 }, '#6b8a82')
  for (const [x, y, width] of [[165, 220, 80], [445, 255, 120], [628, 221, 120], [835, 273, 136], [542, 284, 80], [294, 293, 120]]) {
    rect({ x, y, width, height: 2 }, '#8eaa98')
  }

  polygon([[0, 104], [130, 110], [158, 133], [152, 253], [0, 270]], '#706d55')
  polygon([[0, 102], [149, 111], [162, 133], [0, 120]], '#514d3d')
  for (const x of [16, 53, 90]) {
    rect({ x, y: 140, width: 23, height: 29 }, '#d1a267')
    rect({ x: x + 10, y: 140, width: 2, height: 29 }, '#70614b')
    rect({ x, y: 153, width: 23, height: 2 }, '#70614b')
  }
  polygon([[736, 243], [870, 248], [907, 235], [886, 259], [766, 259]], '#405d53')
  rect({ x: 767, y: 270, width: 129, height: 4 }, '#4a665a')
  polygon([[775, 253], [758, 272], [764, 272], [781, 253]], '#4a665a')
  polygon([[869, 254], [886, 272], [891, 272], [875, 254]], '#4a665a')
  polygon([[666, 216], [770, 214], [748, 228], [679, 227]], '#567163')

  polygon([[0, 291], [182, 275], [407, 291], [665, 275], [1000, 280], [1000, 430], [0, 430]], '#a69b7a')
  rect({ x: 0, y: arena.floor, width: arena.width, height: arena.height - arena.floor }, '#7c8871')
  rect({ x: arena.left, y: arena.floor, width: arena.right - arena.left, height: 3 }, ink)
  for (const x of [arena.left, arena.right]) {
    rect({ x: x - 2, y: arena.floor - 34, width: 4, height: 38 }, ink)
    rect({ x: x - 6, y: arena.floor - 29, width: 12, height: 4 }, '#ecd3a2')
  }
  for (const [x, y, width] of [[55, 376, 124], [215, 400, 167], [461, 380, 105], [622, 404, 111], [785, 389, 141]]) {
    rect({ x, y, width, height: 1 }, '#626f5f')
  }

  const drawFighter = (fighter: Fighter, ghost = false) => {
    const bounds = hurtbox(fighter)
    const phase = attackPhase(fighter.attack)
    const { x, y, width, height } = bounds
    const color = ghost ? '#ccb2ec' : fighter.feedback?.kind === 'hit' ? '#f3c49d' : fighters[fighter.name].color
    const facing = fighter.facing
    const forward = fighter.x + facing * width / 2

    ctx.fillStyle = '#4d5c4e'
    ctx.beginPath()
    ctx.ellipse(fighter.x, arena.floor + 3, width * 0.66, 5, 0, 0, Math.PI * 2)
    ctx.fill()

    const foot = y + height
    polygon([[fighter.x - 13, y + height * 0.6], [fighter.x + 13, y + height * 0.6], [x + width + 9, foot], [x + width - 9, foot], [fighter.x, y + height * 0.79], [x + 4, foot], [x - 10, foot]], ink)
    polygon([[x + 5, y + height * 0.23], [x + width - 6, y + height * 0.29], [forward, y + height * 0.65], [x + 5, y + height * 0.72]], color, ink)
    const headX = fighter.x + facing * 7
    polygon([[headX - 12, y + 4], [headX + 10, y], [headX + 14, y + 17], [headX + 6, y + 28], [headX - 9, y + 25]], color, ink)
    rect({ x: headX + (facing === 1 ? 6 : -10), y: y + 12, width: 4, height: 2 }, ink)

    const armY = y + height * 0.44
    const strike = fighter.attack
    const zone = strike ? strikeZone(fighter.name, fighter.x, strike) : null
    const restingTip = forward + facing * (fighter.name === 'Lira' ? 15 : 32)
    const tip = phase === 'active' && zone
      ? (facing === 1 ? zone.x + zone.width : zone.x)
      : phase === 'windup' ? restingTip - facing * 20 : restingTip
    let tipY = armY - 12
    if (phase === 'active' && zone) tipY = zone.y + zone.height / 2
    if (phase === 'windup') tipY = strike?.move.guard === 'low' ? armY + 39 : armY - 34
    ctx.strokeStyle = ink
    ctx.lineWidth = 8
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(fighter.x, armY)
    ctx.lineTo(tip, tipY)
    ctx.stroke()
    ctx.strokeStyle = phase === 'active' ? '#f9d489' : '#cbb18b'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(forward, armY)
    ctx.lineTo(tip, tipY)
    ctx.stroke()

    if (fighter.guarding || fighter.feedback?.kind === 'block' || fighter.parry > 0) {
      ctx.strokeStyle = fighter.feedback?.kind === 'block' ? '#e5f4f2' : '#92c6cb'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(forward + facing * 5, y + height * 0.24)
      ctx.quadraticCurveTo(forward + facing * 27, y + height * 0.44, forward + facing * 5, y + height * 0.64)
      ctx.stroke()
    }
    if (fighter.feedback?.kind === 'parry') {
      const x = forward + facing * 17
      polygon([[x - 20, armY], [x - 6, armY - 4], [x, armY - 21], [x + 5, armY - 4],
        [x + 20, armY], [x + 5, armY + 5], [x, armY + 17], [x - 5, armY + 4]], '#ffda83', ink)
    }
  }

  const ordered = [round.player, round.opponent].sort((a, b) => a.x - b.x)
  for (const fighter of ordered) {
    const echo = fighter.echo
    const x = echoPosition(fighter)
    if (!echo || x === null) continue
    ctx.strokeStyle = '#efd8ff'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(x, arena.floor + 3, fighters[fighter.name].width * 0.87, 9, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.save()
    ctx.globalAlpha = echo.age < 0 ? 0.48 : 0.77
    drawFighter({ ...fighter, x, lift: 0, facing: echo.facing, attack: echo, guarding: false, crouching: false, parry: 0, feedback: null }, true)
    ctx.restore()
  }
  ordered.forEach((fighter) => drawFighter(fighter))
  if (!hitboxes) return

  const drawStrikeBox = (zone: Rect, ghost: boolean) => {
    rect(zone, ghost ? '#dfb8ff6b' : '#ffb26b6b')
    ctx.strokeStyle = ghost ? '#f1dbff' : '#ffe19c'
    ctx.lineWidth = 2
    ctx.strokeRect(zone.x, zone.y, zone.width, zone.height)
  }

  for (const fighter of ordered) {
    const body = hurtbox(fighter)
    rect(body, '#a0fff63b')
    ctx.strokeStyle = '#b2eee6'
    ctx.lineWidth = 2
    ctx.strokeRect(body.x, body.y, body.width, body.height)
    if (fighter.attack && attackPhase(fighter.attack) === 'active') {
      drawStrikeBox(strikeZone(fighter.name, fighter.x, fighter.attack), false)
    }
    const x = echoPosition(fighter)
    if (fighter.echo && x !== null && attackPhase(fighter.echo) === 'active') {
      drawStrikeBox(strikeZone(fighter.name, x, fighter.echo), true)
    }
  }
}
