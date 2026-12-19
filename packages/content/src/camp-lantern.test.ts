// Tema camp-lantern (v1.4, docs/v1.4-proposal.md): elenco e fichas da proposta, textos completos
// nos dois idiomas com as mesmas chaves e marcadores do bolo, e integração com o gerador do motor
// (toda carta gerada tem texto). O texto montado com os nomes do acampamento entra no passo 2,
// quando os formatadores passam a receber o tema.
import { difficulties, generateMystery, type ClueCard } from '@magnifier-cases/engine'
import { describe, expect, it } from 'vitest'
import { campNames } from './camp-lantern/names.ts'
import { campSymbols } from './camp-lantern/symbols.ts'
import { campClueTexts } from './camp-lantern/texts.ts'
import { campLantern } from './camp-lantern/theme.ts'
import { campThemeTexts } from './camp-lantern/ui.ts'
import { locales } from './i18n.ts'
import { clueTexts } from './party-cake/texts.ts'
import { partyCake } from './party-cake/theme.ts'
import { themeTexts } from './party-cake/ui.ts'

const placeholders = (text: string | undefined) =>
  [...(text ?? '').matchAll(/\{(\w+)/g)].map((m) => m[1]).sort()

/** Chaves que não dependem do elenco nem das características: iguais nos dois temas. */
const isGeneric = (key: string) =>
  !/^(trait|evidence|motive|symbol)\./.test(key) &&
  !/^story\.hideout\./.test(key) &&
  !/^clue\.trait\./.test(key)

describe('tema camp-lantern', () => {
  it('tem os 10 suspeitos e os 10 lugares da proposta, com as fichas aprovadas', () => {
    expect(campLantern.id).toBe('camp-lantern')
    expect(campLantern.suspects.map((s) => [s.id, s.traits])).toEqual([
      ['monitor-lena', ['hat', 'whistle', 'bag']],
      ['cook-juca', ['glasses', 'boots']],
      ['ranger-nina', ['hat', 'boots', 'binoculars']],
      ['rabbit-fuba', ['animal', 'reach-high']],
      ['scout-teo', ['bag', 'whistle', 'muddy']],
      ['birder-celeste', ['hat', 'glasses', 'binoculars']],
      ['rower-iara', ['boots', 'muddy', 'reach-high']],
      ['dog-farol', ['animal', 'bag', 'muddy']],
      ['owl-pipoca', ['animal', 'glasses', 'reach-high']],
      ['photographer-kaua', ['glasses', 'bag', 'whistle']],
    ])
    expect(campLantern.places.map((p) => [p.id, p.traits])).toEqual([
      ['lake-shore', ['water', 'sand']],
      ['campfire', ['smoke', 'stones']],
      ['big-tent', ['roof', 'sand']],
      ['stone-trail', ['stones', 'leaves']],
      ['treehouse', ['roof', 'wood', 'leaves']],
      ['camp-kitchen', ['roof', 'smoke', 'wood']],
      ['wood-bridge', ['wood', 'water']],
      ['waterfall', ['water', 'stones']],
      ['canoe-shed', ['roof', 'water', 'wood']],
      ['flag-hill', ['leaves', 'sand']],
    ])
    expect(campLantern.traits.filter((t) => t.domain === 'suspect')).toHaveLength(9)
    expect(campLantern.traits.filter((t) => t.domain === 'place')).toHaveLength(7)
    expect(campLantern.symbols).toEqual([...campSymbols])
  })

  it('nenhum nome repete os do bolo, e todo item tem nome nos dois idiomas', () => {
    const cakeIds = new Set([...partyCake.suspects, ...partyCake.places].map((i) => i.id))
    for (const item of [...campLantern.suspects, ...campLantern.places])
      expect(cakeIds.has(item.id), item.id).toBe(false)
    for (const locale of locales) {
      const keys = [...campLantern.suspects, ...campLantern.places].map((i) => i.nameKey)
      expect(Object.keys(campNames[locale]).sort()).toEqual([...keys, 'place.square'].sort())
    }
  })

  it('tem as mesmas chaves de texto do bolo (fora as do elenco e das características)', () => {
    for (const locale of locales) {
      expect(Object.keys(campClueTexts[locale]).filter(isGeneric).sort()).toEqual(
        [
          ...Object.keys(clueTexts[locale]).filter(isGeneric),
          // os modelos de pista são do tema: trocam os do bolo pelos do acampamento
        ]
          .filter((k) => !partyCake.templates.some((t) => t.textKey === k))
          .concat(campLantern.templates.map((t) => t.textKey))
          .sort(),
      )
      expect(Object.keys(campThemeTexts[locale]).filter(isGeneric).sort()).toEqual(
        Object.keys(themeTexts[locale]).filter(isGeneric).sort(),
      )
    }
  })

  it('todo modelo tem texto nos dois idiomas, com os mesmos marcadores', () => {
    for (const t of campLantern.templates) {
      const pt = campClueTexts['pt-BR'][t.textKey]
      const en = campClueTexts.en[t.textKey]
      expect(pt, t.textKey).toBeDefined()
      expect(en, t.textKey).toBeDefined()
      expect(placeholders(en?.other)).toEqual(placeholders(pt?.other))
      expect(Boolean(en?.one)).toBe(Boolean(pt?.one))
      if (t.effectKind.startsWith('only')) expect(pt?.one).toBeUndefined()
      if (t.effectKind === 'none')
        expect(placeholders(pt?.other).every((p) => p === 'source')).toBe(true)
    }
  })

  it('cada característica tem nome, evidência, as pistas dos três estilos e, se for de lugar, a frase do esconderijo', () => {
    for (const locale of locales)
      for (const trait of campLantern.traits) {
        expect(campThemeTexts[locale][trait.nameKey], `${trait.id} ${locale}`).toBeTruthy()
        expect(campThemeTexts[locale][`evidence.${trait.id}`], `${trait.id} ${locale}`).toBeTruthy()
        for (const p of ['has', 'lacks'])
          for (const style of ['', '.clear', '.mystery']) {
            const key = `clue.trait.${trait.id}.${p}${style}`
            const text = campClueTexts[locale][key]
            expect(text, `${key} ${locale}`).toBeDefined()
            // indícios não citam nomes do elenco: a equipe cruza com as fichas
            expect(placeholders(text?.other)).toEqual([])
          }
        if (trait.domain === 'place')
          expect(placeholders(campThemeTexts[locale][`story.hideout.${trait.id}`])).toEqual([
            'culprit',
            'hideout',
          ])
      }
  })

  it('cada suspeito tem um motivo que só cita o culpado, e cada símbolo tem nome', () => {
    for (const locale of locales) {
      for (const suspect of campLantern.suspects)
        expect(placeholders(campThemeTexts[locale][`motive.${suspect.id}`])).toEqual(['culprit'])
      for (const symbol of campSymbols)
        expect(campThemeTexts[locale][`symbol.${symbol}`], `${symbol} ${locale}`).toBeTruthy()
    }
  })

  it('as chaves genéricas têm os mesmos marcadores do bolo', () => {
    for (const locale of locales) {
      for (const [key, text] of Object.entries(campThemeTexts[locale]).filter(([k]) =>
        isGeneric(k),
      ))
        expect(placeholders(text), `${key} ${locale}`).toEqual(
          placeholders(themeTexts[locale][key]),
        )
      for (const [key, text] of Object.entries(campClueTexts[locale]).filter(
        ([k]) => isGeneric(k) && k in clueTexts[locale],
      ))
        expect(placeholders(text.other), `${key} ${locale}`).toEqual(
          placeholders(clueTexts[locale][key]?.other),
        )
    }
  })

  it('nenhum texto fala do bolo ou da festa', () => {
    const cake = /\b(bolo|festa|cake|party)\b/i
    for (const locale of locales) {
      const all = [
        ...Object.values(campThemeTexts[locale]),
        ...Object.values(campClueTexts[locale]).flatMap((t) => [t.one ?? '', t.other]),
      ]
      expect(all.filter((text) => cake.test(text))).toEqual([])
    }
  })

  it('cartas geradas em todos os níveis têm texto nos dois idiomas, com marcadores da própria carta', () => {
    for (const params of difficulties) {
      for (let seed = 0; seed < 40; seed++) {
        const mystery = generateMystery(params, campLantern, seed)
        for (const card of mystery.cards as ClueCard[]) {
          for (const locale of locales) {
            const text = campClueTexts[locale][card.textKey]
            expect(text, `${card.textKey} ${locale}`).toBeDefined()
            const slots = new Set(['source', ...Object.keys(card.slots)])
            for (const mark of placeholders(text?.other))
              expect(slots.has(mark as string), `${card.textKey} ${mark}`).toBe(true)
          }
        }
      }
    }
  })
})
