import { bonusWindow, passives } from './game/passives'
import { canvasPlacement, coversBody, projectedBody } from './render/touch-visibility'
import './styles/style.css'
import { launchFullscreen } from './fullscreen'
import { attackPhase, createRound, idleInput, MAX_HEALTH, secondsLeft, sparringInput, stepRound, TICKS_PER_SECOND, type Direction, type Fighter, type Input, type Round } from './game/combat'
import { difficultyLabels, type Difficulty } from './game/ai'
import { createMatch, nextRound, recordMatchEvent, recordMatchHit, scoreRound, type Match } from './game/match'
import { createGamepadEdgeState, mergeInputs, sampleGamepad } from './game/gamepad'
import {
  createGamepadMenuState,
  sampleGamepadMenu,
  stepActionIndex,
  syncGamepadMenu,
  type MenuDirection,
  type MenuNavEvent,
} from './game/menu-nav'
import {
  clearTouchPadState,
  consumeTouchInput,
  createTouchPadState,
  isTouchHeld,
  moveTouchStick,
  pressTouchControl,
  releaseTouchControl,
  touchDrillPrompts,
  type TouchControl,
} from './game/touch'
import {
  BIND_ACTIONS,
  BIND_LABELS,
  DEFAULT_KEYBINDS,
  formatKeyCode,
  gameplayKeySet,
  isBindableKeyCode,
  loadKeybinds,
  P2_KEYBINDS,
  p2GameplayKeySet,
  readP2KeyboardInput,
  rebindAction,
  saveKeybinds,
  type BindAction,
} from './game/keybinds'
import { sukdulan, sukdulanChord, sukdulanReady, SUKDULAN_HP } from './game/sukdulan'
import {
  advanceArcadeRun,
  applyRunToRecord,
  ARCADE_CIRCUIT_LENGTH,
  createArcadeRun,
  currentArcadeBout,
  loadArcadeRecord,
  retryArcadeBout,
  saveArcadeRecord,
  type ArcadeRun,
} from './game/arcade'
import {
  advanceSurvivalRun,
  createSurvivalRun,
  getFighterCareer,
  loadCareerRecord,
  recordCareerMatch,
  recordSurvivalStreak,
  saveCareerRecord,
  type SurvivalRun,
} from './game/survival'
import {
  createCalloutState,
  createComboState,
  createDamageTrail,
  portraitExpression,
  echoReady,
  echoLabel,
  recordComboHit,
  resetCalloutState,
  resetComboState,
  resetDamageTrail,
  roundAccoladeFor,
  triggerCallout,
  updateCalloutState,
  updateComboState,
  updateDamageTrail,
} from './game/hud-state'
import { FightAudio, followSound, skillSoundState, isDecisiveRound } from './audio/audio'
import { preloadKomiksVfx } from './render/vfx-sprites'
import { drawArena, type MovementSample } from './render/render'
import { preloadFighter, setLitSpriteBudget } from './render/komiks'
import { EXCHANGE_SECONDS, TITLE_SHOWCASE_STAGES, exchangeImage, homeArt, menuArt, type HomeModeKey } from './render/exchange'
import { arenaDetailFor, camera, createAdaptiveQuality, isCompactTouchViewport, isPrimaryTouchDevice, mobileMenuCrop, portraitDuelHeight, realtimeBackingSize, stepAdaptiveQuality, useRosterPortrait } from './render/resolution'
import { formatRoundCallout, getFaceoffBanter, getVictoryQuote } from './game/banter'
import {
  buildFighterTrials,
  evaluateCompletedTrials,
  fighterTrialCount,
  isFighterMastered,
  loadTrialProgress,
  markTrialComplete,
  saveTrialProgress,
  TRIALS_PER_FIGHTER,
} from './game/trials'
import { buildCareerDossier } from './game/dossier'
import type { FighterEpilogue } from './game/epilogues'
import { buildFighterCommandList, defaultRival, fighters, roster, type FighterName, type MoveId } from './game/moves'
import {
  createDummyRecorder,
  freePracticeInput,
  MAX_DUMMY_RECORD_TICKS,
  practiceInput,
  pushInputTape,
  stepDummyTape,
  samplePracticeFrameData,
  startDrill,
  startDummyRecord,
  stopDummyRecord,
  toggleDummyPlayback,
  updateDrill,
  type DummyRecordingState,
  type FrameDataReadout,
  type InputTapeEntry,
  type PracticeMode,
} from './game/practice'
import { plantedStep } from './game/footwork'
import { fighterStatRatings, moveGridFocus, resolveArenaChoice, shouldPreviewOnFighterTap, type ArenaChoice } from './game/select'
import { loadFightArt } from './render/fight-loading'
import { preloadStage, StageFade } from './render/stage-art'
import { DEFAULT_STAGE, homeStageFor, STANDARD_TWIST, stageIds, stageMoods, stageNames, stageOwners, stageRivals, stageTwists, type StageId } from './game/stages'
import { collectExchanges, sampleExchange, type Exchange } from './game/exchanges'
import { RollbackSession } from './net/rollback'
import {
  createReplayPlayback,
  createRoundReplay,
  formatReplayFrame,
  recordReplayTick,
  replayProgress,
  restartReplayPlayback,
  stepReplayPlayback,
  type ReplayPlayback,
  type ReplayReturnScreen,
  type RoundReplay,
} from './game/replay'
import type { OnlineRoom } from './net/room'
import {
  buildInviteUrl,
  isValidRoomCode,
  normalizeRoomCode,
  readRoomCodeFromUrl,
  roundRequestAction,
  type NetMessage,
  type RoomState,
} from './net/room-code'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as T

const view = get('game-view')
const fullscreenButton = get<HTMLButtonElement>('fullscreen')
const fullscreenNote = get('fullscreen-note')
const menuButton = get<HTMLButtonElement>('game-menu')
const settingsPanel = get('settings-panel')
const settingsNav = get('settings-nav')
const categories = Array.from(settingsNav.querySelectorAll('button'))
const [practiceCategory, displayCategory] = categories
const rotateTip = get('rotate-tip')
try { rotateTip.hidden = sessionStorage.getItem('sikdo:rotateDismissed') === '1' } catch { /* Storage is optional. */ }
rotateTip.addEventListener('click', () => {
  rotateTip.hidden = true
  try { sessionStorage.setItem('sikdo:rotateDismissed', '1') } catch { /* Still hidden for this visit. */ }
})
const iosInstallTip = get<HTMLButtonElement>('ios-install-tip')
let iosInstallDismissed = false
try { iosInstallDismissed = localStorage.getItem('sikdo:iosFullscreenTipDismissed') === '1' } catch { /* Storage is optional. */ }
iosInstallTip.addEventListener('click', () => {
  iosInstallDismissed = true
  iosInstallTip.hidden = true
  try { localStorage.setItem('sikdo:iosFullscreenTipDismissed', '1') } catch { /* Session only. */ }
})
const faceoffLines = get('faceoff-lines')
const faceoffControls = get('faceoff-controls')
function primaryTouchDevice(): boolean {
  return isPrimaryTouchDevice(
    window.matchMedia('(pointer: coarse)').matches,
    window.matchMedia('(pointer: fine) and (hover: hover)').matches,
    navigator.maxTouchPoints,
  )
}
const arena = get<HTMLCanvasElement>('arena')
// Desktop arenas (including touchscreen laptops) paint every pixel opaquely; skip alpha compositing on Retina displays.
const needsCanvasAlpha = primaryTouchDevice()
const context = arena.getContext('2d', { alpha: needsCanvasAlpha }) ?? arena.getContext('2d')
if (!context) throw new Error('Sikdo requires Canvas 2D.')
const canvas = context
let needsResize = true
let staticRosterPainted = false
arena.addEventListener('contextrestored', () => { needsResize = true })
let pixelRatio = 0
let menuWidth = 1
let portraitHeight: number | undefined
let visibleDuelHeight = camera.height
let compactMobile = false
const adaptiveQuality = createAdaptiveQuality()
new ResizeObserver(() => { needsResize = true }).observe(arena)
window.visualViewport?.addEventListener('resize', () => { needsResize = true })
window.addEventListener('orientationchange', () => {
  window.scrollTo(0, 0)
  needsResize = true
  requestAnimationFrame(() => {
    window.scrollTo(0, 0)
    needsResize = true
  })
})
// Prevent iOS Safari/Chrome pinch-zoom and double-tap zoom on dead space during matches.
for (const gesture of ['gesturestart', 'gesturechange', 'gestureend'] as const) {
  document.addEventListener(gesture, event => event.preventDefault(), { passive: false })
}
let lastDeadTapAt = 0
view.addEventListener('touchend', event => {
  if (event.touches.length > 0) return
  const target = event.target as HTMLElement | null
  if (target?.closest('button, select, input, summary, a, label')) return
  const now = event.timeStamp
  if (now - lastDeadTapAt < 320) event.preventDefault()
  lastDeadTapAt = now
}, { passive: false })

function resizeArena() {
  staticRosterPainted = false
  const { width: cssWidth, height: cssHeight } = arena.getBoundingClientRect()
  pixelRatio = window.devicePixelRatio || 1
  needsResize = false
  touchLayout = undefined
  stickTravel = 0
  if (cssWidth === 0 || cssHeight === 0) return
  // Menu canvases use object-fit: cover, which crops both sides on narrower displays.
  menuWidth = Math.min(1, cssWidth * camera.height / (cssHeight * camera.width))

  const fit = Math.min(cssWidth / camera.width, cssHeight / camera.height)
  view.style.setProperty('--arena-width', (camera.width * fit) + 'px')
  view.style.setProperty('--arena-top', ((cssHeight - camera.height * fit) / 2) + 'px')

  const cover = getComputedStyle(arena).objectFit === 'cover'
  const touchCapable = view.dataset.touchUi === 'true' || primaryTouchDevice()
  compactMobile = isCompactTouchViewport(cssWidth, cssHeight, touchCapable)
  previewPortrait.hidden = !useRosterPortrait(cssWidth, cssHeight, primaryTouchDevice())
  fighterPreview.classList.toggle('compact-pick', !previewPortrait.hidden)
  setLitSpriteBudget(compactMobile)
  visibleDuelHeight = cover && cssWidth > cssHeight
    ? Math.min(camera.height, camera.width * cssHeight / cssWidth)
    : camera.height
  const scene = screen === 'settings' ? settingsFrom : screen === 'guide' ? guideFrom : screen
  const duel = ['practice', 'countdown', 'playing', 'replay', 'paused', 'roundResult'].includes(scene)
  // Portrait duels use clearRect + destination-out edge fading, which turns solid black on opaque desktop contexts.
  portraitHeight = duel && needsCanvasAlpha ? portraitDuelHeight(cssWidth, cssHeight) : undefined
  const crop = compactMobile && cover && menuWidth < 1 && (scene === 'title' || scene === 'home')
    ? mobileMenuCrop(cssWidth, cssHeight, pixelRatio) : undefined
  const qualityScale = arenaDetail.value === 'performance' && duel ? .75
    : arenaDetail.value === 'auto' && duel ? adaptiveQuality.scale : 1
  const { width, height: wideHeight } = crop ?? realtimeBackingSize(cssWidth, cssHeight, pixelRatio, qualityScale, cover, compactMobile, arenaDetail.value)
  const height = portraitHeight ? Math.round(width * portraitHeight / camera.width) : wideHeight
  if (arena.width !== width) arena.width = width
  if (arena.height !== height) arena.height = height
  canvas.imageSmoothingEnabled = true
  canvas.imageSmoothingQuality = 'medium'
  if (crop) canvas.setTransform(crop.scale, 0, 0, crop.scale, crop.offset, 0)
  else canvas.setTransform(width / camera.width, 0, 0, height / (portraitHeight ?? camera.height), 0, 0)
}
const hitboxes = get<HTMLInputElement>('hitboxes')
const overlay = get('round-overlay')
const roundCard = overlay.querySelector<HTMLElement>('.round-card')!
const title = get('round-title')
const wordmark = get('title-wordmark')
const titleTopbar = get('title-topbar')
const titleFooter = get('title-footer')
const titleStageName = get('title-stage-name')
const titleStageMood = get('title-stage-mood')
const titleStagesNav = get('title-stages')
const titleLeftFighter = get('title-left-fighter')
const titleRightFighter = get('title-right-fighter')
const arcadeLadder = get('arcade-ladder')
const arcadeBoutLabel = get('arcade-bout-label')
const arcadeSteps = get('arcade-steps')
const arcadeStreakLabel = get('arcade-streak-label')
const onlineBar = get('online-bar')
const onlineRoomTag = get('online-room-tag')
const onlineMatchupTag = get('online-matchup-tag')
const onlinePingTag = get('online-ping-tag')
const matchPing = get('match-ping')
const onlinePanel = get('online-panel')
const dossierPanel = get('dossier-panel')
const guidePanel = get('guide-panel')
const epiloguePanel = get('epilogue-panel')
const onlineEntry = get('online-entry')
const onlineCreateButton = get<HTMLButtonElement>('online-create')
const onlineJoinForm = get<HTMLFormElement>('online-join-form')
const onlineCodeInput = get<HTMLInputElement>('online-code-input')
const onlineRoomBox = get('online-room-box')
const onlineCodeDisplay = get('online-code-display')
const onlineCopyLinkButton = get<HTMLButtonElement>('online-copy-link')
const onlineCopyCodeButton = get<HTMLButtonElement>('online-copy-code')
const onlineCopyNote = get('online-copy-note')
const onlineStatus = get('online-status')
const detail = get('round-detail')
const actions = get('round-actions')
const chooser = get('fighter-select')
const fighterPreview = get('fighter-preview')
const previewPortrait = get('preview-portrait')
const previewName = get('preview-name')
const previewRole = get('preview-role')
const previewHome = get('preview-home')
const previewHomeButton = get<HTMLButtonElement>('preview-home-button')
const previewBadge = get('preview-badge')
const previewMastery = get('preview-mastery')
const previewQuote = get('preview-quote')
const previewStats = get('preview-stats')
const previewSkills = get('preview-skills')
const previewMovesToggle = get<HTMLButtonElement>('preview-moves-toggle')
const previewMoveList = get('preview-movelist')
const previewCareer = get('preview-career')
const arenaSheet = get<HTMLDialogElement>('arena-sheet')
const arenaOpen = get<HTMLButtonElement>('arena-open')
const arenaPicker = get('arena-picker')
arenaOpen.addEventListener('click', () => {
  arenaSheet.append(arenaPicker)
  arenaSheet.showModal()
  arenaOptions.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus()
})
arenaSheet.addEventListener('close', () => {
  arenaSheet.after(arenaPicker)
  if (screen === 'select' && arenaOpen.offsetWidth > 0) arenaOpen.focus({ preventScroll: true })
})
const arenaPickerValue = get('arena-picker-value')
const arenaOptions = get('arena-options')
const arenaTwistToggle = get<HTMLButtonElement>('arena-twist-toggle')
const arenaTwistNote = get('arena-twist-note')
const selectFooter = get('select-footer')
const randomFighterBtn = get<HTMLButtonElement>('random-fighter')
const touchConfirmBtn = get<HTMLButtonElement>('touch-confirm-fighter')
const drillText = get('drill')
const controlsHint = get('controls-hint')
let controlsHintEcho = get('controls-hint-echo')
const inputTapeEl = get('input-tape')
const frameDataBarEl = get('frame-data-bar')
const frameMoveNameEl = get('frame-move-name')
const frameCountsEl = get('frame-counts')
const frameAdvantageEl = get('frame-advantage')
const frameSegmentsEl = get('frame-segments')
const practiceQuickbarEl = get('practice-quickbar')
const pqDummyBtn = get<HTMLButtonElement>('pq-dummy')
const pqRecordBtn = get<HTMLButtonElement>('pq-record')
const pqPlayBtn = get<HTMLButtonElement>('pq-play')
const pqTrialsBtn = get<HTMLButtonElement>('pq-trials')
const pqEchoBtn = get<HTMLButtonElement>('pq-echo')
const pqResetBtn = get<HTMLButtonElement>('pq-reset')
const replayBarEl = get('replay-bar')
const replayFrameEl = get('replay-frame')
const replayProgressFillEl = get('replay-progress-fill')
const replayPauseBtn = get<HTMLButtonElement>('replay-pause')
const replayStepBtn = get<HTMLButtonElement>('replay-step')
const replaySpeedBtn = get<HTMLButtonElement>('replay-speed')
const replayHitboxesBtn = get<HTMLButtonElement>('replay-hitboxes')
const replayRestartBtn = get<HTMLButtonElement>('replay-restart')
const replayExitBtn = get<HTMLButtonElement>('replay-exit')
const touchTrials = get<HTMLDetailsElement>('touch-trials')
const trialHudEl = get('trial-hud')
const trialHudTitleEl = get('trial-hud-title')
const trialHudCountEl = get('trial-hud-count')
const trialHudListEl = get('trial-hud-list')
const touchControlsEl = get('touch-controls')
const touchSukdulanBtn = get<HTMLButtonElement>('touch-sukdulan')
const arenaDetail = get<HTMLSelectElement>('arena-detail')
const touchEchoBtn = get('touch-echo')
const homeGamepadStatus = get('home-gamepad-status')
const settingsGamepadStatus = get('settings-gamepad-status')
const koBanner = get('ko-banner')
const resultQuoteEl = get('result-quote')
let fightBannerUntil = 0
const leftRoleTag = get('left-role-tag')
const rightRoleTag = get('right-role-tag')
const timer = get<HTMLOutputElement>('timer')
const audio = new FightAudio()
const preferences = {
  effects: get<HTMLInputElement>('combat-sound'),
  ambience: get<HTMLInputElement>('harbor-sound'),
  duelMusic: get<HTMLInputElement>('duel-music'),
  reduced: get<HTMLInputElement>('reduced-effects'),
  controlsHint: get<HTMLInputElement>('controls-hint-toggle'),
  touchControls: get<HTMLInputElement>('touch-controls-toggle'),
  practiceLab: get<HTMLInputElement>('practice-lab-toggle'),
  arenaTwists: get<HTMLInputElement>('arena-twists'),
}
const practiceStageControl = get<HTMLSelectElement>('practice-stage')
const practiceStageStatus = get('practice-stage-status')
const practiceMode = get<HTMLSelectElement>('practice-mode')
const practiceFighter = get<HTMLSelectElement>('practice-fighter')
const practiceFighterStatus = get('practice-fighter-status')
const practiceMove = get<HTMLSelectElement>('practice-move')
const chargeButton = get<HTMLButtonElement>('charge')
const difficultyPicker = get('difficulty-picker')
const difficultyButtons = Array.from(difficultyPicker.querySelectorAll<HTMLButtonElement>('button[data-difficulty]'))
const cpuDifficultySelect = get<HTMLSelectElement>('cpu-difficulty')
const [playerMeter, opponentMeter] = ['left', 'right'].map(side => ({
  panel: get(side + '-hud'),
  name: get(side + '-name'),
  text: get(side + '-health'),
  bar: get(side + '-meter'),
  charge: get(side + '-charge'),
  ultimate: get(side + '-ultimate'),
  score: get(side + '-score'),
  combo: get(side + '-combo'),
  callout: get(side + '-callout'),
  trailState: createDamageTrail(),
  comboState: createComboState(),
  calloutState: createCalloutState(),
  lastSeq: 0,
  lastCalloutSeq: 0,
  lastTrailText: '',
  lastLingerText: '',
}))

type Screen = 'title' | 'home' | 'online' | 'dossier' | 'guide' | 'epilogue' | 'select' | 'faceoff' | 'practice' | 'countdown' | 'playing' | 'replay' | 'paused' | 'roundResult' | 'matchResult' | 'settings'
type Action = [label: string, run: () => void, description?: string]
type StagePick = { choice: ArenaChoice; stage: StageId }
type OnlineSession = {
  room: OnlineRoom
  localFighter: FighterName
  remoteFighter: FighterName
  hostArenaChoice: ArenaChoice
  localLocked: boolean
  remoteLocked: boolean
  matchId: number
  startedMatchId: number
  localRematch: boolean
  remoteRematch: boolean
  rollback: RollbackSession | null
  lobbyTimer: number | null
  startTimer: number | null
  pendingStart: { p1: FighterName; p2: FighterName; stage: StageId; matchId: number } | null
  stallResendTicks: number
  driftTick: number
  waitingForPeer: boolean
  note: string
}

const held = new Set<string>()
const pressed = new Set<string>()
let dashRequest: Direction | 0 = 0
let p2DashRequest: Direction | 0 = 0
const touchPad = createTouchPadState()
let keybinds = loadKeybinds()
let gameKeys = gameplayKeySet(keybinds)
const p2GameKeys = p2GameplayKeySet()
let rebindingAction: BindAction | null = null
const tickLength = 1000 / TICKS_PER_SECOND
function currentMoveKeys(): Record<MoveId, string> {
  const touch = preferences.touchControls.checked
  const s = touch ? '↓' : formatKeyCode(keybinds.crouch)
  const j = touch ? 'Light' : formatKeyCode(keybinds.light)
  const k = touch ? 'Heavy' : formatKeyCode(keybinds.heavy)
  const i = touch ? 'Skill' : formatKeyCode(keybinds.ability)
  return {
    light: j,
    low: `${s} + ${j}`,
    heavy: k,
    forward: `Toward + ${k}`,
    back: `Away + ${k}`,
    air: `${j} or ${k} in the air`,
    antiAir: `${s} + ${k}`,
    ability: i,
    special: `${s} + ${i}`,
  }
}
type DrillPhase = ReturnType<typeof startDrill>['phase']

function drillPromptFor(phase: DrillPhase): string {
  if (preferences.touchControls.checked) return touchDrillPrompts[phase]
  const j = formatKeyCode(keybinds.light)
  const k = formatKeyCode(keybinds.heavy)
  const l = formatKeyCode(keybinds.guard)
  const echoKey = formatKeyCode(keybinds.echo)
  const prompts: Record<DrillPhase, string> = {
    parry: `1 / 4 · Parry the incoming strike! Tap ${l} right before impact for SALAG!`,
    strike: `2 / 4 · Land or throw a strike (${j} or ${k}) to record it.`,
    retreat: '3 / 4 · Step away from the spot where you threw the strike.',
    echo: `4 / 4 · Press ${echoKey} to trigger ALINGAWNGAW from your old position!`,
    complete: 'Drill complete! Press R to reset or open Combo Trials.',
  }
  return prompts[phase]
}

let screen: Screen = 'title'
let settingsFrom: Exclude<Screen, 'settings'> = 'title'
let guideFrom: Exclude<Screen, 'guide'> = 'title'
let selection: 'arcade' | 'survival' | 'match' | 'versus' | 'online' | 'practice' = 'match'
let localVersus = false
let selected: FighterName = 'Lira'
let rival = defaultRival(selected)
let choosingOpponent = false
let preview: FighterName = selected
let match: Match | null = null
let arcade: ArcadeRun | null = null
let arcadeRecord = loadArcadeRecord()
let survival: SurvivalRun | null = null
let careerRecord = loadCareerRecord()
let trialProgress = loadTrialProgress()
let showTrialHud = false
let online: OnlineSession | null = null
let onlineRoomStatus = ''
let onlineRoomError = false
let stagePick: StagePick | null = null
let matchArenaChoice: ArenaChoice = 'random'
let practiceArenaChoice: ArenaChoice = DEFAULT_STAGE
let selectStage: StageId | null = null
let selectPreviousStage: StageId | null = null
const arenaFade = new StageFade()
let practiceStage: StageId = DEFAULT_STAGE
let practiceStageRequest = 0
let practiceFighterRequest = 0
let cpuDifficulty: Difficulty = 'normal'
const TITLE_FADE_MS = 900
let activeHomeMode: HomeModeKey = 'arcade'

function setHomePreviewMode(mode: HomeModeKey) {
  activeHomeMode = mode
  const spec = homeArt[mode]
  setTitleStage(spec.stage)
  for (const button of actions.querySelectorAll<HTMLButtonElement>('button[data-home-mode]')) {
    button.dataset.active = String(button.dataset.homeMode === mode)
  }
}

let titleStage: StageId = TITLE_SHOWCASE_STAGES[0]
let titlePreviousStage: StageId = TITLE_SHOWCASE_STAGES[0]
let exchangeStart = 0
let pendingTitleArt: string | undefined
let round = createRound(selected)
let drill = startDrill()
let practiceFrameData: FrameDataReadout | null = null
const practiceInputTape: InputTapeEntry[] = []
let pausedFrom: 'playing' | 'countdown' = 'playing'
let countdown = 0
let lastFrame: number | null = null
let lastWeatherFrame: number | null = null
let weatherTime = 0
let accumulated = 0
let previousMotion: [MovementSample, MovementSample] | null = null
let koFinish: { elapsedMs: number; duration: number; label: string } | null = null
const gamepadEdges = [createGamepadEdgeState(), createGamepadEdgeState()]
const gamepadMenuState = createGamepadMenuState()

