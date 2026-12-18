import { describe, expect, it } from 'vitest'
import { askedTitle, askParams, effectSummary, suggestionText } from './text.ts'

describe('resumo do efeito da pista', () => {
  it('descarta, grupo e ruído nos dois idiomas', () => {
    expect(effectSummary({ kind: 'exclude-places', ids: ['market'] }, 'pt-BR')).toBe(
      'Descarta: o Mercado.',
    )
    expect(
      effectSummary({ kind: 'only-suspects', ids: ['dog-biscuit', 'cat-cleo'] }, 'pt-BR'),
    ).toBe('É um destes: o Biscoito ou a Cleo.')
    expect(effectSummary({ kind: 'none' }, 'en')).toBe('It does not change the notebook.')
    expect(effectSummary({ kind: 'exclude-suspects', ids: ['baker-ze', 'vet-caio'] }, 'en')).toBe(
      'Rules out: Mr. Zé and Dr. Caio.',
    )
  })
})

describe('perguntas do interrogatório (v1.1)', () => {
  it('título da resposta nos dois idiomas', () => {
    expect(askedTitle('miss-lucia', 'where', 'pt-BR')).toBe('Dona Lúcia, onde você esteve hoje?')
    expect(askedTitle('miss-lucia', 'who', 'en')).toBe('Miss Lúcia, did you see anyone?')
  })

  it('a quem perguntar: "à" em português, sem preposição em inglês', () => {
    expect(askParams('cat-cleo', 'who', 'pt-BR')).toEqual({
      name: 'a Cleo',
      nameTo: 'à Cleo',
      question: 'Viu alguém?',
    })
    expect(askParams('cat-cleo', 'where', 'en').nameTo).toBe('Cleo')
  })

  it('sugestão do online com e sem a pergunta', () => {
    expect(suggestionText({ kind: 'suspect', id: 'cat-cleo', question: 'where' }, 'pt-BR')).toBe(
      'perguntar à Cleo “Onde você esteve hoje?”',
    )
    expect(suggestionText({ kind: 'suspect', id: 'cat-cleo', question: 'where' }, 'en')).toBe(
      'ask Cleo “Where were you today?”',
    )
    expect(suggestionText({ kind: 'suspect', id: 'cat-cleo' }, 'pt-BR')).toBe('interrogar a Cleo')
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
    expect(suggestionText(answer, 'pt-BR', note)).toBe('B, A')
    expect(suggestionText(answer, 'pt-BR', lock)).toBe('Lua, Vela')
    expect(suggestionText(answer, 'en', lock)).toBe('Moon, Candle')
    expect(suggestionText(answer, 'en')).toBe('2, 1')
  })
})
