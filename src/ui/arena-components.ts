import { arenaCatalog, fighterOrder, type ArenaPreviewChoice, type ArenaPreview } from './arena-catalog'

function choiceInput(group: string, value: string, label: string) {
  const input = document.createElement('input')
  input.type = 'radio'
  input.name = group
  input.value = value
  input.setAttribute('aria-label', label)
  return input
}

export function createFighterChoices(onChange: (arena: ArenaPreview) => void) {
  return fighterOrder.map(name => {
    const arena = arenaCatalog.find(arena => arena.owner === name)!
    const label = document.createElement('label')
    label.className = 'arena-fighter-choice'
    label.dataset.fighter = name
    const input = choiceInput('preview-fighter', name, `${name}, home arena ${arena.name}`)
    input.checked = name === 'Lira'
    input.addEventListener('change', () => onChange(arena))
    const art = document.createElement('span')
    art.className = 'arena-fighter-art'
    art.setAttribute('aria-hidden', 'true')
    const text = document.createElement('span')
    text.className = 'arena-fighter-name'
    text.textContent = name
    label.append(input, art, text)
    return label
  })
}

export function createArenaChoices(onChange: (choice: ArenaPreviewChoice) => void) {
  return (['random', ...arenaCatalog] as const).map(arena => {
    const random = arena === 'random'
    const id = random ? 'random' : arena.id
    const label = document.createElement('label')
    label.className = 'arena-choice'
    label.dataset.theme = id
    const input = choiceInput('preview-arena', id, random ? 'Random, any of ten arenas' : `${arena.name}, home of ${arena.owner}${arena.referenceId ? ', new arena, placeholder art' : ''}`)
    input.addEventListener('change', () => onChange(id))
    const art = document.createElement('span')
    art.className = 'arena-choice-art'
    art.setAttribute('aria-hidden', 'true')
    if (!random) art.style.backgroundImage = `url("${arena.image}")`
    const name = document.createElement('span')
    name.className = 'arena-choice-name'
    name.lang = random ? 'en' : 'fil'
    name.textContent = random ? 'Random' : arena.name
    const owner = document.createElement('span')
    owner.className = 'arena-choice-owner'
    owner.textContent = random ? 'Any of ten arenas' : `Home of ${arena.owner}`
    label.append(input, art, name, owner)
    if (!random && arena.referenceId) {
      const badge = document.createElement('span')
      badge.className = 'arena-choice-badge'
      badge.textContent = 'New · Study'
      label.append(badge)
    }
    return label
  })
}