function activeGamepads() {
  const list = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []
  const connected: Gamepad[] = []
  for (const pad of list) {
    if (pad && pad.connected) connected.push(pad)
  }
  return connected
}

function updateGamepadStatus() {
  const count = activeGamepads().length
  const connected = count > 0
  settingsGamepadStatus.dataset.connected = String(connected)
  settingsGamepadStatus.textContent = count === 0
    ? 'No controller connected · plug in any USB or Bluetooth gamepad to play.'
    : count === 1
      ? '1 controller connected (Player 1 ready · D-pad/Stick + face buttons).'
      : `${count} controllers connected (Player 1 & Player 2 ready).`
  homeGamepadStatus.dataset.connected = String(connected)
  homeGamepadStatus.hidden = screen !== 'home' || !connected
  homeGamepadStatus.textContent = count === 1
    ? 'Controller ready (P1) · D-pad to navigate, A/Cross to select'
    : `${count} controllers ready (P1 & P2) · Local 2P ready`
}

function resetHudEffects() {
  koFinish = null
  koBanner.hidden = true
  resetDamageTrail(playerMeter.trailState, round.player.health)
  resetDamageTrail(opponentMeter.trailState, round.opponent.health)
  resetComboState(playerMeter.comboState)
  resetComboState(opponentMeter.comboState)
  resetCalloutState(playerMeter.calloutState)
  resetCalloutState(opponentMeter.calloutState)
  playerMeter.combo.hidden = true
  opponentMeter.combo.hidden = true
  playerMeter.callout.hidden = true
  opponentMeter.callout.hidden = true
  practiceFrameData = null
  practiceInputTape.length = 0
  inputTapeEl.hidden = true
  frameDataBarEl.hidden = true
  playerMeter.bar.style.setProperty('--trail', round.player.health + '%')
  opponentMeter.bar.style.setProperty('--trail', round.opponent.health + '%')
}

function resetInput(preserveHeld = false) {
  if (!preserveHeld) {
    held.clear()
    releaseAllTouches()
  } else {
    touchPad.pressed.clear()
    touchPad.dashRequest = 0
    touchPad.dashFallback = false
  }
  pressed.clear()
  dashRequest = 0
  p2DashRequest = 0
  // Never mutate the live rollback simulation locally when opening or closing online in-match menus.
  if (!online?.rollback) {
    round.player.bufferedAttack = null
    round.opponent.bufferedAttack = null
  }
  accumulated = 0
  lastFrame = null
  previousMotion = null
}

function showMessage(heading: string, description: string, buttons: Action[] = []) {
  title.textContent = heading
  detail.textContent = description
  detail.hidden = !description
  actions.replaceChildren(...buttons.map(([label, run, hint]) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    if (hint) {
      const description = document.createElement('span')
      description.textContent = hint
      button.append(description)
    }
    button.addEventListener('click', () => {
      audio.unlock()
      audio.play('uiConfirm')
      run()
    })
    return button
  }))
}

function clearOnlineTimers(session: OnlineSession | null) {
  if (!session) return
  if (session.lobbyTimer !== null) {
    window.clearInterval(session.lobbyTimer)
    session.lobbyTimer = null
  }
  if (session.startTimer !== null) {
    window.clearInterval(session.startTimer)
    session.startTimer = null
  }
}

function closeOnlineSession() {
  if (!online) return
  clearOnlineTimers(online)
  online.room.close()
  online = null
  onlineRoomStatus = ''
  onlineRoomError = false
  delete view.dataset.onlineLocked
  renderOnlineBar()
}

function clearInviteQueryParam() {
  if (typeof window === 'undefined' || !window.location.search) return
  const params = new URLSearchParams(window.location.search)
  if (!params.has('room')) return
  params.delete('room')
  const query = params.toString()
  const cleanUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
  try { window.history.replaceState(null, '', cleanUrl) } catch { /* Ignore restricted history contexts. */ }
}

function openMenu() {
  closeOnlineSession()
  clearInviteQueryParam()
  activeReplay = null
  replayPlayback = null
  savedMatchRound = null
  match = null
  arcade = null
  survival = null
  localVersus = false
  stagePick = null
  round = createRound(selected)
  showScreen('home')
}

function openTitle() {
  closeOnlineSession()
  match = null
  arcade = null
  survival = null
  localVersus = false
  stagePick = null
  round = createRound(selected)
  showScreen('title')
}

let onlineRoomModulePromise: Promise<typeof import('./net/room')> | null = null
let onlineConnectTicket = 0
function loadOnlineRoomModule() {
  onlineRoomModulePromise ??= import('./net/room')
  return onlineRoomModulePromise
}

function openOnlineLobby(prefillCode?: string) {
  closeOnlineSession()
  onlineConnectTicket++
  void loadOnlineRoomModule().catch(() => { onlineRoomModulePromise = null })
  match = null
  arcade = null
  stagePick = null
  selection = 'online'
  onlineRoomStatus = ''
  onlineRoomError = false
  onlineCopyNote.hidden = true
  if (prefillCode) onlineCodeInput.value = normalizeRoomCode(prefillCode)
  showScreen('online')
}

async function ensureOnlineRoom(): Promise<OnlineSession> {
  if (online) return online
  const { OnlineRoom } = await loadOnlineRoomModule()
  if (online) return online
  const room = new OnlineRoom({
    onState: handleOnlineState,
    onMessage: handleOnlineMessage,
    onPing: () => renderOnlineBar(),
  })
  const session: OnlineSession = {
    room,
    localFighter: selected,
    remoteFighter: defaultRival(selected),
    hostArenaChoice: 'random',
    localLocked: false,
    remoteLocked: false,
    matchId: 0,
    startedMatchId: 0,
    localRematch: false,
    remoteRematch: false,
    rollback: null,
    lobbyTimer: null,
    startTimer: null,
    pendingStart: null,
    stallResendTicks: 0,
    driftTick: 0,
    waitingForPeer: false,
    note: '',
  }
  online = session
  return session
}

async function createOnlineRoom() {
  const ticket = ++onlineConnectTicket
  onlineCopyNote.hidden = true
  onlineRoomError = false
  onlineRoomStatus = 'Loading Online Duel…'
  renderOnlineScreen()
  try {
    const session = await ensureOnlineRoom()
    if (ticket !== onlineConnectTicket || screen !== 'online') return
    session.room.createRoom()
  } catch {
    onlineRoomModulePromise = null
    if (ticket !== onlineConnectTicket) return
    onlineRoomError = true
    onlineRoomStatus = 'Could not load Online Duel. Check your connection and try again.'
  }
  renderOnlineScreen()
}

async function joinOnlineRoom(rawCode: string) {
  const code = normalizeRoomCode(rawCode)
  onlineCodeInput.value = code
  if (!isValidRoomCode(code)) {
    onlineRoomError = true
    onlineRoomStatus = 'Enter a valid 4–6 character room code.'
    renderOnlineScreen()
    return
  }
  const ticket = ++onlineConnectTicket
  onlineCopyNote.hidden = true
  onlineRoomError = false
  onlineRoomStatus = `Connecting to room ${code}…`
  renderOnlineScreen()
  try {
    const session = await ensureOnlineRoom()
    if (ticket !== onlineConnectTicket || screen !== 'online') return
    session.room.joinRoom(code)
  } catch {
    onlineRoomModulePromise = null
    if (ticket !== onlineConnectTicket) return
    onlineRoomError = true
    onlineRoomStatus = 'Could not load Online Duel. Check your connection and try again.'
  }
  renderOnlineScreen()
}

function broadcastOnlineLobby() {
  if (!online || online.room.state !== 'connected') return
  online.room.send({
    t: 'lobby',
    fighter: online.localFighter,
    locked: online.localLocked,
    arena: matchArenaChoice,
  })
}

function startLobbyHeartbeat() {
  if (!online) return
  if (online.lobbyTimer !== null) window.clearInterval(online.lobbyTimer)
  broadcastOnlineLobby()
  online.lobbyTimer = window.setInterval(() => {
    if (!online || screen !== 'select') {
      if (online?.lobbyTimer !== null && online) {
        window.clearInterval(online.lobbyTimer)
        online.lobbyTimer = null
      }
      return
    }
    broadcastOnlineLobby()
  }, 1000)
}

function enterOnlineSelect(note = '') {
  if (!online) return
  clearOnlineTimers(online)
  online.localLocked = false
  online.remoteLocked = false
  online.localRematch = false
  online.remoteRematch = false
  online.pendingStart = null
  online.rollback = null
  online.waitingForPeer = false
  online.room.setWaitingForInput(false)
  online.note = note
  match = null
  selection = 'online'
  choosingOpponent = false
  preview = online.localFighter
  showScreen('select')
  startLobbyHeartbeat()
}

function launchOnlineStart(p1: FighterName, p2: FighterName, stage: StageId) {
  if (!online || online.room.role !== 'host' || online.pendingStart) return
  void prepareOnlineStart(online, { p1, p2, stage, matchId: ++online.matchId })
}

// Keep the existing start/ack protocol. Neither peer starts its countdown before both are ready.
async function prepareOnlineStart(session: OnlineSession, pick: NonNullable<OnlineSession['pendingStart']>) {
  clearOnlineTimers(session)
  session.pendingStart = pick
  renderArenaPicker()
  const { p1, p2, stage, matchId } = pick
  const current = () => online === session && session.pendingStart === pick
  const report = (loaded: number) => {
    if (!current()) return
    session.note = 'Loading ' + stageNames[stage] + ' · ' + loaded + ' / 3'
    if (screen === 'select') refreshOnlineSelectTiles()
  }
  report(0)
  const ready = await loadFightArt(stage, p1, p2, report)
  if (!current()) return
  if (!ready) {
    openOnlineLobby()
    onlineRoomError = true
    onlineRoomStatus = 'Could not load the arena or fighters. Create or join a new room to retry.'
    renderOnlineScreen()
    return
  }
  if (session.room.role === 'guest') {
    session.room.send({ t: 'startAck', matchId })
    enterOnlineMatch(p1, p2, stage, matchId)
    return
  }
  if (screen === 'select' && (!session.localLocked || !session.remoteLocked || session.localFighter !== p1 || session.remoteFighter !== p2)) {
    session.pendingStart = null
    renderArenaPicker()
    startLobbyHeartbeat()
    refreshOnlineSelectTiles()
    return
  }
  const sendStart = () => session.room.send({ t: 'start', ...pick })
  sendStart()
  session.startTimer = window.setInterval(sendStart, 280)
}

function maybeLaunchOnlineMatch() {
  if (!online || online.room.role !== 'host') return
  if (!online.localLocked || !online.remoteLocked) return
  if (online.localFighter === online.remoteFighter) return
  if (online.pendingStart) return
  const stage = resolveArenaChoice(matchArenaChoice)
  launchOnlineStart(online.localFighter, online.remoteFighter, stage)
}

function enterOnlineMatch(p1: FighterName, p2: FighterName, stage: StageId, matchId: number) {
  if (!online || online.startedMatchId === matchId) return
  clearOnlineTimers(online)
  online.startedMatchId = matchId
  online.pendingStart = null
  online.localRematch = false
  online.remoteRematch = false
  online.waitingForPeer = false
  online.room.setWaitingForInput(false)
  selected = p1
  rival = p2
  void preloadStage(stage)
  match = createMatch(p1, p2, stage)
  online.rollback = new RollbackSession(match.round, online.room.slot)
  round = online.rollback.round
  match.round = round
  resetHudEffects()
  countdown = 3 * TICKS_PER_SECOND
  showScreen('countdown')
  audio.play('count')
}

function advanceOnlineRound(attempt: number) {
  if (!online || !match || match.status !== 'betweenRounds') return
  if (match.roundAttempt !== attempt) return
  clearOnlineTimers(online)
  nextRound(match)
  online.rollback = new RollbackSession(match.round, online.room.slot)
  online.waitingForPeer = false
  online.room.setWaitingForInput(false)
  round = online.rollback.round
  match.round = round
  resetHudEffects()
  countdown = 3 * TICKS_PER_SECOND
  showScreen('countdown')
  audio.play('count')
}

function requestOnlineNextRound() {
  if (!online || !match || match.status !== 'betweenRounds') return
  if (online.startTimer !== null) return
  // The other screen may still be finishing its knockout animation.
  const { room, startedMatchId } = online
  const attempt = match.roundAttempt
  const request = () => room.send({ t: 'nextRound', matchId: startedMatchId, attempt })
  online.startTimer = window.setInterval(request, 280)
  request()
  const button = actions.querySelector('button')
  if (button) {
    button.disabled = true
    button.textContent = 'Waiting for opponent…'
  }
}

function requestOnlineRematch() {
  if (!online || !match) return
  online.localRematch = true
  const { room, startedMatchId } = online
  const sendRematch = () => room.send({ t: 'rematch', matchId: startedMatchId, want: true })
  if (online.startTimer !== null) window.clearInterval(online.startTimer)
  sendRematch()
  if (online.room.role === 'host' && online.remoteRematch) {
    launchOnlineStart(match.round.player.name, match.round.opponent.name, match.stage)
  } else {
    // Re-send over the unreliable datachannel until the host launches or we leave matchResult.
    online.startTimer = window.setInterval(() => {
      if (!online || screen !== 'matchResult' || !online.localRematch) {
        if (online?.startTimer !== null && online) {
          window.clearInterval(online.startTimer)
          online.startTimer = null
        }
        return
      }
      sendRematch()
    }, 320)
    showScreen('matchResult', false)
  }
}

function handleOnlineState(state: RoomState, info?: string) {
  onlineRoomStatus = info ?? ''
  onlineRoomError = state === 'error' || state === 'disconnected'
  if (state === 'connected' && online) {
    online.localFighter = online.room.role === 'host' ? selected : defaultRival(selected)
    online.remoteFighter = defaultRival(online.localFighter)
    enterOnlineSelect()
    return
  }
  if (state === 'disconnected') {
    clearOnlineTimers(online)
    // A new room starts its match IDs from one, so discard the old session too.
    online = null
    delete view.dataset.onlineLocked
    match = null
    if (screen !== 'home' && screen !== 'title') {
      showScreen('online')
    }
    return
  }
  if (screen === 'online') renderOnlineScreen()
  renderOnlineBar()
}

function handleOnlineMessage(message: NetMessage) {
  if (!online) return
  if (message.t === 'in') {
    if (message.matchId !== online.startedMatchId || message.attempt !== match?.roundAttempt) return
    online.rollback?.receiveRemoteBundle({ frame: message.f, bits: message.bits, ack: message.ack })
    const retry = online.rollback?.resultRetry(message.ack)
    if (retry) online.room.send({ ...message, f: retry.frame, bits: retry.bits, ack: retry.ack })
    return
  }
  if (message.t === 'lobby') {
    online.remoteFighter = message.fighter
    online.remoteLocked = message.locked
    if (online.room.role === 'guest' && online.hostArenaChoice !== message.arena) {
      online.hostArenaChoice = message.arena
      syncSelectStage(true)
      renderArenaPicker()
    }
    // Host wins same-fighter tie if both locked the exact same fighter simultaneously.
    if (online.room.role === 'guest' && online.localLocked && online.remoteLocked && online.localFighter === online.remoteFighter) {
      online.localLocked = false
      online.note = `Host locked ${online.remoteFighter} — pick another fighter`
      broadcastOnlineLobby()
    }
    if (screen === 'matchResult' && !online.pendingStart) {
      // Self-heal if the peer's one-shot toSelect packet was dropped over the unreliable channel.
      enterOnlineSelect()
      return
    }
    // Cancel a pending Host art-load start if the Guest unlocked or changed fighters mid-load.
    if (online.room.role === 'host' && online.pendingStart && screen === 'select'
      && (!online.remoteLocked || online.remoteFighter !== online.pendingStart.p2)) {
      clearOnlineTimers(online)
      online.pendingStart = null
      online.note = 'Opponent changed selection'
      renderArenaPicker()
      startLobbyHeartbeat()
    }
    if (screen === 'select') {
      refreshOnlineSelectTiles()
      renderOnlineBar()
      maybeLaunchOnlineMatch()
    }
    return
  }
  if (message.t === 'start') {
    if (online.room.role !== 'guest') return
    if (message.matchId === online.startedMatchId) {
      online.room.send({ t: 'startAck', matchId: message.matchId })
    } else if (!online.pendingStart && message.matchId > online.startedMatchId) {
      if (screen === 'select' && (!online.localLocked || online.localFighter !== message.p2)) {
        broadcastOnlineLobby()
        return
      }
      void prepareOnlineStart(online, message)
    }
    return
  }
  if (message.t === 'startAck') {
    if (online.room.role === 'host' && online.pendingStart?.matchId === message.matchId) {
      const { p1, p2, stage, matchId } = online.pendingStart
      enterOnlineMatch(p1, p2, stage, matchId)
    }
    return
  }
  if (message.t === 'nextRound' || message.t === 'nextRoundAck') {
    if (!match || message.matchId !== online.startedMatchId) return
    if (message.t === 'nextRoundAck') {
      if (online.startTimer !== null) advanceOnlineRound(message.attempt)
      return
    }
    const action = roundRequestAction(match.roundAttempt, message.attempt, match.status === 'betweenRounds')
    if (action === 'ignore') return
    online.room.send({ t: 'nextRoundAck', matchId: message.matchId, attempt: message.attempt })
    if (action === 'advance') advanceOnlineRound(message.attempt)
    return
  }
  if (message.t === 'rematch') {
    if (message.matchId === online.startedMatchId) {
      online.remoteRematch = message.want
      if (online.room.role === 'host' && online.localRematch && online.remoteRematch && match) {
        launchOnlineStart(match.round.player.name, match.round.opponent.name, match.stage)
      } else if (screen === 'matchResult') {
        showScreen('matchResult', false)
      }
    }
    return
  }
  if (message.t === 'toSelect') {
    enterOnlineSelect()
  }
}

function pingQuality(rtt: number | null, waiting = false): 'good' | 'warn' | 'bad' {
  if (waiting) return 'bad'
  if (rtt === null) return 'good'
  return rtt >= 140 ? 'bad' : rtt >= 85 ? 'warn' : 'good'
}

function setDrillVisible(visible: boolean) {
  drillText.hidden = !visible
  view.dataset.hasDrill = String(visible)
}

function renderOnlineBar() {
  const connected = Boolean(online && online.room.state === 'connected')
  const showOverlayBar = connected && (screen === 'select' || screen === 'faceoff' || screen === 'roundResult' || screen === 'matchResult' || screen === 'paused')
  onlineBar.hidden = !showOverlayBar
  view.dataset.onlineBar = String(showOverlayBar)
  const showMatchPing = connected && (screen === 'playing' || screen === 'countdown')
  matchPing.hidden = !showMatchPing
  view.dataset.hasPing = String(showMatchPing)
  if (!online) return

  const rtt = online.room.rttMs
  const quality = pingQuality(rtt, online.waitingForPeer)
  const pingLabel = online.waitingForPeer ? 'Waiting for opponent…' : rtt === null ? 'P2P' : `${rtt} ms`
  if (showOverlayBar) {
    const roleLabel = online.room.role === 'host' ? 'P1 Host' : 'P2 Guest'
    onlineRoomTag.textContent = `Room ${online.room.code} · ${roleLabel}`
    const p1 = online.room.role === 'host' ? online.localFighter : online.remoteFighter
    const p2 = online.room.role === 'host' ? online.remoteFighter : online.localFighter
    const p1Done = online.room.role === 'host' ? online.localLocked : online.remoteLocked
    const p2Done = online.room.role === 'host' ? online.remoteLocked : online.localLocked
    onlineMatchupTag.textContent = screen === 'select'
      ? `P1 ${p1}${p1Done ? ' ✓' : ''} vs P2 ${p2}${p2Done ? ' ✓' : ''}`
      : `P1 ${round.player.name} vs P2 ${round.opponent.name}`
    onlinePingTag.textContent = pingLabel
    onlinePingTag.dataset.quality = quality
  }
  if (showMatchPing) {
    matchPing.textContent = pingLabel
    matchPing.dataset.quality = quality
  }
}

function renderOnlineScreen() {
  const roomState = online?.room.state ?? 'idle'
  const showRoom = Boolean(online && online.room.code && (roomState === 'creating' || roomState === 'waiting' || roomState === 'joining'))
  onlineEntry.hidden = showRoom
  onlineRoomBox.hidden = !showRoom
  if (showRoom && online) {
    onlineCodeDisplay.textContent = online.room.code
    const isHost = online.room.role === 'host'
    onlineCopyLinkButton.hidden = !isHost
    onlineCopyCodeButton.hidden = !isHost
  }
  onlineStatus.textContent = onlineRoomStatus
  onlineStatus.dataset.error = String(onlineRoomError)

  if (showRoom) {
    showMessage('Online Duel', online?.room.role === 'host' ? 'Waiting for your opponent to join.' : 'Connecting peer-to-peer…', [
      ['Cancel', () => openOnlineLobby()],
      ['Main menu', openMenu],
    ])
  } else {
    showMessage('Online Duel', 'Fight a friend directly browser-to-browser with a room code and rollback netcode.', [
      ['Main menu', openMenu],
    ])
  }
}

let lobbyActionMode: 'choosing' | 'locked' | 'loading' | null = null

function refreshOnlineSelectTiles() {
  if (!online) return
  view.dataset.onlineLocked = String(online.localLocked)
  randomFighterBtn.disabled = online.localLocked || Boolean(online.pendingStart)
  touchConfirmBtn.disabled = randomFighterBtn.disabled
  const localSlotLabel = online.room.role === 'host' ? 'P1' : 'P2'
  const remoteSlotLabel = online.room.role === 'host' ? 'P2' : 'P1'
  for (const choice of chooser.querySelectorAll<HTMLButtonElement>('button')) {
    const name = choice.dataset.fighter as FighterName
    const taken = online.remoteLocked && online.remoteFighter === name
    const locked = online.localLocked && online.localFighter === name
    choice.hidden = false
    choice.disabled = taken || (online.localLocked && !locked)
    choice.dataset.taken = String(taken)
    choice.dataset.locked = String(locked)
    const tag = choice.querySelector<HTMLElement>('.fighter-tile-tag')
    if (tag) {
      if (locked) {
        tag.textContent = localSlotLabel + ' Ready'
        tag.hidden = false
      } else if (taken) {
        tag.textContent = remoteSlotLabel + ' Picked'
        tag.hidden = false
      } else {
        tag.hidden = true
      }
    }
  }
  const selectHeading = online.localLocked ? 'Waiting for opponent…' : `Choose your fighter (${localSlotLabel})`
  const selectDetail = online.note || (online.localLocked
    ? `Locked ${online.localFighter} · waiting for ${remoteSlotLabel} to lock in`
    : online.room.role === 'host'
      ? 'Pick your fighter and arena — match begins when both lock in'
      : 'Pick your fighter — host selects the arena')
  // Heartbeats and loading progress must not replace a focused button.
  const mode = online.pendingStart ? 'loading' : online.localLocked ? 'locked' : 'choosing'
  if (mode === lobbyActionMode) {
    if (detail.textContent !== selectDetail) detail.textContent = selectDetail
    return
  }
  const wasLocked = lobbyActionMode === 'locked'
  lobbyActionMode = mode
  if (online.pendingStart) {
    showMessage('Preparing duel', selectDetail, [['Leave room', openMenu]])
    return
  }
  const onlineActions: Action[] = online.localLocked
    ? [['Unlock fighter', () => {
        if (!online) return
        online.localLocked = false
        online.note = ''
        broadcastOnlineLobby()
        refreshOnlineSelectTiles()
        renderOnlineBar()
      }], ['Leave room', openMenu]]
    : []
  showMessage(selectHeading, selectDetail, onlineActions)
  if (online.localLocked) {
    actions.querySelector<HTMLButtonElement>('button')?.focus()
  } else if (wasLocked) {
    const current = chooser.querySelector<HTMLButtonElement>(`button[data-fighter="${online.localFighter}"]:enabled`)
    ;(current ?? chooser.querySelector<HTMLButtonElement>('button:enabled'))?.focus()
  }
}

const localSetup = get<HTMLDialogElement>('local-setup')
get('local-online').addEventListener('click', () => {
  localSetup.close()
  openOnlineLobby()
})

function startLocalVersus() {
  localSetup.close()
  chooseFighter('versus')
}

function chooseFighter(mode = selection) {
  selection = mode
  localVersus = mode === 'versus'
  choosingOpponent = false
  match = null
  arcade = null
  survival = null
  stagePick = null
  round = createRound(selected)
  preview = selected
  showScreen('select')
}

