import { byFighter, illustration, choreography } from '../expansion/illustrations'
import { attackDrawing } from '../expansion/motion'
import { kits, newcomer, type CombatName } from '../expansion/combatants'
import { poses } from '../expansion/art'
import { paintStanceDetail, stanceDetail } from './stance-details'
import { techniqueFrameFor, techniqueSheets } from './technique-frames'
import { transitionDrawing } from './attack-frames'
import { inkSource, sampleStance } from './ink-detail'
import { refreshedSprites } from './fighter-sprite-data'
import { arena, type Fighter } from '../game/combat'
import { footworkProfiles, getStep } from '../game/footwork'
import { fighters, type FighterName, type GuardType, type SignaturePose } from '../game/moves'
import type { StageId } from '../game/stages'
import type { Pose } from './art'
import { ZERO_RIG, type StanceRig } from './fighter-motion'
import { computeCombatFlash, computeLocalRimVector, mirrorMatchPaletteFor, stageLightingProfiles, type CombatFlashSpec } from './stage-lighting'
import liraUrl from '../assets/fighters/lira-komiks.webp'
import liraWalkUrl from '../assets/fighters/lira-walk-v2.webp'
import dangalUrl from '../assets/fighters/dangal-komiks.webp'
import dangalWalkUrl from '../assets/fighters/dangal-walk.webp'
import liraShowcaseUrl from '../assets/fighters/lira-showcase.webp'
import dangalShowcaseUrl from '../assets/fighters/dangal-showcase.webp'
import selaUrl from '../assets/fighters/sela-komiks.webp'
import selaWalkUrl from '../assets/fighters/sela-walk.webp'
import simoUrl from '../assets/fighters/simo-komiks.webp'
import simoWalkUrl from '../assets/fighters/simo-walk.webp'
import inesUrl from '../assets/fighters/ines-komiks.webp'
import inesWalkUrl from '../assets/fighters/ines-walk.webp'
import selaShowcaseUrl from '../assets/fighters/sela-showcase.webp'
import simoShowcaseUrl from '../assets/fighters/simo-showcase.webp'
import inesShowcaseUrl from '../assets/fighters/ines-showcase.webp'
import echoShowcaseUrl from '../assets/fighters/lira-echo-showcase.webp'
import belenUrl from '../assets/fighters/belen-combat-v2.webp'
import belenWalkUrl from '../assets/fighters/belen-walk.webp'
import belenShowcaseUrl from '../assets/fighters/belen-showcase.webp'
import kikoUrl from '../assets/fighters/kiko-combat-v2.webp'
import kikoWalkUrl from '../assets/fighters/kiko-walk.webp'
import kikoShowcaseUrl from '../assets/fighters/kiko-showcase.webp'
import kikoSignatureUrl from '../assets/fighters/kiko-signature.webp'
import minaUrl from '../assets/fighters/mina-combat-v2.webp'
import minaWalkUrl from '../assets/fighters/mina-walk.webp'
import minaShowcaseUrl from '../assets/fighters/mina-showcase.webp'
import arisUrl from '../assets/fighters/aris-combat-v2.webp'
import arisWalkUrl from '../assets/fighters/aris-walk.webp'
import arisShowcaseUrl from '../assets/fighters/aris-showcase.webp'
import arisSignatureUrl from '../assets/fighters/aris-signature.webp'
import talaUrl from '../assets/fighters/tala-combat-v2.webp'
import talaShowcaseUrl from '../assets/fighters/tala-showcase.webp'
import talaWalkUrl from '../assets/fighters/tala-walk-v2.webp'
import talaSignatureUrl from '../assets/fighters/tala-signature.webp'
import tomasUrl from '../assets/fighters/tomas-combat-v2.webp'
import tomasShowcaseUrl from '../assets/fighters/tomas-showcase.webp'
import tomasWalkUrl from '../assets/fighters/tomas-walk.webp'
import tomasSignatureUrl from '../assets/fighters/tomas-signature.webp'
import dalisayUrl from '../assets/fighters/dalisay-combat-v2.webp'
import dalisayShowcaseUrl from '../assets/fighters/dalisay-showcase.webp'
import dalisayWalkUrl from '../assets/fighters/dalisay-walk.webp'
import dalisaySignatureUrl from '../assets/fighters/dalisay-signature.webp'
import nardoUrl from '../assets/fighters/nardo-combat-v2.webp'
import nardoShowcaseUrl from '../assets/fighters/nardo-showcase.webp'
import nardoWalkUrl from '../assets/fighters/nardo-walk.webp'
import nardoSignatureUrl from '../assets/fighters/nardo-signature.webp'
import pilarUrl from '../assets/fighters/pilar-combat-v2.webp'
import pilarShowcaseUrl from '../assets/fighters/pilar-showcase.webp'
import pilarWalkUrl from '../assets/fighters/pilar-walk.webp'
import pilarSignatureUrl from '../assets/fighters/pilar-signature.webp'
import ramonUrl from '../assets/fighters/ramon-combat-v2.webp'
import ramonShowcaseUrl from '../assets/fighters/ramon-showcase.webp'
import ramonWalkUrl from '../assets/fighters/ramon-walk.webp'
import ramonSignatureUrl from '../assets/fighters/ramon-signature.webp'

import liraRevisedSignatureUrl from '../assets/fighters/lira-signature-v2.webp'
import dangalRevisedSignatureUrl from '../assets/fighters/dangal-signature-v2.webp'
import selaRevisedSignatureUrl from '../assets/fighters/sela-signature-v2.webp'
import simoRevisedSignatureUrl from '../assets/fighters/simo-signature-v2.webp'
import inesRevisedSignatureUrl from '../assets/fighters/ines-signature-v2.webp'
import belenRevisedSignatureUrl from '../assets/fighters/belen-signature-v2.webp'
import minaRevisedSignatureUrl from '../assets/fighters/mina-signature-v2.webp'

export type Frame = readonly [left: number, top: number, right: number, bottom: number, footCenter: number, pivotY?: number]
export type Sprite = 'ready' | 'step' | 'crouch' | 'jump' | 'guard' | 'hurt' | `windup-${GuardType}` | `strike-${GuardType}`

type SignatureClip = { url: string; scaleHeight: number; windup: Frame; contact: Frame; effectOrigin?: readonly [number, number] }

const signatureClips: Record<SignaturePose, SignatureClip> = {
  ...byFighter(name => {
    const { url, scaleHeight, frames } = illustration(name).signature
    return { url, scaleHeight, windup: frames.abilityWindup, contact: frames.abilityContact }
  }),
  'courier-cast': {
    url: liraRevisedSignatureUrl,
    scaleHeight: refreshedSprites.signature.Lira.scaleHeight,
    windup: refreshedSprites.signature.Lira.frames[0],
    contact: refreshedSprites.signature.Lira.frames[1],
  },
  'harbor-stamp': {
    url: dangalRevisedSignatureUrl,
    scaleHeight: refreshedSprites.signature.Dangal.scaleHeight,
    windup: refreshedSprites.signature.Dangal.frames[0],
    contact: refreshedSprites.signature.Dangal.frames[1],
  },
  'boat-vault': {
    url: selaRevisedSignatureUrl,
    scaleHeight: refreshedSprites.signature.Sela.scaleHeight,
    windup: refreshedSprites.signature.Sela.frames[0],
    contact: refreshedSprites.signature.Sela.frames[1],
  },
  'porter-rush': {
    url: simoRevisedSignatureUrl,
    scaleHeight: refreshedSprites.signature.Simo.scaleHeight,
    windup: refreshedSprites.signature.Simo.frames[0],
    contact: refreshedSprites.signature.Simo.frames[1],
  },
  'drum-resonance': {
    url: inesRevisedSignatureUrl,
    scaleHeight: refreshedSprites.signature.Ines.scaleHeight,
    windup: refreshedSprites.signature.Ines.frames[0],
    contact: refreshedSprites.signature.Ines.frames[1],
  },
  'forge-slam': {
    url: belenRevisedSignatureUrl,
    scaleHeight: refreshedSprites.signature.Belen.scaleHeight,
    windup: refreshedSprites.signature.Belen.frames[0],
    contact: refreshedSprites.signature.Belen.frames[1],
  },
  'shuttle-rush': {
    url: minaRevisedSignatureUrl,
    scaleHeight: refreshedSprites.signature.Mina.scaleHeight,
    windup: refreshedSprites.signature.Mina.frames[0],
    contact: refreshedSprites.signature.Mina.frames[1],
  },
  'terrace-dive': {
    url: talaSignatureUrl, scaleHeight: 900,
    windup: [32, 44, 728, 697, 289, 637],
    contact: [804, 32, 1760, 709, 1120, 656],
  },
  'terrace-backflip': {
    url: talaSignatureUrl, scaleHeight: 900,
    windup: [41, 751, 719, 1395, 376, 1359],
    contact: [760, 741, 1804, 1405, 1227, 1393],
  },
  'lantern-hook': {
    url: arisSignatureUrl, scaleHeight: 719,
    windup: [185, 58, 847, 777, 514],
    contact: [1059, 26, 1799, 778, 1411],
    effectOrigin: [1754, 160],
  },
  'net-cast': {
    url: kikoSignatureUrl, scaleHeight: 820,
    windup: [183, 21, 877, 701, 526],
    contact: [1109, 36, 2049, 701, 1552],
  },
  'salt-snare': {
    url: tomasSignatureUrl, scaleHeight: 680,
    windup: [28, 28, 789, 708, 560],
    contact: [937, 33, 1819, 708, 1247],
  },
  'rope-lash': {
    url: dalisaySignatureUrl, scaleHeight: 591,
    windup: [24, 24, 516, 704, 295],
    contact: [540, 113, 1275, 704, 785],
  },
  'bell-toll': {
    url: nardoSignatureUrl, scaleHeight: 618,
    windup: [24, 24, 479, 704, 280],
    contact: [503, 86, 1103, 704, 710],
  },
  'incense-dash': {
    url: pilarSignatureUrl, scaleHeight: 680,
    windup: [24, 37, 605, 704, 366],
    contact: [629, 24, 1245, 704, 923],
  },
  'sinawali-slash': {
    url: ramonSignatureUrl, scaleHeight: 617,
    windup: [24, 24, 487, 704, 273],
    contact: [511, 87, 1095, 704, 752],
  },
}

