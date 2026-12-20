// Leitura fácil (regras, seção 12): frases curtas. As listas de nomes ("o Seu Zé, a Bia e o
// Tião") contam como uma palavra só, porque o tamanho delas vem da própria pista. Decisão de
// 14/12/2026 (público principal jovem e adulto): até 12 palavras por frase, e até 16 nas pistas
// misteriosas do Perito e da Lenda (chaves terminadas em ".mystery").
import { describe, expect, it } from 'vitest'
import { campClueTexts } from './camp-lantern/texts.ts'
import { campThemeTexts } from './camp-lantern/ui.ts'
import { locales } from './i18n.ts'
import { clueTexts } from './party-cake/texts.ts'
import { themeTexts } from './party-cake/ui.ts'

/** Textos de cada tema (v1.4: o bolo e o acampamento). */
const themes = [
  { id: 'party-cake', clues: clueTexts, ui: themeTexts },
  { id: 'camp-lantern', clues: campClueTexts, ui: campThemeTexts },
] as const
const cases = themes.flatMap((theme) => locales.map((locale) => [theme.id, locale, theme] as const))

/** Máximo de palavras por frase, sem contar o tamanho das listas. */
const MAX_WORDS = 12
const MAX_WORDS_MYSTERY = 16

function longSentences(text: string, max = MAX_WORDS): string[] {
  const frame = text.replace(/\{[^}]+\}/g, 'X')
  return frame
    .split(/(?<=[.!?:])\s+/)
    .filter((sentence) => sentence.split(/\s+/).filter(Boolean).length > max)
}

describe('leitura fácil', () => {
  it.each(cases)('as frases das pistas são curtas (%s, %s)', (_id, locale, theme) => {
    const long = Object.entries(theme.clues[locale]).flatMap(([key, text]) =>
      [text.one, text.other]
        .filter((x) => x !== undefined)
        .flatMap((t) => longSentences(t, key.endsWith('.mystery') ? MAX_WORDS_MYSTERY : MAX_WORDS)),
    )
    expect(long).toEqual([])
  })

  it.each(cases)('as frases do tema são curtas (%s, %s)', (_id, locale, theme) => {
    expect(Object.values(theme.ui[locale]).flatMap((t) => longSentences(t))).toEqual([])
  })
})
