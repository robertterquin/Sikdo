import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/pio-showcase.webp'

export default {
  showcase: {
    url: showcase,
    size: [1024, 1536],
    scaleHeight: 1522,
    frames: {
      showcase: [12, 7, 1017, 1533, 212, 1531],
      portrait: [320, 0, 750, 430, 535],
    },
  },
} satisfies Partial<FighterArt>