export type MultiFrameClip = {
  /** Image sheet containing the animation frames (HTMLImageElement or lazy Vite asset URL). */
  sheet?: HTMLImageElement | null
  url?: string
  /** Ordered frames [left, top, right, bottom, footCenter] in source sheet pixels. */
  frames: readonly Frame[]
  /** Playback cadence: time-driven FPS for idle/stance loops, or stride-driven distance sync for walk cycles. */
  mode: 'time' | 'stride'
  /** Frames per second when mode === 'time', or full cycle distance in arena pixels when mode === 'stride'. */
  rate: number
  /** Reference body height in source pixels so tall upright weapons never shrink the fighter relative to base komiks art. */
  scaleHeight?: number
}

export type ClipSlot = 'idle' | 'walk'

const frames: Record<CombatName, Record<Sprite, Frame>> = {
  ...byFighter(name => {
    const { stance, combat } = illustration(name)
    return { ...stance.frames, ...combat.frames }
  }),
  Lira: {
    ready: [169, 71, 679, 671, 407],
    step: [1046, 71, 1501, 671, 1243],
    crouch: [1921, 162, 2323, 671, 2133],
    jump: [2772, 129, 3170, 671, 2986],
    guard: [151, 717, 697, 1362, 398],
    hurt: [981, 743, 1565, 1362, 1283],
    'windup-mid': [1825, 767, 2419, 1362, 2105],
    'strike-mid': [2567, 762, 3376, 1362, 2882],
    'windup-low': [165, 1564, 683, 2053, 387],
    'strike-low': [878, 1482, 1668, 2053, 1222],
    'windup-overhead': [1837, 1402, 2408, 2053, 2096],
    'strike-overhead': [2667, 1429, 3275, 2053, 2951],
  },
  Dangal: {
    ready: [41, 34, 631, 674, 327],
    step: [730, 28, 1341, 674, 1024],
    crouch: [1432, 140, 2069, 674, 1686],
    jump: [2189, 43, 2726, 674, 2421],
    guard: [64, 702, 607, 1376, 335],
    hurt: [743, 719, 1327, 1376, 1015],
    'windup-mid': [1427, 736, 2075, 1376, 1769],
    'strike-mid': [2103, 748, 2813, 1376, 2333],
    'windup-low': [28, 1616, 644, 2190, 360],
    'strike-low': [672, 1621, 1399, 2190, 938],
    'windup-overhead': [1433, 1464, 2069, 2190, 1757],
    'strike-overhead': [2135, 1404, 2781, 2190, 2408],
  },
  Sela: {
    ready: [186, 80, 608, 760, 418],
    step: [937, 80, 1447, 760, 1175],
    crouch: [1731, 190, 2243, 760, 2030],
    jump: [2533, 152, 3032, 760, 2779],
    guard: [155, 881, 640, 1540, 448],
    hurt: [931, 875, 1454, 1540, 1238],
    'windup-mid': [1724, 860, 2251, 1540, 1976],
    'strike-mid': [2405, 895, 3160, 1540, 2782],
    'windup-low': [149, 1811, 646, 2320, 436],
    'strike-low': [859, 1695, 1526, 2320, 1199],
    'windup-overhead': [1710, 1580, 2265, 2320, 2022],
    'strike-overhead': [2482, 1764, 3082, 2320, 2780],
  },
  Simo: {
    ready: [95, 47, 677, 709, 372],
    step: [852, 47, 1466, 709, 1206],
    crouch: [1656, 157, 2208, 709, 1957],
    jump: [2504, 127, 2907, 709, 2694],
    guard: [109, 773, 663, 1438, 408],
    hurt: [910, 773, 1409, 1438, 1185],
    'windup-mid': [1638, 776, 2227, 1438, 1909],
    'strike-mid': [2339, 776, 3072, 1438, 2684],
    'windup-low': [95, 1616, 678, 2167, 417],
    'strike-low': [837, 1650, 1482, 2167, 1214],
    'windup-overhead': [1645, 1478, 2219, 2167, 1929],
    'strike-overhead': [2410, 1532, 3001, 2167, 2764],
  },
  Ines: {
    ready: [186, 116, 536, 740, 349],
    step: [855, 119, 1314, 740, 1089],
    crouch: [1580, 181, 2035, 740, 1823],
    jump: [2248, 182, 2813, 740, 2508],
    guard: [189, 882, 534, 1504, 365],
    hurt: [885, 895, 1283, 1504, 1100],
    'windup-mid': [1564, 888, 2051, 1504, 1771],
    'strike-mid': [2193, 908, 2868, 1504, 2479],
    'windup-low': [121, 1715, 602, 2268, 365],
    'strike-low': [769, 1698, 1399, 2268, 1083],
    'windup-overhead': [1578, 1552, 2036, 2268, 1788],
    'strike-overhead': [2287, 1602, 2774, 2268, 2533],
  },
  Belen: {
    ready: [92, 28, 567, 698, 329],
    step: [777, 28, 1210, 698, 992],
    crouch: [1431, 221, 1886, 698, 1674],
    jump: [2103, 125, 2566, 698, 2215],
    guard: [41, 726, 618, 1392, 329],
    hurt: [719, 740, 1268, 1392, 993],
    'windup-mid': [1357, 755, 1960, 1392, 1659],
    'strike-mid': [1988, 751, 2682, 1392, 2302],
    'windup-low': [28, 1500, 631, 2108, 330],
    'strike-low': [659, 1584, 1329, 2108, 959],
    'windup-overhead': [1371, 1420, 1945, 2108, 1657],
    'strike-overhead': [2016, 1510, 2653, 2108, 2284],
  },
  Kiko: {
    ready: [45, 28, 572, 698, 305],
    step: [717, 28, 1248, 698, 959],
    crouch: [1421, 246, 1964, 698, 1662],
    jump: [2133, 156, 2625, 698, 2273],
    guard: [28, 726, 589, 1384, 308],
    hurt: [716, 736, 1250, 1384, 976],
    'windup-mid': [1377, 763, 2009, 1384, 1709],
    'strike-mid': [2037, 759, 2722, 1384, 2331],
    'windup-low': [33, 1491, 583, 2098, 307],
    'strike-low': [617, 1624, 1349, 2098, 959],
    'windup-overhead': [1380, 1412, 2005, 2098, 1714],
    'strike-overhead': [2053, 1503, 2706, 2098, 2370],
  },
  Mina: {
    ready: [42, 34, 571, 704, 306],
    step: [729, 28, 1174, 704, 951],
    crouch: [1384, 196, 1826, 704, 1590],
    jump: [2063, 182, 2476, 704, 2209],
    guard: [34, 732, 578, 1374, 306],
    hurt: [697, 742, 1206, 1374, 951],
    'windup-mid': [1319, 748, 1892, 1374, 1605],
    'strike-mid': [1920, 746, 2619, 1374, 2208],
    'windup-low': [28, 1452, 585, 2088, 306],
    'strike-low': [613, 1576, 1291, 2088, 940],
    'windup-overhead': [1320, 1402, 1891, 2088, 1604],
    'strike-overhead': [2000, 1490, 2538, 2088, 2248],
  },
  Aris: {
    ready: [67, 28, 556, 698, 311],
    step: [748, 30, 1182, 698, 954],
    crouch: [1407, 192, 1874, 698, 1651],
    jump: [2132, 168, 2548, 698, 2246],
    guard: [28, 726, 596, 1370, 312],
    hurt: [683, 732, 1247, 1370, 965],
    'windup-mid': [1334, 734, 1948, 1370, 1640],
    'strike-mid': [1976, 742, 2704, 1370, 2300],
    'windup-low': [29, 1456, 595, 2078, 311],
    'strike-low': [624, 1566, 1306, 2078, 944],
    'windup-overhead': [1337, 1398, 1945, 2078, 1641],
    'strike-overhead': [2012, 1498, 2667, 2078, 2298],
  },
  Tala: {
    ready: [56, 38, 567, 708, 308],
    step: [745, 28, 1221, 708, 945],
    crouch: [1390, 210, 1970, 708, 1648],
    jump: [2092, 177, 2631, 708, 2266],
    guard: [41, 736, 582, 1386, 311],
    hurt: [696, 757, 1270, 1386, 970],
    'windup-mid': [1377, 779, 1983, 1386, 1691],
    'strike-mid': [2019, 773, 2704, 1386, 2313],
    'windup-low': [28, 1490, 596, 2086, 311],
    'strike-low': [624, 1573, 1342, 2086, 981],
    'windup-overhead': [1370, 1414, 1991, 2086, 1694],
    'strike-overhead': [2051, 1502, 2672, 2086, 2361],
  },
  Tomas: {
    ready: [110, 28, 610, 688, 358],
    step: [878, 61, 1357, 688, 1072],
    crouch: [1563, 238, 2171, 688, 1907],
    jump: [2299, 145, 2893, 688, 2489],
    guard: [105, 716, 615, 1415, 359],
    hurt: [854, 747, 1381, 1415, 1126],
    'windup-mid': [1550, 755, 2184, 1415, 1825],
    'strike-mid': [2220, 776, 2972, 1415, 2472],
    'windup-low': [28, 1548, 692, 2149, 415],
    'strike-low': [720, 1617, 1515, 2149, 1082],
    'windup-overhead': [1543, 1443, 2192, 2149, 1909],
    'strike-overhead': [2249, 1531, 2942, 2149, 2546],
  },
  Dalisay: {
    ready: [107, 24, 468, 674, 252],
    step: [682, 116, 1255, 674, 1084],
    crouch: [1477, 219, 1813, 674, 1652],
    jump: [2111, 148, 2521, 674, 2312],
    guard: [81, 717, 494, 1329, 278],
    hurt: [724, 698, 1212, 1329, 914],
    'windup-mid': [1385, 750, 1905, 1329, 1684],
    'strike-mid': [1929, 758, 2703, 1329, 2151],
    'windup-low': [24, 1542, 552, 1999, 343],
    'strike-low': [576, 1527, 1361, 1999, 826],
    'windup-overhead': [1391, 1353, 1898, 1999, 1695],
    'strike-overhead': [1998, 1445, 2633, 1999, 2212],
  },
  Nardo: {
    ready: [25, 24, 558, 674, 255],
    step: [604, 74, 1244, 674, 891],
    crouch: [1297, 161, 1903, 674, 1543],
    jump: [1992, 85, 2618, 674, 2174],
    guard: [75, 698, 507, 1384, 289],
    hurt: [683, 736, 1165, 1384, 895],
    'windup-mid': [1289, 744, 1911, 1384, 1523],
    'strike-mid': [1935, 752, 2676, 1384, 2147],
    'windup-low': [24, 1564, 559, 2117, 341],
    'strike-low': [583, 1554, 1265, 2117, 807],
    'windup-overhead': [1317, 1408, 1882, 2117, 1678],
    'strike-overhead': [1997, 1528, 2613, 2117, 2201],
  },
  Pilar: {
    ready: [52, 24, 511, 674, 288],
    step: [624, 94, 1182, 674, 989],
    crouch: [1283, 200, 1746, 674, 1509],
    jump: [1897, 45, 2383, 674, 1987],
    guard: [46, 702, 516, 1340, 288],
    hurt: [669, 698, 1137, 1340, 917],
    'windup-mid': [1268, 723, 1762, 1340, 1537],
    'strike-mid': [1786, 751, 2495, 1340, 2032],
    'windup-low': [24, 1561, 539, 2014, 301],
    'strike-low': [563, 1536, 1244, 2014, 776],
    'windup-overhead': [1294, 1364, 1735, 2014, 1399],
    'strike-overhead': [1873, 1403, 2408, 2014, 2086],
  },
  Ramon: {
    ready: [24, 38, 517, 688, 246],
    step: [638, 119, 1199, 688, 755],
    crouch: [1326, 183, 1780, 688, 1601],
    jump: [1940, 24, 2457, 688, 1988],
    guard: [33, 742, 507, 1384, 271],
    hurt: [679, 726, 1157, 1384, 865],
    'windup-mid': [1320, 712, 1786, 1384, 1564],
    'strike-mid': [1810, 784, 2587, 1384, 2066],
    'windup-low': [37, 1551, 503, 2108, 277],
    'strike-low': [541, 1613, 1296, 2108, 741],
    'windup-overhead': [1329, 1408, 1777, 2108, 1551],
    'strike-overhead': [1875, 1416, 2521, 2108, 2105],
  },
}