function previewFighter(fighter: FighterName) {
  if (online?.localLocked && online.localFighter !== fighter) return
  const changed = preview !== fighter
  preview = fighter
  const profile = fighters[fighter]
  fighterPreview.style.setProperty('--fighter-color', profile.color)
  previewPortrait.dataset.fighter = fighter
  previewName.textContent = fighter
  previewRole.textContent = profile.role
  previewHome.textContent = stageNames[homeStageFor(fighter)]
  if (changed && screen === 'select') syncSelectStage()
  previewQuote.textContent = '“' + profile.quote + '”'
  const ratings = fighterStatRatings(fighter)
  previewStats.replaceChildren(...([
    ['Speed', ratings.speed],
    ['Power', ratings.power],
    ['Reach', ratings.reach],
  ] as const).map(([label, value]) => {
    const row = document.createElement('span')
    row.className = 'preview-stat'
    row.textContent = label
    const pips = document.createElement('span')
    pips.className = 'preview-pips'
    pips.setAttribute('aria-label', `${label} ${value} of 5`)
    for (let i = 1; i <= 5; i++) {
      const pip = document.createElement('i')
      pip.dataset.filled = String(i <= value)
      pips.append(pip)
    }
    row.append(pips)
    return row
  }))
  const makeSkillChip = (key: string, label: string) => {
    const span = document.createElement('span')
    const kbd = document.createElement('kbd')
    kbd.textContent = key
    span.append(kbd, label)
    return span
  }
  const moveKeys = currentMoveKeys()
  previewSkills.replaceChildren(
    makeSkillChip(moveKeys.ability, profile.moves.ability.name),
    makeSkillChip(moveKeys.special, profile.moves.special.name),
    makeSkillChip('Passive', passives[fighter].name),
  )
  if (!previewMoveList.hidden) renderCommandList(previewMoveList, fighter)
  const career = getFighterCareer(careerRecord, fighter)
  const hasCareer = career.matches > 0 || career.parries > 0 || career.bestCombo > 0 || career.bestSurvival > 0
  previewCareer.hidden = !hasCareer
  if (hasCareer) {
    const parts: string[] = []
    if (career.matches > 0) {
      const rate = Math.round((career.wins / career.matches) * 100)
      parts.push(`${career.wins}W–${career.matches - career.wins}L (${rate}%)`)
    }
    if (career.kos > 0) parts.push(`${career.kos} KO`)
    if (career.parries > 0) parts.push(`${career.parries} ${career.parries === 1 ? 'parry' : 'parries'}`)
    if (career.bestCombo > 0) parts.push(`Max combo ${career.bestCombo}`)
    if (career.bestSurvival > 0) parts.push(`Survival best ${career.bestSurvival}`)
    previewCareer.textContent = 'Career · ' + parts.join(' · ')
  }
  previewBadge.hidden = selection !== 'arcade' || !arcadeRecord.clearedFighters.includes(fighter)
  const completedTrials = fighterTrialCount(trialProgress, fighter)
  const mastered = isFighterMastered(trialProgress, fighter)
  previewMastery.hidden = completedTrials === 0
  previewMastery.dataset.mastered = String(mastered)
  previewMastery.textContent = mastered
    ? 'Mastered'
    : `Trials ${completedTrials}/${TRIALS_PER_FIGHTER}`
  for (const choice of chooser.querySelectorAll('button')) {
    choice.classList.toggle('previewing', choice.dataset.fighter === preview)
  }
  touchConfirmBtn.textContent = choosingOpponent ? `Fight ${fighter}` : `Pick ${fighter}`
  if (screen === 'select') audio.play('uiMove')
  if (online && screen === 'select' && !online.localLocked && online.localFighter !== fighter) {
    online.localFighter = fighter
    broadcastOnlineLobby()
    renderOnlineBar()
  }
}

function activeArenaChoice(): ArenaChoice {
  if (online?.room.role === 'guest') return online.hostArenaChoice
  if (selection === 'arcade' || selection === 'survival') return homeStageFor(preview)
  return selection === 'practice' ? practiceArenaChoice : matchArenaChoice
}

function syncSelectStage(animate = true) {
  const choice = activeArenaChoice()
  const next = choice === 'random' ? null : choice
  if (next !== selectStage || !animate) {
    selectPreviousStage = animate ? selectStage : next
    selectStage = next
  }
  if (next) void preloadStage(next)
}

function renderArenaPicker() {
  const show = screen === 'select' && selection !== 'arcade' && selection !== 'survival'
  arenaPicker.hidden = !show
  arenaOpen.hidden = !show
  if (!show && arenaSheet.open) arenaSheet.close()
  const readOnly = Boolean(online && (online.room.role === 'guest' || online.pendingStart))
  previewHomeButton.hidden = !show || readOnly
  if (!show) return
  arenaPicker.dataset.readonly = String(readOnly)
  get('arena-picker-label').textContent = online?.room.role === 'guest' ? 'Arena (Host)' : 'Arena'
  const current = activeArenaChoice()
  arenaOpen.textContent = (readOnly ? 'Host arena · ' : 'Arena · ') + (current === 'random' ? 'Random' : stageNames[current])
  arenaPickerValue.textContent = current === 'random'
    ? `Random · All ${stageIds.length} arenas`
    : `${stageNames[current]} · Home of ${stageOwners[current]} · ${stageMoods[current]}`
  const twistsOn = !online && preferences.arenaTwists.checked
  const twist = current === 'random' ? null : stageTwists[current]
  arenaTwistToggle.hidden = Boolean(online)
  arenaTwistToggle.setAttribute('aria-pressed', String(twistsOn))
  arenaTwistToggle.textContent = twistsOn ? 'Twists: On' : 'Twists: Off'
  arenaTwistNote.hidden = !twistsOn
  if (twistsOn) {
    arenaTwistNote.textContent = twist
      ? `${twist.title} · ${twist.summary}`
      : 'Arena rules depend on the arena drawn.'
  }
  for (const button of arenaOptions.querySelectorAll<HTMLButtonElement>('button')) {
    button.disabled = readOnly
    button.setAttribute('aria-pressed', String(button.dataset.stage === current))
  }
}

function selectArena(choice: ArenaChoice) {
  if (online && (online.room.role === 'guest' || online.pendingStart)) return
  if (selection === 'practice') {
    practiceArenaChoice = choice
  } else {
    matchArenaChoice = choice
    if (online) broadcastOnlineLobby()
  }
  syncSelectStage(true)
  renderArenaPicker()
}

function chooseOpponent() {
  choosingOpponent = true
  preview = rival
  showScreen('select')
}

function backFromSelection() {
  if (online) {
    if (online.localLocked && !online.pendingStart) {
      online.localLocked = false
      online.note = ''
      broadcastOnlineLobby()
      refreshOnlineSelectTiles()
      renderOnlineBar()
      return
    }
    openMenu()
  } else if (choosingOpponent && !stagePick) {
    chooseFighter()
  } else if (choosingOpponent) {
    choosingOpponent = false
    if (stagePick?.choice !== matchArenaChoice) {
      pickMatchStage(matchArenaChoice)
    }
    showScreen('faceoff')
  } else {
    openMenu()
  }
}

function setFighter(fighter: FighterName) {
  audio.play('uiConfirm')
  if (online) {
    if (online.localLocked || online.pendingStart) return
    if (online.remoteLocked && online.remoteFighter === fighter) return
    online.localFighter = fighter
    online.localLocked = true
    randomFighterBtn.disabled = true
    touchConfirmBtn.disabled = true
    online.note = ''
    previewFighter(fighter)
    broadcastOnlineLobby()
    refreshOnlineSelectTiles()
    renderOnlineBar()
    maybeLaunchOnlineMatch()
    return
  }
  if (choosingOpponent) {
    choosingOpponent = false
    rival = fighter
    round = createRound(selected, false, rival)
    pickMatchStage(matchArenaChoice)
    showScreen('faceoff')
    return
  }
  selected = fighter
  rival = defaultRival(fighter)
  if (selection === 'arcade') {
    arcade = createArcadeRun(fighter, cpuDifficulty)
    openArcadeBout()
  } else if (selection === 'survival') {
    survival = createSurvivalRun(fighter)
    openSurvivalBout()
  } else if (selection === 'versus') {
    chooseOpponent()
  } else if (selection === 'match') {
    round = createRound(fighter, false, rival)
    pickMatchStage(matchArenaChoice)
    showScreen('faceoff')
  } else {
    const resolvedStage = resolveArenaChoice(practiceArenaChoice)
    practiceStage = resolvedStage
    practiceStageControl.value = resolvedStage
    practiceMode.value = 'guided'
    practiceFighter.replaceChildren(...roster.filter(name => name !== selected).map(name => new Option(name, name)))
    practiceFighter.value = rival
    preparePractice()
  }
}

function openArcadeBout() {
  if (!arcade) return
  match = null
  const bout = currentArcadeBout(arcade)
  rival = bout.rival
  round = createRound(arcade.player, false, bout.rival)
  pickMatchStage(bout.stage)
  showScreen('faceoff')
}

function openSurvivalBout() {
  if (!survival) return
  match = null
  rival = survival.rival
  round = createRound(survival.player, false, survival.rival)
  round.player.health = survival.carryHealth
  pickMatchStage(survival.stage)
  showScreen('faceoff')
}

function retryCurrentArcadeBout() {
  if (!arcade) return
  arcade = retryArcadeBout(arcade)
  startMatch()
}

const portraitSheets = import.meta.glob<string>('./assets/cinematics/expressions-*.webp', {
  eager: true, import: 'default',
})
let expressionsPrewarmed = false
function prewarmPortraitSheets() {
  if (expressionsPrewarmed || typeof Image === 'undefined') return
  expressionsPrewarmed = true
  for (const url of Object.values(portraitSheets)) {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    void img.decode?.().catch(() => {})
  }
}

function renderArcadeLadder() {
  const run = arcade
  const visible = Boolean(run) && (screen === 'faceoff' || screen === 'matchResult')
  arcadeLadder.hidden = !visible
  view.dataset.arcadeLadder = String(visible)
  if (!visible || !run) return
  const bout = currentArcadeBout(run)
  const total = run.bouts.length
  const cleared = run.status === 'cleared'
  const advancing = screen === 'matchResult' && !cleared && match?.winner === run.player
  arcadeLadder.dataset.final = String(cleared || bout.final)
  const boutText = bout.final
    ? `Final bout · ${run.index + 1} of ${total}`
    : `Bout ${run.index + 1} of ${total}`
  arcadeBoutLabel.textContent = cleared
    ? `Gauntlet cleared · ${total} of ${total}`
    : advancing ? `Next · ${boutText}` : boutText
  arcadeStreakLabel.textContent = run.streak > 0
    ? `Streak ${run.streak}`
    : arcadeRecord.bestStreak > 0 ? `Best ${arcadeRecord.bestStreak}` : 'Streak 0'
  arcadeSteps.replaceChildren(...run.bouts.map((entry, idx) => {
    const li = document.createElement('li')
    const state = cleared || idx < run.index ? 'done' : idx === run.index ? 'current' : 'upcoming'
    li.dataset.state = state
    li.title = `${idx + 1}. ${entry.rival} · ${stageNames[entry.stage]}`
    li.append(document.createElement('span'))
    return li
  }))
}

function pickMatchStage(choice: ArenaChoice) {
  stagePick = { choice, stage: resolveArenaChoice(choice) }
}

function showFightIntro(stage: StageId, heading: string, description: string, buttons: Action[]) {
  const [label, start] = buttons[0]
  let failed = false
  showMessage(heading, description, [[label, () => failed ? void load() : start()], ...buttons.slice(1)])
  const begin = actions.querySelector('button')!
  const current = () => begin.isConnected && (screen === 'faceoff' || screen === 'practice')
  async function load() {
    failed = false
    begin.disabled = true
    begin.textContent = label
    view.dataset.stagePending = 'true'
    const report = (loaded: number) => {
      if (current()) detail.textContent = 'Loading ' + stageNames[stage] + ' · ' + loaded + ' / 3'
    }
    report(0)
    const ready = await loadFightArt(stage, round.player.name, round.opponent.name, report)
    if (!current()) return
    failed = !ready
    view.dataset.stagePending = 'false'
    if (failed) {
      detail.textContent = 'Could not load the arena or fighters.'
      begin.textContent = 'Retry loading'
    } else if (screen === 'faceoff') {
      showPickedStage(description)
    } else {
      detail.textContent = description
    }
    begin.disabled = false
    if (document.activeElement === title) begin.focus({ preventScroll: true })
  }
  void load()
}

function showPickedStage(subtitle = '') {
  const stage = stagePick?.stage
  const stageLabel = stage ? stageNames[stage] : 'Picking arena…'
  const headerText = subtitle && subtitle !== stageLabel ? `${subtitle} · ${stageLabel}` : stageLabel
  const twist = stage ? stageTwists[stage] : null
  if (stage && twist && twist !== STANDARD_TWIST && !online && preferences.arenaTwists.checked) {
    const stageEl = document.createElement('span')
    stageEl.textContent = headerText
    const twistEl = document.createElement('small')
    twistEl.className = 'faceoff-twist'
    twistEl.textContent = `${twist.title} · ${twist.summary}`
    detail.replaceChildren(stageEl, twistEl)
  } else {
    detail.textContent = headerText
  }
}

function startMatch() {
  const stage = match?.stage ?? stagePick?.stage
  if (!stage) return
  const twists = !online && preferences.arenaTwists.checked
  match = createMatch(selected, rival, stage, twists)
  if (survival) {
    match.round.player.health = survival.carryHealth
    match.roundNumber = survival.bout
  }
  beginMatchRound()
}

let activeReplay: RoundReplay | null = null
let lastReplay: RoundReplay | null = null
let replayPlayback: ReplayPlayback | null = null
let savedMatchRound: Round | null = null

function syncReplayBar() {
  if (!replayPlayback) return
  replayFrameEl.textContent = formatReplayFrame(replayPlayback)
  replayPauseBtn.setAttribute('aria-pressed', String(replayPlayback.paused))
  replayPauseBtn.innerHTML = `${replayPlayback.paused ? 'Play' : 'Pause'} <kbd>P</kbd>`
  replaySpeedBtn.setAttribute('aria-pressed', String(replayPlayback.slowMo))
  replaySpeedBtn.innerHTML = `${replayPlayback.slowMo ? '0.5× Slow-Mo' : '1× Speed'} <kbd>Space</kbd>`
  replayHitboxesBtn.setAttribute('aria-pressed', String(replayPlayback.showHitboxes))
  replayProgressFillEl.style.transform = `scaleX(${replayProgress(replayPlayback).toFixed(4)})`
}

function startReplay(returnScreen: ReplayReturnScreen) {
  if (!lastReplay || lastReplay.frames.length === 0 || online) return
  savedMatchRound = round
  replayPlayback = createReplayPlayback(lastReplay, returnScreen, false, hitboxes.checked)
  round = replayPlayback.round
  resetHudEffects()
  syncReplayBar()
  showScreen('replay')
}

function restartReplay() {
  if (!replayPlayback) return
  replayPlayback = restartReplayPlayback(replayPlayback)
  round = replayPlayback.round
  koFinish = null
  koBanner.hidden = true
  resetHudEffects()
  syncReplayBar()
  audio.play('uiConfirm')
}

function toggleReplayPause() {
  if (!replayPlayback) return
  replayPlayback.paused = !replayPlayback.paused
  lastFrame = null
  accumulated = 0
  audio.setActive(!replayPlayback.paused, replayPlayback.replay.stage, !replayPlayback.paused)
  updateTensionAudio()
  audio.play('uiMove')
  syncReplayBar()
}

function stepReplayOneFrame() {
  if (!replayPlayback || screen !== 'replay') return
  if (!replayPlayback.paused) {
    replayPlayback.paused = true
    audio.setActive(false, replayPlayback.replay.stage, false)
    updateTensionAudio()
  }
  lastFrame = null
  accumulated = 0
  if (!koFinish) step()
  syncReplayBar()
}

function toggleReplayHitboxes() {
  if (!replayPlayback) return
  replayPlayback.showHitboxes = !replayPlayback.showHitboxes
  audio.play('uiMove')
  syncReplayBar()
}

function toggleReplaySlowMo() {
  if (!replayPlayback) return
  replayPlayback.slowMo = !replayPlayback.slowMo
  audio.play('uiMove')
  syncReplayBar()
}

function exitReplay() {
  if (!replayPlayback) return
  const target = replayPlayback.returnScreen
  replayPlayback = null
  koFinish = null
  koBanner.hidden = true
  if (savedMatchRound) {
    round = savedMatchRound
    savedMatchRound = null
  }
  resetHudEffects()
  showScreen(target)
}

function beginMatchRound() {
  if (!match) return
  round = match.round
  replayPlayback = null
  savedMatchRound = null
  if (!online) {
    const climaxRound = Boolean(survival && survival.bout >= 5) ||
      isDecisiveRound(match, Boolean(arcade && currentArcadeBout(arcade).final))
    activeReplay = createRoundReplay(round, match.stage, climaxRound)
  } else {
    activeReplay = null
  }
  resetHudEffects()
  countdown = 3 * TICKS_PER_SECOND
  showScreen('countdown')
  audio.play('count')
}

function continueMatch() {
  if (!match) return
  nextRound(match)
  beginMatchRound()
}

function trainingMode() {
  return practiceMode.value as PracticeMode
}

const QUICK_DUMMY_LABELS: Record<PracticeMode, string> = {
  guided: 'Guided',
  stand: 'Stand',
  crouch: 'Crouch',
  jump: 'Jump',
  guard: 'Guard all',
  guardAfterHit: 'Guard 2nd',
  reversal: 'Reversal',
  repeat: 'Repeat',
}
const QUICK_DUMMY_CYCLE: readonly PracticeMode[] = [
  'stand', 'crouch', 'jump', 'guard', 'guardAfterHit', 'reversal', 'repeat', 'guided',
]

function renderTrialHud(list: HTMLElement = trialHudListEl) {
  const fighter = selected
  const doneSet = new Set(trialProgress[fighter] ?? [])
  const trials = buildFighterTrials(fighter, currentMoveKeys())
  trialHudTitleEl.textContent = `${fighter} · Combo Trials`
  trialHudCountEl.textContent = `${doneSet.size}/${TRIALS_PER_FIGHTER}`
  list.replaceChildren(...trials.map((trial) => {
    const li = document.createElement('li')
    const done = doneSet.has(trial.id)
    li.dataset.done = String(done)
    const strong = document.createElement('strong')
    strong.textContent = (done ? '✓ ' : '') + trial.title
    const recipe = document.createElement('span')
    recipe.textContent = trial.recipe
    const hint = document.createElement('small')
    hint.textContent = preferences.touchControls.checked && trial.id === 'echo'
      ? 'Tap +Echo in the Practice bar (or parry) to charge Alingawngaw, then land an Echo combo.' : trial.hint
    li.append(strong, recipe, hint)
    return li
  }))
}

let trialToastTimer: number | null = null

function showTouchTrialToast(fighter: FighterName, trialId: string) {
  if (!preferences.touchControls.checked || !round.practice) return
  const trial = buildFighterTrials(fighter, currentMoveKeys()).find(t => t.id === trialId)
  if (!trial) return
  const count = fighterTrialCount(trialProgress, fighter)
  drillText.textContent = `✓ ${trial.title} (${count}/${TRIALS_PER_FIGHTER})`
  setDrillVisible(true)
  if (trialToastTimer !== null) window.clearTimeout(trialToastTimer)
  trialToastTimer = window.setTimeout(() => {
    trialToastTimer = null
    updateDummyBanner()
  }, 2400)
}

function checkPracticeTrials(lastHitMove: string | null, lastFeedbackTrait: string | null, sukdulanBeat?: number, comboFrom?: string, technique?: import('./game/moves').Move['technique']) {
  if (!round.practice) return
  const completed = evaluateCompletedTrials({
    fighter: round.player.name,
    comboCount: playerMeter.comboState.count,
    comboDamage: playerMeter.comboState.damage,
    comboEcho: playerMeter.comboState.echo,
    lastHitMove,
    lastFeedbackTrait,
    sukdulanBeat, comboFrom, technique,
  })
  let lastAdded: string | null = null
  for (const trialId of completed) {
    const res = markTrialComplete(trialProgress, round.player.name, trialId)
    if (res.added) {
      trialProgress = res.progress
      lastAdded = trialId
    }
  }
  if (lastAdded) {
    saveTrialProgress(trialProgress)
    audio.play('parry', round.player.name)
    renderTrialHud()
    showTouchTrialToast(round.player.name, lastAdded)
  }
}

let dummyRec: DummyRecordingState = createDummyRecorder()

function updateDummyBanner() {
  if (!round.practice || screen !== 'playing') return
  if (dummyRec.mode === 'recording') {
    const leftSec = Math.max(0, Math.ceil((MAX_DUMMY_RECORD_TICKS - dummyRec.frames.length) / TICKS_PER_SECOND))
    const text = `REC · Controlling ${round.opponent.name} (${leftSec}s left) — press F1 to stop`
    if (drillText.textContent !== text) drillText.textContent = text
    setDrillVisible(true)
  } else if (trainingMode() === 'guided') {
    const text = drillPromptFor(drill.phase)
    if (drillText.textContent !== text) drillText.textContent = text
    setDrillVisible(true)
  } else {
    setDrillVisible(false)
  }
}

function toggleDummyRecord() {
  if (!round.practice || screen !== 'playing') return
  if (dummyRec.mode === 'recording') {
    dummyRec = stopDummyRecord(dummyRec)
    audio.play('uiConfirm')
  } else {
    if (trainingMode() === 'guided') {
      practiceMode.value = 'stand'
    }
    dummyRec = startDummyRecord()
    audio.play('uiMove')
  }
  syncPracticeQuickbar()
  updateDummyBanner()
}

function toggleDummyPlay() {
  if (!round.practice || screen !== 'playing' || dummyRec.frames.length === 0) return
  if (dummyRec.mode === 'recording') dummyRec = stopDummyRecord(dummyRec)
  const next = toggleDummyPlayback(dummyRec)
  if (next.mode === 'playing' && trainingMode() === 'guided') {
    practiceMode.value = 'stand'
  }
  dummyRec = next
  audio.play(dummyRec.mode === 'playing' ? 'uiConfirm' : 'uiMove')
  syncPracticeQuickbar()
  updateDummyBanner()
}

function syncPracticeQuickbar() {
  const mode = trainingMode()
  pqDummyBtn.textContent = `Dummy: ${QUICK_DUMMY_LABELS[mode]}`
  const isRec = dummyRec.mode === 'recording'
  const isPlaying = dummyRec.mode === 'playing'
  pqRecordBtn.dataset.recording = String(isRec)
  pqRecordBtn.setAttribute('aria-pressed', String(isRec))
  pqRecordBtn.innerHTML = isRec ? 'Stop <kbd>F1</kbd>' : 'Rec <kbd>F1</kbd>'
  pqPlayBtn.disabled = dummyRec.frames.length === 0 || isRec
  pqPlayBtn.setAttribute('aria-pressed', String(isPlaying))
  pqPlayBtn.innerHTML = isPlaying ? 'Stop <kbd>F2</kbd>' : 'Play <kbd>F2</kbd>'
  pqTrialsBtn.setAttribute('aria-pressed', String(showTrialHud))
  pqEchoBtn.disabled = mode === 'guided'
  if (showTrialHud) renderTrialHud()
}

function resetPracticeLive() {
  if (!round.practice) return
  round = createRound(selected, true, rival, preferences.arenaTwists.checked ? practiceStage : null)
  resetHudEffects()
  drill = startDrill()
  if (dummyRec.mode === 'recording') dummyRec = stopDummyRecord(dummyRec)
  else if (dummyRec.mode === 'playing') {
    dummyRec = trainingMode() === 'guided' ? { ...dummyRec, mode: 'idle', cursor: 0 } : { ...dummyRec, cursor: 0 }
  }
  syncPracticeQuickbar()
  updateDummyBanner()
}

function preparePractice() {
  round = createRound(selected, true, rival, preferences.arenaTwists.checked ? practiceStage : null)
  resetHudEffects()
  drill = startDrill()
  dummyRec = createDummyRecorder()
  const moves = fighters[round.opponent.name].moves
  const previous = practiceMove.value || 'heavy'
  practiceMove.replaceChildren(...(Object.keys(currentMoveKeys()) as MoveId[]).map((id) => new Option(moves[id].name, id)))
  practiceMove.value = previous
  syncPracticeQuickbar()
  if (screen === 'settings') showPracticeSettings()
  else showScreen('practice')
}

function showPracticeSettings() {
  const guided = trainingMode() === 'guided'
  get('practice-move-label').hidden = trainingMode() !== 'repeat'
  chargeButton.disabled = guided || round.player.charge
}

function openSettings() {
  if (screen === 'settings') return
  settingsFrom = screen
  showScreen('settings')
}

