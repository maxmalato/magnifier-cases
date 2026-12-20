// v1.3 (docs/v1.3-proposal.md): desafio do dia (semente pela data e pelo nível), prova do caso
// na acusação (só o selo; nunca muda vitória nem tempo) e fatos da história na revelação (nada
// falso: tudo bate com a solução).
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { dailySeed, isDailyDate } from './daily.ts'
import { difficultyOf } from './data.ts'
import { evidenceDomain, proofFits } from './evidence.ts'
import { generateMystery } from './generator.ts'
import { endGame, legalActions, newGame, transition, viewFor } from './game.ts'
import { levelIds } from './schema.ts'
import { testTheme } from './testing.ts'
import type { Action, ClueCard, GameState, Proof } from './types.ts'

const SEATS = ['seat-1', 'seat-2']
type Level = (typeof levelIds)[number]

const gameOf = (level: Level, seed: number, seats = SEATS) =>
  newGame({ params: difficultyOf(level), theme: testTheme, seats, seed })

/** Abre as cartas pedidas (como se a equipe tivesse aberto), na ordem dada. */
function withOpened(state: GameState, ids: readonly string[]): GameState {
  return {
    ...state,
    cards: state.cards.map((c): ClueCard => {
      const at = ids.indexOf(c.id)
      return at < 0 ? c : { ...c, opened: true, openedAtAction: at + 1, openedBySeat: 'seat-1' }
    }),
  }
}

const includes = (card: ClueCard, id: string) =>
  'ids' in card.effect && (card.effect.ids as readonly string[]).includes(id)

/** Uma evidência de suspeito e uma de lugar que apontam a solução (se o mistério tiver). */
function proofCards(state: GameState): { suspect: ClueCard; place: ClueCard } | null {
  const suspect = state.cards.find(
    (c) => evidenceDomain(c) === 'suspect' && includes(c, state.solution.culpritId),
  )
  const place = state.cards.find(
    (c) => evidenceDomain(c) === 'place' && includes(c, state.solution.hideoutId),
  )
  return suspect && place ? { suspect, place } : null
}

/** Primeiro mistério (a partir da semente) que tem evidência para provar o caso. */
function provable(level: Level = 'apprentice', from = 1): { state: GameState; proof: Proof } {
  for (let seed = from; seed < from + 500; seed++) {
    const fresh = gameOf(level, seed)
    const found = proofCards(fresh)
    if (!found) continue
    const state = withOpened(fresh, [found.suspect.id, found.place.id])
    return { state, proof: { suspectCardId: found.suspect.id, placeCardId: found.place.id } }
  }
  throw new Error('nenhum mistério com evidências')
}

const accuse = (suspectId: string, placeId: string, proof?: Proof): Action => ({
  type: 'accuse',
  suspectId,
  placeId,
  ...(proof ? { proof } : {}),
})

