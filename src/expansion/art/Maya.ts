import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/maya-showcase.webp'

export default {
  showcase: {
    url: showcase,
    size: [1024, 1536],
    scaleHeight: 1433,
    frames: {
      showcase: [9, 71, 1011, 1508, 500, 1506],
      portrait: [316, 45, 713, 442, 514],
    },
  },
} satisfies Partial<FighterArt>
