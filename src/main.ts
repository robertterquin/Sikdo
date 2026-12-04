import './styles/style.css'
import { attackPhase, createRound, idleInput, secondsLeft, sparringInput, stepRound, TICKS_PER_SECOND, type Direction, type Fighter, type Input } from './game/combat'
import { difficultyLabels, type Difficulty } from './game/ai'
import { createMatch, nextRound, scoreRound, type Match } from './game/match'
import {
  advanceArcadeRun,
  applyRunToRecord,
  createArcadeRun,
  currentArcadeBout,
  loadArcadeRecord,
  retryArcadeBout,
  saveArcadeRecord,
  type ArcadeRun,
} from './game/arcade'
import {
  createCalloutState,
  createComboState,
  createDamageTrail,
  recordComboHit,
  resetCalloutState,
  resetComboState,
  resetDamageTrail,
  triggerCallout,
  updateCalloutState,
  updateComboState,
  updateDamageTrail,
} from './game/hud-state'
import { FightAudio, isDecisiveRound } from './audio/audio'
import { drawArena, type MovementSample } from './render/render'
import { backingSize, camera } from './render/resolution'
import { defaultRival, fighters, roster, type FighterName, type MoveId } from './game/moves'
import { freePracticeInput, practiceInput, startDrill, updateDrill, type PracticeMode } from './game/practice'
import { plantedStep } from './game/footwork'
import { moveGridFocus, resolveArenaChoice, type ArenaChoice, type GridDirection } from './game/select'
import { preloadStage, stageSources } from './render/stage-art'
import { DEFAULT_STAGE, randomStage, stageIds, stageMoods, stageNames, type StageId } from './game/stages'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as T

const view = get('game-view')
const fullscreenButton = get<HTMLButtonElement>('fullscreen')
const fullscreenNote = get('fullscreen-note')
const menuButton = get<HTMLButtonElement>('game-menu')
const settingsPanel = get('settings-panel')
const settingsNav = get('settings-nav')
const categories = Array.from(settingsNav.querySelectorAll('button'))
const [practiceCategory, displayCategory] = categories
const faceoffLines = get('faceoff-lines')
const arena = get<HTMLCanvasElement>('arena')
const context = arena.getContext('2d')
if (!context) throw new Error('Sikdo requires Canvas 2D.')
const canvas = context
let needsResize = true
let pixelRatio = 0
let triedLaunchFullscreen = false
new ResizeObserver(() => { needsResize = true }).observe(arena)

function resizeArena() {
  const { width: cssWidth, height: cssHeight } = arena.getBoundingClientRect()
  pixelRatio = window.devicePixelRatio || 1
  needsResize = false
  if (cssWidth === 0 || cssHeight === 0) return

  const fit = Math.min(cssWidth / camera.width, cssHeight / camera.height)
  view.style.setProperty('--arena-width', (camera.width * fit) + 'px')
  view.style.setProperty('--arena-top', ((cssHeight - camera.height * fit) / 2) + 'px')

  const { width, height } = backingSize(cssWidth, cssHeight, pixelRatio)
  if (arena.width !== width) arena.width = width
  if (arena.height !== height) arena.height = height
  canvas.imageSmoothingQuality = 'medium'
  canvas.setTransform(width / camera.width, 0, 0, height / camera.height, 0, 0)
}
const hitboxes = get<HTMLInputElement>('hitboxes')
const overlay = get('round-overlay')
const title = get('round-title')
const wordmark = get('title-wordmark')
const titleTopbar = get('title-topbar')
const titleFooter = get('title-footer')
const titleStageName = get('title-stage-name')
const titleStageMood = get('title-stage-mood')
const titleStagesNav = get('title-stages')
const arcadeLadder = get('arcade-ladder')
const arcadeBoutLabel = get('arcade-bout-label')
const arcadeSteps = get('arcade-steps')
const arcadeStreakLabel = get('arcade-streak-label')
const detail = get('round-detail')
const actions = get('round-actions')
const chooser = get('fighter-select')
const fighterPreview = get('fighter-preview')
const previewName = get('preview-name')
const previewRole = get('preview-role')
const previewBadge = get('preview-badge')
const previewQuote = get('preview-quote')
const arenaPicker = get('arena-picker')
const arenaPickerValue = get('arena-picker-value')
const arenaOptions = get('arena-options')
const drillText = get('drill')
const controlsHint = get('controls-hint')
const controlsHintEcho = get('controls-hint-echo')
const koBanner = get('ko-banner')
const timer = get<HTMLOutputElement>('timer')
const audio = new FightAudio()
const preferences = {
  effects: get<HTMLInputElement>('combat-sound'),
  ambience: get<HTMLInputElement>('harbor-sound'),
  reduced: get<HTMLInputElement>('reduced-effects'),
  controlsHint: get<HTMLInputElement>('controls-hint-toggle'),
}
const practiceStageControl = get<HTMLSelectElement>('practice-stage')
const practiceStageStatus = get('practice-stage-status')
const practiceMode = get<HTMLSelectElement>('practice-mode')
const practiceFighter = get<HTMLSelectElement>('practice-fighter')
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
  score: get(side + '-score'),
  combo: get(side + '-combo'),
  callout: get(side + '-callout'),
  trailState: createDamageTrail(),
  comboState: createComboState(),
  calloutState: createCalloutState(),
  lastSeq: 0,
  lastCalloutSeq: 0,
}))

type Screen = 'title' | 'home' | 'select' | 'faceoff' | 'practice' | 'countdown' | 'playing' | 'paused' | 'roundResult' | 'matchResult' | 'settings'
type Action = [label: string, run: () => void, description?: string]
type StagePick = { stage: StageId | null; revealedAt: number }

