import {
  difficultyOf,
  levelIds,
  newGame,
  transition,
  viewFor,
  type Action,
  type GameState,
  type PublicView,
} from '@magnifier-cases/engine'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  beliefOf,
  botDecision,
  botMove,
  BotParamsSchema,
  botParams,
  botSkills,
  completesPair,
  enigmaAt,
  expectedAfter,
  guessingIsSafe,
  proofFor,
  suggest,
} from './index.ts'
import { testTheme, withEnigmas } from '@magnifier-cases/engine/testing'

const SEATS = ['seat-1', 'seat-2']

function start(level: (typeof levelIds)[number], seed: number): GameState {
  return newGame({ params: difficultyOf(level), theme: testTheme, seats: SEATS, seed })
}

describe('bots', () => {
  it('prevê as três políticas da spec', () => {
    expect(botSkills).toEqual(['ideal', 'casual', 'random'])
  })

  it('toda jogada de todo bot é aceita pelo motor e a partida termina', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...levelIds),
        fc.constantFrom(...botSkills),
        fc.integer({ min: 0, max: 2 ** 32 - 1 }),
        fc.integer({ min: 0, max: 2 ** 32 - 1 }),
        (level, skill, seed, botSeed) => {
          let state = start(level, seed)
          for (let step = 0; step < 50 && state.phase === 'playing'; step++) {
            const seat = state.activeSeat
            const action = botMove(viewFor(state, seat), seat, { skill, seed: botSeed })
            const result = transition(state, action, { seat })
            expect(result.ok, `${skill}: ${JSON.stringify(action)}`).toBe(true)
            if (result.ok) state = result.state
          }
          expect(state.phase).not.toBe('playing')
        },
      ),
      { numRuns: 200 },
    )
  })

  it('mesma visão e mesma semente, mesma jogada', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...botSkills),
        fc.integer({ min: 0, max: 2 ** 32 - 1 }),
        fc.integer({ min: 0, max: 2 ** 32 - 1 }),
        (skill, seed, botSeed) => {
          const view = viewFor(start('expert', seed))
          expect(botMove(view, 'seat-1', { skill, seed: botSeed })).toEqual(
            botMove(view, 'seat-1', { skill, seed: botSeed }),
          )
        },
      ),
    )
  })

  it('acusa quando resta uma dupla', () => {
    const base = viewFor(start('apprentice', 3))
    const view: PublicView = {
      ...base,
      candidates: {
        suspects: [base.cast.suspects[0] as string],
        places: [base.cast.places[0] as string],
      },
    }
    for (const skill of botSkills)
      expect(botMove(view, 'seat-1', { skill, seed: 1 })).toEqual({
        type: 'accuse',
        suspectId: base.cast.suspects[0],
        placeId: base.cast.places[0],
      })
  })

  it('acusar todas as duplas é seguro quando cabe no relógio', () => {
    const base = viewFor(start('expert', 1))
    const view = { ...base, params: { ...base.params, wrongAccusationCost: 2 } }
    expect(guessingIsSafe({ ...view, actionsLeft: 5 }, 3)).toBe(true) // 2 erros (4) + 1
    expect(guessingIsSafe({ ...view, actionsLeft: 4 }, 3)).toBe(false)
    expect(guessingIsSafe({ ...view, actionsLeft: 1 }, 1)).toBe(true)
  })

  it('na última ação, acusa', () => {
    const view = { ...viewFor(start('expert', 8)), actionsLeft: 1 }
    expect(botMove(view, 'seat-1', { skill: 'ideal', seed: 0 }).type).toBe('accuse')
  })

  it('o bot ideal abre carta no início da partida', () => {
    const decision = botDecision(viewFor(start('legend', 4)), 'seat-1', { skill: 'ideal', seed: 0 })
    expect(decision?.reason).toBe('best-card')
  })

  it('sem jogada depois do fim', () => {
    const view = { ...viewFor(start('apprentice', 2)), phase: 'won' as const }
    expect(botDecision(view, 'seat-1', { skill: 'ideal', seed: 0 })).toBeNull()
    expect(() => botMove(view, 'seat-1', { skill: 'ideal', seed: 0 })).toThrow()
  })
})