const images = new Map<string, HTMLImageElement>()

// A complete download can still have a pending decode. Never bake such a frame
// into the stage lighting cache, including images requested by the picker first.
const decoding = new WeakMap<HTMLImageElement, Promise<boolean>>()
function loadArt(url: string) {
  if (typeof Image === 'undefined') return null
  const cached = images.get(url)
  if (cached) return cached
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  if (image.decode) {
    const ready = image.decode().then(() => true, () => false)
    decoding.set(image, ready)
    void ready.then(() => {
      // Clear pending decode even on failure so vector fallback activates instead of hiding the fighter forever.
      decoding.delete(image)
    })
  }
  images.set(url, image)
  return image
}

const sheets: Record<CombatName, string> = {
  ...byFighter(name => illustration(name).stance.url),
  Lira: liraUrl,
  Dangal: dangalUrl,
  Sela: selaUrl,
  Simo: simoUrl,
  Ines: inesUrl,
  Belen: belenUrl,
  Kiko: kikoUrl,
  Mina: minaUrl,
  Aris: arisUrl,
  Tala: talaUrl,
  Tomas: tomasUrl,
  Dalisay: dalisayUrl,
  Nardo: nardoUrl,
  Pilar: pilarUrl,
  Ramon: ramonUrl,
}

const showcase: Record<CombatName, { url: string; frame: Frame; anchorX: number; anchorY: number }> = {
  ...byFighter(name => {
    const { url, frames: cells, size } = illustration(name).showcase
    const [, , , bottom, center, feet = bottom] = cells.showcase
    return { url, frame: frames[name].ready, anchorX: center / size[0], anchorY: feet / size[1] }
  }),
  Lira: { url: liraShowcaseUrl, frame: frames.Lira.ready, anchorX: .50, anchorY: .992 },
  Dangal: { url: dangalShowcaseUrl, frame: frames.Dangal.ready, anchorX: .48, anchorY: .992 },
  Sela: { url: selaShowcaseUrl, frame: frames.Sela.ready, anchorX: .46, anchorY: .997 },
  Simo: { url: simoShowcaseUrl, frame: frames.Simo.ready, anchorX: .48, anchorY: .996 },
  Ines: { url: inesShowcaseUrl, frame: frames.Ines.ready, anchorX: .50, anchorY: .997 },
  Belen: { url: belenShowcaseUrl, frame: frames.Belen.ready, anchorX: 0.5, anchorY: 0.9963 },
  Kiko: { url: kikoShowcaseUrl, frame: frames.Kiko.ready, anchorX: 0.495, anchorY: 0.9961 },
  Mina: { url: minaShowcaseUrl, frame: frames.Mina.ready, anchorX: 0.5, anchorY: 0.9961 },
  Aris: { url: arisShowcaseUrl, frame: frames.Aris.ready, anchorX: 0.5, anchorY: 0.9962 },
  Tala: { url: talaShowcaseUrl, frame: frames.Tala.ready, anchorX: 0.4951, anchorY: 0.9962 },
  Tomas: { url: tomasShowcaseUrl, frame: frames.Tomas.ready, anchorX: 0.4985, anchorY: 0.996 },
  Dalisay: { url: dalisayShowcaseUrl, frame: frames.Dalisay.ready, anchorX: 0.48, anchorY: 0.994 },
  Nardo: { url: nardoShowcaseUrl, frame: frames.Nardo.ready, anchorX: 0.49, anchorY: 0.995 },
  Pilar: { url: pilarShowcaseUrl, frame: frames.Pilar.ready, anchorX: 0.50, anchorY: 0.995 },
  Ramon: { url: ramonShowcaseUrl, frame: frames.Ramon.ready, anchorX: 0.50, anchorY: 0.995 },
}
const showcaseEcho = { url: echoShowcaseUrl, frame: frames.Lira['strike-mid'], anchorX: .40, anchorY: .988 }

export async function preloadFighter(name: FighterName) {
  const required = newcomer(name)
    ? Object.values(illustration(name)).map(sheet => sheet.url)
    : [sheets[name], showcase[name].url]
  const ready = await Promise.all(required.map(async url => {
    const cached = images.get(url)
    if (cached?.complete && !cached.naturalWidth) images.delete(url)
    const image = loadArt(url)
    if (!image) return false
    image.fetchPriority = 'high'
    const ready = await (decoding.get(image) ?? (image.complete && image.naturalWidth > 0))
    if (!ready && images.get(url) === image) images.delete(url)
    return ready
  }))
  if (!ready.every(Boolean)) return false
  // Start optional art during the loading screen, before the first step or skill.
  // A failed strip can fall back to the base sheet and retry on the next match.
  const { ability, special } = fighters[name].moves
  const urls = new Set([multiFrameClips[name]?.walk?.url, techniqueSheets[name].url])
  for (const move of [ability, special]) {
    if (move.signaturePose) urls.add(signatureClips[move.signaturePose].url)
  }
  for (const url of urls) {
    if (!url) continue
    const image = loadArt(url)
    if (!image) continue
    void decoding.get(image)?.then(ok => {
      if (!ok && images.get(url) === image) images.delete(url)
    })
  }
  return true
}

const echoes = new Map<Frame | HTMLImageElement, HTMLCanvasElement>()
const ECHO_PIXEL_BUDGET = 16 * 1024 * 1024
let echoPixels = 0
const litFrames = new Map<string, HTMLCanvasElement>()
let litFramesStage: StageId | null = null
let fxScratch: HTMLCanvasElement | null = null
let flashScratch: HTMLCanvasElement | null = null
// Preserve the full crop through lighting, including wide strikes. Budget by RGBA pixels
// so a handful of large portraits can't crowd memory or trigger a full cache flush.
export const DESKTOP_LIT_PIXEL_BUDGET = 32 * 1024 * 1024
export const MOBILE_LIT_PIXEL_BUDGET = 18 * 1024 * 1024
let litPixelBudget = DESKTOP_LIT_PIXEL_BUDGET
let litPixels = 0