function openMoveList() {
  if (screen !== 'settings') {
    settingsFrom = screen
    showScreen('settings')
  }
  const keyboardTab = categories.find(btn => btn.getAttribute('aria-controls') === 'keyboard-panel')
  if (keyboardTab) showSettingsCategory(keyboardTab)
  showMoves()
  get('move-guide').scrollIntoView({ block: 'nearest' })
}

function showSettingsCategory(active: HTMLButtonElement) {
  settingsPanel.scrollTop = 0
  for (const category of categories) {
    const current = category === active
    category.setAttribute('aria-pressed', String(current))
    get(category.getAttribute('aria-controls')!).hidden = !current
  }
}

function closeSettings() {
  rebindingAction = null
  if (practiceStageControl.value !== practiceStage) {
    practiceStageRequest++
    practiceStageControl.value = practiceStage
    practiceStageStatus.textContent = ''
  }
  showScreen(settingsFrom)
}

function openGuide(from: Exclude<Screen, 'guide'>) {
  guideFrom = from
  showScreen('guide')
}

function closeGuide() {
  showScreen(guideFrom)
}

function renderCommandList(target: HTMLElement, fighter: FighterName) {
  const passive = passives[fighter]
  const title = document.createElement('dt')
  title.className = 'cmd-passive'
  title.textContent = passive.name
  const detail = document.createElement('dd')
  const tag = document.createElement('span')
  tag.className = 'cmd-tag'
  tag.textContent = 'Passive'
  detail.append(tag, passive.effect)
  const entries = buildFighterCommandList(fighter, currentMoveKeys()).flatMap((entry) => {
    const dt = document.createElement('dt')
    dt.textContent = entry.name
    const dd = document.createElement('dd')
    const input = document.createElement('span')
    input.className = 'cmd-input'
    input.textContent = entry.input
    const cat = document.createElement('span')
    cat.className = 'cmd-tag'
    cat.dataset.cat = entry.category
    cat.textContent = entry.category
    const meta = document.createElement('span')
    meta.className = 'cmd-meta'
    meta.textContent = entry.stats
    dd.append(input, cat, meta)
    if (entry.id === passive.echo) {
      const bonus = document.createElement('span')
      bonus.className = 'cmd-tag cmd-echo'
      bonus.textContent = 'Echo+ · 2 extra stun frames'
      dd.append(bonus)
    }
    for (const tag of entry.tags) {
      const badge = document.createElement('span')
      badge.className = 'cmd-tag'
      badge.textContent = tag
      dd.append(badge)
    }
    if (entry.summary) {
      const summary = document.createElement('span')
      summary.className = 'cmd-summary'
      summary.textContent = entry.summary
      dd.append(summary)
    }
    return [dt, dd]
  })
  const keys = currentMoveKeys()
  const { name, strikes } = sukdulan[fighter]
  const ultimate = document.createElement('dt')
  ultimate.className = 'cmd-passive'
  ultimate.textContent = name
  const command = document.createElement('dd')
  const badge = document.createElement('span')
  badge.className = 'cmd-tag'
  badge.textContent = 'Sukdulan'
  const buttons = document.createElement('span')
  buttons.className = 'cmd-input'
  buttons.textContent = keys.ability + ' + ' + keys.heavy
  const block = strikes[0].guard === 'low' ? 'Crouch guard' : 'Stand guard'
  command.append(buttons, badge, `Once at ≤${SUKDULAN_HP} HP · ${block} or parry the opener`)
  target.replaceChildren(title, detail, ultimate, command, ...entries)
}

function showMoves() {
  const activeFighter = online ? online.localFighter : selected
  const { moves } = fighters[activeFighter]
  const activeMoveKeys = currentMoveKeys()
  get('move-heading').textContent = activeFighter + '’s moves'
  renderCommandList(get('moves'), activeFighter)
  const followup = moves.light.combo!
  get('combo').textContent = 'Target combo · Land ' + moves.light.name + ', then press ' + activeMoveKeys[followup] + ' as it connects.'
  if (!previewMoveList.hidden) renderCommandList(previewMoveList, preview)
}

previewMovesToggle.addEventListener('click', () => {
  const nextOpen = previewMoveList.hidden
  previewMoveList.hidden = !nextOpen
  fighterPreview.dataset.movesOpen = String(nextOpen)
  previewMovesToggle.setAttribute('aria-expanded', String(nextOpen))
  if (nextOpen) renderCommandList(previewMoveList, preview)
})

function syncControlLabels() {
  const k = {
    left: formatKeyCode(keybinds.left),
    right: formatKeyCode(keybinds.right),
    jump: formatKeyCode(keybinds.jump),
    crouch: formatKeyCode(keybinds.crouch),
    light: formatKeyCode(keybinds.light),
    heavy: formatKeyCode(keybinds.heavy),
    guard: formatKeyCode(keybinds.guard),
    ability: formatKeyCode(keybinds.ability),
    echo: formatKeyCode(keybinds.echo),
    pause: formatKeyCode(keybinds.pause),
  }
  get('pause-key').textContent = k.pause
  const makeHint = (keys: string[], label: string, id?: string) => {
    const span = document.createElement('span')
    if (id) span.id = id
    keys.forEach((keyLabel, idx) => {
      if (idx > 0) span.append(' ')
      const kbd = document.createElement('kbd')
      kbd.textContent = keyLabel
      span.append(kbd)
    })
    span.append(' ' + label)
    return span
  }
  const echoHint = makeHint([k.echo], 'Echo', 'controls-hint-echo')
  echoHint.dataset.ready = String(echoReady(round.player))
  controlsHintEcho = echoHint
  controlsHint.replaceChildren(
    makeHint([k.left, k.right], 'Move'),
    makeHint([k.jump], 'Jump'),
    makeHint([k.crouch], 'Crouch'),
    makeHint([k.light], 'Light'),
    makeHint([k.heavy], 'Heavy'),
    makeHint([k.guard], 'Guard / Parry'),
    makeHint([k.ability], `/ ${k.crouch}+${k.ability} Skills`),
    echoHint,
  )
  renderFaceoffControls()

  const grid = get('keyboard-controls')
  grid.replaceChildren(...BIND_ACTIONS.map((action) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'keybind-btn'
    button.dataset.action = action
    const listening = rebindingAction === action
    button.dataset.listening = String(listening)
    const label = document.createElement('span')
    label.textContent = BIND_LABELS[action]
    const kbd = document.createElement('kbd')
    kbd.textContent = listening ? 'Press key…' : formatKeyCode(keybinds[action])
    button.append(label, kbd)
    button.addEventListener('click', () => {
      rebindingAction = rebindingAction === action ? null : action
      get('keybind-status').textContent = rebindingAction
        ? `Press a new key for ${BIND_LABELS[rebindingAction]} (Esc to cancel).`
        : 'Click any key to rebind · Shift + Left/Right dashes · Gamepads work automatically.'
      syncControlLabels()
    })
    return button
  }))
  showMoves()
}

get('reset-keybinds').addEventListener('click', () => {
  rebindingAction = null
  keybinds = { ...DEFAULT_KEYBINDS }
  gameKeys = gameplayKeySet(keybinds)
  saveKeybinds(keybinds)
  get('keybind-status').textContent = 'Key bindings reset to defaults.'
  syncControlLabels()
})

arenaTwistToggle.addEventListener('click', () => {
  if (online) return
  preferences.arenaTwists.checked = !preferences.arenaTwists.checked
  preferences.arenaTwists.dispatchEvent(new Event('change'))
})

randomFighterBtn.addEventListener('click', () => {
  if (screen !== 'select' || randomFighterBtn.disabled) return
  const eligible = visibleButtons(chooser)
    .map(b => b.dataset.fighter as FighterName | undefined)
    .filter((n): n is FighterName => Boolean(n))
  if (eligible.length === 0) return
  const picked = eligible[Math.floor(Math.random() * eligible.length)]
  previewFighter(picked)
  setFighter(picked)
})
touchConfirmBtn.addEventListener('click', () => {
  if (screen !== 'select' || touchConfirmBtn.disabled) return
  setFighter(preview)
})

function renderFaceoffControls() {
  const k = {
    left: formatKeyCode(keybinds.left),
    right: formatKeyCode(keybinds.right),
    light: formatKeyCode(keybinds.light),
    heavy: formatKeyCode(keybinds.heavy),
    ability: formatKeyCode(keybinds.ability),
    guard: formatKeyCode(keybinds.guard),
    echo: formatKeyCode(keybinds.echo),
  }
  const makeItem = (keys: string[], label: string) => {
    const span = document.createElement('span')
    keys.forEach((keyLabel, idx) => {
      if (idx > 0) span.append('/')
      const kbd = document.createElement('kbd')
      kbd.textContent = keyLabel
      span.append(kbd)
    })
    span.append(' ' + label)
    return span
  }
  if (localVersus) {
    const p1Tag = document.createElement('strong')
    p1Tag.textContent = 'P1'
    const p2Tag = document.createElement('strong')
    p2Tag.textContent = 'P2'
    faceoffControls.replaceChildren(
      p1Tag,
      makeItem([k.light], 'Light'),
      makeItem([k.heavy], 'Heavy'),
      makeItem([k.guard], 'Parry'),
      makeItem([k.echo], 'Echo'),
      p2Tag,
      makeItem([','], 'Light'),
      makeItem(['.'], 'Heavy'),
      makeItem(['/'], 'Parry'),
      makeItem([';'], 'Echo'),
    )
  } else {
    faceoffControls.replaceChildren(
      makeItem([k.left, k.right], 'Move'),
      makeItem([k.light], 'Light'),
      makeItem([k.heavy], 'Heavy'),
      makeItem([k.ability], 'Skill'),
      makeItem([k.guard], 'Guard / Parry'),
      makeItem([k.echo], 'Echo'),
    )
  }
}

function showRoundHud() {
  const twist = round.twistStage ? stageTwists[round.twistStage] : STANDARD_TWIST
  const twistTag = twist !== STANDARD_TWIST ? ` · ${twist.title}` : ''
  const roundLabel = get('round-number')
  const bout = match?.roundNumber ?? survival?.bout
  const label = round.practice ? 'Practice' : survival ? 'Bout ' + bout : match ? 'Round ' + bout : ''
  roundLabel.textContent = label
  const prefix = survival && !round.practice ? 'Survival · ' : ''
  if (prefix || twistTag) {
    const extra = (text: string) => {
      const span = document.createElement('span')
      span.textContent = text
      return span
    }
    roundLabel.prepend(extra(prefix))
    roundLabel.append(extra(twistTag))
  }
  if (online) {
    const isLeftLocal = online.room.slot === 0
    leftRoleTag.hidden = false
    rightRoleTag.hidden = false
    playerMeter.panel.dataset.hasRole = 'true'
    opponentMeter.panel.dataset.hasRole = 'true'
    leftRoleTag.textContent = isLeftLocal ? 'YOU' : 'RIVAL'
    rightRoleTag.textContent = isLeftLocal ? 'RIVAL' : 'YOU'
    leftRoleTag.dataset.local = String(isLeftLocal)
    rightRoleTag.dataset.local = String(!isLeftLocal)
  } else if (localVersus) {
    leftRoleTag.hidden = false
    rightRoleTag.hidden = false
    playerMeter.panel.dataset.hasRole = 'true'
    opponentMeter.panel.dataset.hasRole = 'true'
    leftRoleTag.textContent = 'P1'
    rightRoleTag.textContent = 'P2'
    leftRoleTag.dataset.local = 'true'
    rightRoleTag.dataset.local = 'false'
  } else {
    leftRoleTag.hidden = true
    rightRoleTag.hidden = true
    delete playerMeter.panel.dataset.hasRole
    delete opponentMeter.panel.dataset.hasRole
  }
  for (const [fighter, meter] of [[round.player, playerMeter], [round.opponent, opponentMeter]] as const) {
    const { name } = fighter
    meter.panel.dataset.fighter = name
    meter.name.textContent = name
    meter.bar.setAttribute('aria-label', name + ' health')
    const { score } = meter
    const wins = match?.wins[name]
    if (wins === undefined) {
      score.hidden = true
    } else {
      score.hidden = false
      score.dataset.wins = String(wins)
      score.setAttribute('role', 'img')
      score.setAttribute('aria-label', `${name} rounds won: ${wins}`)
    }
  }
}

function updateTensionAudio() {
  const isFinalArcadeBout = Boolean(arcade && currentArcadeBout(arcade).final)
  const active = (screen === 'playing' || screen === 'replay') && !round.practice && !koFinish && (
    replayPlayback ? replayPlayback.replay.climax : isDecisiveRound(match, isFinalArcadeBout)
  )
  const urgent = active && (
    round.player.health <= 30 ||
    round.opponent.health <= 30 ||
    secondsLeft(round) <= 15
  )
  audio.setTension(active, urgent)
}

let cardEnterParity = false

let epilogueFighter: FighterName = 'Lira'
let epilogueReturn: 'dossier' | 'matchResult' = 'dossier'
let loadedEpilogue: FighterEpilogue | null = null
let epiloguesModulePromise: Promise<typeof import('./game/epilogues')> | null = null
function loadEpiloguesModule() {
  epiloguesModulePromise ??= import('./game/epilogues')
  return epiloguesModulePromise
}

function openEpilogue(fighter: FighterName, from: 'dossier' | 'matchResult') {
  epilogueFighter = fighter
  epilogueReturn = from
  void preloadStage(homeStageFor(fighter))
  void loadEpiloguesModule().then(({ getFighterEpilogue }) => {
    if (epilogueFighter !== fighter) return
    loadedEpilogue = getFighterEpilogue(fighter)
    showScreen('epilogue')
  }).catch(() => { epiloguesModulePromise = null })
}

function closeEpilogue() {
  showScreen(epilogueReturn)
}

