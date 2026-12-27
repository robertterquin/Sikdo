import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/isko-showcase.webp'
import walk from '../../assets/fighters/isko-walk.webp'
import stance from '../../assets/fighters/isko-stance.webp'
import combat from '../../assets/fighters/isko-combat.webp'
import signature from '../../assets/fighters/isko-signature.webp'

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
  combat: {
    url: combat,
    size: [1024, 1536],
    scaleHeight: 476,
    frames: {
      'windup-mid': [28, 18, 407, 498, 199, 496],
      'strike-mid': [477, 19, 1019, 499, 681, 497],
      'windup-low': [22, 609, 436, 941, 211, 939],
      'strike-low': [466, 599, 1012, 940, 653, 938],
      'windup-overhead': [16, 986, 414, 1528, 212, 1526],
      'strike-overhead': [448, 1080, 1007, 1528, 661, 1526],
    },
  },
  signature: {
    url: signature,
    size: [1254, 1254],
    scaleHeight: 588,
    frames: {
      abilityWindup: [54, 150, 577, 566, 269, 564],
      abilityContact: [632, 87, 1220, 579, 827, 577],
      specialWindup: [41, 626, 615, 1209, 311, 1207],
      specialContact: [621, 617, 1201, 1209, 892, 1207],
    },
  },
} satisfies FighterArt