function clearLitFrames() {
  for (const frame of litFrames.values()) {
    frame.width = 0
    frame.height = 0
  }
  litFrames.clear()
  litPixels = 0
}

function evictOldestLitFrame() {
  const oldest = litFrames.entries().next().value
  if (!oldest) return
  const [key, frame] = oldest
  litFrames.delete(key)
  litPixels -= frame.width * frame.height
  frame.width = 0
  frame.height = 0
}

export function litSpriteBudget() {
  return litPixelBudget
}

export function setLitSpriteBudget(mobile: boolean) {
  litPixelBudget = mobile ? MOBILE_LIT_PIXEL_BUDGET : DESKTOP_LIT_PIXEL_BUDGET
  while (litPixels > litPixelBudget && litFrames.size > 0) evictOldestLitFrame()
}

function litKey(sheet: HTMLImageElement, facing: 1 | -1, alternate: boolean, x: number, y: number, w: number, h: number) {
  return `${alternate ? '2' : '1'}:${facing}:${x},${y},${w},${h}:${sheet.src}`
}

const MAX_FLASH_DIM = 360
const spritePadding = 3

/**
 * Registry for multi-frame drawn animation sheets (e.g. 6-frame idle loops & 6-frame walk cycles).
 * Drop in new sheets here once generated; fighters without a registered clip fall back cleanly
 * to their single-frame komiks keyframe with zero distortion.
 */
const multiFrameClips: Partial<Record<CombatName, Partial<Record<ClipSlot, MultiFrameClip>>>> = {
  ...byFighter(name => {
    const { url, frames, scaleHeight } = illustration(name).walk
    return { walk: { url, frames: poses.walk.map(key => frames[key]), scaleHeight,
      mode: 'stride' as const, rate: kits[name].strideLength * 2 } }
  }),
  Lira: {
    walk: {
      url: liraWalkUrl,
      frames: refreshedSprites.walk.Lira.frames,
      mode: 'stride',
      rate: 94,
      scaleHeight: refreshedSprites.walk.Lira.scaleHeight,
    },
  },
  Dangal: {
    walk: {
      url: dangalWalkUrl,
      frames: [
        [16, 44, 728, 804, 354],
        [744, 68, 1440, 804, 1066],
        [1456, 16, 2070, 804, 1734],
        [2086, 26, 2786, 804, 2426],
        [2802, 58, 3492, 804, 3122],
        [3508, 22, 4182, 804, 3818],
      ],
      mode: 'stride',
      rate: 102,
      scaleHeight: 772,
    },
  },
  Sela: {
    walk: {
      url: selaWalkUrl,
      frames: [
        [16, 40, 600, 818, 296],
        [616, 78, 1090, 818, 890],
        [1106, 18, 1428, 818, 1250],
        [1444, 30, 1930, 818, 1698],
        [1946, 70, 2434, 818, 2238],
        [2450, 16, 2780, 818, 2618],
      ],
      mode: 'stride',
      rate: 88,
      scaleHeight: 784,
    },
  },
  Simo: {
    walk: {
      url: simoWalkUrl,
      frames: [
        [16, 34, 570, 808, 300],
        [586, 118, 1176, 808, 866],
        [1192, 16, 1652, 808, 1386],
        [1668, 22, 2164, 808, 1880],
        [2180, 98, 2764, 808, 2476],
        [2780, 20, 3258, 808, 2988],
      ],
      mode: 'stride',
      rate: 102,
      scaleHeight: 780,
    },
  },
  Ines: {
    walk: {
      url: inesWalkUrl,
      frames: [
        [16, 52, 510, 828, 274],
        [526, 64, 950, 828, 734],
        [966, 24, 1378, 828, 1164],
        [1394, 20, 1878, 828, 1636],
        [1894, 30, 2354, 828, 2120],
        [2370, 16, 2774, 828, 2550],
      ],
      mode: 'stride',
      rate: 98,
      scaleHeight: 808,
    },
  },
  Belen: {
    walk: {
      url: belenWalkUrl,
      frames: [
        [16, 28, 530, 804, 272],
        [546, 51, 1034, 804, 788],
        [1050, 16, 1381, 804, 1181],
        [1397, 28, 1913, 804, 1655],
        [1929, 53, 2410, 804, 2160],
        [2426, 18, 2759, 804, 2564],
      ],
      mode: 'stride',
      rate: 100,
      scaleHeight: 776,
    },
  },
  Kiko: {
    walk: {
      url: kikoWalkUrl,
      frames: [
        [16, 33, 580, 804, 257],
        [596, 68, 1179, 804, 862],
        [1195, 18, 1715, 804, 1387],
        [1731, 35, 2299, 804, 1974],
        [2315, 73, 2908, 804, 2567],
        [2924, 16, 3440, 804, 3094],
      ],
      mode: 'stride',
      rate: 98,
      scaleHeight: 776,
    },
  },
  Mina: {
    walk: {
      url: minaWalkUrl,
      frames: [
        [16, 32, 535, 804, 275],
        [551, 47, 1049, 804, 799],
        [1065, 20, 1465, 804, 1205],
        [1481, 28, 1983, 804, 1731],
        [1999, 45, 2493, 804, 2239],
        [2509, 16, 2911, 804, 2664],
      ],
      mode: 'stride',
      rate: 88,
      scaleHeight: 776,
    },
  },
  Aris: {
    walk: {
      url: arisWalkUrl,
      frames: [
        [16, 34, 508, 804, 250],
        [524, 45, 920, 804, 688],
        [936, 20, 1308, 804, 1128],
        [1324, 36, 1823, 804, 1560],
        [1839, 41, 2242, 804, 2001],
        [2258, 16, 2636, 804, 2458],
      ],
      mode: 'stride',
      rate: 96,
      scaleHeight: 776,
    },
  },
  Tala: {
    walk: {
      url: talaWalkUrl,
      frames: refreshedSprites.walk.Tala.frames,
      mode: 'stride',
      rate: 92,
      scaleHeight: refreshedSprites.walk.Tala.scaleHeight,
    },
  },
  Tomas: {
    walk: {
      url: tomasWalkUrl,
      frames: [
        [16, 27, 620, 804, 318],
        [636, 42, 1218, 804, 876],
        [1234, 22, 1794, 804, 1438],
        [1810, 29, 2421, 804, 2109],
        [2437, 38, 3022, 804, 2682],
        [3038, 18, 3598, 804, 3225],
      ],
      mode: 'stride',
      rate: 98,
      scaleHeight: 775,
    },
  },
  Dalisay: {
    walk: {
      url: dalisayWalkUrl,
      frames: [
        [16, 23, 369, 798, 199],
        [385, 18, 594, 798, 490],
        [610, 18, 839, 798, 726],
        [855, 23, 1225, 798, 1052],
        [1241, 16, 1463, 798, 1348],
        [1479, 18, 1709, 798, 1594],
      ],
      mode: 'stride',
      rate: 100,
      scaleHeight: 775,
    },
  },
  Nardo: {
    walk: {
      url: nardoWalkUrl,
      frames: [
        [16, 24, 407, 799, 186],
        [423, 39, 811, 799, 557],
        [827, 16, 1210, 799, 964],
        [1226, 17, 1651, 799, 1421],
        [1667, 22, 2048, 799, 1837],
        [2064, 19, 2442, 799, 2214],
      ],
      mode: 'stride',
      rate: 100,
      scaleHeight: 775,
    },
  },
  Pilar: {
    walk: {
      url: pilarWalkUrl,
      frames: [
        [16, 31, 413, 806, 211],
        [429, 56, 762, 806, 576],
        [778, 18, 1109, 806, 922],
        [1125, 33, 1478, 806, 1292],
        [1494, 57, 1853, 806, 1615],
        [1869, 16, 2205, 806, 2008],
      ],
      mode: 'stride',
      rate: 96,
      scaleHeight: 775,
    },
  },
  Ramon: {
    walk: {
      url: ramonWalkUrl,
      frames: [
        [16, 32, 324, 807, 176],
        [340, 33, 659, 807, 492],
        [675, 16, 983, 807, 820],
        [999, 33, 1308, 807, 1157],
        [1324, 33, 1643, 807, 1475],
        [1659, 17, 1967, 807, 1813],
      ],
      mode: 'stride',
      rate: 98,
      scaleHeight: 775,
    },
  },
}

export function getMultiFrameClip(name: FighterName, slot: ClipSlot): MultiFrameClip | undefined {
  return multiFrameClips[name]?.[slot]
}

/** Selects the active frame index for a time-driven (idle) or stride-driven (walk) multi-frame clip. */
export function selectClipFrameIndex(
  frameCount: number,
  mode: 'time' | 'stride',
  rate: number,
  timeSeconds: number,
  strideDistance: number,
  phaseOffset = 0,
  reverse = false,
): number {
  if (frameCount <= 1 || rate <= 0) return 0
  const raw = mode === 'stride'
    ? (strideDistance / rate) * frameCount
    : (timeSeconds + phaseOffset) * rate
  const wrapped = ((Math.floor(raw) % frameCount) + frameCount) % frameCount
  return reverse ? (frameCount - wrapped) % frameCount : wrapped
}

