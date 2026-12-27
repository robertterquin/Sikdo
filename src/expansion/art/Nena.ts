import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/nena-showcase.webp'

export default {
  showcase: {
    url: showcase,
    size: [1024, 1536],
    scaleHeight: 1514,
    frames: {
      showcase: [8, 11, 1020, 1529, 506, 1527],
      portrait: [262, 0, 751, 489, 506],
    },
  },
} satisfies Partial<FighterArt>