function showScreen(next: Screen, focus = true, preserveHeld = false) {
  const changed = next !== screen
  if (changed && screen === 'settings' && round.practice) {
    // Resume the last ready rival if the player leaves before the swap finishes.
    practiceFighterRequest++
    practiceFighter.value = rival
    practiceFighterStatus.textContent = ''
  }
  if (next !== 'settings' && rebindingAction) {
    rebindingAction = null
    syncControlLabels()
  }
  if (next === 'select' || changed) overlay.scrollTop = 0
  if (changed) needsResize = true
  screen = next
  resetInput(preserveHeld)
  if (changed && next !== 'playing' && next !== 'countdown' && !preferences.reduced.checked) {
    cardEnterParity = !cardEnterParity
    roundCard.classList.remove('card-enter-a', 'card-enter-b')
    roundCard.classList.add(cardEnterParity ? 'card-enter-a' : 'card-enter-b')
  }
  const titleScreen = screen === 'title'
  if (titleScreen && !TITLE_SHOWCASE_STAGES.some(id => id === titleStage)) setTitleStage(TITLE_SHOWCASE_STAGES[0])
  const preparing = screen === 'home' || screen === 'online' || screen === 'dossier' || screen === 'guide' || screen === 'epilogue' || screen === 'select' || screen === 'faceoff'
  const settings = screen === 'settings'
  const inReplay = screen === 'replay'
  const inFight = screen === 'playing' || screen === 'countdown' || inReplay
  if (screen === 'home' || screen === 'online') prewarmPortraitSheets()
  if (screen === 'online' || screen === 'guide' || screen === 'dossier') void preloadStage(titleStage)
  if (screen === 'countdown' || screen === 'playing') preloadKomiksVfx()
  view.dataset.screen = screen
  view.dataset.practice = String(round.practice)
  wordmark.hidden = !titleScreen
  get('title-eyebrow').hidden = !titleScreen
  title.hidden = titleScreen
  title.parentElement!.setAttribute('aria-labelledby', titleScreen ? wordmark.id : title.id)
  get('small-wordmark').hidden = !preparing
  titleTopbar.hidden = !titleScreen
  titleFooter.hidden = !titleScreen
  get('scoreboard').hidden = !inFight
  replayBarEl.hidden = !inReplay
  settingsPanel.hidden = !settings
  onlinePanel.hidden = screen !== 'online'
  dossierPanel.hidden = screen !== 'dossier'
  guidePanel.hidden = screen !== 'guide'
  touchTrials.hidden = screen !== 'paused' || !round.practice || !preferences.touchControls.checked
  if (!touchTrials.hidden) {
    touchTrials.open = false
    renderTrialHud(touchTrials.querySelector('ol')!)
  }
  epiloguePanel.hidden = screen !== 'epilogue'
  if (settings) {
    practiceCategory.hidden = !round.practice
    cpuDifficultySelect.disabled = Boolean(arcade || survival)
    showSettingsCategory(round.practice ? practiceCategory : displayCategory)
    if (round.practice) showPracticeSettings()
    showMoves()
  }
  if (screen !== 'playing' && dummyRec.mode === 'recording') {
    dummyRec = stopDummyRecord(dummyRec)
    syncPracticeQuickbar()
  }
  setDrillVisible(screen === 'playing' && round.practice && trainingMode() === 'guided')
  if (!drillText.hidden) drillText.textContent = drillPromptFor(drill.phase)
  controlsHint.hidden = screen !== 'playing' || !preferences.controlsHint.checked || !drillText.hidden
  const keepKoState = screen === 'playing' || screen === 'paused' || screen === 'settings' || screen === 'guide' || inReplay
  if (!keepKoState) {
    koFinish = null
  }
  if (koFinish && (screen === 'playing' || inReplay)) {
    koBanner.textContent = koFinish.label
    koBanner.hidden = false
  } else if (screen !== 'playing' && !inReplay) {
    koBanner.hidden = true
  }
  menuButton.hidden = (!inFight || inReplay) && !preparing
  const menuLabel = inFight ? 'Menu'
    : screen === 'online' || screen === 'dossier' || screen === 'guide' || screen === 'epilogue' ? 'Back'
      : screen === 'select' ? (online ? 'Leave room' : 'Back')
        : screen === 'faceoff' ? 'Change fighter' : 'Settings'
  get('game-menu-label').textContent = menuLabel
  menuButton.setAttribute('aria-label', inFight ? 'Pause' : menuLabel)
  get('pause-key').hidden = !inFight
  overlay.hidden = screen === 'playing' || inReplay
  faceoffLines.hidden = screen !== 'faceoff'
  faceoffControls.hidden = screen !== 'faceoff'
  if (screen !== 'epilogue') title.removeAttribute('lang')
  if (screen === 'faceoff' || screen === 'practice') {
    detail.setAttribute('aria-live', 'polite')
    if (screen === 'faceoff') renderFaceoffControls()
  } else {
    detail.removeAttribute('aria-live')
    detail.removeAttribute('lang')
    delete view.dataset.stagePending
  }
  get('result-score').hidden = screen !== 'matchResult'
  resultQuoteEl.hidden = screen !== 'matchResult'
  get('result-stats').hidden = screen !== 'matchResult'
  audio.setActive(
    inFight,
    replayPlayback ? replayPlayback.replay.stage : round.practice ? practiceStage : match?.stage,
    (screen === 'playing' || inReplay) && !round.practice,
  )
  updateTensionAudio()
  difficultyPicker.hidden = screen !== 'home'
  fighterPreview.hidden = screen !== 'select'
  chooser.hidden = screen !== 'select'
  selectFooter.hidden = screen !== 'select'
  arena.tabIndex = screen === 'playing' || inReplay ? 0 : -1
  showRoundHud()
  renderArcadeLadder()
  renderOnlineBar()
  renderArenaPicker()
  updateGamepadStatus()

  const goHome: Action = [online ? 'Leave room' : 'Main menu', openMenu]
  if (screen === 'playing' || inReplay) {
    if (focus) arena.focus({ preventScroll: true })
    return
  }
  if (settings) {
    showMessage('Settings', '', [['Back', closeSettings]])
  } else if (titleScreen) {
    showMessage('Sikdo', '', [['Play Now', openMenu], ['How to Play', () => openGuide('title')], ['Settings', openSettings]])
    detail.hidden = false
    const hook = document.createElement('strong')
    hook.className = 'title-hook'
    const beat1 = document.createTextNode('READ THE STRIKE. ')
    const beat2 = document.createElement('span')
    beat2.className = 'title-hook-gold'
    beat2.textContent = 'PARRY THE MOMENT. '
    const beat3 = document.createElement('span')
    beat3.className = 'title-hook-echo'
    beat3.textContent = 'LEAVE AN ECHO.'
    hook.append(beat1, beat2, beat3)
    detail.replaceChildren(hook)
  } else if (screen === 'guide') {
    const moveKeys = currentMoveKeys()
    const touch = preferences.touchControls.checked
    const l = touch ? 'Guard' : formatKeyCode(keybinds.guard)
    const echoKey = touch ? 'Echo' : formatKeyCode(keybinds.echo)
    const dash = touch ? 'Stick + Dash · Double-flick' : `${formatKeyCode(keybinds.left)} / ${formatKeyCode(keybinds.right)} + Shift (Dash)`
    const cards: Array<[string, string, string]> = [
      ['1. Footwork & Target Combos', `${dash} · ${moveKeys.light} → ${moveKeys.heavy} / ${moveKeys.forward}`, touch ? 'Use the 360° stick to walk, crouch (↓), or jump. Tap Dash or double-flick to weave, and cancel Light into Target Combos.' : 'Weave around strikes with a quick dash, and cancel a Light hit straight into your fighter’s Target Combo.'],
      ['2. SALAG! (Perfect Parry)', `Tap ${l} right before impact`, 'Takes zero damage, freezes the opponent briefly, and instantly charges your Alingawngaw!'],
      ['3. Signature Skills', `${moveKeys.ability} (Ability) · ${moveKeys.special} (Special)`, 'Every fighter carries two signature techniques — throws, iron armor, counters, vaults, or guard breaks.'],
      ['4. Alingawngaw (Echo)', `Press ${echoKey} when ready`, 'Record a melee strike, then replay it from its original spot. Echo+ adds 2 stun frames on hit. Check Move list for your passive and Echo+ strike.'],
      ['5. Sukdulan', `${moveKeys.ability} + ${moveKeys.heavy} together · once per round`, `At ${SUKDULAN_HP} HP or less, press both while grounded. Guard or parry the first strike to stop it. Practice gives unlimited attempts.`],
    ]
    guidePanel.replaceChildren(...cards.map(([heading, keys, desc]) => {
      const card = document.createElement('article')
      card.className = 'guide-card'
      const titleEl = document.createElement('strong')
      titleEl.textContent = heading
      const keyEl = document.createElement('span')
      keyEl.className = 'guide-keys'
      keyEl.textContent = keys
      const descEl = document.createElement('p')
      descEl.textContent = desc
      card.append(titleEl, keyEl, descEl)
      return card
    }))
    const guideActions: Action[] = [['Back', closeGuide]]
    if (!online) guideActions.push(['Try in Practice', () => chooseFighter('practice')])
    showMessage('How to Play', online ? 'Your match is still live while you read.' : '5 core mechanics to master in Sikdo', guideActions)
  } else if (screen === 'online') {
    renderOnlineScreen()
  } else if (screen === 'dossier') {
    const dossier = buildCareerDossier(careerRecord, arcadeRecord, trialProgress)
    const summary = document.createElement('div')
    summary.className = 'dossier-summary'
    const rankChip = document.createElement('span')
    rankChip.className = 'komiks-stamp dossier-rank'
    rankChip.textContent = dossier.rankTitle
    const statsList = document.createElement('div')
    statsList.className = 'dossier-totals'
    const totalItems: Array<[string, string]> = [
      ['Wins', `${dossier.totalWins} (${dossier.totalKos} KO)`],
      ['Win Rate', dossier.winRate !== null ? `${dossier.winRate}% (${dossier.totalWins}/${dossier.totalMatches})` : '—'],
      ['Best Combo', dossier.bestCombo > 0 ? `${dossier.bestCombo} hits${dossier.bestComboFighter ? ' · ' + dossier.bestComboFighter : ''}` : '—'],
      ['Parries', String(dossier.totalParries)],
      ['Arcade Crowns', `${dossier.arcadeCrowns}/${dossier.totalFighters}`],
      ['Combo Trials', `${dossier.trialsCompleted}/${dossier.trialsTotal}`],
      ['Best Survival', dossier.bestSurvivalStreak > 0 ? `${dossier.bestSurvivalStreak}${dossier.bestSurvivalFighter ? ' · ' + dossier.bestSurvivalFighter : ''}` : '—'],
    ]
    for (const [label, value] of totalItems) {
      const box = document.createElement('div')
      box.className = 'dossier-total-item'
      const k = document.createElement('span')
      k.textContent = label
      const v = document.createElement('strong')
      v.textContent = value
      box.append(k, v)
      statsList.append(box)
    }
    summary.append(rankChip, statsList)

    const stampShelf = document.createElement('section')
    stampShelf.className = 'dossier-milestones'
    stampShelf.setAttribute('aria-label', 'Komiks milestones')
    const shelfHead = document.createElement('div')
    shelfHead.className = 'dossier-milestones-head'
    const shelfTitle = document.createElement('strong')
    shelfTitle.textContent = 'Komiks Stamps'
    const shelfCount = document.createElement('span')
    shelfCount.textContent = `${dossier.unlockedMilestones}/${dossier.milestones.length} earned`
    shelfHead.append(shelfTitle, shelfCount)
    const stampGrid = document.createElement('div')
    stampGrid.className = 'dossier-milestone-grid'
    for (const stamp of dossier.milestones) {
      const chip = document.createElement('article')
      chip.className = 'dossier-milestone'
      chip.dataset.unlocked = String(stamp.unlocked)
      const label = document.createElement('strong')
      label.textContent = (stamp.unlocked ? '★ ' : '○ ') + stamp.title
      const prog = document.createElement('span')
      prog.textContent = stamp.unlocked ? 'Earned' : stamp.progress
      const desc = document.createElement('small')
      desc.textContent = stamp.detail
      chip.append(label, prog, desc)
      stampGrid.append(chip)
    }
    stampShelf.append(shelfHead, stampGrid)

    const grid = document.createElement('div')
    grid.className = 'dossier-grid'
    for (const row of dossier.rows) {
      const card = document.createElement('article')
      card.className = 'dossier-fighter'
      card.dataset.fighter = row.name
      card.style.setProperty('--fighter-color', row.color)
      const portrait = document.createElement('span')
      portrait.className = 'dossier-portrait'
      portrait.setAttribute('aria-hidden', 'true')
      const body = document.createElement('div')
      body.className = 'dossier-fighter-body'
      const head = document.createElement('div')
      head.className = 'dossier-fighter-head'
      const nameEl = document.createElement('strong')
      nameEl.textContent = row.name
      const badges = document.createElement('span')
      badges.className = 'dossier-badges'
      if (row.arcadeCleared) {
        const crown = document.createElement('em')
        crown.className = 'dossier-badge-crown'
        crown.textContent = '★ Champion'
        badges.append(crown)
      }
      const trialEl = document.createElement('em')
      trialEl.className = row.mastered ? 'dossier-badge-master' : 'dossier-badge-trials'
      trialEl.textContent = row.mastered
        ? `✦ ${row.trialCount}/${TRIALS_PER_FIGHTER} Master`
        : `${row.trialCount}/${TRIALS_PER_FIGHTER} Trials`
      badges.append(trialEl)
      head.append(nameEl, badges)

      const recordTag = row.winRate !== null
        ? `${row.wins}W–${row.matches - row.wins}L (${row.winRate}%)`
        : '0 matches'
      const comboTag = row.bestCombo > 0 ? ` · ${row.bestCombo} max combo` : ''
      const survivalTag = row.bestSurvival > 0 ? ` · ${row.bestSurvival} survival` : ''
      const meta = document.createElement('p')
      meta.className = 'dossier-fighter-meta'
      meta.textContent = `${recordTag} · ${row.kos} KO · ${row.parries} ${row.parries === 1 ? 'parry' : 'parries'}${comboTag}${survivalTag}`
      body.append(head, meta)
      if (row.arcadeCleared) {
        const epBtn = document.createElement('button')
        epBtn.type = 'button'
        epBtn.className = 'dossier-epilogue-btn'
        epBtn.textContent = 'Read Epilogue'
        epBtn.addEventListener('click', () => openEpilogue(row.name, 'dossier'))
        body.append(epBtn)
      }
      card.append(portrait, body)
      grid.append(card)
    }
    dossierPanel.replaceChildren(summary, stampShelf, grid)
    const favNote = dossier.favoriteFighter ? `Most played: ${dossier.favoriteFighter} · ` : ''
    showMessage('Fighter Records', `${favNote}${dossier.arcadeClears} total Arcade ${dossier.arcadeClears === 1 ? 'clear' : 'clears'}`, [
      ['Back to Menu', openMenu],
    ])
  } else if (screen === 'epilogue') {
    const ep = loadedEpilogue
    if (!ep) return
    const metaBar = document.createElement('div')
    metaBar.className = 'epilogue-meta'
    const stamp = document.createElement('span')
    stamp.className = 'komiks-stamp'
    stamp.textContent = `ISSUE #${ep.issueNumber} · ${ep.fighter.toUpperCase()} EPILOGUE`
    const stageTag = document.createElement('span')
    stageTag.className = 'epilogue-stage-tag'
    stageTag.textContent = stageNames[ep.homeStage]
    metaBar.append(stamp, stageTag)

    const strip = document.createElement('div')
    strip.className = 'epilogue-strip'
    for (const panel of ep.panels) {
      const card = document.createElement('article')
      card.className = 'epilogue-card'
      const h3 = document.createElement('h3')
      h3.textContent = panel.heading
      const p = document.createElement('p')
      p.textContent = panel.caption
      card.append(h3, p)
      if (panel.quote) {
        const q = document.createElement('blockquote')
        q.className = 'epilogue-quote'
        q.lang = 'fil'
        q.textContent = panel.quote
        card.append(q)
      }
      strip.append(card)
    }
    epiloguePanel.replaceChildren(metaBar, strip)
    title.lang = 'fil'
    showMessage(ep.title, `${ep.subtitle} — ${fighters[ep.fighter].role}`, [
      [epilogueReturn === 'matchResult' ? 'Back to Results' : 'Back to Records', closeEpilogue],
      ['Main Menu', openMenu],
    ])
  } else if (screen === 'home') {
    const dossier = buildCareerDossier(careerRecord, arcadeRecord, trialProgress)
    const arcadeBouts = Math.min(ARCADE_CIRCUIT_LENGTH, stageIds.length)
    const arcadeHint = arcadeRecord.clears > 0 || arcadeRecord.bestStreak > 0
      ? `${arcadeBouts}-bout circuit · Best streak ${arcadeRecord.bestStreak} · ${arcadeRecord.clears} ${arcadeRecord.clears === 1 ? 'clear' : 'clears'}`
      : `Battle an ${arcadeBouts}-bout archipelago circuit`
    const survivalHint = careerRecord.bestSurvivalStreak > 0
      ? `Endless bouts · HP carries over · Best ${careerRecord.bestSurvivalStreak}${careerRecord.bestSurvivalFighter ? ' (' + careerRecord.bestSurvivalFighter + ')' : ''}`
      : 'Endless gauntlet · carry HP forward with +28 HP per win'
    const dossierHint = `${dossier.rankTitle} · ${dossier.totalWins} ${dossier.totalWins === 1 ? 'win' : 'wins'} · ${dossier.trialsCompleted}/${dossier.trialsTotal} trials`
    const homeModes: Array<[HomeModeKey, Action]> = [
      ['arcade', ['Arcade Ladder', () => chooseFighter('arcade'), arcadeHint]],
      ['survival', ['Survival', () => chooseFighter('survival'), survivalHint]],
      ['match', ['Quick Match', () => chooseFighter('match'), `Fight ${difficultyLabels[cpuDifficulty]} CPU · pick rival and arena`]],
      ['versus', ['Local 2P Versus', () => {
        if (primaryTouchDevice() || preferences.touchControls.checked) localSetup.showModal()
        else chooseFighter('versus')
      }, 'Shared keyboard or 2 controllers']],
      ['online', ['Online Duel', () => openOnlineLobby(), 'Private room code · direct P2P rollback']],
      ['practice', ['Practice', () => chooseFighter('practice'), 'Train moves, combos, and Alingawngaw']],
      ['dossier', ['Fighter Records', () => showScreen('dossier'), dossierHint]],
      ['title', ['Title Screen', openTitle]],
    ]
    showMessage('Choose a Mode', '', homeModes.map(([, action]) => action))
    const modeButtons = [...actions.querySelectorAll<HTMLButtonElement>('button')]
    homeModes.forEach(([modeKey], index) => {
      const btn = modeButtons[index]
      if (!btn) return
      btn.dataset.homeMode = modeKey
      const previewMode = () => {
        if (activeHomeMode !== modeKey) setHomePreviewMode(modeKey)
      }
      btn.addEventListener('pointermove', event => {
        if (event.pointerType !== 'touch') previewMode()
      })
      btn.addEventListener('focus', () => {
        if (btn.matches(':focus-visible')) previewMode()
      })
    })
    setHomePreviewMode('arcade')
  } else if (screen === 'select') {
    delete view.dataset.onlineLocked
    lobbyActionMode = null
    for (const choice of chooser.querySelectorAll<HTMLButtonElement>('button')) {
      const name = choice.dataset.fighter as FighterName
      const lockedByP1 = !online && choosingOpponent && name === selected
      choice.hidden = false
      choice.disabled = lockedByP1
      if (lockedByP1) choice.dataset.taken = 'true'
      else delete choice.dataset.taken
      delete choice.dataset.locked
      const tag = choice.querySelector<HTMLElement>('.fighter-tile-tag')
      if (tag) {
        tag.hidden = !lockedByP1
        if (lockedByP1) tag.textContent = 'P1'
      }
      const clearMark = choice.querySelector<HTMLElement>('.fighter-tile-clear')
      if (clearMark) {
        clearMark.hidden = selection !== 'arcade' || !arcadeRecord.clearedFighters.includes(name)
      }
    }
    randomFighterBtn.disabled = Boolean(online && online.localLocked)
    touchConfirmBtn.disabled = randomFighterBtn.disabled
    syncSelectStage(false)
    previewFighter(preview)
    if (online) {
      refreshOnlineSelectTiles()
    } else {
      const selectDetail = selection === 'arcade'
        ? `${Math.min(ARCADE_CIRCUIT_LENGTH, stageIds.length)}-bout circuit · Starts at your home arena`
        : selection === 'survival'
          ? 'Endless gauntlet · remaining HP carries over (+28 HP per win)'
          : selection === 'versus'
          ? (choosingOpponent
            ? `P1 locked ${selected} · P2 uses Arrows + , . / ' ; or Controller 2`
            : 'Player 1 picks first · Player 2 picks next')
          : ''
      const heading = selection === 'versus'
        ? (choosingOpponent ? 'Player 2 — Choose Fighter' : 'Player 1 — Choose Fighter')
        : (choosingOpponent ? 'Choose Opponent' : 'Choose Your Fighter')
      showMessage(heading, selectDetail)
    }
  } else if (screen === 'faceoff') {
    const [playerBanter, opponentBanter] = getFaceoffBanter(round.player.name, round.opponent.name)
    faceoffLines.replaceChildren(...([[round.player.name, playerBanter], [round.opponent.name, opponentBanter]] as const).map(([name, text]) => {
      const line = document.createElement('p')
      const label = document.createElement('strong')
      const quote = document.createElement('span')
      label.textContent = name
      quote.lang = 'fil'
      quote.textContent = '“' + text + '”'
      line.dataset.fighter = name
      line.append(label, quote)
      return line
    }))
    showFightIntro(stagePick!.stage,
      selected + ' vs ' + round.opponent.name,
      survival ? `Survival Bout ${survival.bout} · ${survival.carryHealth} HP · ${difficultyLabels[survival.difficulty]} CPU` : '',
      arcade
        ? [['Begin Bout', startMatch], ['Change Fighter', () => chooseFighter('arcade')]]
        : survival
          ? [['Begin Bout', startMatch], ['Change Fighter', () => chooseFighter('survival')]]
          : [['Begin Duel', startMatch], ['Change Rival', chooseOpponent]],
    )
  } else if (screen === 'practice') {
    const mode = trainingMode()
    const move = mode === 'repeat' ? (practiceMove.value as MoveId) : 'heavy'
    const descriptions: Record<PracticeMode, string> = {
      guided: round.opponent.name + ' repeats ' + fighters[round.opponent.name].moves.heavy.name + '.',
      stand: 'Practice spacing and combos against an idle opponent.',
      crouch: 'Dummy holds crouch — practice overheads and low-crushing vaults.',
      jump: 'Dummy jumps rhythmically — practice anti-airs and air-to-airs.',
      guard: 'Dummy guards every strike and blocks lows — test guard breaks and throws.',
      guardAfterHit: 'Dummy takes the first hit, then blocks — verifies true combos with zero gaps.',
      reversal: 'Dummy blocks pressure and jabs on frame 1 — practice frame traps.',
      repeat: round.opponent.name + ' repeats ' + fighters[round.opponent.name].moves[move].name + '.',
    }
    showFightIntro(practiceStage, mode === 'guided' ? 'Practice · Alingawngaw' : 'Free Practice', descriptions[mode], [
      [mode === 'guided' ? 'Start Drill' : 'Start Practice', () => showScreen('playing')],
      ['How to Play', () => openGuide('practice')],
      ['Practice Setup', openSettings],
      ['Change Fighter', () => chooseFighter('practice')],
    ])
  } else if (screen === 'countdown') {
    const isFinalArcadeBout = Boolean(arcade && currentArcadeBout(arcade).final)
    const callout = formatRoundCallout(match!.roundNumber, isDecisiveRound(match, isFinalArcadeBout))
    showMessage(String(Math.ceil(countdown / TICKS_PER_SECOND)), `${callout.title} · ${callout.subtitle}`)
  } else if (screen === 'paused') {
    const pauseStage = round.practice ? practiceStage : match?.stage ?? DEFAULT_STAGE
    const pauseTwist = round.twistStage ? stageTwists[round.twistStage] : STANDARD_TWIST
    const pauseDetail = online
      ? 'Match remains live while connected.'
      : pauseTwist !== STANDARD_TWIST
        ? `${stageNames[pauseStage]} · ${pauseTwist.title} — ${pauseTwist.summary}`
        : `${stageNames[pauseStage]} · Standard rules`
    showMessage(online ? 'Online Menu' : 'Paused', pauseDetail, [
      ['Resume', () => showScreen(pausedFrom)], ['Move List', openMoveList], ['How to Play', () => openGuide('paused')], ['Settings', openSettings], goHome,
    ])
  } else {
    const result = round.result!
    const winnerFighter = result.winner === round.player.name
      ? round.player
      : result.winner === round.opponent.name ? round.opponent : null
    const winnerParries = winnerFighter && match
      ? (winnerFighter === round.player ? match.roundParries.player : match.roundParries.opponent)
      : 0
    const accolade = winnerFighter ? roundAccoladeFor(winnerFighter.health, MAX_HEALTH, winnerParries) : null
    const baseReason = result.reason === 'knockout' ? 'Knockout' : 'Time Over'
    const reason = accolade ? `${baseReason} · ${accolade}` : baseReason
    if (screen === 'matchResult') {
      const { wins, winner } = match!
      const score = document.createElement('strong')
      const player = round.player.name
      const opponent = round.opponent.name
      score.textContent = (wins[player] ?? 0) + '–' + (wins[opponent] ?? 0)
      get('result-score').replaceChildren(player, score, opponent)
      resultQuoteEl.textContent = winner ? `“${getVictoryQuote(winner)}” — ${winner}` : ''
      resultQuoteEl.hidden = !winner
      const { player: ps, opponent: os } = match!.stats
      const statRows: Array<[string, number, number]> = [
        ['Max combo', ps.maxCombo, os.maxCombo],
        ['Perfect parries', ps.parries, os.parries],
        ['Alingawngaw', ps.echoes, os.echoes],
        ['Counters', ps.counters, os.counters],
      ]
      if (ps.clashes > 0) statRows.push(['Pingkian clashes', ps.clashes, os.clashes])
      if (ps.throwTechs > 0 || os.throwTechs > 0) statRows.push(['Kawala breaks', ps.throwTechs, os.throwTechs])
      get('result-stats').replaceChildren(...statRows.map(([label, leftVal, rightVal]) => {
        const row = document.createElement('div')
        row.className = 'result-stat-row'
        const leftCell = document.createElement('dd')
        leftCell.textContent = String(leftVal)
        if (leftVal > rightVal) leftCell.dataset.lead = 'true'
        const term = document.createElement('dt')
        term.textContent = label
        const rightCell = document.createElement('dd')
        rightCell.textContent = String(rightVal)
        if (rightVal > leftVal) rightCell.dataset.lead = 'true'
        row.append(leftCell, term, rightCell)
        return row
      }))
      const replayAction: Action[] = !online && lastReplay && lastReplay.frames.length > 0
        ? [['Watch Replay', () => startReplay('matchResult')]]
        : []
      if (online) {
        const rematchLabel = online.localRematch
          ? 'Waiting for opponent…'
          : online.remoteRematch ? 'Accept Rematch' : 'Rematch'
        const statusNote = online.localRematch
          ? 'Rematch requested · waiting for opponent'
          : online.remoteRematch
            ? 'Opponent wants a rematch!'
            : 'Match result · ' + reason
        showMessage(`${winner} Wins!`, statusNote, [
          [rematchLabel, requestOnlineRematch],
          ['Change Fighter', () => {
            const session = online
            if (session) {
              session.room.send({ t: 'toSelect' })
              window.setTimeout(() => { if (online === session && screen === 'select') session.room.send({ t: 'toSelect' }) }, 180)
            }
            enterOnlineSelect()
          }],
          goHome,
        ])
        if (online.localRematch) {
          const btn = actions.querySelector('button')
          if (btn) btn.disabled = true
        }
      } else if (survival) {
        const wonBout = winner === player
        const fighterBest = getFighterCareer(careerRecord, player).bestSurvival
        if (wonBout) {
          const healNote = survival.lastHealed > 0 ? `+${survival.lastHealed} HP restored` : 'Full HP'
          showMessage(
            `${player} Survives Bout ${survival.wins}!`,
            `${survival.carryHealth} HP ready (${healNote}) · Next: ${survival.rival} (${difficultyLabels[survival.difficulty]} CPU) · Best ${fighterBest}`,
            [['Next Challenger', openSurvivalBout], ...replayAction, goHome],
          )
        } else {
          const winsCount = survival.wins
          showMessage(
            winner ? `${winner} Ends the Streak` : round.result?.reason === 'knockout' ? 'Double K.O.' : 'Time Over',
            `${winsCount} ${winsCount === 1 ? 'win' : 'wins'} in a row · Best ${fighterBest}`,
            [['New Survival Run', () => setFighter(player)], ...replayAction, ['Change Fighter', () => chooseFighter('survival')], goHome],
          )
        }
      } else if (arcade) {
        if (arcade.status === 'cleared') {
          const runNote = arcade.continues === 0
            ? 'Undefeated'
            : `${arcade.continues} ${arcade.continues === 1 ? 'retry' : 'retries'}`
          showMessage(
            'Arcade Cleared!',
            `${player} conquered the ${arcade.bouts.length}-bout Philippine circuit · ${runNote} · ${arcadeRecord.clears} ${arcadeRecord.clears === 1 ? 'clear' : 'clears'}`,
            [['Read Epilogue', () => openEpilogue(player, 'matchResult')], ['New Arcade Run', () => setFighter(player)], ...replayAction, ['Change Fighter', () => chooseFighter('arcade')], goHome],
          )
        } else if (winner === player) {
          showMessage(
            `${player} Advances!`,
            `Bout ${arcade.index} of ${arcade.bouts.length} cleared · Streak ${arcade.streak}`,
            [['Next Bout', openArcadeBout], ...replayAction, goHome],
          )
        } else {
          const bout = currentArcadeBout(arcade)
          showMessage(
            `${winner} Stops the Run`,
            `Bout ${arcade.index + 1} of ${arcade.bouts.length} · ${stageNames[bout.stage]}`,
            [['Retry Bout', retryCurrentArcadeBout], ...replayAction, ['New Arcade Run', () => setFighter(player)], goHome],
          )
        }
      } else {
        showMessage(`${winner} Wins!`, (localVersus ? 'Local 2P · ' : 'Match result · ') + reason, [
          ['Rematch', startMatch], ...replayAction, ['Change Fighter', () => chooseFighter(localVersus ? 'versus' : 'match')], goHome,
        ])
      }
    } else {
      const nextAction = online ? requestOnlineNextRound : continueMatch
      const roundReplayAction: Action[] = !online && lastReplay && lastReplay.frames.length > 0
        ? [['Watch Replay', () => startReplay('roundResult')]]
        : []
      showMessage(result.winner ? `Round ${match!.roundNumber} — ${result.winner} Wins` : 'Round Drawn', reason, [
        [result.winner ? 'Next Round' : 'Replay Round', nextAction], ...roundReplayAction, goHome,
      ])
    }
  }

  if (screen !== 'countdown') {
    const pads = activeGamepads()
    const navPad = screen === 'select' && localVersus && choosingOpponent && pads[1] ? pads[1] : pads[0]
    syncGamepadMenu(navPad, gamepadMenuState)
  }

  if (!focus) return
  const first = screen === 'select'
    ? chooser.querySelector<HTMLButtonElement>(`[data-fighter="${preview}"]`)
    : screen === 'online'
      ? (visibleButtons(onlinePanel)[0] ?? actions.querySelector('button'))
      : actions.querySelector('button')
  const focusTarget = settings || first?.disabled ? title : first ?? title
  focusTarget.focus({ preventScroll: true })
}

function visibleButtons(container: ParentNode): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>('button')).filter(b => !b.disabled && !b.closest('[hidden]'))
}

function visibleControls(container: ParentNode): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('button, input, select')).filter(
    el => !(el as HTMLButtonElement | HTMLInputElement | HTMLSelectElement).disabled && !el.closest('[hidden]'),
  )
}

function liveGridColumns(element: Element): number {
  const cols = window.getComputedStyle(element).gridTemplateColumns
  if (!cols || cols === 'none') return 1
  return Math.max(1, cols.trim().split(/\s+/).length)
}

function handleMenuBack() {
  if (screen === 'settings') closeSettings()
  else if (screen === 'replay') exitReplay()
  else if (screen === 'epilogue') closeEpilogue()
  else if (screen === 'playing' || screen === 'countdown' || screen === 'paused') togglePause()
  else if (screen === 'guide') closeGuide()
  else if (screen === 'online' || screen === 'dossier') openMenu()
  else if (screen === 'select') backFromSelection()
  else if (screen === 'practice') chooseFighter('practice')
  else if (screen === 'faceoff') chooseFighter(arcade ? 'arcade' : survival ? 'survival' : localVersus ? 'versus' : 'match')
  else if (screen === 'roundResult' || screen === 'matchResult') {
    if (screen === 'matchResult' && !online && !arcade && !survival) {
      openMenu()
    } else {
      const exitBtn = visibleButtons(actions).at(-1)
      exitBtn?.focus()
    }
  } else if (screen === 'home') openTitle()
  else if (screen !== 'title') openMenu()
}

