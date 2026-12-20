// Tema party-cake: elenco das regras (seção 3), textos completos nos dois idiomas e integração
// com o gerador do motor (todas as cartas geradas viram texto sem sobra de marcador).
import { difficulties, generateMystery, type ClueCard } from '@magnifier-cases/engine'
import { describe, expect, it } from 'vitest'
import { themeKit } from './kit.ts'
import { locales } from './i18n.ts'
import { clueTexts } from './party-cake/texts.ts'
import { partyCake } from './party-cake/theme.ts'
import { themeTexts } from './party-cake/ui.ts'

/** Textos da nova dinâmica (docs/new-dynamics.md): indícios de cada característica e pistas-guia. */
const { nameOf, renderClue } = themeKit('party-cake')

const traitClueKeys = [
  ...partyCake.traits.flatMap((t) =>
    ['has', 'lacks'].flatMap((p) => [
      `clue.trait.${t.id}.${p}`,
      `clue.trait.${t.id}.${p}.clear`,
      `clue.trait.${t.id}.${p}.mystery`,
    ]),
  ),
  'clue.lead-place',
]

/** Textos da v1.1 (docs/v1.1-proposal.md), com os marcadores de cada um (chaves do motor). */
const v11ClueKeys: Readonly<Record<string, readonly string[]>> = {
  'clue.lead-suspect.who': ['suspects'],
  'clue.lead-suspect.where': ['suspects'],
  'clue.link.culprit-visited.witness': ['places'],
  'clue.link.culprit-visited.note': ['places'],
  'clue.fact.visitors.guestbook': ['places', 'suspects'],
  'clue.fact.visitors.poster': ['places', 'suspects'],
  'clue.link.hideout-on-route.witness': ['suspects'],
  'clue.link.hideout-on-route.note': ['suspects'],
  'clue.fact.route.own': ['places'],
  'clue.fact.route.note': ['places', 'suspects'],
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort()

describe('tema party-cake', () => {
  it('tem os 10 suspeitos e os 10 lugares das regras', () => {
    expect(partyCake.suspects.map((s) => s.id)).toEqual([
      'baker-ze',
      'miss-lucia',
      'dog-biscuit',
      'mail-tiao',
      'teacher-rita',
      'cat-cleo',
      'gardener-nando',
      'skater-bia',
      'vet-caio',
      'parrot-pipa',
    ])
    expect(partyCake.places.map((p) => p.id)).toEqual([
      'bakery',
      'school',
      'market',
      'post-office',
      'lucia-backyard',
      'bandstand',
      'library',
      'fountain',
      'ball-field',
      'fair',
    ])
  })

  it('todo modelo tem texto nos dois idiomas, com os mesmos marcadores', () => {
    for (const t of partyCake.templates) {
      const pt = clueTexts['pt-BR'][t.textKey]
      const en = clueTexts.en[t.textKey]
      expect(pt, t.textKey).toBeDefined()
      expect(en, t.textKey).toBeDefined()
      expect(placeholders(en?.other ?? '')).toEqual(placeholders(pt?.other ?? ''))
      expect(Boolean(en?.one)).toBe(Boolean(pt?.one))
      // pistas de grupo (only-*) nunca têm um item só: não precisam da forma singular
      if (t.effectKind.startsWith('only')) expect(pt?.one).toBeUndefined()
      // ruído não cita suspeitos nem lugares além da própria origem
      if (t.effectKind === 'none')
        expect(placeholders(pt?.other ?? '').every((p) => p === 'source')).toBe(true)
    }
    // nenhum texto sobrando sem modelo
    for (const locale of locales)
      expect(Object.keys(clueTexts[locale]).sort()).toEqual(
        [
          ...partyCake.templates.map((t) => t.textKey),
          ...traitClueKeys,
          ...Object.keys(v11ClueKeys),
        ].sort(),
      )
  })

  it('fichas aprovadas: cada característica tem nome e as duas pistas, nos dois idiomas', () => {
    expect(partyCake.traits.filter((t) => t.domain === 'suspect')).toHaveLength(9)
    expect(partyCake.traits.filter((t) => t.domain === 'place')).toHaveLength(7)
    for (const locale of locales) {
      for (const trait of partyCake.traits)
        expect(themeTexts[locale][trait.nameKey], `${trait.nameKey} ${locale}`).toBeDefined()
      for (const key of traitClueKeys) {
        const text = clueTexts[locale][key]
        expect(text, `${key} ${locale}`).toBeDefined()
        // indícios não citam nomes do elenco: a equipe cruza com as fichas
        if (key.startsWith('clue.trait.')) expect(placeholders(text?.other ?? '')).toEqual([])
      }
      // pistas-guia citam só o alvo
      expect(placeholders(clueTexts[locale]['clue.lead-place']?.other ?? '')).toEqual(['places'])
      for (const q of ['who', 'where'])
        expect(placeholders(clueTexts[locale][`clue.lead-suspect.${q}`]?.other ?? '')).toEqual([
          'suspects',
        ])
    }
  })

  it('v1.1: pistas que se combinam e perguntas têm texto nos dois idiomas, com os marcadores certos', () => {
    for (const locale of locales) {
      for (const [key, slots] of Object.entries(v11ClueKeys)) {
        const text = clueTexts[locale][key]
        expect(text, `${key} ${locale}`).toBeDefined()
        // uma frase só para qualquer tamanho de lista: a ligação cita um item, o fato uma lista
        expect(text?.one, key).toBeUndefined()
        expect(placeholders(text?.other ?? ''), `${key} ${locale}`).toEqual(slots)
      }
      for (const q of ['who', 'where'])
        for (const key of [`theme.question.${q}`, `theme.question.${q}Hint`])
          expect(themeTexts[locale][key], `${key} ${locale}`).toBeDefined()
    }
  })

  it('o exemplo da proposta fecha a resposta (Dona Lúcia na Biblioteca)', () => {
    const has = (id: string, trait: string) =>
      [...partyCake.suspects, ...partyCake.places].find((i) => i.id === id)?.traits.includes(trait)
    let suspects = ['baker-ze', 'miss-lucia', 'dog-biscuit', 'gardener-nando', 'parrot-pipa']
    suspects = suspects.filter((id) => has(id, 'dirt-hands')) // terra no pano
    suspects = suspects.filter((id) => !has(id, 'animal')) // não era bicho
    suspects = suspects.filter((id) => id !== 'gardener-nando') // álibi do Vovô Nando
    expect(suspects).toEqual(['miss-lucia'])
    let places = ['lucia-backyard', 'ball-field', 'bakery', 'library', 'bandstand']
    places = places.filter((id) => has(id, 'roof')) // com telhado
    places = places.filter((id) => !has(id, 'food-smell')) // sem cheiro de comida
    expect(places).toEqual(['library'])
  })

  it('cartas geradas em todos os níveis viram texto nos dois idiomas, citando só os itens da carta', () => {
    const everyone = [...partyCake.suspects, ...partyCake.places].map((i) => i.id)
    for (const params of difficulties) {
      for (let seed = 0; seed < 40; seed++) {
        const mystery = generateMystery(params, partyCake, seed)
        for (const card of mystery.cards as ClueCard[]) {
          const allowed = new Set([
            card.source.id,
            ...(card.slots.suspects ?? []),
            ...(card.slots.places ?? []),
          ])
          for (const locale of locales) {
            const text = renderClue(card, locale)
            expect(text).not.toMatch(/[{}]/)
            expect(text.charAt(0)).toBe(text.charAt(0).toLocaleUpperCase(locale))
            // a carta diz exatamente o efeito: nenhum outro item aparece no texto
            for (const id of everyone)
              if (!allowed.has(id))
                expect(text, `${card.textKey} ${locale}`).not.toContain(nameOf(id, locale))
            // todo item do efeito aparece no texto
            for (const id of [...(card.slots.suspects ?? []), ...(card.slots.places ?? [])])
              expect(text).toContain(nameOf(id, locale))
          }
        }
      }
    }
  })
})

describe('textos da v1.3 (docs/v1.3-proposal.md)', () => {
  const marks = (text: string | undefined) =>
    [...(text ?? '').matchAll(/\{(\w+)/g)].map((m) => m[1]).sort()

  it('cada característica tem uma evidência, nos dois idiomas', () => {
    for (const locale of locales)
      for (const trait of partyCake.traits)
        expect(themeTexts[locale][`evidence.${trait.id}`], `${trait.id} ${locale}`).toBeTruthy()
  })

  it('cada suspeito tem um motivo, que só cita o próprio culpado', () => {
    for (const locale of locales)
      for (const suspect of partyCake.suspects)
        expect(
          marks(themeTexts[locale][`motive.${suspect.id}`]),
          `${suspect.id} ${locale}`,
        ).toEqual(['culprit'])
  })

  it('o esconderijo tem uma frase por característica de lugar, e as frases têm os marcadores certos', () => {
    const expected: Record<string, string[]> = {
      'story.route': ['culprit', 'places'],
      'story.hideout': ['culprit', 'hideout'],
      'story.found': ['evidence'],
      'story.missed': ['source'],
      'story.end.won': ['time'],
      'story.end.timeout': ['culprit'],
      'story.end.exhausted': ['culprit'],
      'story.end.ended': [],
      ...Object.fromEntries(
        partyCake.traits
          .filter((t) => t.domain === 'place')
          .map((t) => [`story.hideout.${t.id}`, ['culprit', 'hideout']]),
      ),
    }
    for (const locale of locales)
      for (const [key, slots] of Object.entries(expected))
        expect(marks(themeTexts[locale][key]), `${key} ${locale}`).toEqual(slots)
  })
})
