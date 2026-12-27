import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/nena-showcase.webp'
import walk from '../../assets/fighters/nena-walk.webp'
import stance from '../../assets/fighters/nena-stance.webp'
import combat from '../../assets/fighters/nena-combat.webp'
import signature from '../../assets/fighters/nena-signature.webp'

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
  walk: {
    url: walk,
    size: [1024, 1536],
    scaleHeight: 492,
    frames: {
      walk1: [44, 7, 481, 499, 228, 497],
      walk2: [611, 6, 933, 499, 751, 497],
      walk3: [145, 518, 417, 1014, 240, 1012],
      walk4: [575, 518, 940, 1014, 731, 1012],
      walk5: [99, 1029, 430, 1529, 252, 1527],
      walk6: [669, 1029, 933, 1528, 751, 1526],
    },
  },
  stance: {
    url: stance,
    size: [1024, 1536],
    scaleHeight: 494,
    frames: {
      ready: [38, 6, 459, 504, 242, 502],
      step: [536, 30, 954, 504, 751, 502],
      crouch: [87, 652, 445, 1014, 243, 1012],
      jump: [624, 511, 937, 947, 751, 945],
      guard: [49, 1039, 447, 1525, 244, 1523],
      hurt: [558, 1022, 976, 1530, 749, 1528],
    },
  },
  combat: {
    url: combat,
    size: [1024, 1536],
    scaleHeight: 496,
    frames: {
      'windup-mid': [38, 12, 429, 512, 231, 510],
      'strike-mid': [512, 17, 1009, 511, 712, 509],
      'windup-low': [28, 578, 438, 945, 225, 943],
      'strike-low': [498, 595, 1015, 945, 668, 943],
      'windup-overhead': [26, 963, 443, 1524, 228, 1522],
      'strike-overhead': [496, 1053, 963, 1524, 722, 1522],
    },
  },
  signature: {
    url: signature,
    size: [1254, 1254],
    scaleHeight: 603,
    frames: {
      abilityWindup: [66, 5, 562, 612, 309, 610],
      abilityContact: [652, 10, 1198, 612, 858, 610],
      specialWindup: [59, 643, 586, 1245, 321, 1243],
      specialContact: [648, 721, 1231, 1245, 877, 1243],
    },
  },
} satisfies FighterArt