function handleMenuNav(event: MenuNavEvent) {
  const sheet = view.querySelector<HTMLDialogElement>('dialog[open]')
  if (sheet) {
    const buttons = visibleButtons(sheet)
    if (buttons.length === 0) {
      if (event === 'back') sheet.close()
      return
    }
    const index = buttons.findIndex(button => button === document.activeElement)
    if (event === 'back') sheet.close()
    else if (event === 'confirm') (buttons[index] ?? buttons[0])?.click()
    else {
      const next = buttons[stepActionIndex(index < 0 ? 0 : index, buttons.map(b => b.offsetTop), event)]
      if (next && next !== document.activeElement) audio.play('uiMove')
      next?.focus()
      next?.scrollIntoView?.({ block: 'nearest' })
    }
    return
  }
  if (event === 'back') {
    handleMenuBack()
    return
  }
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const activeBtn = active instanceof HTMLButtonElement ? active : null
  if (event === 'confirm') {
    if (screen === 'title') {
      if (activeBtn && actions.contains(activeBtn) && !activeBtn.disabled) activeBtn.click()
      else openMenu()
      return
    }
    if (screen === 'select') {
      if (activeBtn && overlay.contains(activeBtn) && !activeBtn.disabled) {
        activeBtn.click()
      } else {
        const tile = chooser.querySelector<HTMLButtonElement>(`button[data-fighter="${preview}"]`)
        if (tile && !tile.hidden && !tile.disabled) tile.click()
      }
      return
    }
    if (active && overlay.contains(active)) {
      if (active instanceof HTMLButtonElement && !active.disabled) {
        active.click()
        return
      }
      if (active instanceof HTMLInputElement && active.type === 'checkbox' && !active.disabled) {
        active.click()
        return
      }
      if (active instanceof HTMLSelectElement && !active.disabled && active.options.length > 0) {
        active.selectedIndex = (active.selectedIndex + 1) % active.options.length
        active.dispatchEvent(new Event('change', { bubbles: true }))
        return
      }
    }
    if (view.dataset.stagePending === 'true') return
    const primary = screen === 'online' ? (visibleButtons(onlinePanel)[0] ?? visibleButtons(actions)[0]) : visibleButtons(actions)[0]
    if (primary) primary.click()
    return
  }

  const dir: MenuDirection = event
  if (screen === 'select') {
    if (online?.localLocked) {
      const actionBtns = visibleButtons(actions)
      if (actionBtns.length) {
        const idx = activeBtn ? actionBtns.indexOf(activeBtn) : -1
        const next = idx < 0 ? 0 : (idx + (dir === 'right' || dir === 'down' ? 1 : -1) + actionBtns.length) % actionBtns.length
        actionBtns[next]?.focus()
      }
      return
    }
    const previewBtns = visibleButtons(get('fighter-preview'))
    const tiles = Array.from(chooser.querySelectorAll<HTMLButtonElement>('button:not([hidden])'))
    const available = tiles.filter(button => !button.disabled)
    const previewTile = available.find(button => button.dataset.fighter === preview)
    const belowBtns: HTMLButtonElement[] = [
      ...(!arenaPicker.hidden && !arenaOpen.offsetWidth ? visibleButtons(arenaPicker) : []),
      ...visibleButtons(get('select-footer')).filter(b => (b !== arenaOpen && b !== touchConfirmBtn) || b.offsetWidth > 0),
      ...visibleButtons(actions),
    ]
    const previewIndex = activeBtn ? previewBtns.indexOf(activeBtn) : -1
    if (previewIndex >= 0) {
      if (dir === 'down') {
        ;(previewTile ?? available[0])?.focus()
      } else if (dir === 'up') {
        ;(belowBtns.at(-1) ?? previewTile ?? available[0])?.focus()
      } else {
        const next = previewBtns[stepActionIndex(previewIndex, previewBtns.map(b => b.offsetTop), dir)]
        next?.focus()
      }
      return
    }
    const belowIndex = activeBtn ? belowBtns.indexOf(activeBtn) : -1
    if (belowIndex >= 0) {
      const tops = belowBtns.map(b => b.offsetTop)
      const rows = [...new Set(tops)]
      const curRow = rows.indexOf(tops[belowIndex])
      if (dir === 'up' && curRow === 0) {
        ;(previewTile ?? available.at(-1))?.focus()
      } else if (dir === 'down' && curRow === rows.length - 1) {
        ;(previewBtns[0] ?? available[0])?.focus()
      } else {
        const next = belowBtns[stepActionIndex(belowIndex, tops, dir)]
        next?.focus()
        next?.scrollIntoView?.({ block: 'nearest' })
      }
      return
    }
    if (available.length === 0) return
    const currentTile = activeBtn && available.includes(activeBtn) ? activeBtn : previewTile ?? available[0]
    const currentIndex = tiles.indexOf(currentTile)
    const columns = liveGridColumns(chooser)
    const hasTileBelow = currentIndex + columns < tiles.length &&
      tiles.slice(currentIndex + columns).some((t, offset) => offset % columns === 0 && !t.disabled)
    const hasTileAbove = currentIndex >= columns &&
      tiles.slice(0, currentIndex).some((t, idx) => (currentIndex - idx) % columns === 0 && !t.disabled)
    if (dir === 'down' && !hasTileBelow && belowBtns.length) {
      const selectedArena = belowBtns.find(button => arenaOptions.contains(button) && button.getAttribute('aria-pressed') === 'true')
      ;(selectedArena ?? belowBtns[0]).focus()
    } else if (dir === 'up' && !hasTileAbove && previewBtns.length) {
      previewBtns[0].focus()
    } else {
      const index = moveGridFocus(tiles.length, currentIndex, columns, dir, i => !tiles[i].disabled)
      tiles[index]?.focus()
    }
    return
  }

  if (screen === 'settings') {
    const navBtns = visibleButtons(settingsNav)
    if (navBtns.length === 0) return
    if (active instanceof HTMLSelectElement && (dir === 'left' || dir === 'right') && active.options.length > 0) {
      const delta = dir === 'right' ? 1 : -1
      active.selectedIndex = (active.selectedIndex + delta + active.options.length) % active.options.length
      active.dispatchEvent(new Event('change', { bubbles: true }))
      return
    }
    const activeSection = settingsPanel.querySelector<HTMLElement>('section.settings-group:not([hidden])')
    const bodyControls = [...(activeSection ? visibleControls(activeSection) : []), ...visibleButtons(actions)]
    const bodyIdx = active ? bodyControls.indexOf(active) : -1
    const activeTab = navBtns.find(b => b.getAttribute('aria-pressed') === 'true') ?? navBtns[0]
    if (bodyIdx >= 0) {
      if ((dir === 'up' && bodyIdx === 0) || (dir === 'down' && bodyIdx === bodyControls.length - 1)) {
        activeTab.focus({ preventScroll: true })
      } else {
        const next = bodyControls[stepActionIndex(bodyIdx, bodyControls.map(el => el.offsetTop), dir)]
        next?.focus()
        next?.scrollIntoView?.({ block: 'nearest' })
      }
      return
    }
    if (dir === 'down' && bodyControls.length) {
      bodyControls[0].focus()
      bodyControls[0].scrollIntoView?.({ block: 'nearest' })
      return
    }
    if (dir === 'up' && bodyControls.length) {
      const last = bodyControls[bodyControls.length - 1]
      last.focus()
      last.scrollIntoView?.({ block: 'nearest' })
      return
    }
    const curIdx = activeBtn ? navBtns.indexOf(activeBtn) : navBtns.indexOf(activeTab)
    const nextIdx = stepActionIndex(curIdx, navBtns.map(button => button.offsetTop), dir)
    const next = navBtns[nextIdx]
    if (next) {
      next.click()
      next.focus({ preventScroll: true })
    }
    return
  }

  if ((screen === 'guide' || screen === 'epilogue') && (dir === 'up' || dir === 'down')) {
    const panel = screen === 'guide' ? guidePanel : epiloguePanel
    if (panel.scrollHeight > panel.clientHeight + 4) {
      const delta = dir === 'down' ? 84 : -84
      const atEdge = (dir === 'up' && panel.scrollTop <= 0) ||
        (dir === 'down' && panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2)
      if (!atEdge) {
        panel.scrollTop += delta
        return
      }
    }
  }

  const btns = screen === 'home'
    ? [...visibleButtons(get('difficulty-picker')), ...visibleButtons(actions)]
    : screen === 'online'
      ? [...visibleButtons(onlinePanel), ...visibleButtons(actions)]
      : screen === 'dossier'
        ? [...visibleButtons(dossierPanel), ...visibleButtons(actions)]
        : visibleButtons(actions)
  if (btns.length === 0) return
  const curIdx = activeBtn ? btns.indexOf(activeBtn) : 0
  const nextIdx = stepActionIndex(curIdx, btns.map(button => button.offsetTop), dir)
  const next = btns[nextIdx]
  if (next && next !== document.activeElement) audio.play('uiMove')
  next?.focus()
  next?.scrollIntoView?.({ block: 'nearest' })
}

function togglePause(focus = true) {
  if (screen === 'playing' || screen === 'countdown') {
    pausedFrom = screen
    showScreen('paused', focus)
  } else if (screen === 'paused') {
    showScreen(pausedFrom, focus)
  }
}

let touchPreviewTarget: FighterName | null = null
for (const name of roster) {
  const choice = document.createElement('button')
  const art = document.createElement('span')
  const tag = document.createElement('span')
  const clearMark = document.createElement('span')
  const label = document.createElement('strong')
  choice.type = 'button'
  choice.dataset.fighter = name
  choice.style.setProperty('--fighter-color', fighters[name].color)
  choice.setAttribute('aria-label', `${name} — ${fighters[name].role}`)
  art.className = 'fighter-tile-art'
  art.setAttribute('aria-hidden', 'true')
  tag.className = 'fighter-tile-tag'
  tag.setAttribute('aria-hidden', 'true')
  tag.hidden = true
  clearMark.className = 'fighter-tile-clear'
  clearMark.setAttribute('aria-hidden', 'true')
  clearMark.title = 'Arcade cleared'
  clearMark.hidden = true
  label.className = 'fighter-tile-name'
  label.textContent = name
  choice.append(art, tag, clearMark, label)
  choice.addEventListener('pointerdown', event => {
    touchPreviewTarget = shouldPreviewOnFighterTap(event.pointerType, preview === name) ? name : null
  })
  choice.addEventListener('pointerenter', event => {
    // Touch browsers can send a synthetic mouse enter after rotation or reflow.
    if (!choice.disabled && event.pointerType !== 'touch' && window.matchMedia('(any-hover: hover)').matches) {
      previewFighter(name)
    }
  })
  choice.addEventListener('focus', () => previewFighter(name))
  choice.addEventListener('click', () => {
    if (touchPreviewTarget === name) {
      touchPreviewTarget = null
      previewFighter(name)
      return
    }
    touchPreviewTarget = null
    setFighter(name)
  })
  chooser.append(choice)
}

const arenaChoices: ArenaChoice[] = ['random', ...stageIds]
previewHomeButton.addEventListener('click', () => selectArena(homeStageFor(preview)))
for (const choice of arenaChoices) {
  const button = document.createElement('button')
  const span = document.createElement('span')
  button.type = 'button'
  button.dataset.stage = choice
  button.setAttribute('aria-pressed', 'false')
  button.append(span)
  if (choice === 'random') {
    span.textContent = 'Random'
    button.title = `Random arena · All ${stageIds.length} arenas`
    button.setAttribute('aria-label', button.title)
  } else {
    span.textContent = stageNames[choice]
    const thumbnail = new Image()
    thumbnail.alt = ''
    thumbnail.loading = 'lazy'
    thumbnail.decoding = 'async'
    thumbnail.fetchPriority = 'low'
    thumbnail.src = import.meta.env.BASE_URL + 'arena-thumbs/' + choice + '.webp'
    button.prepend(thumbnail)
    const owner = document.createElement('small')
    owner.textContent = `Home of ${stageOwners[choice]}`
    button.append(owner)
    button.title = `${stageNames[choice]} · ${owner.textContent}`
    button.setAttribute('aria-label', button.title)
  }
  button.addEventListener('click', () => {
    selectArena(choice)
    if (arenaSheet.open) arenaSheet.close()
  })
  arenaOptions.append(button)
}
for (const category of categories) {
  category.addEventListener('click', () => showSettingsCategory(category))
}
menuButton.addEventListener('click', () => {
  if (screen === 'playing' || screen === 'countdown') togglePause()
  else if (screen === 'guide') closeGuide()
  else if (screen === 'epilogue') closeEpilogue()
  else if (screen === 'online' || screen === 'dossier') openMenu()
  else if (screen === 'select') backFromSelection()
  else if (screen === 'faceoff') chooseFighter()
  else openSettings()
})
onlineCreateButton.addEventListener('click', createOnlineRoom)
onlineJoinForm.addEventListener('submit', (event) => {
  event.preventDefault()
  joinOnlineRoom(onlineCodeInput.value)
})
onlineCodeInput.addEventListener('input', () => {
  const normalized = normalizeRoomCode(onlineCodeInput.value)
  if (onlineCodeInput.value !== normalized) onlineCodeInput.value = normalized
})
async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text)
    onlineCopyNote.textContent = label
    onlineCopyNote.hidden = false
  } catch {
    onlineCopyNote.textContent = text
    onlineCopyNote.hidden = false
  }
}
onlineCopyLinkButton.addEventListener('click', () => {
  if (!online?.room.code) return
  void copyText(buildInviteUrl(online.room.code, window.location.href), 'Invite link copied')
})
onlineCopyCodeButton.addEventListener('click', () => {
  if (!online?.room.code) return
  void copyText(online.room.code, 'Room code copied')
})
get('reset').addEventListener('click', preparePractice)
for (const id of stageIds) {
  const option = new Option(stageNames[id], id)
  practiceStageControl.add(option)
}
practiceStageControl.value = practiceStage
practiceStageControl.addEventListener('change', async () => {
  const stage = practiceStageControl.value as StageId
  const request = ++practiceStageRequest
  practiceStageStatus.textContent = 'Loading ' + stageNames[stage] + '…'
  const ready = await preloadStage(stage)
  if (request !== practiceStageRequest) return
  if (ready) {
    practiceArenaChoice = stage
    practiceStage = stage
    round.twistStage = preferences.arenaTwists.checked ? stage : null
  } else {
    practiceStageControl.value = practiceStage
  }
  practiceStageStatus.textContent = ready ? '' : 'Could not load ' + stageNames[stage] + '. Select it again to retry.'
})
practiceMode.addEventListener('change', preparePractice)
practiceFighter.addEventListener('change', async () => {
  const next = practiceFighter.value as FighterName
  const request = ++practiceFighterRequest
  if (next === rival) {
    practiceFighterStatus.textContent = ''
    return
  }
  practiceFighterStatus.textContent = 'Loading ' + next + '…'
  const ready = await preloadFighter(next).catch(() => false)
  if (request !== practiceFighterRequest) return
  if (!ready) {
    practiceFighter.value = rival
    practiceFighterStatus.textContent = 'Could not load ' + next + '. Keeping ' + rival + '. Select ' + next + ' again to retry.'
    return
  }
  practiceFighterStatus.textContent = ''
  rival = next
  preparePractice()
})
touchTrials.addEventListener('toggle', () => {
  if (!touchTrials.open || !round.practice) return
  if (trainingMode() === 'guided') {
    practiceMode.value = 'stand'
    resetPracticeLive()
  }
  renderTrialHud(touchTrials.querySelector('ol')!)
})
practiceMove.addEventListener('change', preparePractice)
chargeButton.addEventListener('click', () => {
  if (round.practice && trainingMode() !== 'guided') {
    round.player.charge = true
    showPracticeSettings()
  }
})
pqDummyBtn.addEventListener('click', () => {
  if (!round.practice) return
  const idx = QUICK_DUMMY_CYCLE.indexOf(trainingMode())
  practiceMode.value = QUICK_DUMMY_CYCLE[(idx + 1) % QUICK_DUMMY_CYCLE.length]
  resetPracticeLive()
  arena.focus({ preventScroll: true })
})
pqRecordBtn.addEventListener('click', () => {
  toggleDummyRecord()
  arena.focus({ preventScroll: true })
})
pqPlayBtn.addEventListener('click', () => {
  toggleDummyPlay()
  arena.focus({ preventScroll: true })
})
replayPauseBtn.addEventListener('click', () => {
  toggleReplayPause()
  arena.focus({ preventScroll: true })
})
replayStepBtn.addEventListener('click', () => {
  stepReplayOneFrame()
  arena.focus({ preventScroll: true })
})
replaySpeedBtn.addEventListener('click', () => {
  toggleReplaySlowMo()
  arena.focus({ preventScroll: true })
})
replayHitboxesBtn.addEventListener('click', () => {
  toggleReplayHitboxes()
  arena.focus({ preventScroll: true })
})
replayRestartBtn.addEventListener('click', () => {
  restartReplay()
  arena.focus({ preventScroll: true })
})
replayExitBtn.addEventListener('click', exitReplay)
pqTrialsBtn.addEventListener('click', () => {
  if (!round.practice) return
  showTrialHud = !showTrialHud
  if (showTrialHud && trainingMode() === 'guided') {
    practiceMode.value = 'stand'
    resetPracticeLive()
  } else {
    syncPracticeQuickbar()
  }
  arena.focus({ preventScroll: true })
})
pqEchoBtn.addEventListener('click', () => {
  if (round.practice && trainingMode() !== 'guided') {
    round.player.charge = true
  }
  arena.focus({ preventScroll: true })
})
pqResetBtn.addEventListener('click', () => {
  resetPracticeLive()
  arena.focus({ preventScroll: true })
})

const fullscreenDisplay = window.matchMedia('(display-mode: fullscreen)')
const standaloneDisplay = window.matchMedia('(display-mode: standalone)')
const isIosTouch = /iP(hone|ad|od)/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
function isInstalledDisplay() {
  return fullscreenDisplay.matches
    || standaloneDisplay.matches
    || Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
}
function updateFullscreen() {
  needsResize = true
  const installed = isInstalledDisplay()
  const nativeSupported = Boolean(document.fullscreenEnabled)
  get('fullscreen-row').hidden = !nativeSupported || (installed && !document.fullscreenElement)
  fullscreenButton.textContent = document.fullscreenElement === view ? 'Exit fullscreen' : 'Fullscreen'
  if (!nativeSupported && isIosTouch && !installed) {
    fullscreenNote.textContent = 'For true fullscreen on iPhone, open Sikdo in Safari and tap Share → Add to Home Screen.'
    fullscreenNote.hidden = false
  }
  iosInstallTip.hidden = !(!nativeSupported && isIosTouch && !installed && !iosInstallDismissed)
}

const enterFullscreen = async () => {
  await view.requestFullscreen({ navigationUI: 'hide' })
  if (window.matchMedia('(pointer: coarse)').matches) {
    const orientation = window.screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> }
    orientation?.lock?.('landscape').catch(() => {})
  }
}
updateFullscreen()
document.addEventListener('fullscreenchange', updateFullscreen)
fullscreenDisplay.addEventListener('change', updateFullscreen)
standaloneDisplay.addEventListener('change', updateFullscreen)
const stopLaunchFullscreen = isInstalledDisplay()
  ? () => {}
  : launchFullscreen(enterFullscreen, fullscreenDisplay)
fullscreenButton.addEventListener('click', async () => {
  stopLaunchFullscreen()
  if (fullscreenButton.disabled) return
  const enter = document.fullscreenElement !== view
  fullscreenButton.disabled = true
  fullscreenNote.hidden = true
  try {
    if (enter) await enterFullscreen()
    else await document.exitFullscreen()
  } catch {
    fullscreenNote.textContent = enter
      ? 'Native fullscreen is unavailable here. Open Sikdo in a browser that allows it.'
      : 'Press Escape to exit fullscreen.'
    fullscreenNote.hidden = false
  } finally {
    updateFullscreen()
    fullscreenButton.disabled = false
    if (screen === 'playing') arena.focus({ preventScroll: true })
    else fullscreenButton.focus({ preventScroll: true })
  }
})

window.addEventListener('keydown', (event) => {
  if (localSetup.open && !event.repeat && event.code.startsWith('Arrow')) {
    event.preventDefault()
    startLocalVersus()
    return
  }
  if (view.querySelector('dialog[open]')) {
    if (!event.altKey && !event.ctrlKey && !event.metaKey) {
      const dialogDir: Partial<Record<string, MenuDirection>> = {
        ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
      }
      const navDir = dialogDir[event.code]
      if (navDir) {
        event.preventDefault()
        handleMenuNav(navDir)
      }
    }
    return
  }
  if (rebindingAction) {
    event.preventDefault()
    event.stopPropagation()
    if (event.code === 'Escape') {
      rebindingAction = null
      get('keybind-status').textContent = 'Rebinding cancelled.'
      syncControlLabels()
      return
    }
    if (!isBindableKeyCode(event.code)) {
      const reason = p2GameKeys.has(event.code) ? 'reserved for Player 2' : 'reserved'
      get('keybind-status').textContent = `${formatKeyCode(event.code)} is ${reason} — choose another key.`
      return
    }
    const action = rebindingAction
    keybinds = rebindAction(keybinds, action, event.code)
    gameKeys = gameplayKeySet(keybinds)
    saveKeybinds(keybinds)
    rebindingAction = null
    get('keybind-status').textContent = `${BIND_LABELS[action]} bound to ${formatKeyCode(event.code)}.`
    syncControlLabels()
    return
  }
  if (screen === 'title' && event.code === 'Enter' && event.target === document.body && !event.repeat) {
    event.preventDefault()
    openMenu()
    return
  }
  if (screen === 'replay' && !event.altKey && !event.ctrlKey && !event.metaKey) {
    if (event.code === 'Period' || event.code === 'ArrowRight') {
      event.preventDefault()
      stepReplayOneFrame()
      return
    }
    if (!event.repeat) {
      if (event.code === 'KeyP') {
        event.preventDefault()
        toggleReplayPause()
        return
      }
      if (event.code === 'KeyH') {
        event.preventDefault()
        toggleReplayHitboxes()
        return
      }
      if (event.code === 'Space') {
        const target = event.target as HTMLElement | null
        if (target?.matches?.('button, input, select, summary, a')) return
        event.preventDefault()
        toggleReplaySlowMo()
        return
      }
      if (event.code === 'KeyR') {
        event.preventDefault()
        restartReplay()
        return
      }
    }
  }
  if (event.code === keybinds.pause || event.code === 'Escape') {
    if ((event.target as HTMLElement).matches('select, input') || event.repeat) return
    if (event.code === 'Escape' && document.fullscreenElement === view) return
    if (event.code === keybinds.pause && screen !== 'playing' && screen !== 'countdown' && screen !== 'paused') return
    event.preventDefault()
    handleMenuBack()
    return
  }
  if (screen === 'playing' && round.practice && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey) {
    if (event.code === 'F1') {
      event.preventDefault()
      toggleDummyRecord()
      return
    }
    if (event.code === 'F2') {
      event.preventDefault()
      toggleDummyPlay()
      return
    }
  }
  if (screen === 'playing' && round.practice && event.code === 'KeyR' && !gameKeys.has('KeyR') && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey) {
    event.preventDefault()
    resetPracticeLive()
    return
  }
  if (screen !== 'playing' && screen !== 'countdown') {
    const target = event.target as HTMLElement
    if (!target.matches('input, select, textarea') && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const dirMap: Partial<Record<string, MenuDirection>> = {
        ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
        [keybinds.left]: 'left', [keybinds.right]: 'right', [keybinds.jump]: 'up', [keybinds.crouch]: 'down',
      }
      const navDir = dirMap[event.code]
      if (navDir && (screen === 'select' || screen === 'home' || screen === 'paused' || screen === 'practice' || screen === 'roundResult' || screen === 'matchResult' || screen === 'faceoff' || screen === 'title' || screen === 'settings' || screen === 'online' || screen === 'dossier' || screen === 'guide' || screen === 'epilogue')) {
        event.preventDefault()
        handleMenuNav(navDir)
        return
      }
    }
    return
  }
  const activeKey = gameKeys.has(event.code) || (localVersus && p2GameKeys.has(event.code))
  if ((screen !== 'playing' && screen !== 'countdown') || event.altKey || event.ctrlKey || event.metaKey || !activeKey) return
  const target = event.target as HTMLElement
  if (target.matches('select') || (event.code === 'Space' && target.matches('button, input, summary'))) return
  event.preventDefault()
  if (screen === 'playing' && !event.repeat && !held.has(event.code)) {
    pressed.add(event.code)
    const moving = event.code === keybinds.left ? -1 : event.code === keybinds.right ? 1 : 0
    const p1DashHeld = held.has('ShiftLeft') || (!localVersus && held.has('ShiftRight'))
    if (p1DashHeld && moving) dashRequest = moving
    if (event.code === 'ShiftLeft' || (!localVersus && event.code === 'ShiftRight')) {
      if (held.has(keybinds.left) !== held.has(keybinds.right)) dashRequest = held.has(keybinds.left) ? -1 : 1
    }
    if (localVersus) {
      const p2Moving = event.code === 'ArrowLeft' ? -1 : event.code === 'ArrowRight' ? 1 : 0
      const p2DashHeld = held.has('ShiftRight') || held.has('BracketRight')
      if (p2DashHeld && p2Moving) p2DashRequest = p2Moving
      if (event.code === 'ShiftRight' || event.code === 'BracketRight') {
        if (held.has('ArrowLeft') !== held.has('ArrowRight')) p2DashRequest = held.has('ArrowLeft') ? -1 : 1
      }
    }
  }
  held.add(event.code)
})
window.addEventListener('keyup', (event) => held.delete(event.code))
window.matchMedia('(orientation: portrait)').addEventListener('change', () => {
  needsResize = true
  releaseAllTouches()
})
window.addEventListener('blur', () => {
  releaseAllTouches()
  if (online) {
    held.clear()
    pressed.clear()
    dashRequest = 0
    return
  }
  if (screen === 'playing' || screen === 'countdown') togglePause(false)
})
document.addEventListener('visibilitychange', () => {
  lastWeatherFrame = null
  if (document.hidden) {
    releaseAllTouches()
  } else {
    audio.resumeIfCreated()
  }
  if (online) {
    if (document.hidden) {
      held.clear()
      pressed.clear()
      dashRequest = 0
    }
    return
  }
  if (document.hidden && (screen === 'playing' || screen === 'countdown')) togglePause(false)
})
// Leaving this document ends the duel. Switching tabs only releases inputs.
// If the browser restores this page from its back cache, show a fresh lobby.
window.addEventListener('pagehide', () => {
  if (online) openOnlineLobby()
})
window.addEventListener('pageshow', () => {
  if (!document.hidden) audio.resumeIfCreated()
})

function pulseHaptic(pattern: number | number[]) {
  if (replayPlayback || !preferences.touchControls.checked || preferences.reduced.checked) return
  if (typeof navigator.vibrate !== 'function') return
  try {
    navigator.vibrate(pattern)
  } catch {
    // Ignore platforms that disallow vibration outside active gestures.
  }
}

