// História da revelação (v1.3): frases montadas só com os fatos da `Reveal`, sem sobra de
// marcador, curtas e sem citar nada falso (culpado, esconderijo e lugares batem com a solução).
import {
  difficultyOf,
  endGame,
  newGame,
  viewFor,
  type GameState,
  type Reveal,
} from '@magnifier-cases/engine'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { themeKit } from './kit.ts'
import { themeIds, themes, type ThemeId } from './themes.ts'
import { locales } from './i18n.ts'
import { partyCake } from './party-cake/theme.ts'
import { themeTexts } from './party-cake/ui.ts'
import type { EndPhase } from './story.ts'

const { formatItem, storyLines } = themeKit('party-cake')

const phases: readonly EndPhase[] = ['won', 'timeout', 'exhausted', 'ended']

/** Revelação de uma partida encerrada, sem nenhuma carta aberta ou com todas abertas. */
function revealFor(seed: number, opened: 'none' | 'all', themeId: ThemeId = 'party-cake'): Reveal {
  let state: GameState = newGame({
    params: difficultyOf('investigator'),
    theme: themes[themeId].pack,
    seats: ['seat-1', 'seat-2', 'seat-3'],
    seed,
  })
  if (opened === 'all')
    state = {
      ...state,
      cards: state.cards.map((c, i) => ({
        ...c,
        opened: true,
        openedAtAction: i + 1,
        openedBySeat: 'seat-1',
      })),
    }
  const ended = endGame(state)
  const reveal = ended.ok ? viewFor(ended.state).reveal : undefined
  if (!reveal) throw new Error('partida sem revelação')
  return reveal
}

describe('história da revelação', () => {
  it('monta de 3 a 5 frases sem marcador sobrando, nos dois casos', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 2 ** 31 }),
        fc.constantFrom(...phases),
        fc.constantFrom('none', 'all' as const),
        fc.constantFrom(...themeIds),
        (seed, phase, opened, themeId) => {
          const reveal = revealFor(seed, opened, themeId)
          for (const locale of locales) {
            const lines = themeKit(themeId).storyLines(reveal, phase, locale, '16:30')
            expect(lines.length).toBeGreaterThanOrEqual(3)
            expect(lines.length).toBeLessThanOrEqual(5)
            // o tamanho dos modelos fica no teste de leitura (as listas contam como uma palavra)
            for (const line of lines) expect(line).not.toMatch(/[{}]/)
            // a frase das provas tem no máximo duas evidências, então cabe em 12 palavras,
            // contando como o teste de leitura (o ":" separa as frases)
            const found = reveal.story.evidence.length > 0 ? lines.at(-2) : undefined
            for (const part of found?.split(/(?<=[.:])\s+/) ?? [])
              expect(part.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(12)
          }
        },
      ),
      { numRuns: 60 },
    )
  })

  it('só cita o culpado, o esconderijo e os lugares da rota do culpado, nos dois casos', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 2 ** 31 }),
        fc.constantFrom(...themeIds),
        (seed, id) => {
          const { formatItem, nameOf, storyLines, content } = themeKit(id)
          const reveal = revealFor(seed, 'none', id)
          const { culpritId: suspectId, hideoutId: placeId } = reveal.solution
          const allowedPlaces = new Set([
            placeId,
            ...reveal.story.culpritRoute,
            ...(reveal.story.missedSource?.type === 'place' ? [reveal.story.missedSource.id] : []),
          ])
          const allowedSuspects = new Set([
            suspectId,
            ...(reveal.story.missedSource?.type === 'suspect'
              ? [reveal.story.missedSource.id]
              : []),
          ])
          for (const locale of locales) {
            const text = storyLines(reveal, 'timeout', locale, '18:00').join(' ')
            expect(text).toContain(nameOf(suspectId, locale))
            expect(text).toContain(formatItem(placeId, locale, 'in'))
            for (const place of content.pack.places)
              if (!allowedPlaces.has(place.id))
                expect(text).not.toContain(formatItem(place.id, locale, 'in'))
            for (const suspect of content.pack.suspects)
              if (!allowedSuspects.has(suspect.id))
                expect(text).not.toContain(nameOf(suspect.id, locale))
          }
        },
      ),
      { numRuns: 60 },
    )
  })

  it('mostra as evidências achadas; sem elas, a pista que faltava', () => {
    const reveal = revealFor(7, 'none')
    const withEvidence: Reveal = {
      ...reveal,
      story: {
        ...reveal.story,
        evidence: [
          { cardId: 'a', trait: 'bow', domain: 'suspect', source: { type: 'place', id: 'school' } },
          { cardId: 'b', trait: 'water', domain: 'place', source: { type: 'place', id: 'school' } },
        ],
      },
    }
    expect(storyLines(withEvidence, 'won', 'pt-BR', '16:30')).toContain(
      'Vocês juntaram as provas: fita colorida e caixa molhada.',
    )
    expect(storyLines(withEvidence, 'won', 'en', '16:30')).toContain(
      'You put the evidence together: colorful ribbon and wet box.',
    )
    const missed: Reveal = {
      ...reveal,
      story: { ...reveal.story, evidence: [], missedSource: { type: 'place', id: 'bakery' } },
    }
    expect(storyLines(missed, 'timeout', 'pt-BR', '18:00')).toContain(
      'A pista da Padaria mostrava a verdade.',
    )
    const nothing: Reveal = {
      ...reveal,
      story: { ...reveal.story, evidence: [], missedSource: null },
    }
    expect(storyLines(nothing, 'timeout', 'pt-BR', '18:00')).toHaveLength(
      reveal.story.culpritRoute.length > 0 ? 4 : 3,
    )
  })

  it('usa a frase do esconderijo com a característica, ou a simples sem ela', () => {
    const reveal = revealFor(11, 'none')
    const place = formatItem(reveal.solution.hideoutId, 'pt-BR', 'in')
    const who = formatItem(reveal.solution.culpritId, 'pt-BR')
    const culprit = who.charAt(0).toLocaleUpperCase('pt-BR') + who.slice(1)
    const grass: Reveal = { ...reveal, story: { ...reveal.story, hideoutTrait: 'grass' } }
    expect(storyLines(grass, 'ended', 'pt-BR', '')).toContain(
      `${culprit} escondeu o bolo ${place}, na grama.`,
    )
    const plain: Reveal = { ...reveal, story: { ...reveal.story, hideoutTrait: null } }
    expect(storyLines(plain, 'ended', 'pt-BR', '')).toContain(
      `${culprit} escondeu o bolo ${place}.`,
    )
  })

  it('põe a hora só na vitória', () => {
    const reveal = revealFor(3, 'none')
    expect(storyLines(reveal, 'won', 'pt-BR', '15:30').at(-1)).toBe(
      'Vocês acharam o bolo às 15:30. A festa foi um sucesso!',
    )
    expect(storyLines(reveal, 'timeout', 'en', '18:00').at(-1)).not.toContain('18:00')
  })

  it('tem frase de esconderijo para toda característica de lugar com evidência', () => {
    const placeTraits = partyCake.traits.filter((t) => t.domain === 'place').map((t) => t.id)
    for (const locale of locales)
      for (const trait of placeTraits)
        expect(themeTexts[locale][`story.hideout.${trait}`]).toBeTruthy()
  })
})
