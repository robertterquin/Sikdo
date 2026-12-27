import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/pio-showcase.webp'
import walk from '../../assets/fighters/pio-walk.webp'
import stance from '../../assets/fighters/pio-stance.webp'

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
  walk: {
    url: walk,
    size: [1024, 1536],
    scaleHeight: 483,
    frames: {
      walk1: [53, 9, 445, 493, 215, 491],
      walk2: [596, 9, 893, 492, 766, 490],
      walk3: [149, 520, 364, 1005, 211, 1003],
      walk4: [594, 520, 949, 1000, 746, 998],
      walk5: [98, 1033, 357, 1525, 242, 1523],
      walk6: [645, 1033, 878, 1525, 706, 1523],
    },
  },
  stance: {
    url: stance,
    size: [1024, 1536],
    scaleHeight: 489,
    frames: {
      ready: [54, 16, 445, 509, 235, 507],
      step: [549, 24, 985, 507, 747, 505],
      crouch: [60, 682, 440, 980, 236, 978],
      jump: [541, 516, 955, 905, 714, 903],
      guard: [47, 1027, 461, 1521, 235, 1519],
      hurt: [523, 1026, 961, 1521, 742, 1519],
    },
  },
} satisfies Partial<FighterArt>