function step() {
  // Online menus must follow the same countdown as the opponent.
  if (screen === 'countdown' || (online?.rollback && countdown > 0)) {
    if (--countdown === 0) {
      audio.play('fight')
      if (screen !== 'countdown') {
        pausedFrom = 'playing'
        return
      }
      showScreen('playing', true, true)
      if (!preferences.reduced.checked) {
        fightBannerUntil = performance.now() + 650
        koBanner.textContent = 'LABAN!'
        koBanner.hidden = false
      }
    } else if (countdown % TICKS_PER_SECOND === 0) {
      if (screen === 'countdown') title.textContent = String(Math.ceil(countdown / TICKS_PER_SECOND))
      audio.play('count')
    }
    return
  }
  const activeOnline = online?.rollback && online.room.state === 'connected' ? online : null
  // Pace before consuming input edges. A skipped network tick must not swallow a chord.
  if (activeOnline?.rollback && activeOnline.rollback.frameAdvantage() > 2 && ++activeOnline.driftTick % 8 === 0) return
  const localInteractive = screen === 'playing'
  const frozen = round.hitstop > 0
  const pads = activeGamepads()
  const pad1 = localInteractive ? sampleGamepad(pads[0], gamepadEdges[0], frozen && !activeOnline) : { input: idleInput, pausePressed: false }
  if (pad1.pausePressed && localInteractive) {
    togglePause()
    return
  }
  const move = localInteractive ? (held.has(keybinds.left) === held.has(keybinds.right) ? 0 : held.has(keybinds.left) ? -1 : 1) : 0
  const kbInput: Input = localInteractive
    ? {
        move,
        dash: dashRequest,
        jump: pressed.has(keybinds.jump),
        crouch: held.has(keybinds.crouch),
        guard: held.has(keybinds.guard) || pressed.has(keybinds.guard),
        guardPressed: pressed.has(keybinds.guard),
        ...sukdulanChord(pressed.has(keybinds.ability), pressed.has(keybinds.heavy), held.has(keybinds.ability), held.has(keybinds.heavy)),
        attack: pressed.has(keybinds.ability) ? 'ability' : pressed.has(keybinds.light) ? 'light' : pressed.has(keybinds.heavy) ? 'heavy' : null,
        echo: pressed.has(keybinds.echo),
      }
    : idleInput
  const localFacing = (online?.room.slot === 1 ? round.opponent : round.player).facing
  const touchInput = localInteractive ? consumeTouchInput(touchPad, frozen && !activeOnline, localFacing) : idleInput
  const input = localInteractive ? mergeInputs(mergeInputs(kbInput, pad1.input), touchInput) : idleInput
  const p2KbInput = localInteractive && localVersus ? readP2KeyboardInput(held, pressed, p2DashRequest) : idleInput
  if (frozen && !activeOnline) {
    // Attack edges go into the combat buffer. Other actions can wait for the next live tick.
    pressed.delete(keybinds.ability)
    pressed.delete(keybinds.light)
    pressed.delete(keybinds.heavy)
    if (localVersus) {
      for (const code of [...P2_KEYBINDS.ability, ...P2_KEYBINDS.light, ...P2_KEYBINDS.heavy]) pressed.delete(code)
    }
  } else {
    pressed.clear()
    dashRequest = 0
    p2DashRequest = 0
  }

  const sample = ({ x, lift, stride, velocity }: Fighter) => ({ x, lift, stride, velocity })
  previousMotion = frozen ? null : [sample(round.player), sample(round.opponent)]
  const before = [round.player, round.opponent].map((fighter) => ({
    ...sampleExchange(fighter), stride: fighter.stride, footwork: fighter.footwork, landing: fighter.landing, dashAge: fighter.dash?.age,
    lift: fighter.lift, airStep: fighter.airStep, heat: fighter.heat ?? 0, passiveTicks: fighter.passiveTicks ?? 0,
    attackTiming: fighter.attack?.timing,
    sound: skillSoundState(fighter),
    attackAge: fighter.attack?.age, attack: fighter.attack, ready: echoReady(fighter),
  }))

  let training: PracticeMode = 'guided'
  let confirmed: Exchange[] | undefined
  let replayDone = false
  if (screen === 'replay' && replayPlayback) {
    const stepped = stepReplayPlayback(replayPlayback)
    replayDone = stepped.done
    replayFrameEl.textContent = formatReplayFrame(replayPlayback)
    replayProgressFillEl.style.transform = `scaleX(${replayProgress(replayPlayback).toFixed(4)})`
  } else if (activeOnline && activeOnline.rollback && match) {
    const rb = activeOnline.rollback
    const bundle = rb.submitLocalInput(input)
    activeOnline.room.send({ t: 'in', matchId: activeOnline.startedMatchId, attempt: match.roundAttempt, f: bundle.frame, bits: bundle.bits, ack: bundle.ack })
    const stepped = rb.step()
    confirmed = stepped.exchanges
    round = stepped.round
    if (match) match.round = round
    if (activeOnline.waitingForPeer !== stepped.waitingForPeer) {
      activeOnline.waitingForPeer = stepped.waitingForPeer
      activeOnline.room.setWaitingForInput(stepped.waitingForPeer)
      renderOnlineBar()
    }
    if (!stepped.advanced) {
      if (++activeOnline.stallResendTicks % 6 === 0) {
        const retry = rb.latestLocalBundle()
        activeOnline.room.send({ t: 'in', matchId: activeOnline.startedMatchId, attempt: match.roundAttempt, f: retry.frame, bits: retry.bits, ack: retry.ack })
      }
      return
    }
    activeOnline.stallResendTicks = 0
  } else {
    training = trainingMode()
    const allowPad2 = localVersus || (round.practice && training === 'stand')
    const pad2 = allowPad2 && pads[1] ? sampleGamepad(pads[1], gamepadEdges[1], frozen) : null
    const humanP2 = localVersus ? mergeInputs(p2KbInput, pad2?.input ?? idleInput) : pad2?.input ?? null
    const cpuTier = survival ? survival.difficulty : arcade ? currentArcadeBout(arcade).difficulty : cpuDifficulty
    if (round.practice && dummyRec.mode !== 'idle') {
      const recording = dummyRec.mode === 'recording'
      dummyRec = stepDummyTape(round, dummyRec, input)
      if (recording) {
        if (dummyRec.mode === 'idle') {
          audio.play('uiConfirm')
          syncPracticeQuickbar()
        }
        updateDummyBanner()
      }
    } else {
      const opponent = humanP2 ?? (frozen ? idleInput : !round.practice
        ? sparringInput(round, cpuTier)
        : training === 'guided' ? practiceInput(round, drill) : freePracticeInput(round, training, practiceMove.value as MoveId))
      if (activeReplay && !round.practice) recordReplayTick(activeReplay, input, opponent)
      stepRound(round, input, opponent)
    }
  }

  const statMatch = replayPlayback ? null : match
  const combatants = [round.player, round.opponent]
  if (round.hitstop > 0) previousMotion = null
  const exchanges = confirmed ?? collectExchanges(round, before)
  for (const { slot: i, feedback, windup, echoStarted, damage: dealt, comboHits } of exchanges) {
    const fighter = combatants[i]
    const defenderMeter = i === 0 ? playerMeter : opponentMeter
    const attackerIndex = i === 0 ? 1 : 0
    const attacker = combatants[attackerIndex]
    const attackerMeter = attackerIndex === 0 ? playerMeter : opponentMeter
    const attackerSide = attackerIndex === 0 ? 'player' : 'opponent'
    const defenderSide = i === 0 ? 'player' : 'opponent'
    if (feedback) {
      const { kind, heavy, trait } = feedback
      if (trait === 'clash') {
        if (i === 0) {
          audio.play('clash', fighter.name, true)
          pulseHaptic(20)
          if (statMatch) {
            recordMatchEvent(statMatch.stats, 'player', 'clash')
            recordMatchEvent(statMatch.stats, 'opponent', 'clash')
          }
        }
        triggerCallout(defenderMeter.calloutState, 'clash')
      } else if (trait === 'throwTech') {
        if (i === 0) {
          audio.play('throwTech', fighter.name, true)
          pulseHaptic(16)
        }
        if (statMatch && i === 0) recordMatchEvent(statMatch.stats, 'player', 'throwTech')
        if (statMatch && i === 1) recordMatchEvent(statMatch.stats, 'opponent', 'throwTech')
        triggerCallout(defenderMeter.calloutState, 'throwTech')
      } else if (trait === 'wallBounce') {
        audio.play('wallBounce', fighter.name, true)
        pulseHaptic(18)
        triggerCallout(attackerMeter.calloutState, 'wallBounce')
        if (round.practice && attacker === round.player) checkPracticeTrials(null, 'wallBounce')
      } else {
        const cue = trait === 'guardBreak' ? 'guardBreak' : trait === 'armor' ? 'armor' : kind
        audio.play(cue, kind === 'parry' || trait === 'armor' ? fighter.name : attacker.name, heavy)
        if (kind === 'hit') {
          pulseHaptic(heavy ? 18 : 10)
          const viaEcho = feedback.echo ?? false
          if (confirmed || round.practice) attackerMeter.comboState.active = comboHits > 1
          recordComboHit(attackerMeter.comboState, dealt, viaEcho)
          if (round.practice && attacker === round.player) {
            const effectiveTrait = trait ?? (windup ? 'counterHit' : before[i].phase === 'recovery' ? 'punish' : null)
            checkPracticeTrials(feedback.moveName ?? null, effectiveTrait, feedback.sukdulanBeat, feedback.comboFrom, feedback.technique)
          }
          if (statMatch) recordMatchHit(statMatch.stats, attackerSide, dealt, comboHits)
          if (trait === 'counterHit' || windup) {
            triggerCallout(attackerMeter.calloutState, 'counter')
            if (statMatch) recordMatchEvent(statMatch.stats, attackerSide, 'counter')
          } else if (trait === 'pull') triggerCallout(attackerMeter.calloutState, 'pull')
          else if (trait === 'echoGrant') triggerCallout(attackerMeter.calloutState, 'echoGrant')
        } else if (kind === 'parry') {
          pulseHaptic(24)
          triggerCallout(defenderMeter.calloutState, trait === 'counterStance' || trait === 'deflect' ? trait : 'parry')
          if (round.practice && fighter === round.player && trait === 'counterStance') {
            checkPracticeTrials(null, 'counterStance')
          }
          if (statMatch && trait !== 'deflect') {
            recordMatchEvent(statMatch.stats, defenderSide, 'parry')
            statMatch.roundParries[defenderSide] += 1
          }
        } else if (kind === 'block') {
          if (trait === 'guardBreak') {
            pulseHaptic(20)
            triggerCallout(attackerMeter.calloutState, 'guardBreak')
            if (round.practice && attacker === round.player) checkPracticeTrials(null, 'guardBreak')
          }
          else if (trait === 'armor') {
            triggerCallout(defenderMeter.calloutState, 'armor')
            if (round.practice && fighter === round.player) checkPracticeTrials(null, 'armor')
          }
          else triggerCallout(defenderMeter.calloutState, 'block')
        }
      }
    }
    if (echoStarted) {
      audio.play('echo', fighter.name)
      pulseHaptic(16)
      triggerCallout(defenderMeter.calloutState, 'echo')
      if (statMatch) recordMatchEvent(statMatch.stats, defenderSide, 'echo')
    }
  }
  combatants.forEach((fighter, i) => {
    const previous = before[i]
    if (fighter.attack?.move.sukdulan === 0 && previous.attack?.move.sukdulan !== 0) {
      audio.playSukdulan(fighter)
    }
    const follow = !frozen && followSound(previous.sound, fighter)
    if (follow) audio.play(follow)
    const beat = fighter.attack?.move.beat
    if (beat && fighter.attack && !fighter.attack.timing &&
        fighter.attack.age === beat.open && previous.attackAge !== beat.open) {
      audio.play('drumBeat', fighter.name)
    }
    if (fighter.attack?.timing === 'onBeat' && previous.attackTiming !== 'onBeat') {
      audio.play('beatConfirm', fighter.name)
    }
    if (!frozen && ((fighter.heat ?? 0) > previous.heat || (fighter.passiveTicks ?? 0) > previous.passiveTicks)) {
      audio.play('passive', fighter.name)
    }
    if (echoReady(fighter) && !previous.ready) {
      audio.play('echoReady', fighter.name)
    }
    // Rollback restores a new strike object, even when its active frames are unchanged.
    if (attackPhase(fighter.attack) === 'active' &&
        (previous.phase !== 'active' || fighter.attack?.move.name !== previous.attack?.move.name)) {
      audio.playRelease(fighter)
    }
    if (!frozen && fighter.lift > 0 && previous.lift === 0 && !fighter.thrown && !fighter.attack) {
      audio.play('jump', fighter.name)
    } else if (!frozen && fighter.airStep === 12 && previous.airStep === 'ready') {
      audio.play('airStep', fighter.name)
    } else if (!frozen && fighter.dash && fighter.dash.age === 1 && !previous.dashAge) {
      audio.play('dash', fighter.name)
    }
    if (!frozen && fighter.landing > previous.landing) audio.play('land', fighter.name)
    else if (!frozen) {
      const dash = fighter.dash
      const dashPlant = dash && dash.age === Math.ceil(dash.duration * .79) && dash.age !== previous.dashAge
      if (dashPlant || plantedStep(fighter, previous.footwork, previous.stride)) audio.play('step', fighter.name)
    }
  })
  if (!activeOnline && round.practice) {
    const tapeFacing = dummyRec.mode === 'recording' ? round.opponent.facing : round.player.facing
    if (!frozen || input.attack || input.sukdulan || input.echo || input.guardPressed || input.jump || input.dash) {
      pushInputTape(practiceInputTape, input, tapeFacing)
    }
    if (!frozen) {
      practiceFrameData = samplePracticeFrameData(round, practiceFrameData)
      if (training === 'guided') {
        const next = updateDrill(drill, round)
        if (next !== drill) drillText.textContent = drillPromptFor(next.phase)
        drill = next
      }
    }
  }
  if (replayPlayback) {
    if (((round.result && round.hitstop === 0) || replayDone) && !koFinish) {
      if (round.result) audio.play('finish')
      if (round.result?.reason === 'knockout' && !preferences.reduced.checked) {
        const winnerF = round.result.winner === round.player.name
          ? round.player
          : round.result.winner === round.opponent.name ? round.opponent : null
        const winnerAcc = winnerF ? roundAccoladeFor(winnerF.health, MAX_HEALTH) : null
        koFinish = {
          elapsedMs: 0,
          duration: 840,
          label: !round.result.winner
            ? 'DOUBLE K.O.'
            : winnerAcc === 'PERFECT!'
              ? 'PERFECT K.O.!'
              : winnerAcc === 'COMEBACK!'
                ? 'COMEBACK K.O.!'
                : 'K.O.',
        }
        koBanner.textContent = koFinish.label
        koBanner.hidden = screen !== 'replay'
        updateTensionAudio()
      } else {
        exitReplay()
      }
    } else {
      updateTensionAudio()
    }
    return
  }
  if (round.result && round.hitstop === 0 && match && !koFinish &&
      (!online || online.rollback?.resultConfirmed)) {
    audio.play('finish')
    pulseHaptic([25, 30, 35])
    if (round.result.reason === 'knockout' && !preferences.reduced.checked) {
      const winnerF = round.result.winner === round.player.name
        ? round.player
        : round.result.winner === round.opponent.name ? round.opponent : null
      const winnerAcc = winnerF ? roundAccoladeFor(winnerF.health, MAX_HEALTH) : null
      koFinish = {
        elapsedMs: 0,
        duration: 840,
        label: !round.result.winner
          ? 'DOUBLE K.O.'
          : winnerAcc === 'PERFECT!'
            ? 'PERFECT K.O.!'
            : winnerAcc === 'COMEBACK!'
              ? 'COMEBACK K.O.!'
              : 'K.O.',
      }
      koBanner.textContent = koFinish.label
      koBanner.hidden = screen !== 'playing'
      updateTensionAudio()
    } else {
      completeRound()
    }
  } else {
    updateTensionAudio()
  }
}

function completeRound() {
  if (activeReplay && activeReplay.frames.length > 0) {
    lastReplay = activeReplay
  }
  activeReplay = null
  if (!match) return
  if (survival) {
    const res = round.result
    const won = res?.winner === survival.player
    match.winner = res?.winner ?? null
    match.status = 'finished'
    if (won) {
      match.wins[survival.player] = 1
      survival = advanceSurvivalRun(survival, round.player.health)
      careerRecord = recordCareerMatch(careerRecord, survival.player, true, res?.reason === 'knockout', match.stats.player.parries, match.stats.player.maxCombo)
      careerRecord = recordSurvivalStreak(careerRecord, survival.player, survival.wins)
    } else {
      if (res?.winner) match.wins[res.winner] = 1
      careerRecord = recordCareerMatch(careerRecord, survival.player, false, false, match.stats.player.parries, match.stats.player.maxCombo)
      careerRecord = recordSurvivalStreak(careerRecord, survival.player, survival.wins)
    }
    saveCareerRecord(careerRecord)
    showScreen('matchResult')
    return
  }
  scoreRound(match)
  if (match.status === 'finished') {
    const localPlayer = online?.room.slot === 1 ? round.opponent.name : round.player.name
    const localStats = online?.room.slot === 1 ? match.stats.opponent : match.stats.player
    const won = match.winner === localPlayer
    careerRecord = recordCareerMatch(careerRecord, localPlayer, won, round.result?.reason === 'knockout', localStats.parries, localStats.maxCombo)
    saveCareerRecord(careerRecord)
    if (arcade && match.winner === arcade.player) {
      arcade = advanceArcadeRun(arcade)
      arcadeRecord = applyRunToRecord(arcadeRecord, arcade)
      saveArcadeRecord(arcadeRecord)
    }
  }
  showScreen(match.status === 'finished' ? 'matchResult' : 'roundResult')
}

function renderFighter(
  fighter: Fighter,
  defender: Fighter,
  meter: typeof playerMeter,
  dtSeconds: number,
  reduced: boolean,
) {
  const { text, bar, charge, combo, callout, trailState, comboState, calloutState } = meter
  const expression = portraitExpression(fighter, reduced)
  if (meter.panel.dataset.expression !== expression) meter.panel.dataset.expression = expression
  const value = String(fighter.health)
  if (text.textContent !== value) {
    text.textContent = value
    bar.setAttribute('aria-valuenow', value)
    bar.style.setProperty('--health', value + '%')
    const isCritical = fighter.health > 0 && fighter.health <= 25
    text.classList.toggle('critical', isCritical)
    bar.classList.toggle('critical', isCritical)
    meter.panel.dataset.critical = String(isCritical)
  }
  updateDamageTrail(trailState, fighter.health, dtSeconds, reduced)
  const trailText = trailState.trail.toFixed(1) + '%'
  if (meter.lastTrailText !== trailText) {
    meter.lastTrailText = trailText
    bar.style.setProperty('--trail', trailText)
  }

  const available = sukdulanReady(fighter, round.practice) && fighter.attack?.move.sukdulan === undefined &&
    (!round.practice || fighter === round.player || dummyRec.mode !== 'idle')
  if (fighter === (online?.room.slot === 1 ? round.opponent : round.player)) {
    const ready = String(available)
    if (touchControlsEl.dataset.sukdulan !== ready) {
      touchControlsEl.dataset.sukdulan = ready
      touchSukdulanBtn.hidden = !available
      touchLayout = undefined
    }
  }
  if (meter.ultimate.hidden === available) meter.ultimate.hidden = !available
  const ready = String(echoReady(fighter))
  if (charge.dataset.ready !== ready) {
    charge.dataset.ready = ready
    meter.panel.dataset.echoReady = ready
  }
  const label = echoLabel(fighter)
  if (charge.textContent !== label) charge.textContent = label
  const remaining = (fighter.passiveTicks ?? 0) / bonusWindow(fighter.name)
  const progress = String(remaining)
  if (charge.dataset.bonus !== progress) {
    charge.dataset.bonus = progress
    charge.style.setProperty('--bonus', progress)
  }

  const inHitstun = defender.stun > 0 || Boolean(defender.thrown)
  updateComboState(comboState, inHitstun, dtSeconds)
  const showCombo = (screen === 'playing' || screen === 'replay') && !koFinish && comboState.count >= 2
  if (combo.hidden !== !showCombo) combo.hidden = !showCombo
  if (showCombo) {
    const echoFlag = String(comboState.echo)
    if (combo.dataset.echo !== echoFlag) combo.dataset.echo = echoFlag
    const lingerPct = comboState.active ? 100 : Math.max(0, Math.min(100, (comboState.linger / 1.25) * 100))
    const lingerText = lingerPct.toFixed(1) + '%'
    if (meter.lastLingerText !== lingerText) {
      meter.lastLingerText = lingerText
      combo.style.setProperty('--linger', lingerText)
    }
    if (meter.lastSeq !== comboState.hitSeq) {
      meter.lastSeq = comboState.hitSeq
      const head = document.createElement('div')
      head.className = 'combo-head'
      const count = document.createElement('strong')
      count.className = 'combo-count'
      count.textContent = String(comboState.count)
      const meta = document.createElement('div')
      meta.className = 'combo-meta'
      const hits = document.createElement('span')
      hits.className = 'combo-hits'
      hits.textContent = 'Hits'
      if (comboState.echo) {
        const echo = document.createElement('span')
        echo.textContent = ' · Alingawngaw'
        hits.append(echo)
      }
      const dmg = document.createElement('span')
      dmg.className = 'combo-dmg'
      dmg.textContent = comboState.damage + ' dmg'
      meta.append(hits, dmg)
      head.append(count, meta)
      const meterBar = document.createElement('div')
      meterBar.className = 'combo-bar'
      meterBar.append(document.createElement('i'))
      combo.replaceChildren(head, meterBar)
      if (!reduced) {
        const popClass = comboState.hitSeq % 2 === 0 ? 'pop-a' : 'pop-b'
        combo.classList.remove('pop-a', 'pop-b')
        combo.classList.add(popClass)
      }
    }
  }

  updateCalloutState(calloutState, dtSeconds)
  const showCallout = (screen === 'playing' || screen === 'replay') && !koFinish && Boolean(calloutState.kind)
  if (callout.hidden !== !showCallout) callout.hidden = !showCallout
  if (showCallout && calloutState.kind) {
    if (meter.lastCalloutSeq !== calloutState.seq) {
      meter.lastCalloutSeq = calloutState.seq
      callout.dataset.kind = calloutState.kind
      callout.textContent = calloutState.label
      if (!reduced) {
        const popClass = calloutState.seq % 2 === 0 ? 'pop-a' : 'pop-b'
        callout.classList.remove('pop-a', 'pop-b')
        callout.classList.add(popClass)
      }
    }
  }
}

let lastTapeKey = ''
let lastFrameDataKey = ''
let lastFramePlayhead = ''
let framePlayheadEl: HTMLElement | null = null