describe('v1.1: perguntas e pistas que se combinam', () => {
  const base = viewFor(start('legend', 5))
  const [s1, s2, s3] = base.cast.suspects as [string, string, string]
  const [p1, p2] = base.cast.places as [string, string]
  const opened = (id: string, effect: PublicView['opened'][number]['effect']) => ({
    id,
    source: { type: 'place' as const, id: p2 },
    effect,
    textKey: 't',
    slots: {},
    openedAtAction: 1,
    openedBySeat: 'seat-1',
  })

  it('cada pergunta mexe só no seu domínio', () => {
    const counts = { suspects: 6, places: 6 }
    const who = expectedAfter(base, { type: 'suspect', id: s1, question: 'who' }, counts, true)
    const where = expectedAfter(base, { type: 'suspect', id: s1, question: 'where' }, counts, true)
    expect(who.places).toBe(6)
    expect(who.suspects).toBeLessThan(6)
    expect(where.suspects).toBe(6)
    expect(where.places).toBeLessThan(6)
  })

  it('liga a ligação e o fato; o casual que não liga fica com o elenco todo', () => {
    const view: PublicView = {
      ...base,
      opened: [
        opened('a', { kind: 'culprit-visited', placeId: p1 }),
        opened('b', { kind: 'visitors', placeId: p1, ids: [s1, s2, s3] }),
      ],
    }
    expect(beliefOf(view).suspects).toEqual([s1, s2, s3])
    expect(beliefOf(view, false, false, true).suspects).toEqual(base.cast.suspects)
  })

  it('procura a outra metade de um par começado', () => {
    const link: PublicView = {
      ...base,
      opened: [opened('a', { kind: 'culprit-visited', placeId: p1 })],
    }
    expect(completesPair(link, { type: 'place', id: p1 })).toBe(true)
    expect(completesPair(link, { type: 'place', id: p2 })).toBe(false)
    const done: PublicView = {
      ...link,
      opened: [...link.opened, opened('b', { kind: 'visitors', placeId: p1, ids: [s1, s2] })],
    }
    expect(completesPair(done, { type: 'place', id: p1 })).toBe(false)
    const route: PublicView = {
      ...base,
      opened: [opened('a', { kind: 'hideout-on-route', suspectId: s1 })],
    }
    expect(completesPair(route, { type: 'suspect', id: s1, question: 'where' })).toBe(true)
    expect(completesPair(route, { type: 'suspect', id: s1, question: 'who' })).toBe(false)
  })
})

describe('dica de jogada', () => {
  it('só nos níveis com a dica ligada (Aprendiz)', () => {
    expect(suggest(viewFor(start('apprentice', 1)), 'seat-1')).not.toBeNull()
    for (const level of ['investigator', 'expert', 'legend'] as const)
      expect(suggest(viewFor(start(level, 1)), 'seat-1')).toBeNull()
  })

  it('é a jogada do bot ideal', () => {
    const view = viewFor(start('apprentice', 9))
    expect(suggest(view, 'seat-1')?.action).toEqual(
      botMove(view, 'seat-1', { skill: 'ideal', seed: 123 }),
    )
  })
})

describe('parâmetros dos bots', () => {
  it('carregam do JSON e recusam valores fora do lugar', () => {
    expect(botParams.casual.mistakeRate).toBeGreaterThanOrEqual(0)
    expect(
      BotParamsSchema.safeParse({ ...botParams, casual: { ...botParams.casual, mistakeRate: 2 } })
        .success,
    ).toBe(false)
    expect(BotParamsSchema.safeParse({ ...botParams, random: { accuseMaxPairs: 0 } }).success).toBe(
      false,
    )
  })
})