function activeClipFor(fighter: Fighter, pose: Pose, reduced: boolean): { clip: MultiFrameClip; slot: ClipSlot } | null {
  if (reduced) return null
  const registry = multiFrameClips[fighter.name]
  if (!registry) return null

  const footwork = fighter.footwork
  const showingStep = footwork?.phase === 'brake'
    ? footwork.age < Math.floor(footworkProfiles[fighter.name].brake / 2) && fighter.stride > footwork.origin
    : fighter.walking
  const dashingStep = Boolean(fighter.dash && pose === 'step')
  if ((showingStep || dashingStep) && !fighter.attack && fighter.lift === 0 && (pose === 'ready' || pose === 'step') && registry.walk && registry.walk.frames.length > 1) {
    return { clip: registry.walk, slot: 'walk' }
  }
  const standingIdle = pose === 'ready' && !fighter.walking && !fighter.dash && !fighter.attack && fighter.lift === 0 && fighter.landing === 0
  if (standingIdle && registry.idle && registry.idle.frames.length > 1) {
    return { clip: registry.idle, slot: 'idle' }
  }
  return null
}

/** A drawn step already contains the foot swing. Carry the simulated hip
 * load, shoulder roll and braking inertia without advancing the sandals twice. */
export function walkingRig(rig: StanceRig): StanceRig {
  return {
    hipShiftX: rig.hipShiftX * .68,
    kneeDrop: rig.kneeDrop * .72,
    upperPitch: Math.max(-.046, Math.min(.046, rig.upperPitch * .52)),
    breathY: rig.breathY,
    legSwing: 0,
    turnScaleX: rig.turnScaleX,
  }
}

/** Grounded skill cels carry damped hip drive, knee load and torso pitch so
 * bespoke technique/signature poses flow smoothly instead of freezing rigid.
 * Airborne, vaulting, and throw cels keep their hand-drawn silhouette unbent. */
export function skillRig(fighter: Fighter, rig: StanceRig): StanceRig {
  const move = fighter.attack?.move
  if (fighter.lift > 8 || move?.vault || move?.throwDistance || fighter.attack?.airborne) {
    return { ...ZERO_RIG, turnScaleX: rig.turnScaleX }
  }
  return {
    hipShiftX: Math.max(-7, Math.min(7, rig.hipShiftX * .52)),
    kneeDrop: Math.max(-3, Math.min(7, rig.kneeDrop * .48)),
    upperPitch: Math.max(-.048, Math.min(.048, rig.upperPitch * .55)),
    breathY: (rig.breathY ?? 0) * .5,
    legSwing: 0,
    turnScaleX: rig.turnScaleX,
  }
}

function plantedWalkFrame(count: number, index: number, backward: boolean): number {
  // The six-frame strips put the passing pose at the end of each three-frame step.
  if (count === 6 && index % 3 === 2) return (index + (backward ? -1 : 1)) % count
  return index
}

function antiAirContact(name: FighterName): Sprite {
  // These two overhead contact drawings already angle their weapons up.
  return name === 'Lira' || name === 'Ines' ? 'strike-overhead' : 'strike-mid'
}

export function spriteFor(fighter: Fighter, pose: Pose): Sprite {
  const attack = fighter.attack
  if (attack && attack.age < 0) return attack.airborne ? 'jump' : 'ready'
  if (attack?.move.decoy && !attack.move.damage) {
    if (fighter.lift > 0) return 'jump'
    return attack.age < attack.move.startup + 5 ? 'crouch' : 'ready'
  }
  if (pose === 'recover' && attack?.move.throwDistance && attack.contact === 'hit') {
    const elapsed = attack.age - attack.move.startup
    if (elapsed < 7) return 'windup-overhead'
    if (elapsed < 12) return 'strike-overhead'
    if (elapsed < 18) return 'windup-low'
    return elapsed < 24 ? 'guard' : 'ready'
  }
  if (pose === 'recover' && attack?.move.throwDistance) {
    const progress = (attack.age - attack.move.startup - attack.move.active) / attack.move.recovery
    return progress < .45 ? 'guard' : 'ready'
  }
  if (pose === 'windup') {
    if (attack?.move.counterStance && attack.age >= 1 && attack.age <= attack.move.counterStance.window) return 'guard'
    if (attack?.move.vault && fighter.lift > 22) return 'jump'
    if (attack?.move.rising) return attack.age < 4 ? 'strike-low' : 'windup-low'
    if (attack?.move.trajectory === 'antiAir') return 'windup-overhead'
    return `windup-${attack?.move.guard ?? 'mid'}`
  }
  if (pose === 'strike' || pose === 'recover') {
    const contact: Sprite = attack?.move.trajectory === 'antiAir' ? antiAirContact(fighter.name) : `strike-${attack?.move.guard ?? 'mid'}`
    if (pose === 'strike') return contact
    if (!attack) return 'ready'

    const { move, age } = attack
    const progress = (age - move.startup - move.active) / move.recovery
    if (move.signaturePose && move.vault && progress < .57) return 'crouch'
    if (progress < .25) return contact
    // Grounded signature and full-technique skills recover directly to the high-resolution
    // showcase stance instead of flashing a lower-resolution combat grid frame mid-recovery.
    if (move.signaturePose || move.trap || (move.skillVfx === 'wave' && move.projectile)) return 'ready'
    if (progress < .57) return move.guard === 'low' ? 'crouch' : 'guard'
    return 'ready'
  }
  return pose
}

export function loadedTechnique(fighter: Fighter, pose: Pose, tightening = false) {
  const cel = techniqueFrameFor(fighter, pose, tightening)
  if (!cel) return
  const sheet = loadArt(techniqueSheets[fighter.name].url)
  if (sheet?.complete && sheet.naturalWidth && !decoding.has(sheet)) return { sheet, cel }
}

export function signatureFrameFor(fighter: Fighter, pose: Pose) {
  const attack = fighter.attack
  if (!attack?.move.signaturePose || attack.age < 0) return
  const clip = signatureClips[attack.move.signaturePose]

  if (pose === 'windup' && (!attack.move.vault || fighter.lift > 22)) return { clip, frame: clip.windup }
  if (pose === 'strike' || (pose === 'recover' && spriteFor(fighter, pose).startsWith('strike-'))) {
    return { clip, frame: clip.contact }
  }
}

export function signatureEffectPosition(fighter: Fighter, figureScale: number) {
  const pose = fighter.attack?.move.signaturePose
  if (!pose) return
  const { effectOrigin, contact, scaleHeight } = signatureClips[pose]
  if (!effectOrigin) return
  const [, , , bottom, pivotX, pivotY = bottom] = contact
  const scale = fighters[fighter.name].height / scaleHeight * figureScale
  return {
    x: fighter.x + (effectOrigin[0] - pivotX) * scale * fighter.facing,
    y: arena.floor - fighter.lift + (effectOrigin[1] - pivotY) * scale,
  }
}

function tintEcho(sheet: HTMLImageElement, key: Frame | HTMLImageElement, x: number, y: number, w: number, h: number) {
  const existing = echoes.get(key)
  if (existing) {
    echoes.delete(key)
    echoes.set(key, existing)
    return existing
  }
  const sprite = document.createElement('canvas')
  sprite.width = w
  sprite.height = h
  const ctx = sprite.getContext('2d')
  if (!ctx) return null
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(sheet, x, y, w, h, 0, 0, w, h)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = '#c6a1fcba'
  ctx.fillRect(0, 0, w, h)
  const pixels = w * h
  while (echoPixels + pixels > ECHO_PIXEL_BUDGET && echoes.size > 0) {
    const [oldest, oldCanvas] = echoes.entries().next().value!
    echoes.delete(oldest)
    echoPixels -= oldCanvas.width * oldCanvas.height
    oldCanvas.width = 0
    oldCanvas.height = 0
  }
  echoPixels += pixels
  echoes.set(key, sprite)
  return sprite
}

function getGrowScratch(existing: HTMLCanvasElement | null, width: number, height: number): HTMLCanvasElement {
  const canvas = existing ?? document.createElement('canvas')
  if (canvas.width < width) canvas.width = Math.max(width, Math.ceil(canvas.width * 1.25))
  if (canvas.height < height) canvas.height = Math.max(height, Math.ceil(canvas.height * 1.25))
  return canvas
}

function getFxScratch(width: number, height: number) {
  fxScratch = getGrowScratch(fxScratch, width, height)
  return fxScratch
}

function buildCombatFlashCanvas(
  sheet: HTMLImageElement,
  sx: number,
  sy: number,
  w: number,
  h: number,
  flash: CombatFlashSpec,
) {
  if (typeof document === 'undefined') return null
  const down = Math.min(1, MAX_FLASH_DIM / Math.max(w, h))
  const tw = Math.max(1, Math.round(w * down))
  const th = Math.max(1, Math.round(h * down))
  flashScratch = getGrowScratch(flashScratch, tw, th)
  const fCtx = flashScratch.getContext('2d')
  if (!fCtx) return null
  fCtx.imageSmoothingEnabled = true
  fCtx.imageSmoothingQuality = 'low'
  fCtx.globalCompositeOperation = 'source-over'
  fCtx.clearRect(0, 0, tw, th)
  fCtx.drawImage(sheet, sx, sy, w, h, 0, 0, tw, th)
  fCtx.globalCompositeOperation = 'source-in'
  fCtx.fillStyle = flash.color
  fCtx.fillRect(0, 0, tw, th)
  if (flash.mode === 'rim') {
    const resScale = Math.max(1, th / 320)
    fCtx.globalCompositeOperation = 'destination-out'
    fCtx.drawImage(sheet, sx, sy, w, h, -3.4 * resScale, 1.1 * resScale, tw, th)
  }
  return { canvas: flashScratch, w: tw, h: th }
}

// Remaining Wave 3 combat & walk sheets have noticeably softer raw strokes than their showcase/keys sheets.
const softStrokeFighters = new Set<FighterName>(['Dalisay', 'Nardo', 'Pilar', 'Ramon'])