const held = new Set<string>()
const pressed = new Set<string>()
let dashRequest: Direction | 0 = 0
const gameKeys = new Set(['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyI', 'KeyJ', 'KeyK', 'KeyL', 'Space', 'ShiftLeft', 'ShiftRight'])
const tickLength = 1000 / TICKS_PER_SECOND
const moveKeys: Record<MoveId, string> = {
  light: 'J', low: 'S + J', heavy: 'K', forward: 'Toward + K', back: 'Away + K',
  air: 'J or K in the air', antiAir: 'S + K', ability: 'I'
}
const drillInstructions = {
  parry: '1 / 4 · Parry the repeated strike. Time L just before impact.',
  strike: '2 / 4 · Throw a strike with J or K to record it.',
  retreat: '3 / 4 · Move away from where you threw the strike.',
  echo: '4 / 4 · Press Space to replay the strike from its old spot.',
  complete: 'Drill complete · Reset practice in Settings to try again.',
}

let screen: Screen = 'title'
let settingsFrom: Exclude<Screen, 'settings'> = 'title'
let selection: 'arcade' | 'match' | 'practice' = 'match'
let selected: FighterName = 'Lira'
let rival = defaultRival(selected)
let choosingOpponent = false
let preview: FighterName = selected
let match: Match | null = null
let arcade: ArcadeRun | null = null
let arcadeRecord = loadArcadeRecord()
let stagePick: StagePick | null = null
let matchArenaChoice: ArenaChoice = 'random'
let practiceArenaChoice: ArenaChoice = DEFAULT_STAGE
let selectStage: StageId = DEFAULT_STAGE
let selectPreviousStage: StageId = DEFAULT_STAGE
let selectStageChangedAt = 0
let practiceStage: StageId = DEFAULT_STAGE
let practiceStageRequest = 0
let cpuDifficulty: Difficulty = 'normal'
const TITLE_ROTATE_MS = 6500
const TITLE_FADE_MS = 900
let titleStage: StageId = DEFAULT_STAGE
let titlePreviousStage: StageId = DEFAULT_STAGE
let titleStageChangedAt = 0
let titleRotateAt = performance.now() + TITLE_ROTATE_MS
let round = createRound(selected)
let drill = startDrill()
let pausedFrom: 'playing' | 'countdown' = 'playing'
let countdown = 0
let lastFrame: number | null = null
let lastWeatherFrame: number | null = null
let weatherTime = 0
let accumulated = 0
let previousMotion: [MovementSample, MovementSample] | null = null
let koFinish: { startedAt: number; duration: number; label: string } | null = null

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
  playerMeter.bar.style.setProperty('--trail', round.player.health + '%')
  opponentMeter.bar.style.setProperty('--trail', round.opponent.health + '%')
}

function resetInput() {
  held.clear()
  pressed.clear()
  dashRequest = 0
  round.player.bufferedAttack = null
  round.opponent.bufferedAttack = null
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
    button.addEventListener('click', run)
    return button
  }))
}

function openMenu() {
  match = null
  arcade = null
  stagePick = null
  round = createRound(selected)
  showScreen('home')
}

function openTitle() {
  match = null
  arcade = null
  stagePick = null
  round = createRound(selected)
  showScreen('title')
}

function play() {
  tryLaunchFullscreen()
  openMenu()
}

function chooseFighter(mode = selection) {
  selection = mode
  choosingOpponent = false
  match = null
  arcade = null
  stagePick = null
  round = createRound(selected)
  if (mode === 'practice') practiceArenaChoice = practiceStage
  syncSelectStage(false)
  previewFighter(selected)
  showScreen('select')
}

function previewFighter(fighter: FighterName) {
  preview = fighter
  const profile = fighters[fighter]
  fighterPreview.style.setProperty('--fighter-color', profile.color)
  previewName.textContent = fighter
  previewRole.textContent = profile.role
  previewQuote.textContent = '“' + profile.quote + '”'
  previewBadge.hidden = selection !== 'arcade' || !arcadeRecord.clearedFighters.includes(fighter)
  for (const choice of chooser.querySelectorAll('button')) {
    choice.classList.toggle('previewing', choice.dataset.fighter === preview)
  }
}

function activeArenaChoice(): ArenaChoice {
  return selection === 'practice' ? practiceArenaChoice : matchArenaChoice
}

function setSelectStage(next: StageId, animate = true) {
  if (next !== selectStage) {
    selectPreviousStage = animate ? selectStage : next
    selectStage = next
    selectStageChangedAt = animate ? performance.now() : 0
  }
  void preloadStage(next)
}

function syncSelectStage(animate = true) {
  if (selection === 'arcade') {
    setSelectStage(DEFAULT_STAGE, animate)
    return
  }
  const choice = activeArenaChoice()
  setSelectStage(choice === 'random' ? DEFAULT_STAGE : choice, animate)
}