describe('desafio do dia', () => {
  it('aceita só datas do calendário no formato AAAA-MM-DD', () => {
    expect(isDailyDate('2026-12-18')).toBe(true)
    expect(isDailyDate('2028-02-29')).toBe(true)
    expect(isDailyDate('2027-02-29')).toBe(false)
    expect(isDailyDate('2026-02-30')).toBe(false)
    expect(isDailyDate('2026-13-01')).toBe(false)
    expect(isDailyDate('18/12/2026')).toBe(false)
    expect(isDailyDate('2026-12-18T10:00')).toBe(false)
    expect(() => dailySeed('2026-02-30', 'apprentice')).toThrow(RangeError)
  })

  it('mesma data e mesmo nível, mesma semente; um ano de desafios sem repetir semente', () => {
    expect(dailySeed('2026-12-18', 'expert')).toBe(dailySeed('2026-12-18', 'expert'))
    const seeds = new Set<number>()
    for (let day = 0; day < 365; day++) {
      const month = Math.floor(day / 28) % 12
      const date = `2027-${String(month + 1).padStart(2, '0')}-${String((day % 28) + 1).padStart(2, '0')}`
      for (const level of levelIds) seeds.add(dailySeed(`${date}`, level))
    }
    // 336 datas distintas (12 × 28) nos 4 níveis
    expect(seeds.size).toBe(12 * 28 * levelIds.length)
  })

  it('v1.4: sem caso, a semente é a mesma da v1.3; cada caso tem a sua', () => {
    // números da v1.3 (antes de o caso entrar na conta): o desafio do bolo não muda
    expect(dailySeed('2026-12-18', 'expert')).toBe(1885328904)
    expect(dailySeed('2026-12-19', 'apprentice')).toBe(4150715473)
    const plain = dailySeed('2026-12-19', 'apprentice')
    const camp = dailySeed('2026-12-19', 'apprentice', 'camp-lantern')
    expect(camp).toBe(dailySeed('2026-12-19', 'apprentice', 'camp-lantern'))
    expect(camp).not.toBe(plain)
    expect(dailySeed('2026-12-19', 'apprentice', 'other-case')).not.toBe(camp)
  })

  it('o mistério do dia é o mesmo com qualquer equipe (2 ou 6 assentos)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...levelIds),
        fc.integer({ min: 0, max: 364 }),
        (level, offset) => {
          const day = String((offset % 28) + 1).padStart(2, '0')
          const month = String((offset % 12) + 1).padStart(2, '0')
          const seed = dailySeed(`2027-${month}-${day}`, level)
          const two = gameOf(level, seed)
          const six = gameOf(level, seed, ['a', 'b', 'c', 'd', 'e', 'f'])
          expect(six.solution).toEqual(two.solution)
          expect(six.cards).toEqual(two.cards)
          expect(generateMystery(difficultyOf(level), testTheme, seed).cards).toEqual(two.cards)
        },
      ),
      { numRuns: 40 },
    )
  })
})

describe('provar o caso', () => {
  it('acusar certo provando dá o selo; sem provar, vence igual, sem selo', () => {
    const { state, proof } = provable()
    const { culpritId, hideoutId } = state.solution
    const seat = { seat: state.activeSeat }
    const proved = transition(state, accuse(culpritId, hideoutId, proof), seat)
    const plain = transition(state, accuse(culpritId, hideoutId), seat)
    if (!proved.ok || !plain.ok) throw new Error('acusação certa recusada')
    expect(proved.state.phase).toBe('won')
    expect(plain.state.phase).toBe('won')
    expect(viewFor(proved.state).reveal?.proved).toBe(true)
    expect(viewFor(plain.state).reveal?.proved).toBe(false)
    expect(proved.state.actionsLeft).toBe(plain.state.actionsLeft)
  })

  it('recusa prova com carta fechada, com as metades trocadas ou sem evidência', () => {
    const { state, proof } = provable()
    const { culpritId, hideoutId } = state.solution
    const closed = state.cards.find((c) => !c.opened)
    const notEvidence = state.cards.find((c) => evidenceDomain(c) === null)
    const bad: Proof[] = [
      { suspectCardId: proof.placeCardId, placeCardId: proof.suspectCardId },
      { ...proof, suspectCardId: closed?.id ?? 'nada' },
      { ...proof, placeCardId: 'carta-que-nao-existe' },
    ]
    if (notEvidence) bad.push({ ...proof, suspectCardId: notEvidence.id })
    for (const p of bad) {
      const opened = notEvidence
        ? withOpened(state, [proof.suspectCardId, proof.placeCardId, notEvidence.id])
        : state
      const result = transition(opened, accuse(culpritId, hideoutId, p), {
        seat: opened.activeSeat,
      })
      expect(result.ok ? 'aceita' : result.reason).toBe('invalid-proof')
    }
  })

  it('a prova nunca muda a vitória, o tempo nem os erros (acusação certa ou errada)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...levelIds),
        fc.integer({ min: 1, max: 5000 }),
        fc.nat(),
        fc.nat(),
        (level, from, s, p) => {
          const { state, proof } = provable(level, from)
          const suspectId = state.cast.suspects[s % state.cast.suspects.length] as string
          const placeId = state.cast.places[p % state.cast.places.length] as string
          const seat = { seat: state.activeSeat }
          const a = transition(state, accuse(suspectId, placeId, proof), seat)
          const b = transition(state, accuse(suspectId, placeId), seat)
          expect(a.ok).toBe(b.ok)
          if (!a.ok || !b.ok) return
          expect(a.state.phase).toBe(b.state.phase)
          expect(a.state.actionsLeft).toBe(b.state.actionsLeft)
          expect(a.state.wrongAccusations).toEqual(b.state.wrongAccusations)
          // errada: a prova não fica guardada
          if (a.state.phase !== 'won') expect(a.state.proof).toBeUndefined()
        },
      ),
      { numRuns: 60 },
    )
  })

  it('o formato da prova não depende da solução (nada a aprender pela recusa)', () => {
    const { state, proof } = provable()
    // trocar a solução não muda o que a prova aceita no formato
    const other = { ...state, solution: { culpritId: 'x', hideoutId: 'y' } }
    expect(proofFits(other, proof)).toBe(proofFits(state, proof))
  })
})

