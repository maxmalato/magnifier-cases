// Propriedades do motor ao longo de partidas aleatórias (spec, seção 11): a solução sempre
// pertence aos candidatos, candidatos nunca aumentam, transition nunca muta a entrada e a
// mesma semente com as mesmas ações gera o mesmo resultado. v1.2: metade das partidas tem
// enigmas, e as escolhas incluem respostas certas e erradas.
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { difficultyOf } from './data.ts'
import { solvePuzzle } from './enigma.ts'
import { legalActions, newGame, transition, viewFor } from './game.ts'
import { candidates } from './rules.ts'
import { levelIds } from './schema.ts'
import { deepFreeze, testTheme, withEnigmas } from './testing.ts'
import type { Action, GameEvent, GameState, PublicView } from './types.ts'

const SEATS = ['seat-1', 'seat-2', 'seat-3']

type Level = (typeof levelIds)[number]
const paramsOf = (level: Level, enigmas: boolean) =>
  enigmas ? withEnigmas(level) : difficultyOf(level)

/** Ações para escolher: as legais e, com enigma, a resposta certa e uma errada. */
function optionsOf(view: PublicView): Action[] {
  const options = legalActions(view)
  const right = view.enigma && solvePuzzle(view.enigma.puzzle)
  if (right)
    options.push({ type: 'solve', answer: right }, { type: 'solve', answer: [...right].reverse() })
  return options
}

/** Joga uma partida escolhendo, a cada passo, uma ação legal pelos números da lista. */
function playOut(level: Level, seed: number, choices: readonly number[], enigmas = false) {
  let state = newGame({ params: paramsOf(level, enigmas), theme: testTheme, seats: SEATS, seed })
  const history: {
    before: GameState
    action: Action
    after: GameState
    events: readonly GameEvent[]
  }[] = []
  for (const choice of choices) {
    if (state.phase !== 'playing') break
    const options = optionsOf(viewFor(state))
    const action = options[choice % options.length]
    if (!action) break
    const before = deepFreeze(state)
    const result = transition(before, action, { seat: state.activeSeat })
    if (!result.ok) throw new Error(`ação legal recusada: ${result.reason}`)
    history.push({ before, action, after: result.state, events: result.events })
    state = result.state
  }
  return { state, history }
}

const gameArb = fc.record({
  level: fc.constantFrom(...levelIds),
  seed: fc.integer({ min: 0, max: 2 ** 32 - 1 }),
  choices: fc.array(fc.nat(), { minLength: 1, maxLength: 15 }),
  enigmas: fc.boolean(),
})

describe('propriedades da partida', () => {
  it('a solução sempre pertence aos candidatos', () => {
    fc.assert(
      fc.property(gameArb, ({ level, seed, choices, enigmas }) => {
        const { history } = playOut(level, seed, choices, enigmas)
        for (const { after } of history) {
          const lists = candidates(after)
          expect(lists.suspects).toContain(after.solution.culpritId)
          expect(lists.places).toContain(after.solution.hideoutId)
        }
      }),
      { numRuns: 200 },
    )
  })

  it('candidatos nunca aumentam', () => {
    fc.assert(
      fc.property(gameArb, ({ level, seed, choices, enigmas }) => {
        const { history } = playOut(level, seed, choices, enigmas)
        for (const { before, after } of history) {
          const a = candidates(before)
          const b = candidates(after)
          expect(b.suspects.every((id) => a.suspects.includes(id))).toBe(true)
          expect(b.places.every((id) => a.places.includes(id))).toBe(true)
        }
      }),
      { numRuns: 200 },
    )
  })

  it('transition nunca muta a entrada (estado congelado) e o relógio só anda', () => {
    fc.assert(
      fc.property(gameArb, ({ level, seed, choices, enigmas }) => {
        // playOut congela cada estado antes de passar a transition: mutar lançaria erro
        const { history } = playOut(level, seed, choices, enigmas)
        for (const { before, after } of history) {
          expect(after.actionsLeft).toBeLessThanOrEqual(before.actionsLeft)
          // só a resposta errada do enigma não conta como ação resolvida
          const wrong = after.pendingEnigma && before.pendingEnigma
          expect(after.turn).toBe(before.turn + (wrong ? 0 : 1))
        }
      }),
      { numRuns: 200 },
    )
  })

  it('mesma semente e mesmas ações, mesmo resultado', () => {
    fc.assert(
      fc.property(gameArb, ({ level, seed, choices, enigmas }) => {
        const a = playOut(level, seed, choices, enigmas)
        const b = playOut(level, seed, choices, enigmas)
        expect(a.state).toEqual(b.state)
        expect(a.history.map((h) => h.events)).toEqual(b.history.map((h) => h.events))
      }),
      { numRuns: 100 },
    )
  })

  it('errar o enigma nunca gasta tempo; resolver ou pular abre a carta certa', () => {
    fc.assert(
      fc.property(gameArb, ({ level, seed, choices }) => {
        const { history } = playOut(level, seed, choices, true)
        for (const { before, action, after } of history) {
          const pending = before.pendingEnigma
          if (!pending) continue
          const openedNow = after.cards.filter((c, i) => c.opened && !before.cards[i]?.opened)
          if (action.type === 'solve' && after.pendingEnigma) {
            expect(after.actionsLeft).toBe(before.actionsLeft)
            expect(openedNow).toEqual([])
          } else {
            expect(openedNow.map((c) => c.id)).toEqual([pending.cardId])
            expect(openedNow[0]?.enigmaResult).toBe(action.type === 'solve' ? 'solved' : 'skipped')
            const cost = action.type === 'solve' ? 0 : before.params.enigmaSkipCost
            expect(after.actionsLeft).toBe(before.actionsLeft - cost)
          }
        }
      }),
      { numRuns: 200 },
    )
  })

  it('a partida sempre termina dentro das ações do nível', () => {
    fc.assert(
      fc.property(gameArb, ({ level, seed }) => {
        // escolhe sempre a primeira ação que não é acusação (gasta tempo até o fim)
        let state = newGame({ params: difficultyOf(level), theme: testTheme, seats: SEATS, seed })
        for (let step = 0; step < 50 && state.phase === 'playing'; step++) {
          const options = legalActions(viewFor(state))
          const action = options.find((a) => a.type !== 'accuse') ?? options[0]
          if (!action) break
          const r = transition(state, action, { seat: state.activeSeat })
          if (!r.ok) throw new Error(r.reason)
          state = r.state
        }
        expect(state.phase).not.toBe('playing')
        expect(state.turn).toBeLessThanOrEqual(difficultyOf(level).actionsTotal)
      }),
      { numRuns: 100 },
    )
  })
})