function inkTuningFor(sheet: HTMLImageElement, fighterName: FighterName): readonly [gain: number, maxDelta: number] | null {
  const isCombat = sheet === images.get(sheets[fighterName])
  const walkUrl = multiFrameClips[fighterName]?.walk?.url
  const isWalk = Boolean(walkUrl && sheet === images.get(walkUrl))
  if (!isCombat && !isWalk) return null
  return softStrokeFighters.has(fighterName) ? [.75, 18] : [.42, 12]
}

/**
 * Composites and caches a stage-lit komiks fighter frame:
 * 1) Crisp hand-inked artwork (+ optional mirror-match P2 ink-wash colorway).
 * 2) Stage-matched ambient grading strictly inside sprite alpha (preserving deep ink blacks).
 * 3) Hard-edged directional komiks cel-rim highlight facing the arena's true light source.
 */
function shadeStageSprite(
  sheet: HTMLImageElement,
  fighterName: FighterName,
  stage: StageId,
  facing: 1 | -1,
  sx: number,
  sy: number,
  w: number,
  h: number,
  alternatePalette = false,
) {
  if (typeof document === 'undefined') return null
  if (litFramesStage !== stage) {
    clearLitFrames()
    litFramesStage = stage
  }
  const key = litKey(sheet, facing, alternatePalette, sx, sy, w, h)
  const cached = litFrames.get(key)
  if (cached) {
    litFrames.delete(key)
    litFrames.set(key, cached)
    return cached
  }

  // Every fighter sheet now ships at native high resolution — keep native pixels and never scale the world crop.
  const outW = w
  const outH = h
  const out = document.createElement('canvas')
  out.width = outW
  out.height = outH
  const outCtx = out.getContext('2d')
  const scratch = getFxScratch(outW, outH)
  const fxCtx = scratch.getContext('2d')
  if (!outCtx || !fxCtx) return null

  const profile = stageLightingProfiles[stage]
  const mirror = alternatePalette ? mirrorMatchPaletteFor(fighterName) : null
  const resScale = Math.max(1, outH / 320)
  outCtx.imageSmoothingEnabled = true
  outCtx.imageSmoothingQuality = 'high'
  fxCtx.imageSmoothingEnabled = true
  fxCtx.imageSmoothingQuality = 'low'

  // 1. Resolve fine ink only on cache misses, before lighting and palette changes.
  //    Matches line crispness across showcase, walk, and combat sheets at zero per-frame cost.
  outCtx.globalCompositeOperation = 'source-over'
  outCtx.globalAlpha = 1
  const inkTuning = inkTuningFor(sheet, fighterName)
  const ink = inkTuning ? inkSource(sheet, sx, sy, w, h, inkTuning[0], inkTuning[1]) : null
  if (ink) outCtx.drawImage(ink, 0, 0, w, h, 0, 0, outW, outH)
  else outCtx.drawImage(sheet, sx, sy, w, h, 0, 0, outW, outH)

  // 2. Optional mirror-match P2 komiks ink-wash colorway (preserves luminance & deep ink blacks).
  if (mirror) {
    fxCtx.globalCompositeOperation = 'source-over'
    fxCtx.clearRect(0, 0, outW, outH)
    fxCtx.drawImage(sheet, sx, sy, w, h, 0, 0, outW, outH)
    fxCtx.globalCompositeOperation = 'source-in'
    fxCtx.fillStyle = mirror.washColor
    fxCtx.fillRect(0, 0, outW, outH)

    outCtx.save()
    outCtx.globalCompositeOperation = 'color'
    outCtx.globalAlpha = mirror.washAlpha
    outCtx.drawImage(scratch, 0, 0, outW, outH, 0, 0, outW, outH)
    outCtx.restore()
  }

  // 3. Stage-matched ambient grading clipped strictly to sprite alpha.
  fxCtx.globalCompositeOperation = 'source-over'
  fxCtx.clearRect(0, 0, outW, outH)
  fxCtx.drawImage(sheet, sx, sy, w, h, 0, 0, outW, outH)
  fxCtx.globalCompositeOperation = 'source-in'
  fxCtx.fillStyle = profile.ambientTint
  fxCtx.fillRect(0, 0, outW, outH)

  outCtx.save()
  // Keep the original skin and textile hues legible in blue night scenes.
  outCtx.globalAlpha = profile.ambientMode === 'multiply' ? .62 : .78
  outCtx.globalCompositeOperation = profile.ambientMode
  outCtx.drawImage(scratch, 0, 0, outW, outH, 0, 0, outW, outH)
  outCtx.restore()

  // 3b. Ground-bounce occlusion across ankles/sandals
  //     (baked once into the cached frame at zero per-frame cost so fighters sit inside the arena air).
  outCtx.save()
  outCtx.globalCompositeOperation = 'source-atop'
  const groundGrad = outCtx.createLinearGradient(0, outH * .70, 0, outH)
  groundGrad.addColorStop(0, 'rgba(0,0,0,0)')
  groundGrad.addColorStop(1, profile.groundShade)
  outCtx.fillStyle = groundGrad
  outCtx.fillRect(0, outH * .70, outW, outH * .30)
  outCtx.restore()

  // Opposed inner edges keep the ink legible on busy scenery without
  // growing the silhouette or touching the interior cross-hatching.
  const rim = computeLocalRimVector(stage, facing)
  const edge = (color: string, offset: number, opacity: number) => {
    fxCtx.globalCompositeOperation = 'source-over'
    fxCtx.clearRect(0, 0, outW, outH)
    fxCtx.drawImage(sheet, sx, sy, w, h, 0, 0, outW, outH)
    fxCtx.globalCompositeOperation = 'source-in'
    fxCtx.fillStyle = color
    fxCtx.fillRect(0, 0, outW, outH)
    fxCtx.globalCompositeOperation = 'destination-out'
    fxCtx.drawImage(sheet, sx, sy, w, h, -rim.offsetX * offset, -rim.offsetY * offset, outW, outH)
    outCtx.save()
    outCtx.globalCompositeOperation = 'source-atop'
    outCtx.globalAlpha = opacity
    outCtx.drawImage(scratch, 0, 0, outW, outH, 0, 0, outW, outH)
    outCtx.restore()
  }
  edge('#101d24', -resScale * .8, profile.inkPopAlpha * .7)
  edge(mirror?.rimAccent ?? profile.rimColor, resScale * 1.18, profile.rimAlpha)

  const pixels = outW * outH
  if (pixels > litPixelBudget) return out
  while (litPixels + pixels > litPixelBudget && litFrames.size > 0) evictOldestLitFrame()
  litPixels += pixels
  litFrames.set(key, out)
  return out
}

// Only these two combat stances have a distinct weapon arrangement (split
// sticks or an open lead hand). Don't flash a smaller copy of the same pose.
function hasAlternatePlant(name: FighterName) {
  return name === 'Ramon' || name === 'Pilar'
}

const PREWARM_POSES: readonly Sprite[] = ['ready', 'guard', 'step', 'windup-mid', 'strike-mid', 'hurt', 'crouch']

/** Incrementally pre-warms at most 1 uncached stage-lit fighter pose per call (used during faceoff to eliminate combat hitches). */
export function prewarmStageFighter(
  name: FighterName,
  stage: StageId,
  facing: 1 | -1,
  alternatePalette = false,
  optionalOnly = false,
): boolean {
  const sameStage = litFramesStage === stage
  const fitsBudget = (pixels: number) => !sameStage || litPixels + pixels <= litPixelBudget
  const readyShowcase = showcase[name]
  if (readyShowcase.frame === frames[name].ready) {
    const readyImg = loadArt(readyShowcase.url)
    if (readyImg && readyImg.complete && !decoding.has(readyImg) && readyImg.naturalWidth) {
      const rw = readyImg.naturalWidth
      const rh = readyImg.naturalHeight
      const readyKey = litKey(readyImg, facing, alternatePalette, 0, 0, rw, rh)
      if (!sameStage || !litFrames.has(readyKey)) {
        if (optionalOnly && !fitsBudget(rw * rh)) return false
        shadeStageSprite(readyImg, name, stage, facing, 0, 0, rw, rh, alternatePalette)
        return true
      }
    }
  }
  const sheet = loadArt(sheets[name])
  if (!sheet || !sheet.complete || decoding.has(sheet) || !sheet.naturalWidth) return false
  function warmFrame(image: HTMLImageElement, frame: Frame, optional = false) {
    const [x, y, endX, bottom] = frame
    const sx = Math.max(0, x - spritePadding)
    const sy = Math.max(0, y - spritePadding)
    const w = Math.min(image.naturalWidth - sx, endX - x + spritePadding * 2)
    const h = Math.min(image.naturalHeight - sy, bottom - y + spritePadding * 2)
    const key = litKey(image, facing, alternatePalette, sx, sy, w, h)
    if (sameStage && litFrames.has(key)) return false
    // Never displace already-cached core poses for secondary crossup facings or optional skills.
    if ((optional || optionalOnly) && !fitsBudget(w * h)) return false
    shadeStageSprite(image, name, stage, facing, sx, sy, w, h, alternatePalette)
    return true
  }
  for (const pose of PREWARM_POSES) {
    if (pose === 'ready' && !hasAlternatePlant(name)) continue
    if (name === 'Lira' && pose === 'guard') {
      const guardSheet = loadArt(liraRevisedSignatureUrl)
      if (guardSheet?.complete && !decoding.has(guardSheet) && guardSheet.naturalWidth) {
        if (warmFrame(guardSheet, refreshedSprites.signature.Lira.frames[2])) return true
        continue
      }
    }
    const src = newcomer(name) && pose in illustration(name).combat.frames
      ? images.get(illustration(name).combat.url) : sheet
    if (src?.naturalWidth && warmFrame(src, frames[name][pose])) return true
  }
  const { url, first, second } = techniqueSheets[name]
  const keys = images.get(url)
  if (!keys?.complete || decoding.has(keys) || !keys.naturalWidth) return false
  return warmFrame(keys, first.frame, true) || warmFrame(keys, second.frame, true)
}