describe('bots e enigmas (v1.2)', () => {
  /** Partida com enigmas até o primeiro enigma pendente (o ideal joga até lá). */
  function untilEnigma(level: (typeof levelIds)[number], seed: number): GameState | null {
    let state = newGame({ params: withEnigmas(level), theme: testTheme, seats: SEATS, seed })
    for (let step = 0; step < 60 && state.phase === 'playing'; step++) {
      if (state.pendingEnigma) return state
      const seat = state.activeSeat
      // vai direto a um lugar com carta fechada e investiga (acha o enigma mais cedo)
      const view = viewFor(state, seat)
      const place = view.unopened.find((u) => u.source.type === 'place')?.source.id
      const action =
        place && view.teamAt === place
          ? ({ type: 'investigate' } as const)
          : place
            ? ({ type: 'move', placeId: place } as const)
            : botMove(view, seat, { skill: 'ideal', seed: 1 })
      const r = transition(state, action, { seat })
      if (!r.ok) throw new Error(r.reason)
      state = r.state
    }
    return null
  }

  const pending = untilEnigma('legend', 3) as GameState

  it('toda jogada de todo bot é aceita e a partida termina, com enigmas', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...levelIds),
        fc.constantFrom(...botSkills),
        fc.integer({ min: 0, max: 2 ** 32 - 1 }),
        fc.integer({ min: 0, max: 2 ** 32 - 1 }),
        (level, skill, seed, botSeed) => {
          let state = newGame({ params: withEnigmas(level), theme: testTheme, seats: SEATS, seed })
          for (let step = 0; step < 80 && state.phase === 'playing'; step++) {
            const seat = state.activeSeat
            const action = botMove(viewFor(state, seat), seat, { skill, seed: botSeed })
            const result = transition(state, action, { seat })
            expect(result.ok, `${skill}: ${JSON.stringify(action)}`).toBe(true)
            if (result.ok) state = result.state
          }
          expect(state.phase).not.toBe('playing')
        },
      ),
      { numRuns: 200 },
    )
  })

  it('um lugar com enigma visível rende mais: a pista atrás dele nunca é vazia', () => {
    const view = viewFor(start('investigator', 5))
    const place = view.unopened.find((u) => u.source.type === 'place')?.source
    if (!place) throw new Error('sem lugar fechado')
    const counts = { suspects: view.cast.suspects.length, places: view.cast.places.length }
    const plain = expectedAfter(view, place, counts, true)
    const marked = {
      ...view,
      unopened: view.unopened.map((u) =>
        u.source === place ? { ...u, enigma: 'note' as const } : u,
      ),
    }
    expect(enigmaAt(marked, place)).toBe('note')
    const strong = expectedAfter(marked, place, counts, true)
    expect(strong.suspects * strong.places).toBeLessThan(plain.suspects * plain.places)
  })

  it('o ideal resolve, o aleatório pula', () => {
    const view = viewFor(pending)
    const ideal = botDecision(view, pending.activeSeat, { skill: 'ideal', seed: 1 })
    expect(ideal?.reason).toBe('enigma-solve')
    const r = transition(pending, ideal?.action as Action, { seat: pending.activeSeat })
    expect(r.ok && r.events.some((e) => e.type === 'enigma-solved')).toBe(true)
    expect(botDecision(view, pending.activeSeat, { skill: 'random', seed: 1 })).toEqual({
      action: { type: 'skip-enigma' },
      reason: 'enigma-skip',
    })
    // a dica de jogada (Aprendiz) mostra a resposta do ideal
    expect(suggest({ ...view, params: difficultyOf('apprentice') }, 'seat-1')?.reason).toBe(
      'enigma-solve',
    )
  })

  it('o casual resolve com a taxa do tipo; se não, erra e pula', () => {
    const view = viewFor(pending)
    const enigma = view.enigma as NonNullable<PublicView['enigma']>
    const rate = enigma.puzzle.kind === 'note' ? 'noteSolveRate' : 'lockSolveRate'
    const reasons = Array.from(
      { length: 400 },
      (_, seed) => botDecision(view, pending.activeSeat, { skill: 'casual', seed })?.reason,
    )
    const solved = reasons.filter((r) => r === 'enigma-solve').length / reasons.length
    expect(solved).toBeGreaterThan(botParams.casual[rate] - 0.08)
    expect(solved).toBeLessThan(botParams.casual[rate] + 0.08)
    expect(new Set(reasons)).toEqual(new Set(['enigma-solve', 'enigma-wrong']))
    // depois das tentativas, pula
    const tried = { ...view, enigma: { ...enigma, wrongTries: botParams.casual.enigmaGiveUpAfter } }
    expect(botDecision(tried, pending.activeSeat, { skill: 'casual', seed: 1 })?.reason).toBe(
      'enigma-skip',
    )
    // a resposta errada é mesmo errada e não gasta tempo
    const wrong = reasons.indexOf('enigma-wrong')
    const action = botMove(view, pending.activeSeat, { skill: 'casual', seed: wrong })
    const r = transition(pending, action, { seat: pending.activeSeat })
    expect(r.ok && r.events[0]?.type).toBe('enigma-wrong')
  })

  it('sem tempo para pular, todos resolvem', () => {
    const view = viewFor(pending)
    const enigma = view.enigma as NonNullable<PublicView['enigma']>
    const tight = {
      ...view,
      enigma: { ...enigma, canSkip: false, wrongTries: botParams.casual.enigmaGiveUpAfter },
    }
    for (const skill of botSkills)
      expect(botDecision(tight, pending.activeSeat, { skill, seed: 1 })?.reason).toBe(
        'enigma-solve',
      )
  })
})

