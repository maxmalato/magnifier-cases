import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { splitNote } from './enigma.ts'
import { locales } from './i18n.ts'
import { clueTexts } from './party-cake/texts.ts'
import { themeKit } from './kit.ts'
import { enigmaSymbols } from './party-cake/symbols.ts'
import { partyCake } from './party-cake/theme.ts'

const { symbolName } = themeKit('party-cake')

/** O maior número de pedaços previsto na proposta (Perito e Lenda). */
const MAX_PARTS = 4

describe('bilhete rasgado: cortar o texto', () => {
  it('exemplo da proposta: 3 pedaços parecidos, o 1º é o começo', () => {
    const text = 'A Bia e o Tião passaram a tarde toda comigo. Então não levaram o bolo.'
    const pieces = splitNote(text, 3)
    expect(pieces).toHaveLength(3)
    expect(pieces.join(' ')).toBe(text)
    expect(pieces[0]?.startsWith('A Bia')).toBe(true)
    expect(pieces.at(-1)?.endsWith('bolo.')).toBe(true)
  })

  it('sempre entre palavras, nenhum pedaço vazio, juntar devolve o texto', () => {
    const word = fc.stringMatching(/^[A-Za-zÀ-ú.,!?]{1,12}$/)
    fc.assert(
      fc.property(
        fc.array(word, { minLength: 1, maxLength: 30 }),
        fc.integer({ min: 1, max: MAX_PARTS }),
        (words, parts) => {
          fc.pre(words.length >= parts)
          const text = words.join(' ')
          const pieces = splitNote(text, parts)
          expect(pieces).toHaveLength(parts)
          expect(pieces.every((p) => p.length > 0 && p === p.trim())).toBe(true)
          expect(pieces.join(' ')).toBe(text)
        },
      ),
    )
  })

  it('texto curto demais ou número de pedaços inválido é erro', () => {
    expect(() => splitNote('Oi.', 2)).toThrow(RangeError)
    expect(() => splitNote('Uma frase qualquer.', 0)).toThrow(RangeError)
  })

  it.each(locales)('toda pista do tema tem palavras para %s pedaços (%s)', (locale) => {
    const short = Object.entries(clueTexts[locale]).flatMap(([key, text]) =>
      [text.one, text.other]
        .filter((t) => t !== undefined)
        .filter(
          (t) =>
            t
              .replace(/\{[^}]+\}/g, 'X')
              .split(/\s+/)
              .filter(Boolean).length < MAX_PARTS,
        )
        .map((t) => `${key}: ${t}`),
    )
    expect(short).toEqual([])
  })
})

describe('cadeado de símbolos', () => {
  it('o tema entrega ao motor os mesmos símbolos, na mesma ordem', () => {
    expect(partyCake.symbols).toEqual([...enigmaSymbols])
  })

  it('6 símbolos, com nome nos dois idiomas, todos diferentes', () => {
    expect(enigmaSymbols).toHaveLength(6)
    for (const locale of locales) {
      const names = enigmaSymbols.map((s) => symbolName(s, locale))
      expect(new Set(names).size).toBe(names.length)
    }
    expect(symbolName('star', 'pt-BR')).toBe('Estrela')
    expect(symbolName('balloon', 'en')).toBe('Balloon')
  })
})