const HIP_SPLIT = .68
const ANKLE_LOCK = .93
const LEG_STRIPS = 6

function hasBodyRigMotion(rig: StanceRig) {
  return (
    Math.abs(rig.hipShiftX) +
    Math.abs(rig.kneeDrop) +
    Math.abs(rig.upperPitch) +
    Math.abs(rig.legSwing ?? 0) +
    Math.abs(rig.breathY ?? 0)
  ) > .02
}

/**
 * Draws a fighter with an articulated lower body and a 100% rigid upper body:
 * - While standing/guarding (legSwing = 0), sandals (bottom 7%) stay glued to the arena floor while knees flex.
 * - While walking/dashing, lower shins & feet articulate smoothly through legSwing in sync with stride.
 * - Hips, torso, head, arms, and straight weapons (0%..68%) move as a unit apart from isolated stance details,
 *   pivoting cleanly around the hip joint with subtle chest breathing — zero jelly warping, zero ghosting.
 */
function drawRiggedSprite(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcX: number,
  srcY: number,
  srcW: number,
  srcH: number,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  rig: StanceRig,
  scale: number,
  detail?: ReturnType<typeof stanceDetail>,
) {
  // Keep the arena's minification filter here. Forcing bicubic on large
  // showcase crops aliases fine hatching as they shrink to match size.
  const turnScale = rig.turnScaleX ?? 1
  if (!hasBodyRigMotion(rig)) {
    const paint = () => ctx.drawImage(source, srcX, srcY, srcW, srcH, destX, destY, destW, destH)
    if (Math.abs(turnScale - 1) > .002) {
      ctx.save()
      ctx.scale(turnScale, 1)
      if (detail) paintStanceDetail(ctx, detail, destX, destY, destW, destH, paint)
      else paint()
      ctx.restore()
    } else if (detail) {
      paintStanceDetail(ctx, detail, destX, destY, destW, destH, paint)
    } else {
      paint()
    }
    return
  }

  const dxHip = rig.hipShiftX * scale
  const dyHip = rig.kneeDrop * scale
  const swingPx = (rig.legSwing ?? 0) * scale
  const breathPx = (rig.breathY ?? 0) * scale
  const lowerSrcTop = Math.round(srcY + srcH * HIP_SPLIT)
  const srcBottom = srcY + srcH
  const lowerSrcH = Math.max(1, srcBottom - lowerSrcTop)
  const splitRatio = (lowerSrcTop - srcY) / srcH
  const lowerDestTop = destY + destH * splitRatio
  const lowerDestH = destH * (1 - splitRatio)

  ctx.save()
  if (Math.abs(turnScale - 1) > .002) ctx.scale(turnScale, 1)

  // 1. Lower legs (hips -> knees -> shins -> feet), snapped to integer source rows to keep shin ink crisp.
  const legWeight = (v: number) => {
    if (v >= ANKLE_LOCK) return 0
    if (v <= splitRatio) return 1
    const t = (ANKLE_LOCK - v) / (ANKLE_LOCK - splitRatio)
    return t * t * (3 - 2 * t)
  }

  const legsStill = Math.abs(swingPx) < .15 && Math.abs(dxHip) < .15 && Math.abs(dyHip) < .15
  if (legsStill) {
    ctx.drawImage(source, srcX, lowerSrcTop, srcW, lowerSrcH, destX, lowerDestTop, destW, lowerDestH)
  } else {
    // Active walking/dashing needs full 6-strip shin articulation; gentle standing breathing only needs 3.
    const strips = Math.abs(swingPx) < .15 ? 3 : LEG_STRIPS
    for (let i = 0; i < strips; i++) {
      const sy0 = lowerSrcTop + Math.round((i / strips) * lowerSrcH)
      const sy1 = lowerSrcTop + Math.round(((i + 1) / strips) * lowerSrcH)
      const sh = sy1 - sy0
      if (sh <= 0) continue
      const v0 = (sy0 - srcY) / srcH
      const v1 = (sy1 - srcY) / srcH
      const w0 = legWeight(v0)
      const w1 = legWeight(v1)
      const wMid = (w0 + w1) * .5
      const y0 = lowerDestTop + ((sy0 - lowerSrcTop) / lowerSrcH) * lowerDestH + dyHip * w0
      const y1 = lowerDestTop + ((sy1 - lowerSrcTop) / lowerSrcH) * lowerDestH + dyHip * w1
      const dh = Math.max(.5, y1 - y0 + (i < strips - 1 ? .35 : 0))
      const swingOffset = swingPx * (1 - wMid)
      ctx.drawImage(
        source,
        srcX, sy0, srcW, sh,
        destX + dxHip * wMid + swingOffset, y0, destW, dh,
      )
    }
  }

  // 2. Solid rigid upper body (hips -> torso -> arms -> weapons -> head) pivoting cleanly at the hips
  const seamOverlap = Math.min(3, Math.round(srcH * .012))
  const edgeReach = Math.max(-destX, destX + destW) / destW * srcW
  const seamOverlapSrc = seamOverlap + Math.ceil(
    Math.abs(Math.sin(rig.upperPitch)) * edgeReach + Math.max(0, breathPx) * srcH / destH,
  )
  const upperSrcH = Math.min(srcH, (lowerSrcTop - srcY) + seamOverlapSrc)
  const upperDestH = (upperSrcH / srcH) * destH
  const hipPivotX = dxHip
  const hipPivotY = lowerDestTop + dyHip - breathPx

  ctx.save()
  // Clip at the first leg row for every pitch so translucent ink is composited only once at the hip seam.
  // Prefer a plain rect clip so Metal/Skia use the GPU scissor fast path instead of a Path2D stencil buffer.
  const top = destY - destH
  const clipH = lowerDestTop + dyHip - top
  if (typeof ctx.beginPath === 'function' && typeof ctx.rect === 'function') {
    ctx.beginPath()
    ctx.rect(destX - destW, top, destW * 3, clipH)
    ctx.clip()
  } else {
    const torso = new Path2D()
    torso.rect(destX - destW, top, destW * 3, clipH)
    ctx.clip(torso)
  }
  ctx.translate(hipPivotX, hipPivotY)
  if (rig.upperPitch) ctx.rotate(rig.upperPitch)
  const paint = () => ctx.drawImage(
    source,
    srcX, srcY, srcW, upperSrcH,
    destX, -destH * splitRatio, destW, upperDestH,
  )
  if (detail) paintStanceDetail(ctx, detail, destX, -destH * splitRatio, destW, destH, paint)
  else paint()
  ctx.restore()
  ctx.restore()
}

export function drawKomiksShowcase(
  ctx: CanvasRenderingContext2D, fighter: Fighter, figureScale: number, ghost: boolean,
  rig: StanceRig = ZERO_RIG, stage?: StageId, seconds?: number, alternatePalette = false,
) {
  const { url, frame, anchorX, anchorY } = ghost ? showcaseEcho : showcase[fighter.name]
  const image = loadArt(url)
  if (!image) return false
  // Hold clean frame while the WebP illustration is still decoding instead of flashing a geometric vector rig.
  if (!image.complete || decoding.has(image)) return true
  if (!image.naturalWidth) return false

  // Match the sprite's stage height and foot anchor when loading the larger illustration.
  const ready = frames[fighter.name].ready
  const height = fighters[fighter.name].height * (frame[3] - frame[1]) / (ready[3] - ready[1]) * figureScale
  const width = height * image.naturalWidth / image.naturalHeight
  const lit = !ghost && stage
    ? shadeStageSprite(image, fighter.name, stage, fighter.facing, 0, 0, image.naturalWidth, image.naturalHeight, alternatePalette)
    : null
  const source: CanvasImageSource = ghost
    ? tintEcho(image, image, 0, 0, image.naturalWidth, image.naturalHeight) ?? image
    : lit ?? image
  const srcW = lit ? lit.width : image.naturalWidth
  const srcH = lit ? lit.height : image.naturalHeight
  const scale = height / 280
  ctx.save()
  ctx.translate(fighter.x, arena.floor - fighter.lift)
  ctx.scale(fighter.facing, 1)
  drawRiggedSprite(
    ctx, source, 0, 0, srcW, srcH,
    -width * anchorX, -height * anchorY, width, height,
    ghost ? ZERO_RIG : rig, scale,
    ghost ? undefined : stanceDetail(fighter.name, seconds, rig, stage),
  )
  ctx.restore()
  return true
}

