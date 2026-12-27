import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/badong-showcase.webp'

export default {
  showcase: {
    url: showcase,
    size: [1024, 1536],
    scaleHeight: 1462,
    frames: {
      showcase: [16, 47, 1005, 1513, 502, 1511],
      portrait: [430, 15, 805, 390, 617],
    },
  },
} satisfies Partial<FighterArt>