function frame(now: number) {
  if (document.hidden) {
    lastWeatherFrame = null
    requestAnimationFrame(frame)
    return
  }
  const liveGraphics = screen === 'playing' || (screen === 'replay' && !replayPlayback?.paused)
  if (liveGraphics && !needsResize && lastWeatherFrame !== null && arenaDetail.value === 'auto' && !preferences.reduced.checked) {
    if (stepAdaptiveQuality(adaptiveQuality, now - lastWeatherFrame)) needsResize = true
  }
  if (needsResize || pixelRatio !== (window.devicePixelRatio || 1)) resizeArena()
  const rawDt = lastWeatherFrame === null ? 1 / 60 : Math.min(50, now - lastWeatherFrame) / 1000
  const onlineMenu = screen === 'paused' || screen === 'settings' || screen === 'guide'
  const onlineLive = onlineMenu && online?.rollback && online.room.state === 'connected' && match?.status === 'playing'
  const replayPaused = screen === 'replay' && Boolean(replayPlayback?.paused)
  if (koFinish && (match || replayPlayback)) {
    const koLive = screen === 'playing' || (screen === 'replay' && !replayPaused) || onlineLive
    if (koLive) koFinish.elapsedMs += rawDt * 1000
    if (koFinish.elapsedMs >= koFinish.duration) {
      koFinish = null
      koBanner.hidden = true
      if (replayPlayback) exitReplay()
      else completeRound()
    }
  } else if (fightBannerUntil > 0 && now >= fightBannerUntil) {
    fightBannerUntil = 0
    koBanner.hidden = true
  }
  if (screen === 'replay') {
    const pads = activeGamepads()
    const padState = sampleGamepad(pads[0], gamepadEdges[0])
    const menuEvt = sampleGamepadMenu(pads[0], gamepadMenuState, rawDt * 1000)
    if (padState.pausePressed || menuEvt === 'confirm') toggleReplayPause()
    else if (menuEvt === 'back') exitReplay()
    else if (menuEvt === 'right') stepReplayOneFrame()
    else if (menuEvt === 'up' || menuEvt === 'down') toggleReplaySlowMo()
  } else if (screen !== 'playing' && screen !== 'countdown') {
    const pads = activeGamepads()
    const navPad = screen === 'select' && localVersus && choosingOpponent && pads[1] ? pads[1] : pads[0]
    const menuEvt = sampleGamepadMenu(navPad, gamepadMenuState, rawDt * 1000)
    if (localSetup.open && pads[1]?.buttons.some(button => button.pressed)) startLocalVersus()
    else if (menuEvt) {
      if (screen === 'paused' && menuEvt === 'back') togglePause()
      else handleMenuNav(menuEvt)
    }
  } else {
    syncGamepadMenu(activeGamepads()[0], gamepadMenuState)
  }
  const replayScale = replayPlayback?.slowMo ? .5 : 1
  if ((screen === 'playing' || screen === 'countdown' || (screen === 'replay' && !replayPaused) || onlineLive)) {
    const timeScale = koFinish ? .22 : replayScale
    accumulated += (lastFrame === null ? 0 : Math.min(100, now - lastFrame)) * timeScale
    lastFrame = now
    while ((screen === 'playing' || screen === 'countdown' || (screen === 'replay' && !replayPaused) || onlineLive) && !koFinish && accumulated >= tickLength) {
      accumulated -= tickLength
      const frozen = round.hitstop > 0
      step()
      if (!frozen && round.hitstop > 0) break
    }
  }

  const reduced = preferences.reduced.checked
  if (!reduced && screen !== 'paused' && screen !== 'settings' && !replayPaused && !document.hidden && lastWeatherFrame !== null) {
    weatherTime += rawDt * (koFinish ? .22 : replayScale)
  }
  lastWeatherFrame = now
  const scene = screen === 'settings' ? settingsFrom : screen === 'guide' ? guideFrom : screen
  const worldBackdrop = scene === 'title' || scene === 'home' || scene === 'online' || scene === 'dossier' || scene === 'guide'
  const autoRotateBackdrop = scene === 'title' || scene === 'online' || scene === 'dossier' || scene === 'guide'
  // A quick tap on Play should never compete with the second gallery painting.
  if (screen === 'title' && !reduced && pendingTitleArt && weatherTime - exchangeStart >= EXCHANGE_SECONDS / 2) {
    if (exchangeImage(menuArt(titleStage).src, pendingTitleArt)) pendingTitleArt = undefined
  }
  if (autoRotateBackdrop && !reduced && screen !== 'settings' && !document.hidden && weatherTime - exchangeStart >= EXCHANGE_SECONDS) {
    const cycle: readonly StageId[] = scene === 'title' ? TITLE_SHOWCASE_STAGES : stageIds
    const idx = cycle.indexOf(titleStage)
    const nextIndex = (idx + 1) % cycle.length
    setTitleStage(cycle[nextIndex])
  }
  const randomArenaPreview = scene === 'select' && selectStage === null
  // The compact random picker has only a static canvas wash. Its portraits
  // and controls are DOM elements, and gamepad input was sampled above.
  const staticRoster = randomArenaPreview && !previewPortrait.hidden
  if (staticRoster && staticRosterPainted) {
    requestAnimationFrame(frame)
    return
  }
  staticRosterPainted = staticRoster
  const stage = replayPlayback ? replayPlayback.replay.stage
    : scene === 'epilogue' ? homeStageFor(epilogueFighter)
      : worldBackdrop ? titleStage
        : scene === 'select' ? selectStage ?? DEFAULT_STAGE
          : scene === 'faceoff' ? stagePick?.stage ?? DEFAULT_STAGE
            : round.practice ? practiceStage : match?.stage ?? DEFAULT_STAGE
  const previousStage = worldBackdrop ? titlePreviousStage
    : scene === 'select' ? selectPreviousStage ?? stage
      : scene === 'faceoff' ? selectStage ?? DEFAULT_STAGE : stage
  const duration = reduced || randomArenaPreview ? 0 : worldBackdrop ? TITLE_FADE_MS / 1000 : .32
  const reveal = arenaFade.sample(stage, previousStage, weatherTime, duration)
  const displayedStage = randomArenaPreview ? 'random' : stage
  if (arena.dataset.stage !== displayedStage) {
    arena.dataset.stage = displayedStage
    view.style.setProperty('--arena-backdrop', 'url("' + import.meta.env.BASE_URL + 'arena-thumbs/' + stage + '.webp")')
    arena.setAttribute('aria-label', randomArenaPreview ? 'Random arena preview' : stageNames[stage] + ' fighting arena')
  }
  const climax = replayPlayback ? replayPlayback.replay.climax
    : (screen === 'playing' || screen === 'countdown') && !round.practice && (
      Boolean(survival && survival.bout >= 5) ||
      isDecisiveRound(match, Boolean(arcade && currentArcadeBout(arcade).final))
    )
  const showLab = screen === 'playing' && round.practice && preferences.practiceLab.checked
    && !(preferences.touchControls.checked && !drillText.hidden)
  drawArena(canvas, round, {
    labCaption: showLab && round.player.attack?.move.sukdulan !== undefined,
    mobileHud: compactMobile,
    hitboxes: (screen === 'playing' && hitboxes.checked) || (screen === 'replay' && Boolean(replayPlayback?.showHitboxes)),
    reduced,
    stage,
    randomArenaPreview,
    rosterPortrait: scene === 'select' && !previewPortrait.hidden,
    previousStage,
    stageReveal: reveal,
    climax,
    koProgress: koFinish ? Math.min(1, koFinish.elapsedMs / koFinish.duration) : undefined,
    weatherTime: reduced ? undefined : weatherTime,
    exchangeTime: weatherTime - exchangeStart,
    motion: (screen === 'playing' || (screen === 'replay' && !replayPaused)) && previousMotion
      ? { previous: previousMotion, progress: Math.min(1, accumulated / tickLength) }
      : undefined,
    scene: scene === 'title' || scene === 'home' || scene === 'online' || scene === 'dossier' || scene === 'guide' || scene === 'epilogue' || scene === 'select' || scene === 'faceoff' || scene === 'matchResult' ? (scene === 'online' || scene === 'dossier' || scene === 'guide' ? 'home' : scene === 'epilogue' ? 'select' : scene) : 'duel',
    featured: scene === 'select' ? preview : scene === 'epilogue' ? epilogueFighter : match?.winner ?? round.result?.winner,
    homeMode: scene === 'home' ? activeHomeMode : undefined,
    menuWidth,
    portraitHeight,
    visibleHeight: visibleDuelHeight,
    onDuelView: autoFade && !touchControlsEl.hidden ? fadeCoveredControls : undefined,
    ...arenaDetailFor(arenaDetail.value, compactMobile, adaptiveQuality.scale),
  })
  const hudDt = screen === 'paused' || screen === 'settings' || replayPaused ? 0 : rawDt
  renderFighter(round.player, round.opponent, playerMeter, hudDt, reduced)
  renderFighter(round.opponent, round.player, opponentMeter, hudDt, reduced)
  const hideTape = !showLab || practiceInputTape.length === 0
  if (inputTapeEl.hidden !== hideTape) inputTapeEl.hidden = hideTape
  if (frameDataBarEl.hidden !== !showLab) frameDataBarEl.hidden = !showLab
  if (showLab) {
    if (practiceInputTape.length > 0) {
      const head = practiceInputTape[0]
      const tail = practiceInputTape[practiceInputTape.length - 1]
      const tapeKey = `${practiceInputTape.length}:${head.direction}:${head.action}:${head.frames}:${tail.direction}:${tail.action}:${tail.frames}`
      if (tapeKey !== lastTapeKey) {
        lastTapeKey = tapeKey
        inputTapeEl.replaceChildren(...practiceInputTape.map((entry) => {
          const li = document.createElement('li')
          const dir = document.createElement('span')
          dir.className = 'tape-dir'
          dir.textContent = entry.direction || '·'
          const act = document.createElement('span')
          act.className = 'tape-act'
          act.textContent = entry.action
          const frames = document.createElement('span')
          frames.className = 'tape-frames'
          frames.textContent = `${entry.frames}f`
          li.append(dir, act, frames)
          return li
        }))
      }
    } else {
      lastTapeKey = ''
    }
    const fd = practiceFrameData
    const fdKey = fd ? `${fd.moveName}:${fd.startup}:${fd.active}:${fd.recovery}:${fd.advantage}:${fd.contact}` : 'empty'
    const total = fd ? Math.max(1, fd.startup + fd.active + fd.recovery) : 1
    if (fdKey !== lastFrameDataKey) {
      lastFrameDataKey = fdKey
      lastFramePlayhead = ''
      if (fd) {
        frameMoveNameEl.textContent = fd.moveName
        frameCountsEl.textContent = `S ${fd.startup} · A ${fd.active} · R ${fd.recovery}`
        if (fd.advantage !== null && fd.contact) {
          const sign = fd.advantage > 0 ? '+' : ''
          frameAdvantageEl.textContent = `${fd.contact} ${sign}${fd.advantage}f`
          frameAdvantageEl.dataset.sign = fd.advantage > 0 ? 'plus' : fd.advantage < 0 ? 'minus' : 'even'
          frameAdvantageEl.hidden = false
        } else {
          frameAdvantageEl.hidden = true
        }
        const sSeg = document.createElement('span')
        sSeg.className = 'frame-seg-startup'
        sSeg.style.width = `${(fd.startup / total) * 100}%`
        const aSeg = document.createElement('span')
        aSeg.className = 'frame-seg-active'
        aSeg.style.width = `${(fd.active / total) * 100}%`
        const rSeg = document.createElement('span')
        rSeg.className = 'frame-seg-recovery'
        rSeg.style.width = `${(fd.recovery / total) * 100}%`
        const playhead = document.createElement('i')
        playhead.className = 'frame-playhead'
        framePlayheadEl = playhead
        frameSegmentsEl.replaceChildren(sSeg, aSeg, rSeg, playhead)
      } else {
        frameMoveNameEl.textContent = 'Frame lab'
        frameCountsEl.textContent = 'Strike to inspect Startup · Active · Recovery'
        frameAdvantageEl.hidden = true
        framePlayheadEl = null
        frameSegmentsEl.replaceChildren()
      }
    }
    if (fd && framePlayheadEl) {
      const leftPct = `${Math.min(99, (fd.age / total) * 100).toFixed(1)}%`
      if (leftPct !== lastFramePlayhead) {
        lastFramePlayhead = leftPct
        framePlayheadEl.style.left = leftPct
      }
    }
  }
  const hideHint = screen !== 'playing' || !preferences.controlsHint.checked || !drillText.hidden || Boolean(koFinish) || preferences.touchControls.checked
  if (controlsHint.hidden !== hideHint) controlsHint.hidden = hideHint
  const hideQuickbar = screen !== 'playing' || !round.practice || Boolean(koFinish)
  if (practiceQuickbarEl.hidden !== hideQuickbar) {
    practiceQuickbarEl.hidden = hideQuickbar
    if (!hideQuickbar) syncPracticeQuickbar()
  }
  const hideTrials = hideQuickbar || !showTrialHud
  if (trialHudEl.hidden !== hideTrials) {
    trialHudEl.hidden = hideTrials
    if (!hideTrials) renderTrialHud()
  }
  const hideTouch = (screen !== 'playing' && screen !== 'countdown') || !preferences.touchControls.checked || Boolean(koFinish)
  if (touchControlsEl.hidden !== hideTouch) {
    touchControlsEl.hidden = hideTouch
    touchLayout = undefined
    stickTravel = 0
  }
  const standby = String(screen === 'countdown')
  if (!hideTouch && touchControlsEl.dataset.standby !== standby) touchControlsEl.dataset.standby = standby
  const localCombatant = online?.room.slot === 1 ? round.opponent : round.player
  const echoReadyText = String(echoReady(localCombatant))
  if (controlsHintEcho.dataset.ready !== echoReadyText) controlsHintEcho.dataset.ready = echoReadyText
  if (touchEchoBtn.dataset.ready !== echoReadyText) touchEchoBtn.dataset.ready = echoReadyText
  const time = round.practice ? '—' : String(secondsLeft(round))
  if (timer.value !== time) timer.value = time
  requestAnimationFrame(frame)
}

const touchButtons = Array.from(touchControlsEl.querySelectorAll<HTMLButtonElement>('[data-touch]'))
const touchStickZone = get('touch-stick-zone')
const touchStickEl = get('touch-stick')
const touchStickKnob = get('touch-stick-knob')

function measureTouchLayout() {
  const style = getComputedStyle(arena)
  const anchor = parseFloat(style.objectPosition.split(' ')[1]) / 100
  return {
    placement: canvasPlacement(arena.getBoundingClientRect(), arena.width, arena.height, style.objectFit === 'cover', anchor),
    controls: [touchStickEl, ...touchButtons].map(element => ({ element, box: element.getBoundingClientRect() })),
  }
}
let autoFade = false
let touchLayout: ReturnType<typeof measureTouchLayout> | undefined
function fadeCoveredControls(matrix: DOMMatrix, scale: number) {
  touchLayout ??= measureTouchLayout()
  const { placement, controls } = touchLayout
  const player = projectedBody(round.player, scale, matrix, placement)
  const opponent = projectedBody(round.opponent, scale, matrix, placement)
  for (const { element, box } of controls) {
    const covered = coversBody(box, player) || coversBody(box, opponent)
    if (element.hasAttribute('data-covered') !== covered) element.toggleAttribute('data-covered', covered)
  }
}
let stickOffsetX = 0
let stickOffsetY = 0
let stickCenterX = 0
let stickCenterY = 0
let stickRadius = 0
let stickTravel = 0

function resetStickPosition() {
  stickCenterX = 0
  stickCenterY = 0
  stickRadius = 0
  if (stickOffsetX !== 0 || stickOffsetY !== 0) {
    stickOffsetX = 0
    stickOffsetY = 0
    touchStickEl.style.transform = ''
  }
}

function syncTouchVisuals() {
  for (const button of touchButtons) {
    const control = button.dataset.touch as TouchControl
    const held = String(isTouchHeld(touchPad, control))
    if (button.dataset.active !== held) button.dataset.active = held
  }
  const { stick } = touchPad
  const active = stick.pointerId !== null
  if (!active) resetStickPosition()
  const activeStr = String(active)
  if (touchStickEl.dataset.active !== activeStr) touchStickEl.dataset.active = activeStr
  const moveStr = stick.move === -1 ? 'left' : stick.move === 1 ? 'right' : ''
  if (touchStickEl.dataset.move !== moveStr) touchStickEl.dataset.move = moveStr
  const vertStr = stick.jumpHeld ? 'up' : stick.crouch ? 'down' : ''
  if (touchStickEl.dataset.vert !== vertStr) touchStickEl.dataset.vert = vertStr
  if (!stickTravel && touchStickEl.clientWidth > 0) {
    stickTravel = Math.max(24, (touchStickEl.clientWidth - touchStickKnob.clientWidth) * .5)
  }
  const travel = stickTravel || 24
  touchStickKnob.style.transform = active
    ? `translate3d(${(stick.x * travel).toFixed(1)}px, ${(stick.y * travel).toFixed(1)}px, 0)`
    : 'translate3d(0, 0, 0)'
}
function releaseAllTouches() {
  clearTouchPadState(touchPad)
  resetStickPosition()
  syncTouchVisuals()
}

function positionFloatingStick(event: PointerEvent) {
  // Disable the return CSS transition before measuring so getBoundingClientRect never reads a mid-transition frame.
  touchStickEl.dataset.active = 'true'
  resetStickPosition()
  const stickRect = touchStickEl.getBoundingClientRect()
  const zoneRect = touchStickZone.getBoundingClientRect()
  if (!stickRect.width || !zoneRect.width) return
  const restCx = stickRect.left + stickRect.width * .5
  const restCy = stickRect.top + stickRect.height * .5
  stickRadius = Math.min(stickRect.width, stickRect.height) * .42
  const dx = event.clientX - restCx
  const dy = event.clientY - restCy
  // If touching inside the resting ring, keep the base anchored so edge taps respond on frame 1.
  // If touching outside in the wider bottom-left zone, float the stick base right to the thumb.
  if (Math.hypot(dx, dy) > stickRect.width * .55) {
    const minX = zoneRect.left - stickRect.left + 4
    const maxX = zoneRect.right - stickRect.right - 4
    const minY = zoneRect.top - stickRect.top + 4
    const maxY = zoneRect.bottom - stickRect.bottom - 4
    stickOffsetX = Math.max(minX, Math.min(maxX, dx))
    stickOffsetY = Math.max(minY, Math.min(maxY, dy))
    touchStickEl.style.transform = `translate3d(${stickOffsetX.toFixed(1)}px, ${stickOffsetY.toFixed(1)}px, 0)`
  }
  stickCenterX = restCx + stickOffsetX
  stickCenterY = restCy + stickOffsetY
}

function trackStick(event: PointerEvent) {
  if (!stickRadius) {
    const rect = touchStickEl.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    stickCenterX = rect.left + rect.width * .5
    stickCenterY = rect.top + rect.height * .5
    stickRadius = Math.min(rect.width, rect.height) * .42
  }
  const nx = (event.clientX - stickCenterX) / stickRadius
  const ny = (event.clientY - stickCenterY) / stickRadius
  moveTouchStick(touchPad, event.pointerId, nx, ny, event.timeStamp)
  syncTouchVisuals()
}

touchControlsEl.addEventListener('pointerdown', event => {
  const target = event.target as HTMLElement
  if (target.closest('#touch-stick-zone')) {
    event.preventDefault()
    try { touchStickZone.setPointerCapture(event.pointerId) } catch { /* The pointer may already be up. */ }
    if (touchPad.stick.pointerId === null) positionFloatingStick(event)
    trackStick(event)
    return
  }
  const control = target.closest<HTMLElement>('[data-touch]')?.dataset.touch as TouchControl | undefined
  if (!control) return
  event.preventDefault()
  try { target.setPointerCapture(event.pointerId) } catch { /* The pointer may already be up. */ }
  pressTouchControl(touchPad, event.pointerId, control, event.timeStamp)
  syncTouchVisuals()
})
touchStickZone.addEventListener('pointermove', event => {
  if (touchPad.stick.pointerId !== event.pointerId) return
  trackStick(event)
})
function releasePointer(event: PointerEvent) {
  if (!touchPad.pointers.has(event.pointerId) && touchPad.stick.pointerId !== event.pointerId) return
  releaseTouchControl(touchPad, event.pointerId)
  syncTouchVisuals()
}
touchControlsEl.addEventListener('pointerup', releasePointer)
touchControlsEl.addEventListener('pointercancel', releasePointer)
touchControlsEl.addEventListener('lostpointercapture', releasePointer)

for (const setting of [arenaDetail, ...Array.from(get('touch-layout').querySelectorAll('select'))]) {
  const key = 'sikdo:' + setting.id
  try {
    const saved = localStorage.getItem(key)
    if (saved && Array.from(setting.options).some(option => option.value === saved)) setting.value = saved
  } catch { /* Use defaults when storage is unavailable. */ }
  const apply = () => {
    if (setting === arenaDetail) {
      needsResize = true
      Object.assign(adaptiveQuality, createAdaptiveQuality())
      return
    }
    touchControlsEl.setAttribute('data-' + setting.id, setting.value)
    autoFade = touchControlsEl.dataset.padOpacity === 'auto' && touchControlsEl.dataset.padFill !== 'solid'
    touchLayout = undefined
    stickTravel = 0
  }
  apply()
  setting.addEventListener('change', () => {
    apply()
    try { localStorage.setItem(key, setting.value) } catch { /* Session only. */ }
  })
}

preferences.reduced.checked = window.matchMedia('(prefers-reduced-motion: reduce)').matches
preferences.touchControls.checked = primaryTouchDevice()
for (const [key, input] of Object.entries(preferences)) {
  try {
    const saved = localStorage.getItem('sikdo:' + key)
    if (saved !== null) input.checked = saved === 'true'
  } catch {
    // Settings still work in this session when storage is unavailable.
  }
  input.addEventListener('change', () => {
    try { localStorage.setItem('sikdo:' + key, String(input.checked)) } catch { /* session only */ }
    view.dataset.touchUi = String(preferences.touchControls.checked)
    view.dataset.reduced = String(preferences.reduced.checked)
    if (input === preferences.touchControls) {
      needsResize = true
      if (screen === 'settings') showMoves()
    }
    arenaDetail.disabled = preferences.reduced.checked
    if (round.practice) {
      round.twistStage = preferences.arenaTwists.checked ? practiceStage : null
      showRoundHud()
    }
    renderArenaPicker()
    audio.effects = preferences.effects.checked
    audio.ambience = preferences.ambience.checked
    audio.music = preferences.duelMusic.checked
    audio.unlock()
    audio.levels()
  })
}
view.dataset.touchUi = String(preferences.touchControls.checked)
view.dataset.reduced = String(preferences.reduced.checked)
arenaDetail.disabled = preferences.reduced.checked
audio.effects = preferences.effects.checked
audio.ambience = preferences.ambience.checked
audio.music = preferences.duelMusic.checked
window.addEventListener('pointerdown', () => audio.ensureRunning(), { passive: true })
window.addEventListener('touchstart', () => audio.ensureRunning(), { passive: true })
window.addEventListener('touchend', () => audio.ensureRunning(), { passive: true })
window.addEventListener('keydown', () => audio.ensureRunning(), { passive: true })
const titleStageButtons = TITLE_SHOWCASE_STAGES.map(id => {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.stage = id
  button.textContent = stageNames[id]
  button.setAttribute('aria-label', 'Preview ' + stageNames[id])
  button.addEventListener('click', () => setTitleStage(id))
  return button
})
titleStagesNav.replaceChildren(...titleStageButtons)

function setTitleStage(next: StageId) {
  if (next !== titleStage) {
    titlePreviousStage = titleStage
    titleStage = next
  }
  exchangeStart = weatherTime
  titleStageName.textContent = stageNames[titleStage]
  titleStageMood.textContent = stageMoods[titleStage]
  const [leftRival, rightRival] = stageRivals[titleStage]
  titleLeftFighter.textContent = leftRival
  titleRightFighter.textContent = rightRival
  for (const button of titleStageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.stage === titleStage))
  }
  if (screen === 'title') {
    const idx = TITLE_SHOWCASE_STAGES.findIndex(id => id === titleStage)
    const upcoming = TITLE_SHOWCASE_STAGES[(idx + 1) % TITLE_SHOWCASE_STAGES.length]
    exchangeImage(menuArt(next).src)
    pendingTitleArt = menuArt(upcoming).src
  } else if (screen === 'home') {
    exchangeImage(menuArt(next, activeHomeMode).src)
  } else {
    void preloadStage(titleStage)
    void preloadStage(stageIds[(stageIds.indexOf(titleStage) + 1) % stageIds.length])
  }
}

function setCpuDifficulty(next: Difficulty, persist = true) {
  cpuDifficulty = next
  cpuDifficultySelect.value = next
  for (const button of difficultyButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.difficulty === next))
  }
  if (persist) {
    try { localStorage.setItem('sikdo:difficulty', next) } catch { /* session only */ }
  }
  if (screen === 'home') {
    const quickMatchHint = actions.querySelector<HTMLElement>('button[data-home-mode="match"] span')
    if (quickMatchHint) quickMatchHint.textContent = `Fight ${difficultyLabels[cpuDifficulty]} CPU · pick rival and arena`
  }
}

for (const button of difficultyButtons) {
  button.addEventListener('click', () => setCpuDifficulty(button.dataset.difficulty as Difficulty))
}
cpuDifficultySelect.addEventListener('change', () => setCpuDifficulty(cpuDifficultySelect.value as Difficulty))
try {
  const savedDifficulty = localStorage.getItem('sikdo:difficulty')
  if (savedDifficulty === 'easy' || savedDifficulty === 'normal' || savedDifficulty === 'fierce') {
    setCpuDifficulty(savedDifficulty, false)
  }
} catch { /* session only */ }

window.addEventListener('gamepadconnected', updateGamepadStatus)
window.addEventListener('gamepaddisconnected', updateGamepadStatus)
syncControlLabels()
updateGamepadStatus()
setTitleStage(TITLE_SHOWCASE_STAGES[0])
const inviteRoomCode = readRoomCodeFromUrl(window.location.search)
if (inviteRoomCode) {
  clearInviteQueryParam()
  openOnlineLobby(inviteRoomCode)
  joinOnlineRoom(inviteRoomCode)
} else {
  showScreen('title', false)
}
requestAnimationFrame(frame)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  }, { once: true })
}
