import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/badong-showcase.webp'
import walk from '../../assets/fighters/badong-walk.webp'
import stance from '../../assets/fighters/badong-stance.webp'
import combat from '../../assets/fighters/badong-combat.webp'
import signature from '../../assets/fighters/badong-signature.webp'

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
  combat: {
    url: combat,
    size: [1024, 1536],
    scaleHeight: 476,
    frames: {
      'windup-mid': [43, 26, 438, 506, 223, 504],
      'strike-mid': [508, 36, 1003, 506, 715, 504],
      'windup-low': [14, 547, 395, 926, 200, 924],
      'strike-low': [494, 576, 1008, 926, 710, 924],
      'windup-overhead': [44, 945, 445, 1526, 235, 1524],
      'strike-overhead': [487, 1095, 975, 1526, 669, 1524],
    },
  },
  signature: {
    url: signature,
    size: [1254, 1254],
    scaleHeight: 590,
    frames: {
      abilityWindup: [56, 81, 546, 542, 222, 540],
      abilityContact: [659, 75, 1213, 547, 860, 545],
      specialWindup: [63, 572, 566, 1227, 299, 1225],
      specialContact: [634, 661, 1222, 1228, 851, 1226],
    },
  },
} satisfies FighterArt
