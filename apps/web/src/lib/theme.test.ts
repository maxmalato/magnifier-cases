import { describe, expect, it } from 'vitest'
import { themeFrom } from './theme.ts'

describe('caso da partida nas telas (v1.4)', () => {
  it('segue o caso a cada chamada; sem caso ou caso desconhecido, o original', () => {
    let current: string | undefined
    const kit = themeFrom(() => current)
    expect(kit.id).toBe('party-cake')
    expect(kit.formatItem('square', 'pt-BR', 'in')).toBe('na Praça')
    current = 'camp-lantern'
    expect(kit.id).toBe('camp-lantern')
    expect(kit.formatItem('square', 'pt-BR', 'in')).toBe('na Clareira')
    // funções tiradas do kit (como as telas fazem) também seguem o caso
    const { nameOf } = kit
    expect(nameOf('owl-pipoca', 'pt-BR')).toBe('Pipoca')
    current = 'circus'
    expect(kit.id).toBe('party-cake')
  })
})
