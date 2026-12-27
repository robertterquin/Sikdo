import type { NewFighter } from './catalog'
import type { FighterArt } from './art'
import type { Style } from './motion'

const art = import.meta.glob<FighterArt>('./art/*.ts', { eager: true, import: 'default' })
const styles = import.meta.glob<Style>('./styles/*.ts', { eager: true, import: 'default' })

// The registry holds URLs and drawing coordinates only. The scene chooses what to decode.
export function illustration(name: NewFighter) {
  return art['./art/' + name + '.ts']
}

export function choreography(name: NewFighter) {
  return styles['./styles/' + name + '.ts']
}

export function byFighter<T>(entry: (name: NewFighter) => T): Record<NewFighter, T> {
  return { Pio: entry('Pio'), Maya: entry('Maya'), Badong: entry('Badong'), Nena: entry('Nena'), Isko: entry('Isko') }
}
