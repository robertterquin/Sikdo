import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/badong-showcase.webp'
import walk from '../../assets/fighters/badong-walk.webp'
import stance from '../../assets/fighters/badong-stance.webp'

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
  walk: {
    url: walk,
    size: [1024, 1536],
    scaleHeight: 490,
    frames: {
      walk1: [26, 6, 460, 500, 216, 498],
      walk2: [570, 6, 904, 498, 748, 496],
      walk3: [134, 514, 413, 1011, 210, 1009],
      walk4: [527, 517, 944, 1011, 725, 1009],
      walk5: [70, 1030, 433, 1524, 259, 1522],
      walk6: [635, 1030, 919, 1523, 730, 1521],
    },
  },
  stance: {
    url: stance,
    size: [1024, 1536],
    scaleHeight: 506,
    frames: {
      ready: [42, 6, 495, 516, 236, 514],
      step: [525, 19, 986, 511, 742, 509],
      crouch: [59, 649, 475, 1012, 252, 1010],
      jump: [554, 523, 963, 920, 730, 918],
      guard: [35, 1041, 474, 1532, 246, 1530],
      hurt: [533, 1035, 984, 1532, 752, 1530],
    },
  },
} satisfies Partial<FighterArt>
