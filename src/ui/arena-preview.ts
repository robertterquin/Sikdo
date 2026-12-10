import '../styles/style.css'
import '../styles/arena-preview.css'
import { arenaCatalog, type ArenaPreview, type ArenaPreviewChoice } from './arena-catalog'
import { createArenaChoices, createFighterChoices } from './arena-components'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const mode = get<HTMLSelectElement>('preview-mode')
const fieldset = get<HTMLFieldSetElement>('arena-fieldset')
const homeButton = get<HTMLButtonElement>('preview-home')
const scene = get('arena-scene')
const image = get<HTMLImageElement>('arena-image')
let fighterHome: ArenaPreview = arenaCatalog.find(arena => arena.owner === 'Lira')!
let manualChoice: ArenaPreviewChoice = fighterHome.id

get('fighter-options').replaceChildren(...createFighterChoices(arena => {
  fighterHome = arena
  render()
}))
get('arena-options-preview').replaceChildren(...createArenaChoices(choice => {
  manualChoice = choice
  render()
}))

function render() {
  const homeMode = mode.value === 'arcade' || mode.value === 'survival'
  const guest = mode.value === 'guest'
  // A fixed host fixture illustrates the locked state without overwriting manual selection.
  const choice = homeMode ? fighterHome.id : guest ? 'harbor' : manualChoice
  const arena = arenaCatalog.find(arena => arena.id === choice)
  const reference = arenaCatalog.find(source => source.id === arena?.referenceId)
  const portrait = get<HTMLImageElement>('fighter-portrait')
  portrait.src = fighterHome.portrait
  get('fighter-name').textContent = fighterHome.owner
  get('fighter-role').textContent = fighterHome.role
  get('fighter-home').textContent = fighterHome.name
  homeButton.hidden = homeMode || guest
  get('mode-note').textContent = homeMode
    ? 'The arena preview follows your fighter’s home ground.'
    : guest ? 'The host chooses the arena. You can still browse fighters.'
      : 'Browse fighters freely. Your arena stays selected until you change it.'
  get('arena-selection').hidden = homeMode
  fieldset.disabled = guest
  get('arena-picker-note').textContent = guest ? 'Host selection · Arena choices are locked.' : 'Choose any arena, with any fighter.'
  fieldset.querySelectorAll<HTMLInputElement>('input').forEach(input => { input.checked = input.value === choice })
  scene.dataset.theme = choice
  get('arena-random-art').hidden = Boolean(arena)
  image.hidden = !arena
  if (arena) image.src = arena.image
  get('arena-name').textContent = arena?.name ?? 'Every corner of the islands'
  get('arena-name').lang = arena ? 'fil' : 'en'
  get('arena-mood').textContent = arena?.mood ?? 'Let the next destination surprise you.'
  get('arena-owner').textContent = arena ? `Home of ${arena.owner}` : 'Random arena'
  get('arena-edition').textContent = reference ? 'New arena' : ''
  get('arena-description').textContent = arena?.description ?? 'All ten home arenas are in the pool. Every fighter can face off on any ground.'
  get('arena-art-label').textContent = reference ? 'Placeholder art · Theme study' : arena ? 'Arena preview' : 'Random'
  get('arena-art-note').textContent = reference ? `Temporary artwork from ${reference.name}.` : ''
  get('arena-art-note').hidden = !reference
  get('selection-summary').textContent = `${fighterHome.owner} · ${arena?.name ?? 'Random arena'}${guest ? ' · Selected by host' : ''}`
}

image.addEventListener('error', () => {
  image.hidden = true
  get('arena-art-label').textContent = 'Artwork unavailable · Color study'
})
mode.addEventListener('change', render)
homeButton.addEventListener('click', () => {
  manualChoice = fighterHome.id
  render()
  scene.focus()
})
render()
