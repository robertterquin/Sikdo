import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/isko-showcase.webp'
import walk from '../../assets/fighters/isko-walk.webp'
import stance from '../../assets/fighters/isko-stance.webp'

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
  walk: {
    url: walk,
    size: [1024, 1536],
    scaleHeight: 496,
    frames: {
      walk1: [47, 14, 468, 499, 244, 497],
      walk2: [577, 7, 892, 500, 761, 498],
      walk3: [122, 514, 375, 1018, 218, 1016],
      walk4: [564, 519, 961, 1018, 743, 1016],
      walk5: [103, 1028, 384, 1529, 254, 1527],
      walk6: [649, 1024, 885, 1530, 745, 1528],
    },
  },
  stance: {
    url: stance,
    size: [1024, 1536],
    scaleHeight: 469,
    frames: {
      ready: [43, 16, 433, 489, 224, 487],
      step: [549, 17, 971, 487, 762, 485],
      crouch: [56, 654, 435, 1005, 218, 1003],
      jump: [558, 523, 950, 925, 733, 923],
      guard: [43, 1045, 427, 1529, 232, 1527],
      hurt: [526, 1030, 978, 1530, 757, 1528],
    },
  },
} satisfies Partial<FighterArt>
