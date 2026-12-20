// Registro dos casos (v1.4): cada caso tem ficha e textos, o id da ficha é o do registro, o
// caso original continua com o desafio do dia de antes e o kit usa os nomes do caso pedido.
import { dailySeed, difficulties, newGame, viewFor } from '@magnifier-cases/engine'
import { describe, expect, it } from 'vitest'
import { locales } from './i18n.ts'
import { themeKit } from './kit.ts'
import { tutorial } from './party-cake/tutorial.ts'
import { defaultThemeId, isThemeId, themeDailySeed, themeIdOr, themeIds, themes } from './themes.ts'

describe('registro dos casos', () => {
  it('tem o bolo (original, primeiro) e o acampamento, com o id da ficha igual ao do registro', () => {
    expect(themeIds).toEqual(['party-cake', 'camp-lantern'])
    expect(defaultThemeId).toBe('party-cake')
    for (const id of themeIds) expect(themes[id].pack.id).toBe(id)
  })

  it('aceita só ids conhecidos; o que falta ou é desconhecido vira o caso original', () => {
    expect(isThemeId('camp-lantern')).toBe(true)
    expect(isThemeId('circus')).toBe(false)
    expect(isThemeId(undefined)).toBe(false)
    expect(themeIdOr('camp-lantern')).toBe('camp-lantern')
    expect(themeIdOr('circus')).toBe('party-cake')
    expect(themeIdOr(undefined)).toBe('party-cake')
    expect(themeKit(undefined).id).toBe('party-cake')
  })

  it('o treino continua no bolo', () => {
    expect(tutorial.themeId).toBe('party-cake')
  })

  it('desafio do dia: o bolo mantém a semente da v1.3; o acampamento tem a sua', () => {
    for (const level of difficulties.map((d) => d.id)) {
      expect(themeDailySeed('2026-12-19', level, 'party-cake')).toBe(dailySeed('2026-12-19', level))
      expect(themeDailySeed('2026-12-19', level, 'camp-lantern')).not.toBe(
        themeDailySeed('2026-12-19', level, 'party-cake'),
      )
    }
  })

  it('o kit usa os nomes do caso pedido, inclusive o do ponto de partida', () => {
    expect(themeKit('party-cake').formatItem('square', 'pt-BR', 'in')).toBe('na Praça')
    expect(themeKit('camp-lantern').formatItem('square', 'pt-BR', 'in')).toBe('na Clareira')
    expect(themeKit('camp-lantern').formatItem('owl-pipoca', 'pt-BR', 'by')).toBe('pela Pipoca')
    expect(themeKit('camp-lantern').titleOf('owl-pipoca', 'en')).toBe('Pipoca, the owl')
    // um caso não conhece o elenco do outro
    expect(() => themeKit('party-cake').nameOf('owl-pipoca', 'pt-BR')).toThrow(RangeError)
    expect(() => themeKit('camp-lantern').nameOf('baker-ze', 'pt-BR')).toThrow(RangeError)
  })

  it('relógio e prova falam do evento e do objeto de cada caso', () => {
    const cake = themeKit('party-cake')
    const camp = themeKit('camp-lantern')
    expect(cake.themeText('theme.clockLeft.other', 'pt-BR', {}, { n: 4, deadline: '18:00' })).toBe(
      'Restam 4 ações até a festa das 18:00',
    )
    expect(camp.themeText('theme.clockLeft.one', 'en', {}, { deadline: '18:00' })).toBe(
      '1 action left until the 18:00 star hike',
    )
    expect(
      camp.themeText('theme.clockTitle', 'pt-BR', {}, { start: '14:00', deadline: '18:00' }),
    ).toBe('Começa às 14:00, caminhada às 18:00')
    expect(camp.themeText('theme.provePlace', 'pt-BR', { place: ['campfire'] })).toBe(
      'Qual evidência mostra a lanterna na Fogueira?',
    )
    expect(cake.themeText('theme.provePlace', 'en', { place: ['bakery'] })).toBe(
      'Which evidence shows the cake at the Bakery?',
    )
  })

  it('uma partida de cada caso diz o caso na visão e tem todos os textos', () => {
    for (const id of themeIds) {
      const kit = themeKit(id)
      for (const params of difficulties)
        for (let seed = 1; seed <= 10; seed++) {
          const state = newGame({ params, theme: kit.content.pack, seats: ['a', 'b'], seed })
          const view = viewFor(state)
          expect(view.themeId).toBe(id)
          for (const locale of locales) {
            kit.themeText('theme.title', locale)
            for (const card of state.cards) expect(kit.renderClue(card, locale)).not.toMatch(/[{}]/)
            for (const symbol of kit.content.pack.symbols) kit.symbolName(symbol, locale)
          }
        }
    }
  })
})
