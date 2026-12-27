import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/maya-showcase.webp'
import walk from '../../assets/fighters/maya-walk.webp'
import stance from '../../assets/fighters/maya-stance.webp'
import combat from '../../assets/fighters/maya-combat.webp'
import signature from '../../assets/fighters/maya-signature.webp'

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
  walk: {
    url: walk,
    size: [1024, 1536],
    scaleHeight: 491,
    frames: {
      walk1: [76, 13, 475, 506, 240, 504],
      walk2: [618, 11, 930, 506, 757, 504],
      walk3: [143, 523, 420, 1017, 238, 1015],
      walk4: [583, 522, 963, 1016, 750, 1014],
      walk5: [99, 1033, 400, 1529, 252, 1527],
      walk6: [640, 1033, 925, 1529, 753, 1527],
    },
  },
  stance: {
    url: stance,
    size: [1024, 1536],
    scaleHeight: 490,
    frames: {
      ready: [41, 9, 469, 503, 235, 501],
      step: [536, 29, 1004, 499, 742, 497],
      crouch: [42, 631, 389, 980, 210, 978],
      jump: [554, 518, 978, 901, 718, 899],
      guard: [46, 1034, 477, 1526, 247, 1524],
      hurt: [543, 1037, 960, 1528, 762, 1526],
    },
  },
  combat: {
    url: combat,
    size: [1024, 1536],
    scaleHeight: 484,
    frames: {
      'windup-mid': [52, 16, 399, 504, 213, 502],
      'strike-mid': [474, 63, 1008, 504, 675, 502],
      'windup-low': [27, 571, 398, 941, 200, 939],
      'strike-low': [439, 597, 1007, 943, 643, 941],
      'windup-overhead': [30, 956, 390, 1527, 200, 1525],
      'strike-overhead': [449, 1104, 1007, 1527, 656, 1525],
    },
  },
  signature: {
    url: signature,
    size: [1254, 1254],
    scaleHeight: 593,
    frames: {
      abilityWindup: [72, 25, 535, 622, 286, 620],
      abilityContact: [641, 7, 1131, 625, 858, 623],
      specialWindup: [28, 629, 495, 1230, 258, 1228],
      specialContact: [540, 739, 1241, 1224, 807, 1222],
    },
  },
} satisfies FighterArt
