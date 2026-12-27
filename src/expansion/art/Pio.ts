import type { FighterArt } from '../art'
import showcase from '../../assets/fighters/pio-showcase.webp'
import walk from '../../assets/fighters/pio-walk.webp'
import stance from '../../assets/fighters/pio-stance.webp'
import combat from '../../assets/fighters/pio-combat.webp'
import signature from '../../assets/fighters/pio-signature.webp'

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
  combat: {
    url: combat,
    size: [1024, 1536],
    scaleHeight: 492,
    frames: {
      'windup-mid': [69, 15, 343, 511, 155, 509],
      'strike-mid': [563, 24, 984, 510, 660, 508],
      'windup-low': [31, 600, 348, 921, 220, 919],
      'strike-low': [460, 603, 997, 914, 642, 912],
      'windup-overhead': [78, 978, 414, 1518, 202, 1516],
      'strike-overhead': [495, 978, 903, 1518, 662, 1516],
    },
  },
  signature: {
    url: signature,
    size: [1254, 1254],
    scaleHeight: 595,
    frames: {
      abilityWindup: [96, 10, 504, 606, 240, 604],
      abilityContact: [666, 14, 1158, 601, 848, 599],
      specialWindup: [83, 632, 491, 1240, 281, 1238],
      specialContact: [626, 658, 1221, 1093, 860, 1091],
    },
  },
} satisfies FighterArt