describe('história na revelação', () => {
  it('os fatos sempre batem com a solução e com as cartas', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...levelIds),
        fc.integer({ min: 0, max: 2 ** 32 - 1 }),
        fc.array(fc.nat(), { maxLength: 10 }),
        (level, seed, choices) => {
          let state = gameOf(level, seed)
          for (const choice of choices) {
            if (state.phase !== 'playing') break
            const options = legalActions(viewFor(state))
            const action = options[choice % options.length]
            if (!action) break
            const result = transition(state, action, { seat: state.activeSeat })
            if (!result.ok) throw new Error(result.reason)
            state = result.state
          }
          if (state.phase === 'playing') {
            const ended = endGame(state)
            if (!ended.ok) throw new Error(ended.reason)
            state = ended.state
          }
          const story = viewFor(state).reveal?.story
          if (!story) throw new Error('revelação sem história')
          const { culpritId, hideoutId } = state.solution
          // a rota é do mapa de visitas do culpado, que sempre passa pelo esconderijo
          expect(state.oracle.story?.culpritRoute).toContain(hideoutId)
          expect(story.culpritRoute).not.toContain(hideoutId)
          for (const id of story.culpritRoute) expect(state.cast.places).toContain(id)
          // a característica é mesmo do esconderijo
          const traits = testTheme.places.find((p) => p.id === hideoutId)?.traits ?? []
          if (story.hideoutTrait !== null) expect(traits).toContain(story.hideoutTrait)
          // evidências: abertas, "tem" e apontando a solução; no máximo uma de cada tipo, e
          // a primeira aberta daquele tipo
          for (const e of story.evidence) {
            const card = state.cards.find((c) => c.id === e.cardId)
            expect(card?.opened).toBe(true)
            const domain = card && evidenceDomain(card)
            expect(domain).not.toBeNull()
            expect(e.domain).toBe(domain)
            if (card)
              expect(includes(card, domain === 'suspect' ? culpritId : hideoutId)).toBe(true)
            const first = state.cards
              .filter(
                (c) =>
                  c.opened &&
                  evidenceDomain(c) === e.domain &&
                  includes(c, e.domain === 'suspect' ? culpritId : hideoutId),
              )
              .sort((a, b) => (a.openedAtAction ?? 0) - (b.openedAtAction ?? 0))[0]
            expect(first?.id).toBe(e.cardId)
          }
          expect(story.evidence.length).toBeLessThanOrEqual(2)
          expect(new Set(story.evidence.map((e) => e.domain)).size).toBe(story.evidence.length)
          // a pista que faltou é uma das que bastavam e ficou fechada
          if (story.missedSource) {
            const missed = state.cards.find(
              (c) => JSON.stringify(c.source) === JSON.stringify(story.missedSource),
            )
            expect(missed?.opened).toBe(false)
            expect(state.oracle.keyCardIds).toContain(missed?.id)
          } else {
            for (const id of state.oracle.keyCardIds)
              expect(state.cards.find((c) => c.id === id)?.opened).toBe(true)
          }
        },
      ),
      { numRuns: 120 },
    )
  })

  it('durante a partida, nada da história nem da prova aparece na visão', () => {
    const { state } = provable()
    const text = JSON.stringify(viewFor(state))
    expect(text).not.toMatch(/"story"|"proved"|"culpritRoute"|"hideoutTrait"|"proof"/)
  })
})