function renderArenaPicker() {
  const show = screen === 'select' && selection !== 'arcade'
  arenaPicker.hidden = !show
  if (!show) return
  const current = activeArenaChoice()
  arenaPickerValue.textContent = current === 'random'
    ? 'Random · Any Philippine arena'
    : `${stageNames[current]} · ${stageMoods[current]}`
  for (const button of arenaOptions.querySelectorAll<HTMLButtonElement>('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.stage === current))
  }
}

function selectArena(choice: ArenaChoice) {
  if (selection === 'practice') {
    practiceArenaChoice = choice
    if (choice !== 'random') {
      practiceStage = choice
      practiceStageControl.value = choice
    }
  } else {
    matchArenaChoice = choice
  }
  syncSelectStage(true)
  renderArenaPicker()
}

function chooseOpponent() {
  choosingOpponent = true
  syncSelectStage(false)
  previewFighter(rival)
  showScreen('select')
}

function backFromSelection() {
  if (choosingOpponent) {
    choosingOpponent = false
    if (matchArenaChoice !== 'random' && stagePick?.stage !== matchArenaChoice) {
      pickMatchStage(matchArenaChoice)
    }
    showScreen('faceoff')
  } else {
    openMenu()
  }
}

function setFighter(fighter: FighterName) {
  if (choosingOpponent) {
    choosingOpponent = false
    rival = fighter
    round = createRound(selected, false, rival)
    pickMatchStage(matchArenaChoice === 'random' ? undefined : matchArenaChoice)
    showScreen('faceoff')
    return
  }
  selected = fighter
  rival = defaultRival(fighter)
  if (selection === 'arcade') {
    arcade = createArcadeRun(fighter, cpuDifficulty)
    openArcadeBout()
  } else if (selection === 'match') {
    round = createRound(fighter, false, rival)
    pickMatchStage(matchArenaChoice === 'random' ? undefined : matchArenaChoice)
    showScreen('faceoff')
  } else {
    const resolvedStage = resolveArenaChoice(practiceArenaChoice)
    practiceStage = resolvedStage
    practiceStageControl.value = resolvedStage
    void preloadStage(resolvedStage)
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

function retryCurrentArcadeBout() {
  if (!arcade) return
  arcade = retryArcadeBout(arcade)
  startMatch()
}

function renderArcadeLadder() {
  const run = arcade
  const visible = Boolean(run) && (screen === 'faceoff' || screen === 'matchResult')
  arcadeLadder.hidden = !visible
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

function pickMatchStage(fixedStage?: StageId) {
  const stage = fixedStage ?? randomStage()
  const pick: StagePick = { stage: null, revealedAt: 0 }
  stagePick = pick
  const pause = preferences.reduced.checked || fixedStage ? 0 : 320
  void Promise.all([preloadStage(stage), new Promise(resolve => setTimeout(resolve, pause))]).then(([ready]) => {
    if (stagePick !== pick) return
    pick.stage = ready ? stage : DEFAULT_STAGE
    pick.revealedAt = performance.now()
    if (screen === 'faceoff') showPickedStage()
  })
}

function showPickedStage() {
  const stage = stagePick?.stage
  detail.textContent = stage ? stageNames[stage] : 'Picking arena…'
  detail.lang = stage ? 'fil' : 'en'
  view.dataset.stagePending = String(!stage)
  const begin = actions.querySelector('button')!
  begin.disabled = !stage
  if (stage && document.activeElement === title) begin.focus({ preventScroll: true })
}

function startMatch() {
  const stage = match?.stage ?? stagePick?.stage
  if (!stage) return
  match = createMatch(selected, rival, stage)
  beginMatchRound()
}

function beginMatchRound() {
  if (!match) return
  round = match.round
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

function preparePractice() {
  round = createRound(selected, true, rival)
  resetHudEffects()
  drill = startDrill()
  const moves = fighters[round.opponent.name].moves
  const previous = practiceMove.value || 'heavy'
  practiceMove.replaceChildren(...(Object.keys(moveKeys) as MoveId[]).map((id) => new Option(moves[id].name, id)))
  practiceMove.value = previous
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

function showSettingsCategory(active: HTMLButtonElement) {
  for (const category of categories) {
    const current = category === active
    category.setAttribute('aria-pressed', String(current))
    get(category.getAttribute('aria-controls')!).hidden = !current
  }
}

function closeSettings() {
  if (practiceStageControl.value !== practiceStage) {
    practiceStageRequest++
    practiceStageControl.value = practiceStage
    practiceStageStatus.textContent = ''
  }
  showScreen(settingsFrom)
}

function showMoves() {
  const { moves } = fighters[selected]
  get('move-heading').textContent = selected + '’s moves'
  const entries = (Object.keys(moveKeys) as MoveId[]).flatMap((id) => {
    const name = document.createElement('dt')
    const keys = document.createElement('dd')
    name.textContent = moves[id].name
    const move = moves[id]
    const category = id === 'antiAir' ? 'anti-air' : move.throwDistance ? 'throw' : move.guard
    keys.textContent = moveKeys[id] + ' · ' + category
    return [name, keys]
  })
  get('moves').replaceChildren(...entries)
  const followup = moves.light.combo!
  get('combo').textContent = 'Combo · Land ' + moves.light.name + ', then press ' + moveKeys[followup] + ' as it connects.'
}

function showRoundHud() {
  get('round-number').textContent = round.practice ? 'Practice' : match ? 'Round ' + match.roundNumber : ''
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
  const active = screen === 'playing' && !round.practice && !koFinish && isDecisiveRound(match, isFinalArcadeBout)
  const urgent = active && (
    round.player.health <= 30 ||
    round.opponent.health <= 30 ||
    secondsLeft(round) <= 15
  )
  audio.setTension(active, urgent)
}

function showScreen(next: Screen, focus = true) {
  screen = next
  resetInput()
  const titleScreen = screen === 'title'
  const preparing = screen === 'home' || screen === 'select' || screen === 'faceoff'
  const settings = screen === 'settings'
  const inFight = screen === 'playing' || screen === 'countdown'
  view.dataset.screen = screen
  wordmark.hidden = !titleScreen
  title.hidden = titleScreen
  title.parentElement!.setAttribute('aria-labelledby', titleScreen ? wordmark.id : title.id)
  get('small-wordmark').hidden = !preparing
  titleTopbar.hidden = !titleScreen
  titleFooter.hidden = !titleScreen
  get('scoreboard').hidden = !inFight
  settingsPanel.hidden = !settings
  if (settings) {
    practiceCategory.hidden = !round.practice
    showSettingsCategory(round.practice ? practiceCategory : displayCategory)
    if (round.practice) showPracticeSettings()
    showMoves()
  }
  drillText.hidden = screen !== 'playing' || !round.practice || trainingMode() !== 'guided'
  if (!drillText.hidden) drillText.textContent = drillInstructions[drill.phase]
  controlsHint.hidden = screen !== 'playing' || !preferences.controlsHint.checked || !drillText.hidden
  if (screen !== 'playing') {
    koFinish = null
    koBanner.hidden = true
  }
  menuButton.hidden = !inFight && !preparing
  get('game-menu-label').textContent = inFight ? 'Menu'
    : screen === 'select' ? 'Back' : screen === 'faceoff' ? 'Change fighter' : 'Settings'
  get('pause-key').hidden = !inFight
  overlay.hidden = screen === 'playing'
  faceoffLines.hidden = screen !== 'faceoff'
  if (screen === 'faceoff') detail.setAttribute('aria-live', 'polite')
  else {
    detail.removeAttribute('aria-live')
    detail.removeAttribute('lang')
    delete view.dataset.stagePending
  }
  get('result-score').hidden = screen !== 'matchResult'
  audio.setActive(inFight, round.practice ? practiceStage : match?.stage)
  updateTensionAudio()
  difficultyPicker.hidden = screen !== 'home'
  fighterPreview.hidden = screen !== 'select'
  chooser.hidden = screen !== 'select'
  arena.tabIndex = screen === 'playing' ? 0 : -1
  showRoundHud()
  renderArcadeLadder()
  renderArenaPicker()

  const goHome: Action = ['Main menu', openMenu]
  if (screen === 'playing') {
    if (focus) arena.focus({ preventScroll: true })
    return
  }
  if (settings) {
    showMessage('Settings', '', [['Back', closeSettings]])
  } else if (titleScreen) {
    showMessage('Sikdo', 'Read the strike, parry the moment, and leave an Echo across the waters and towns of the islands.', [['Play', play], ['Settings', openSettings]])
  } else if (screen === 'home') {
    const arcadeHint = arcadeRecord.clears > 0 || arcadeRecord.bestStreak > 0
      ? `5-arena gauntlet · Best streak ${arcadeRecord.bestStreak} · ${arcadeRecord.clears} ${arcadeRecord.clears === 1 ? 'clear' : 'clears'}`
      : 'Battle through all 5 Philippine arenas in sequence'
    showMessage('Choose a mode', '', [
      ['Arcade Ladder', () => chooseFighter('arcade'), arcadeHint],
      ['Quick Match', () => chooseFighter('match'), `Fight ${difficultyLabels[cpuDifficulty]} CPU · pick rival and arena`],
      ['Practice', () => chooseFighter('practice'), 'Try jumps, moves, and Alingawngaw'],
      ['Title screen', openTitle],
    ])
  } else if (screen === 'select') {
    for (const choice of chooser.querySelectorAll('button')) {
      const name = choice.dataset.fighter as FighterName
      choice.hidden = choosingOpponent && name === selected
      const clearMark = choice.querySelector<HTMLElement>('.fighter-tile-clear')
      if (clearMark) {
        clearMark.hidden = selection !== 'arcade' || !arcadeRecord.clearedFighters.includes(name)
      }
    }
    previewFighter(preview)
    const selectDetail = selection === 'arcade'
      ? '5-arena gauntlet · Lumang Pantalan to Plasa ng Bayan'
      : ''
    showMessage(choosingOpponent ? 'Choose opponent' : 'Choose your fighter', selectDetail)
  } else if (screen === 'faceoff') {
    faceoffLines.replaceChildren(...[round.player.name, round.opponent.name].map(name => {
      const line = document.createElement('p')
      const label = document.createElement('strong')
      const quote = document.createElement('span')
      label.textContent = name
      quote.lang = 'fil'
      quote.textContent = '“' + fighters[name].quote + '”'
      line.dataset.fighter = name
      line.append(label, quote)
      return line
    }))
    showMessage(selected + ' vs ' + round.opponent.name, 'Picking arena…', arcade
      ? [['Begin bout', startMatch], ['Change fighter', () => chooseFighter('arcade')]]
      : [['Begin duel', startMatch], ['Change opponent', chooseOpponent]])
    showPickedStage()
  } else if (screen === 'practice') {
    const mode = trainingMode()
    const move = mode === 'repeat' ? (practiceMove.value as MoveId) : 'heavy'
    const descriptions = {
      guided: round.opponent.name + ' repeats ' + fighters[round.opponent.name].moves.heavy.name + '.',
      stand: 'Practice spacing against an idle opponent.',
      guard: 'The opponent guards and responds to low attacks.',
      repeat: round.opponent.name + ' repeats ' + fighters[round.opponent.name].moves[move].name + '.',
    }
    showMessage(mode === 'guided' ? 'Practice Alingawngaw' : 'Free Practice', descriptions[mode], [
      [mode === 'guided' ? 'Start drill' : 'Start practice', () => showScreen('playing')],
      ['Practice setup', openSettings],
      ['Change Fighter', () => chooseFighter('practice')],
    ])
  } else if (screen === 'countdown') {
    showMessage(String(Math.ceil(countdown / TICKS_PER_SECOND)), 'Round ' + match!.roundNumber)
  } else if (screen === 'paused') {
    showMessage('Paused', '', [
      ['Resume', () => showScreen(pausedFrom)], ['Settings', openSettings], goHome,
    ])
  } else {
    const result = round.result!
    const reason = result.reason === 'knockout' ? 'Knockout' : 'Time expired'
    if (screen === 'matchResult') {
      const { wins, winner } = match!
      const score = document.createElement('strong')
      const player = round.player.name
      const opponent = round.opponent.name
      score.textContent = (wins[player] ?? 0) + '–' + (wins[opponent] ?? 0)
      get('result-score').replaceChildren(player, score, opponent)
      if (arcade) {
        if (arcade.status === 'cleared') {
          const runNote = arcade.continues === 0
            ? 'Undefeated'
            : `${arcade.continues} ${arcade.continues === 1 ? 'retry' : 'retries'}`
          showMessage(
            'Arcade cleared',
            `${player} conquered all ${arcade.bouts.length} arenas · ${runNote} · ${arcadeRecord.clears} ${arcadeRecord.clears === 1 ? 'clear' : 'clears'}`,
            [['New Arcade run', () => setFighter(player)], ['Change fighter', () => chooseFighter('arcade')], goHome],
          )
        } else if (winner === player) {
          showMessage(
            player + ' advances',
            `Bout ${arcade.index} of ${arcade.bouts.length} cleared · Streak ${arcade.streak}`,
            [['Next bout', openArcadeBout], goHome],
          )
        } else {
          const bout = currentArcadeBout(arcade)
          showMessage(
            winner + ' stops the run',
            `Bout ${arcade.index + 1} of ${arcade.bouts.length} · ${stageNames[bout.stage]}`,
            [['Retry bout', retryCurrentArcadeBout], ['Restart ladder', () => setFighter(player)], goHome],
          )
        }
      } else {
        showMessage(winner + ' wins', 'Match result · ' + reason, [
          ['Rematch', startMatch], ['Change fighter', () => chooseFighter('match')], goHome,
        ])
      }
    } else {
      showMessage(result.winner ? result.winner + ' wins round ' + match!.roundNumber : 'Round drawn', reason, [
        [result.winner ? 'Next round' : 'Replay round', continueMatch], goHome,
      ])
    }
  }

  if (!focus) return
  const first = screen === 'select'
    ? chooser.querySelector<HTMLButtonElement>(`[data-fighter="${preview}"]`)
    : actions.querySelector('button')
  const focusTarget = settings || first?.disabled ? title : first ?? title
  focusTarget.focus({ preventScroll: true })
}

function togglePause(focus = true) {
  if (screen === 'playing' || screen === 'countdown') {
    pausedFrom = screen
    showScreen('paused', focus)
  } else if (screen === 'paused') {
    showScreen(pausedFrom, focus)
  }
}

const shortStageNames: Record<StageId, string> = {
  harbor: 'Pantalan',
  market: 'Pamilihan',
  terraces: 'Palayan',
  mill: 'Gilingan',
  plaza: 'Plasa',
}

for (const name of roster) {
  const choice = document.createElement('button')
  const art = document.createElement('span')
  const clearMark = document.createElement('span')
  const label = document.createElement('strong')
  choice.type = 'button'
  choice.dataset.fighter = name
  choice.style.setProperty('--fighter-color', fighters[name].color)
  choice.setAttribute('aria-label', `${name} — ${fighters[name].role}`)
  art.className = 'fighter-tile-art'
  art.setAttribute('aria-hidden', 'true')
  clearMark.className = 'fighter-tile-clear'
  clearMark.setAttribute('aria-hidden', 'true')
  clearMark.title = 'Arcade cleared'
  clearMark.hidden = true
  label.className = 'fighter-tile-name'
  label.textContent = name
  choice.append(art, clearMark, label)
  choice.addEventListener('pointerenter', () => previewFighter(name))
  choice.addEventListener('focus', () => previewFighter(name))
  choice.addEventListener('click', () => setFighter(name))
  chooser.append(choice)
}

chooser.addEventListener('keydown', (event) => {
  const directions: Record<string, GridDirection | undefined> = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
  }
  const direction = directions[event.key]
  if (!direction) return
  const visible = Array.from(chooser.querySelectorAll<HTMLButtonElement>('button')).filter(b => !b.hidden)
  const currentIndex = visible.indexOf(document.activeElement as HTMLButtonElement)
  if (currentIndex === -1) return
  event.preventDefault()
  const firstTop = visible[0].offsetTop
  let columns = 0
  for (const button of visible) {
    if (button.offsetTop === firstTop) columns++
    else break
  }
  const nextIndex = moveGridFocus(visible.length, currentIndex, Math.max(1, columns), direction)
  visible[nextIndex]?.focus()
})

const arenaChoices: ArenaChoice[] = ['random', ...stageIds]
for (const choice of arenaChoices) {
  const button = document.createElement('button')
  const span = document.createElement('span')
  button.type = 'button'
  button.dataset.stage = choice
  button.setAttribute('aria-pressed', 'false')
  if (choice === 'random') {
    span.textContent = 'Random'
    button.title = 'Random — any Philippine arena'
    button.setAttribute('aria-label', 'Random arena')
  } else {
    span.textContent = shortStageNames[choice]
    span.lang = 'fil'
    button.style.setProperty('--stage-thumb', `url("${stageSources[choice]}")`)
    button.title = `${stageNames[choice]} — ${stageMoods[choice]}`
    button.setAttribute('aria-label', `${stageNames[choice]} — ${stageMoods[choice]}`)
  }
  button.addEventListener('click', () => selectArena(choice))
  button.append(span)
  arenaOptions.append(button)
}
for (const category of categories) {
  category.addEventListener('click', () => showSettingsCategory(category))
}
menuButton.addEventListener('click', () => {
  if (screen === 'playing' || screen === 'countdown') togglePause()
  else if (screen === 'select') backFromSelection()
  else if (screen === 'faceoff') chooseFighter(arcade ? 'arcade' : 'match')
  else openSettings()
})
get('reset').addEventListener('click', preparePractice)
for (const id of stageIds) {
  const option = new Option(stageNames[id], id)
  option.lang = 'fil'
  practiceStageControl.add(option)
}
practiceStageControl.value = practiceStage
practiceStageControl.addEventListener('change', async () => {
  const stage = practiceStageControl.value as StageId
  const request = ++practiceStageRequest
  practiceStageStatus.textContent = 'Loading ' + stageNames[stage] + '…'
  const ready = await preloadStage(stage)
  if (request !== practiceStageRequest) return
  if (ready) practiceStage = stage
  else practiceStageControl.value = practiceStage
  practiceStageStatus.textContent = ready ? '' : 'Could not load ' + stageNames[stage] + '. Select it again to retry.'
})
practiceMode.addEventListener('change', preparePractice)
practiceFighter.addEventListener('change', () => {
  rival = practiceFighter.value as FighterName
  preparePractice()
})
practiceMove.addEventListener('change', preparePractice)
chargeButton.addEventListener('click', () => {
  if (round.practice && trainingMode() !== 'guided') {
    round.player.charge = true
    showPracticeSettings()
  }
})

function updateFullscreen() {
  needsResize = true
  fullscreenButton.textContent = document.fullscreenElement === view ? 'Exit fullscreen' : 'Fullscreen'
}

function tryLaunchFullscreen() {
  if (triedLaunchFullscreen || document.fullscreenElement === view || !document.fullscreenEnabled) return
  triedLaunchFullscreen = true
  void changeFullscreen(true, false, true)
}

async function changeFullscreen(enter: boolean, restoreFocus: boolean, silent = false) {
  if (fullscreenButton.disabled) return
  fullscreenButton.disabled = true
  if (!silent) fullscreenNote.hidden = true
  try {
    if (enter) {
      if (!document.fullscreenEnabled) throw new Error('Fullscreen unavailable.')
      await view.requestFullscreen({ navigationUI: 'hide' })
    } else {
      await document.exitFullscreen()
    }
  } catch {
    if (!silent) {
      fullscreenNote.textContent = enter
        ? 'Native fullscreen is unavailable here. Open Sikdo in a browser that allows it.'
        : 'Press Escape to exit fullscreen.'
      fullscreenNote.hidden = false
    }
  } finally {
    updateFullscreen()
    fullscreenButton.disabled = false
    if (restoreFocus) {
      if (screen === 'playing') arena.focus({ preventScroll: true })
      else fullscreenButton.focus({ preventScroll: true })
    }
  }
}

get('fullscreen-row').hidden = !document.fullscreenEnabled
document.addEventListener('fullscreenchange', updateFullscreen)
fullscreenButton.addEventListener('click', () => {
  triedLaunchFullscreen = true
  void changeFullscreen(document.fullscreenElement !== view, true)
})

window.addEventListener('keydown', (event) => {
  if (screen === 'title' && event.code === 'Enter' && event.target === document.body && !event.repeat) {
    event.preventDefault()
    play()
    return
  }
  if (event.code === 'KeyP' || event.code === 'Escape') {
    if ((event.target as HTMLElement).matches('select') || event.repeat) return
    if (event.code === 'Escape' && document.fullscreenElement === view) return
    if (event.code === 'KeyP' && screen !== 'playing' && screen !== 'countdown' && screen !== 'paused') return
    event.preventDefault()
    if (screen === 'settings') closeSettings()
    else if (screen === 'playing' || screen === 'countdown' || screen === 'paused') togglePause()
    else if (screen === 'select') backFromSelection()
    else if (screen === 'faceoff') chooseFighter(arcade ? 'arcade' : 'match')
    else if (screen === 'home') openTitle()
    else if (screen !== 'title') openMenu()
    return
  }
  if (screen !== 'playing' || event.altKey || event.ctrlKey || event.metaKey || !gameKeys.has(event.code)) return
  const target = event.target as HTMLElement
  if (target.matches('select') || (event.code === 'Space' && target.matches('button, input, summary'))) return
  event.preventDefault()
  if (!event.repeat && !held.has(event.code)) {
    pressed.add(event.code)
    const moving = event.code === 'KeyA' ? -1 : event.code === 'KeyD' ? 1 : 0
    if (event.shiftKey && moving) dashRequest = moving
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      if (held.has('KeyA') !== held.has('KeyD')) dashRequest = held.has('KeyA') ? -1 : 1
    }
  }
  held.add(event.code)
})
window.addEventListener('keyup', (event) => held.delete(event.code))
window.addEventListener('blur', () => {
  if (screen === 'playing' || screen === 'countdown') togglePause(false)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (screen === 'playing' || screen === 'countdown')) togglePause(false)
})

function step() {
  if (screen === 'countdown') {
    if (--countdown === 0) {
      audio.play('fight')
      showScreen('playing')
    } else if (countdown % TICKS_PER_SECOND === 0) {
      title.textContent = String(Math.ceil(countdown / TICKS_PER_SECOND))
      audio.play('count')
    }
    return
  }
  const move = held.has('KeyA') === held.has('KeyD') ? 0 : held.has('KeyA') ? -1 : 1
  const input: Input = {
    move,
    dash: dashRequest,
    jump: pressed.has('KeyW'),
    crouch: held.has('KeyS'),
    guard: held.has('KeyL') || pressed.has('KeyL'),
    guardPressed: pressed.has('KeyL'),
    attack: pressed.has('KeyI') ? 'ability' : pressed.has('KeyJ') ? 'light' : pressed.has('KeyK') ? 'heavy' : null,
    echo: pressed.has('Space'),
  }
  const frozen = round.hitstop > 0
  if (frozen) {
    // Attack edges go into the combat buffer. Other actions can wait for the next live tick.
    pressed.delete('KeyI')
    pressed.delete('KeyJ')
    pressed.delete('KeyK')
  } else {
    pressed.clear()
    dashRequest = 0
  }
  const training = trainingMode()
  const opponent = frozen ? idleInput : !round.practice
    ? sparringInput(round, arcade ? currentArcadeBout(arcade).difficulty : cpuDifficulty)
    : training === 'guided' ? practiceInput(round, drill) : freePracticeInput(round, training, practiceMove.value as MoveId)
  const roster = [round.player, round.opponent]
  const sample = ({ x, lift, stride, velocity }: Fighter) => ({ x, lift, stride, velocity })
  previousMotion = frozen ? null : [sample(round.player), sample(round.opponent)]
  const before = roster.map((fighter) => ({
    health: fighter.health, stride: fighter.stride, footwork: fighter.footwork, landing: fighter.landing, dashAge: fighter.dash?.age,
    feedback: fighter.feedback, attack: fighter.attack, phase: attackPhase(fighter.attack), echo: fighter.echo,
  }))
  stepRound(round, input, opponent)
  if (round.hitstop > 0) previousMotion = null
  roster.forEach((fighter, i) => {
    const previous = before[i]
    const defenderMeter = i === 0 ? playerMeter : opponentMeter
    const attackerIndex = i === 0 ? 1 : 0
    const attacker = roster[attackerIndex]
    const attackerMeter = attackerIndex === 0 ? playerMeter : opponentMeter
    if (fighter.feedback && fighter.feedback !== previous.feedback) {
      const { kind, heavy } = fighter.feedback
      audio.play(kind, kind === 'parry' ? fighter.name : attacker.name, heavy)
      if (kind === 'hit') {
        const viaEcho = Boolean(attacker.echo && attackPhase(attacker.echo) === 'active')
        const delta = previous.health - fighter.health
        const dealt = delta > 0
          ? delta
          : viaEcho
            ? Math.round((attacker.echo?.move.damage ?? 0) * .55)
            : attacker.attack?.move.damage ?? 0
        recordComboHit(attackerMeter.comboState, dealt, viaEcho)
        if (previous.phase === 'windup') triggerCallout(attackerMeter.calloutState, 'counter')
      } else if (kind === 'parry') {
        triggerCallout(defenderMeter.calloutState, 'parry')
      } else if (kind === 'block') {
        triggerCallout(defenderMeter.calloutState, 'block')
      }
    }
    if (fighter.echo && fighter.echo !== previous.echo) {
      audio.play('echo', fighter.name)
      triggerCallout(defenderMeter.calloutState, 'echo')
    }
    if (attackPhase(fighter.attack) === 'active' && (previous.phase !== 'active' || fighter.attack !== previous.attack)) {
      const isAbility = fighter.attack?.move === fighters[fighter.name].moves.ability
      audio.play(isAbility ? 'ability' : 'wind', fighter.name)
    }
    if (!frozen && fighter.landing > previous.landing) audio.play('land', fighter.name)
    else if (!frozen) {
      const dash = fighter.dash
      const dashPlant = dash && dash.age === Math.ceil(dash.duration * .79) && dash.age !== previous.dashAge
      if (dashPlant || plantedStep(fighter, previous.footwork, previous.stride)) audio.play('step', fighter.name)
    }
  })
  if (!frozen && round.practice && training === 'guided') {
    const next = updateDrill(drill, round)
    if (next !== drill) drillText.textContent = drillInstructions[next.phase]
    drill = next
  }
  if (round.result && round.hitstop === 0 && match && !koFinish) {
    audio.play('finish')
    if (round.result.reason === 'knockout' && !preferences.reduced.checked) {
      koFinish = {
        startedAt: performance.now(),
        duration: 780,
        label: round.result.winner ? 'K.O.' : 'Double K.O.',
      }
      koBanner.textContent = koFinish.label
      koBanner.hidden = false
      updateTensionAudio()
    } else {
      completeRound()
    }
  } else {
    updateTensionAudio()
  }
}

function completeRound() {
  if (!match) return
  scoreRound(match)
  if (match.status === 'finished' && arcade && match.winner === arcade.player) {
    arcade = advanceArcadeRun(arcade)
    arcadeRecord = applyRunToRecord(arcadeRecord, arcade)
    saveArcadeRecord(arcadeRecord)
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
  const value = String(fighter.health)
  if (text.textContent !== value) {
    text.textContent = value
    bar.setAttribute('aria-valuenow', value)
    bar.style.setProperty('--health', value + '%')
    text.classList.toggle('critical', fighter.health > 0 && fighter.health <= 25)
    bar.classList.toggle('critical', fighter.health > 0 && fighter.health <= 25)
  }
  updateDamageTrail(trailState, fighter.health, dtSeconds, reduced)
  bar.style.setProperty('--trail', trailState.trail.toFixed(1) + '%')

  const ready = String(fighter.charge)
  if (charge.dataset.ready !== ready) {
    charge.dataset.ready = ready
    charge.textContent = fighter.charge ? 'Echo ready' : 'Echo empty'
  }

  const inHitstun = defender.stun > 0 || Boolean(defender.thrown)
  updateComboState(comboState, inHitstun, dtSeconds)
  const showCombo = screen === 'playing' && !koFinish && comboState.count >= 2
  combo.hidden = !showCombo
  if (showCombo) {
    combo.dataset.echo = String(comboState.echo)
    const lingerPct = comboState.active ? 100 : Math.max(0, Math.min(100, (comboState.linger / 1.25) * 100))
    combo.style.setProperty('--linger', lingerPct.toFixed(1) + '%')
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
      hits.textContent = comboState.echo ? 'Hits · Alingawngaw' : 'Hits'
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
        combo.classList.remove('pop')
        void combo.offsetWidth
        combo.classList.add('pop')
      }
    }
  }

  updateCalloutState(calloutState, dtSeconds)
  const showCallout = screen === 'playing' && !koFinish && Boolean(calloutState.kind)
  callout.hidden = !showCallout
  if (showCallout && calloutState.kind) {
    if (meter.lastCalloutSeq !== calloutState.seq) {
      meter.lastCalloutSeq = calloutState.seq
      callout.dataset.kind = calloutState.kind
      callout.textContent = calloutState.label
      if (!reduced) {
        callout.classList.remove('pop')
        void callout.offsetWidth
        callout.classList.add('pop')
      }
    }
  }
}

function frame(now: number) {
  if (needsResize || pixelRatio !== (window.devicePixelRatio || 1)) resizeArena()
  const rawDt = lastWeatherFrame === null ? 1 / 60 : Math.min(50, now - lastWeatherFrame) / 1000
  if (koFinish && match) {
    const elapsedKo = now - koFinish.startedAt
    if (elapsedKo >= koFinish.duration) {
      koFinish = null
      koBanner.hidden = true
      completeRound()
    }
  }
  if (screen === 'playing' || screen === 'countdown') {
    const timeScale = koFinish ? .22 : 1
    accumulated += (lastFrame === null ? 0 : Math.min(100, now - lastFrame)) * timeScale
    lastFrame = now
    while ((screen === 'playing' || screen === 'countdown') && !koFinish && accumulated >= tickLength) {
      accumulated -= tickLength
      const frozen = round.hitstop > 0
      step()
      if (!frozen && round.hitstop > 0) break
    }
  }

  const reduced = preferences.reduced.checked
  if (!reduced && screen !== 'paused' && screen !== 'settings' && !document.hidden && lastWeatherFrame !== null) {
    weatherTime += rawDt * (koFinish ? .22 : 1)
  }
  lastWeatherFrame = now
  const scene = screen === 'settings' ? settingsFrom : screen
  const worldBackdrop = scene === 'title' || scene === 'home'
  if (worldBackdrop && !reduced && screen !== 'settings' && !document.hidden && now >= titleRotateAt) {
    const nextIndex = (stageIds.indexOf(titleStage) + 1) % stageIds.length
    setTitleStage(stageIds[nextIndex], now)
  }
  const stage = worldBackdrop ? titleStage
    : scene === 'select' ? selectStage
      : scene === 'faceoff' ? stagePick?.stage ?? DEFAULT_STAGE
        : round.practice ? practiceStage : match?.stage ?? DEFAULT_STAGE
  const previousStage = worldBackdrop ? titlePreviousStage
    : scene === 'select' ? selectPreviousStage
      : DEFAULT_STAGE
  const reveal = !reduced && worldBackdrop && titleStage !== titlePreviousStage
    ? 1 - (1 - Math.max(0, Math.min(1, (now - titleStageChangedAt) / TITLE_FADE_MS))) ** 3
    : !reduced && scene === 'select' && selectStage !== selectPreviousStage && selectStageChangedAt > 0
      ? 1 - (1 - Math.max(0, Math.min(1, (now - selectStageChangedAt) / 320))) ** 3
      : !reduced && scene === 'faceoff' && stagePick?.stage
        ? 1 - (1 - Math.max(0, Math.min(1, (now - stagePick.revealedAt) / 320))) ** 3
        : 1
  if (arena.dataset.stage !== stage) {
    arena.dataset.stage = stage
    arena.setAttribute('aria-label', stageNames[stage] + ' fighting arena')
  }
  drawArena(canvas, round, {
    hitboxes: hitboxes.checked && screen === 'playing',
    reduced,
    stage,
    previousStage,
    stageReveal: reveal,
    koProgress: koFinish ? Math.min(1, (now - koFinish.startedAt) / koFinish.duration) : undefined,
    weatherTime: reduced ? undefined : weatherTime,
    motion: screen === 'playing' && previousMotion
      ? { previous: previousMotion, progress: Math.min(1, accumulated / tickLength) }
      : undefined,
    scene: scene === 'title' || scene === 'home' || scene === 'select' || scene === 'faceoff' || scene === 'matchResult' ? scene : 'duel',
    featured: scene === 'select' ? preview : match?.winner ?? round.result?.winner,
  })
  const hudDt = screen === 'paused' || screen === 'settings' ? 0 : rawDt
  renderFighter(round.player, round.opponent, playerMeter, hudDt, reduced)
  renderFighter(round.opponent, round.player, opponentMeter, hudDt, reduced)
  controlsHint.hidden = screen !== 'playing' || !preferences.controlsHint.checked || !drillText.hidden || Boolean(koFinish)
  controlsHintEcho.dataset.ready = String(round.player.charge)
  const time = round.practice ? '—' : String(secondsLeft(round))
  if (timer.value !== time) timer.value = time
  requestAnimationFrame(frame)
}

preferences.reduced.checked = window.matchMedia('(prefers-reduced-motion: reduce)').matches
for (const [key, input] of Object.entries(preferences)) {
  try {
    const saved = localStorage.getItem('sikdo:' + key)
    if (saved !== null) input.checked = saved === 'true'
  } catch {
    // Settings still work in this session when storage is unavailable.
  }
  input.addEventListener('change', () => {
    try { localStorage.setItem('sikdo:' + key, String(input.checked)) } catch { /* session only */ }
    audio.effects = preferences.effects.checked
    audio.ambience = preferences.ambience.checked
    audio.unlock()
    audio.levels()
  })
}
audio.effects = preferences.effects.checked
audio.ambience = preferences.ambience.checked
const onFirstGesture = () => {
  audio.unlock()
  tryLaunchFullscreen()
}
window.addEventListener('pointerdown', onFirstGesture, { once: true })
window.addEventListener('keydown', onFirstGesture, { once: true })
if (document.fullscreenEnabled && document.fullscreenElement !== view) {
  void view.requestFullscreen({ navigationUI: 'hide' }).then(() => {
    triedLaunchFullscreen = true
    updateFullscreen()
  }).catch(() => {
    // Browsers normally require a user gesture; onFirstGesture will enter fullscreen automatically.
  })
}
const titleStageButtons = stageIds.map(id => {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.stage = id
  button.setAttribute('aria-label', 'Preview ' + stageNames[id])
  button.title = stageNames[id]
  button.addEventListener('click', () => setTitleStage(id))
  return button
})
titleStagesNav.replaceChildren(...titleStageButtons)

function setTitleStage(next: StageId, now = performance.now()) {
  if (next !== titleStage) {
    titlePreviousStage = titleStage
    titleStage = next
    titleStageChangedAt = now
  }
  titleRotateAt = now + TITLE_ROTATE_MS
  titleStageName.textContent = stageNames[titleStage]
  titleStageMood.textContent = stageMoods[titleStage]
  for (const button of titleStageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.stage === titleStage))
  }
  void preloadStage(titleStage)
  const upcoming = stageIds[(stageIds.indexOf(titleStage) + 1) % stageIds.length]
  void preloadStage(upcoming)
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
    const quickMatchHint = actions.querySelectorAll('button span')[1]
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

setTitleStage(DEFAULT_STAGE)
showScreen('title', false)
requestAnimationFrame(frame)