describe('prova do caso (v1.3)', () => {
  /** Joga com o bot até a acusação; devolve a visão e a jogada de acusar (ou null). */
  function untilAccuse(skill: (typeof botSkills)[number], seed: number, botSeed: number) {
    let state = start('apprentice', seed)
    for (let step = 0; step < 60 && state.phase === 'playing'; step++) {
      const seat = state.activeSeat
      const view = viewFor(state, seat)
      const action = botMove(view, seat, { skill, seed: botSeed })
      if (action.type === 'accuse') return { state, view, action }
      const result = transition(state, action, { seat })
      if (!result.ok) throw new Error(result.reason)
      state = result.state
    }
    return null
  }

  it('a prova sai só das cartas abertas e o motor sempre aceita', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...botSkills),
        fc.integer({ min: 0, max: 2 ** 32 - 1 }),
        fc.integer({ min: 0, max: 2 ** 32 - 1 }),
        (skill, seed, botSeed) => {
          const found = untilAccuse(skill, seed, botSeed)
          if (!found) return
          const { state, view, action } = found
          if (action.type !== 'accuse') return
          if (action.proof) {
            const ids = view.opened.map((c) => c.id)
            expect(ids).toContain(action.proof.suspectCardId)
            expect(ids).toContain(action.proof.placeCardId)
          }
          expect(transition(state, action, { seat: state.activeSeat }).ok).toBe(true)
        },
      ),
      { numRuns: 80 },
    )
  })

  it('o ideal prova sempre que a maleta tem as duas evidências; o aleatório nunca', () => {
    let proved = 0
    for (let seed = 1; seed <= 150; seed++) {
      const ideal = untilAccuse('ideal', seed, 7)
      if (ideal?.action.type === 'accuse') {
        const { suspectId, placeId } = ideal.action
        const proof = proofFor(ideal.view, suspectId, placeId)
        expect(ideal.action.proof ?? null).toEqual(proof)
        if (proof) proved++
      }
      const random = untilAccuse('random', seed, 7)
      if (random?.action.type === 'accuse') expect(random.action.proof).toBeUndefined()
    }
    expect(proved).toBeGreaterThan(0)
  })

  it('provar nunca muda a jogada do casual, só acrescenta a prova', () => {
    const noProof = BotParamsSchema.parse({
      ...botParams,
      casual: { ...botParams.casual, proveRate: 0 },
    })
    for (let seed = 1; seed <= 60; seed++) {
      let state = start('investigator', seed)
      for (let step = 0; step < 60 && state.phase === 'playing'; step++) {
        const seat = state.activeSeat
        const view = viewFor(state, seat)
        const a = botMove(view, seat, { skill: 'casual', seed })
        const b = botMove(view, seat, { skill: 'casual', seed, params: noProof })
        const { proof: _proof, ...withoutProof } = a as Action & { proof?: unknown }
        expect(withoutProof).toEqual(b)
        const result = transition(state, a, { seat })
        if (!result.ok) throw new Error(result.reason)
        state = result.state
      }
    }
  })
})
