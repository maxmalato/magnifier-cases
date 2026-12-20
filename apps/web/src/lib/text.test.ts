import { describe, expect, it } from 'vitest'
import { themeKit } from '@magnifier-cases/content'
import { askedTitle, askParams, effectSummary, suggestionText } from './text.ts'

// os textos esperados são os do caso original (bolo)
const cake = themeKit('party-cake')

describe('resumo do efeito da pista', () => {
  it('descarta, grupo e ruído nos dois idiomas', () => {
    expect(effectSummary(cake, { kind: 'exclude-places', ids: ['market'] }, 'pt-BR')).toBe(
      'Descarta: o Mercado.',
    )
    expect(
      effectSummary(cake, { kind: 'only-suspects', ids: ['dog-biscuit', 'cat-cleo'] }, 'pt-BR'),
    ).toBe('É um destes: o Biscoito ou a Cleo.')
    expect(effectSummary(cake, { kind: 'none' }, 'en')).toBe('It does not change the notebook.')
    expect(
      effectSummary(cake, { kind: 'exclude-suspects', ids: ['baker-ze', 'vet-caio'] }, 'en'),
    ).toBe('Rules out: Mr. Zé and Dr. Caio.')
  })
})

describe('perguntas do interrogatório (v1.1)', () => {
  it('título da resposta nos dois idiomas', () => {
    expect(askedTitle(cake, 'miss-lucia', 'where', 'pt-BR')).toBe(
      'Dona Lúcia, onde você esteve hoje?',
    )
    expect(askedTitle(cake, 'miss-lucia', 'who', 'en')).toBe('Miss Lúcia, did you see anyone?')
  })

  it('a quem perguntar: "à" em português, sem preposição em inglês', () => {
    expect(askParams(cake, 'cat-cleo', 'who', 'pt-BR')).toEqual({
      name: 'a Cleo',
      nameTo: 'à Cleo',
      question: 'Viu alguém?',
    })
    expect(askParams(cake, 'cat-cleo', 'where', 'en').nameTo).toBe('Cleo')
  })

  it('sugestão do online com e sem a pergunta', () => {
    expect(
      suggestionText(cake, { kind: 'suspect', id: 'cat-cleo', question: 'where' }, 'pt-BR'),
    ).toBe('perguntar à Cleo “Onde você esteve hoje?”')
    expect(suggestionText(cake, { kind: 'suspect', id: 'cat-cleo', question: 'where' }, 'en')).toBe(
      'ask Cleo “Where were you today?”',
    )
    expect(suggestionText(cake, { kind: 'suspect', id: 'cat-cleo' }, 'pt-BR')).toBe(
      'interrogar a Cleo',
    )
  })

  it('sugestão de resposta do enigma: letras no bilhete, símbolos no cadeado', () => {
    const note = {
      kind: 'note' as const,
      pieces: [
        { part: 1, top: 'zigzag' as const, bottom: 'straight' as const },
        { part: 0, top: 'straight' as const, bottom: 'zigzag' as const },
      ],
    }
    const lock = {
      kind: 'lock' as const,
      wheels: [
        { sequence: ['star', 'moon', 'star'], options: ['cake', 'moon', 'star', 'flower'] },
        { sequence: ['cake', 'cake', 'candle'], options: ['candle', 'cake', 'moon', 'star'] },
      ],
    }
    const answer = { kind: 'answer' as const, answer: [1, 0] }
    expect(suggestionText(cake, answer, 'pt-BR', note)).toBe('B, A')
    expect(suggestionText(cake, answer, 'pt-BR', lock)).toBe('Lua, Vela')
    expect(suggestionText(cake, answer, 'en', lock)).toBe('Moon, Candle')
    expect(suggestionText(cake, answer, 'en')).toBe('2, 1')
  })
})