export function drawKomiksFighter(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  pose: Pose,
  ghost: boolean,
  figureScale: number,
  lean: number,
  heightScale: number,
  widthScale: number,
  offset: number,
  tilt = 0,
  liftOffset = 0,
  timeSeconds = 0,
  phaseOffset = 0,
  reduced = false,
  rig: StanceRig = ZERO_RIG,
  stage?: StageId,
  alternatePalette = false,
  tightening = false,
  compact = false,
) {
  const baseSheet = loadArt(sheets[fighter.name])
  const fighterFrames = frames[fighter.name]
  const { ability, special } = fighters[fighter.name].moves
  if (ability.signaturePose) loadArt(signatureClips[ability.signaturePose].url)
  if (special.signaturePose) loadArt(signatureClips[special.signaturePose].url)
  if (!baseSheet) return false
  if (!baseSheet.complete || decoding.has(baseSheet)) return drawKomiksShowcase(ctx, fighter, figureScale, false, rig) || true
  if (!baseSheet.naturalWidth) {
    return drawKomiksShowcase(ctx, fighter, figureScale, false, rig)
  }

  const ready = fighterFrames.ready
  const bodyHeight = fighters[fighter.name].height * figureScale
  const baseScale = bodyHeight / (ready[3] - ready[1])
  // Motion is authored in a 640-unit stance, independent of texture resolution.
  // Only the crop uses sheet pixels. Otherwise identical movements jump in size
  // when switching from the showcase to a guard, attack or flash.
  const motionScale = bodyHeight / 640

  const drawSingleFrame = (
    sourceSheet: HTMLImageElement,
    frame: Frame,
    scale: number,
    activeRig: StanceRig,
  ) => {
    const [x, y, endX, bottom, footCenter, pivotY = bottom] = frame
    const sx = Math.max(0, x - spritePadding)
    const sy = Math.max(0, y - spritePadding)
    const w = Math.min(sourceSheet.naturalWidth - sx, endX - x + spritePadding * 2)
    const h = Math.min(sourceSheet.naturalHeight - sy, bottom - y + spritePadding * 2)
    const left = (sx - footCenter) * scale
    const top = (sy - pivotY) * scale
    const detail = !ghost && !reduced && !compact && sourceSheet === images.get(showcase[fighter.name].url)
      ? stanceDetail(fighter.name, timeSeconds, activeRig, stage) : undefined
    const drawOverlayFlash = () => {
      if (ghost) return
      const combatFlash = computeCombatFlash(fighter.feedback, fighter.parry, reduced)
      if (!combatFlash) return
      const flashResult = buildCombatFlashCanvas(sourceSheet, sx, sy, w, h, combatFlash)
      if (!flashResult) return
      ctx.save()
      ctx.globalAlpha *= combatFlash.alpha
      if (combatFlash.mode === 'rim') ctx.globalCompositeOperation = 'screen'
      drawRiggedSprite(
        ctx, flashResult.canvas, 0, 0, flashResult.w, flashResult.h,
        left, top, w * scale, h * scale, activeRig, motionScale, detail,
      )
      ctx.restore()
    }

    if (ghost) {
      const tinted = tintEcho(sourceSheet, frame, sx, sy, w, h)
      if (tinted) {
        drawRiggedSprite(ctx, tinted, 0, 0, w, h, left, top, w * scale, h * scale, activeRig, motionScale)
        return
      }
    } else if (stage) {
      const lit = shadeStageSprite(sourceSheet, fighter.name, stage, fighter.facing, sx, sy, w, h, alternatePalette)
      if (lit) {
        const transform = sourceSheet === images.get(showcase[fighter.name].url) ? ctx.getTransform?.() : undefined
        const sampled = transform ? sampleStance(lit, h * scale * Math.hypot(transform.c, transform.d)) : lit
        drawRiggedSprite(
          ctx, sampled, 0, 0, sampled.width, sampled.height,
          left, top, w * scale, h * scale,
          activeRig, motionScale, detail,
        )
        drawOverlayFlash()
        return
      }
    }
    drawRiggedSprite(ctx, sourceSheet, sx, sy, w, h, left, top, w * scale, h * scale, activeRig, motionScale, detail)
    drawOverlayFlash()
  }

  ctx.save()
  ctx.translate(fighter.x, arena.floor - fighter.lift - liftOffset)
  if (tilt) {
    // Keep the center of mass on the throw arc as the shoulders roll.
    const pivot = fighter.thrown?.arc ? bodyHeight * .5 : 0
    ctx.translate(0, -pivot)
    ctx.rotate(tilt)
    ctx.translate(0, pivot)
  }
  ctx.transform(widthScale, 0, lean, heightScale, offset, 0)
  ctx.scale(fighter.facing, 1)

  // Preload sibling walk/idle strips even if the player jumped straight into a round.
  const fighterClips = multiFrameClips[fighter.name]
  if (!ghost && fighterClips) {
    if (fighterClips.idle?.url) loadArt(fighterClips.idle.url)
    if (fighterClips.walk?.url) loadArt(fighterClips.walk.url)
  }
  const clipMatch = !ghost ? activeClipFor(fighter, pose, reduced) : null
  const clipSheet = clipMatch ? (clipMatch.clip.sheet ?? (clipMatch.clip.url ? loadArt(clipMatch.clip.url) : null)) : null
  const technique = loadedTechnique(fighter, pose, tightening)
  const signature = signatureFrameFor(fighter, pose)
  const signatureSheet = signature ? loadArt(signature.clip.url) : null
  // New fighters have separate stance, attack and signature sheets. Keep the
  // original crop and standing height through feints, counters and ultimate beats.
  const extra = newcomer(fighter.name) ? illustration(fighter.name) : undefined
  const strike = fighter.attack
  if (extra && strike && newcomer(fighter.name) && strike.age >= 0) {
    const { drawing } = attackDrawing(extra, choreography(fighter.name), strike, 0)
    const source = loadArt(extra[drawing.sheet].url)
    if (source?.naturalWidth && !decoding.has(source)) {
      drawSingleFrame(source, drawing.frame, bodyHeight / drawing.scaleHeight, skillRig(fighter, rig))
      ctx.restore()
      return true
    }
  }
  if (technique) {
    drawSingleFrame(technique.sheet, technique.cel.frame, bodyHeight / technique.cel.scaleHeight, skillRig(fighter, rig))
  } else if (clipMatch && clipSheet && clipSheet.complete && !decoding.has(clipSheet) && clipSheet.naturalWidth) {
    const { clip, slot } = clipMatch
    const distance = fighter.footwork ? Math.max(0, fighter.stride - fighter.footwork.origin) : fighter.stride
    const length = fighters[fighter.name].strideLength
    const step = getStep(footworkProfiles[fighter.name], length, distance)
    const walkDistance = (step.index + step.phase) * length
    const walkingBackward = slot === 'walk' && Boolean(fighter.footwork && fighter.footwork.direction !== fighter.facing)
    const index = selectClipFrameIndex(
      clip.frames.length, clip.mode, clip.rate, timeSeconds, walkDistance, phaseOffset, walkingBackward,
    )
    const settling = slot === 'walk' && fighter.footwork?.phase === 'brake' && fighter.footwork.age > 0
    const frameIndex = slot === 'walk' && fighter.dash
      ? (fighter.dash.back ? 4 : 1) % clip.frames.length
      : settling
        ? plantedWalkFrame(clip.frames.length, index, walkingBackward)
        : index
    const frame = clip.frames[frameIndex]
    const refHeight = clip.scaleHeight ?? (clip.frames[0][3] - clip.frames[0][1])
    const clipScale = fighters[fighter.name].height / refHeight * figureScale
    const clipRig = slot === 'walk' ? walkingRig(rig) : rig
    drawSingleFrame(clipSheet, frame, clipScale, clipRig)
  } else if (signature && signatureSheet?.complete && !decoding.has(signatureSheet) && signatureSheet.naturalWidth) {
    const scale = fighters[fighter.name].height / signature.clip.scaleHeight * figureScale
    drawSingleFrame(signatureSheet, signature.frame, scale, skillRig(fighter, rig))
  } else {
    const transition = reduced ? undefined : transitionDrawing(fighter, pose)
    const sprite = transition ?? spriteFor(fighter, pose)
    const risingThrust = sprite === 'strike-mid' && fighter.attack?.move.trajectory === 'antiAir'
    const frameRig = risingThrust ? { ...rig, upperPitch: rig.upperPitch - .27 } : rig
    const alternatePlant = transition === 'ready' && hasAlternatePlant(fighter.name)
    const readyShowcase = !ghost && !alternatePlant && sprite === 'ready' ? showcase[fighter.name] : null
    const readyImg = readyShowcase && readyShowcase.frame === fighterFrames.ready ? loadArt(readyShowcase.url) : null
    if (readyShowcase && readyImg?.complete && !decoding.has(readyImg) && readyImg.naturalWidth) {
      const rw = readyImg.naturalWidth
      const rh = readyImg.naturalHeight
      const readyScale = fighters[fighter.name].height / rh * figureScale
      const readyFrame: Frame = [0, 0, rw, rh, rw * readyShowcase.anchorX, rh * readyShowcase.anchorY]
      drawSingleFrame(readyImg, readyFrame, readyScale, frameRig)
    } else if (!ghost && fighter.name === 'Lira' && sprite === 'guard') {
      const guardSheet = loadArt(liraRevisedSignatureUrl)
      if (guardSheet?.complete && !decoding.has(guardSheet) && guardSheet.naturalWidth) {
        const scale = fighters.Lira.height / refreshedSprites.signature.Lira.scaleHeight * figureScale
        drawSingleFrame(guardSheet, refreshedSprites.signature.Lira.frames[2], scale, frameRig)
      } else {
        drawSingleFrame(baseSheet, fighterFrames.guard, baseScale, frameRig)
      }
    } else {
      if (extra && sprite in extra.combat.frames) {
        const sheet = loadArt(extra.combat.url)
        if (sheet?.naturalWidth) drawSingleFrame(sheet, fighterFrames[sprite], bodyHeight / extra.combat.scaleHeight, frameRig)
      } else drawSingleFrame(baseSheet, fighterFrames[sprite], extra ? bodyHeight / extra.stance.scaleHeight : baseScale, frameRig)
    }
  }

  ctx.restore()
  return true
}
