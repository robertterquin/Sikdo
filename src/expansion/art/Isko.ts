import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/isko-showcase.webp'

export default {
  showcase: {
    url: showcase,
    size: [1024, 1536],
    scaleHeight: 1401,
    frames: {
      showcase: [16, 108, 996, 1513, 498, 1511],
      portrait: [566, 65, 1020, 519, 793],
    },
  },
} satisfies Partial<FighterArt>
