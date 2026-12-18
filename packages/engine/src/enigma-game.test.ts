// Enigmas na partida (v1.2): investigar acha o enigma, a vez fica com quem recebeu, errar é de
// graça, resolver abre a pista e pular custa tempo (docs/v1.2-proposal.md, seção 4).
import { describe, expect, it } from 'vitest'
import { buildLock, buildNote } from './enigma.ts'
import { legalActions, parseAction, transition, viewFor } from './game.ts'
import { createRng } from './rng.ts'
import { candidates } from './rules.ts'
import { exampleCards, makeState, testTheme } from './testing.ts'
import type { Enigma, GameState, TransitionResult } from './types.ts'

const note = buildNote(createRng(11), 3)
const lock = buildLock(createRng(11), 3, ['AB', 'ABC'], testTheme.symbols)

/** Caso da seção 4.7 com a pista da Padaria atrás de um enigma e a equipe já na Padaria. */
function atBakery(enigma: Enigma, overrides: Partial<GameState> = {}): GameState {
  return makeState({
    teamAt: 'bakery',
    cards: exampleCards.map((c) => (c.id === 'place:bakery' ? { ...c, enigma } : c)),
    ...overrides,
  })
}

function ok(result: TransitionResult) {
  if (!result.ok) throw new Error(result.reason)
  return result
}

const wrongOf = (answer: readonly number[]) => [...answer].reverse()

describe('enigma visível no mapa (decisão de 18/12/2026)', () => {
  it('as cartas fechadas mostram só o tipo do enigma, nunca o desenho', () => {
    const view = viewFor(atBakery(lock, { teamAt: 'square' }))
    expect(view.unopened.find((u) => u.source.id === 'bakery')).toEqual({
      source: { type: 'place', id: 'bakery' },
      enigma: 'lock',
    })
    expect(view.unopened.filter((u) => u.enigma)).toHaveLength(1)
    expect(view.enigma).toBeUndefined()
    expect(JSON.stringify(view)).not.toContain('"wheels"')
  })
})

describe('achar o enigma', () => {
  const state = atBakery(note)
  const found = ok(transition(state, { type: 'investigate' }, { seat: 'seat-1' }))

  it('custa a ação de investigar, mas a carta fica fechada', () => {
    expect(found.state.actionsLeft).toBe(state.actionsLeft - 1)
    expect(found.state.cards.find((c) => c.id === 'place:bakery')?.opened).toBe(false)
    expect(found.state.pendingEnigma).toEqual({
      cardId: 'place:bakery',
      seat: 'seat-1',
      atAction: 1,
      wrongTries: 0,
    })
    expect(candidates(found.state)).toEqual(candidates(state))
  })

  it('a vez fica com quem recebeu', () => {
    expect(found.state.activeSeat).toBe('seat-1')
    expect(found.events.map((e) => e.type)).toEqual(['enigma-found', 'clock-advanced'])
  })

  it('só resolver ou pular; os outros não jogam', () => {
    const s = found.state
    expect(transition(s, { type: 'move', placeId: 'school' }, { seat: 'seat-1' })).toEqual({
      ok: false,
      reason: 'enigma-pending',
    })
    expect(transition(s, { type: 'skip-enigma' }, { seat: 'seat-2' })).toEqual({
      ok: false,
      reason: 'not-your-turn',
    })
    expect(legalActions(viewFor(s))).toEqual([{ type: 'skip-enigma' }])
  })

  it('a visão mostra o bilhete e o texto, sem a resposta e sem o efeito', () => {
    const view = viewFor(found.state)
    const card = state.cards.find((c) => c.id === 'place:bakery')
    expect(view.enigma).toEqual({
      source: { type: 'place', id: 'bakery' },
      seat: 'seat-1',
      puzzle: note.puzzle,
      wrongTries: 0,
      hinted: [],
      canSkip: true,
      note: { textKey: card?.textKey, slots: card?.slots },
    })
    expect(JSON.stringify(view)).not.toContain('"answer"')
    expect(JSON.stringify(view)).not.toContain('"effect":{"kind":"exclude-places","ids":["school"')
  })

  it('no cadeado, nada da pista sai', () => {
    const s = ok(transition(atBakery(lock), { type: 'investigate' }, { seat: 'seat-1' })).state
    const view = viewFor(s)
    expect(view.enigma?.puzzle).toEqual(lock.puzzle)
    expect(view.enigma?.note).toBeUndefined()
    expect(JSON.stringify(view)).not.toContain('t.exclude-places')
  })

  it('com a última ação, o tempo acaba como hoje', () => {
    const last = ok(
      transition(atBakery(note, { actionsLeft: 1 }), { type: 'investigate' }, { seat: 'seat-1' }),
    )
    expect(last.state.phase).toBe('timeout')
    expect(last.state.pendingEnigma).toBeUndefined()
    expect(viewFor(last.state).enigma).toBeUndefined()
  })
})

describe('resolver', () => {
  const found = ok(transition(atBakery(note), { type: 'investigate' }, { seat: 'seat-1' })).state

  it('errar não gasta tempo e conta a tentativa', () => {
    const r = ok(
      transition(found, { type: 'solve', answer: wrongOf(note.answer) }, { seat: 'seat-1' }),
    )
    expect(r.state.actionsLeft).toBe(found.actionsLeft)
    expect(r.state.turn).toBe(found.turn)
    expect(r.state.activeSeat).toBe('seat-1')
    expect(r.state.pendingEnigma?.wrongTries).toBe(1)
    expect(r.events).toEqual([{ type: 'enigma-wrong', seat: 'seat-1', wrongTries: 1 }])
  })

  it('depois de 3 erros, uma ajuda coloca o primeiro pedaço', () => {
    let s = found
    const events = []
    for (let i = 0; i < 3; i++) {
      const r = ok(
        transition(s, { type: 'solve', answer: wrongOf(note.answer) }, { seat: 'seat-1' }),
      )
      events.push(...r.events)
      s = r.state
    }
    expect(events.at(-1)).toEqual({ type: 'enigma-hint', seat: 'seat-1', hints: 1 })
    expect(viewFor(s).enigma?.hinted).toEqual([note.answer[0]])
  })

  it('acertar abre a pista e passa a vez, sem gastar tempo', () => {
    const r = ok(transition(found, { type: 'solve', answer: note.answer }, { seat: 'seat-1' }))
    const card = r.state.cards.find((c) => c.id === 'place:bakery')
    expect(card).toMatchObject({ opened: true, openedAtAction: 1, enigmaResult: 'solved' })
    expect(r.state.pendingEnigma).toBeUndefined()
    expect(r.state.actionsLeft).toBe(found.actionsLeft)
    expect(r.state.activeSeat).toBe('seat-2')
    expect(r.events.map((e) => e.type)).toEqual([
      'enigma-solved',
      'clue-found',
      'candidates-changed',
      'turn-started',
    ])
    expect(candidates(r.state).places).not.toContain('school')
    const opened = viewFor(r.state).opened.find((c) => c.id === 'place:bakery')
    expect(opened?.enigma).toEqual({ kind: 'note', result: 'solved' })
  })

  it('recusa resposta sem o formato do enigma ou sem enigma', () => {
    expect(transition(found, { type: 'solve', answer: [0, 0, 0] }, { seat: 'seat-1' })).toEqual({
      ok: false,
      reason: 'invalid-answer',
    })
    expect(transition(makeState(), { type: 'solve', answer: [0] }, { seat: 'seat-1' })).toEqual({
      ok: false,
      reason: 'no-enigma',
    })
    expect(transition(makeState(), { type: 'skip-enigma' }, { seat: 'seat-1' })).toEqual({
      ok: false,
      reason: 'no-enigma',
    })
  })
})

describe('pular', () => {
  const found = ok(transition(atBakery(lock), { type: 'investigate' }, { seat: 'seat-1' })).state

  it('gasta o custo de pular, mostra a pista e passa a vez', () => {
    const r = ok(transition(found, { type: 'skip-enigma' }, { seat: 'seat-1' }))
    expect(r.state.actionsLeft).toBe(found.actionsLeft - found.params.enigmaSkipCost)
    expect(r.state.cards.find((c) => c.id === 'place:bakery')).toMatchObject({
      opened: true,
      enigmaResult: 'skipped',
    })
    expect(r.state.activeSeat).toBe('seat-2')
    expect(r.events.map((e) => e.type)).toEqual([
      'enigma-skipped',
      'clue-found',
      'candidates-changed',
      'clock-advanced',
      'turn-started',
    ])
  })

  it('sem tempo para pular, ainda dá para resolver', () => {
    const params = { ...found.params, enigmaSkipCost: 3 }
    const tight = { ...found, params, actionsLeft: 2 }
    expect(viewFor(tight).enigma?.canSkip).toBe(false)
    expect(legalActions(viewFor(tight))).toEqual([])
    expect(transition(tight, { type: 'skip-enigma' }, { seat: 'seat-1' })).toEqual({
      ok: false,
      reason: 'no-time',
    })
    expect(
      ok(transition(tight, { type: 'solve', answer: lock.answer }, { seat: 'seat-1' })).state.phase,
    ).toBe('playing')
  })

  it('pular com o último tempo mostra a pista e acaba a partida', () => {
    const r = ok(
      transition({ ...found, actionsLeft: 1 }, { type: 'skip-enigma' }, { seat: 'seat-1' }),
    )
    expect(r.state.phase).toBe('timeout')
    expect(r.state.cards.find((c) => c.id === 'place:bakery')?.opened).toBe(true)
  })
})

describe('ações vindas de fora', () => {
  it('aceita solve e skip-enigma com o formato certo', () => {
    expect(parseAction({ type: 'solve', answer: [2, 0, 1] })).toEqual({
      type: 'solve',
      answer: [2, 0, 1],
    })
    expect(parseAction({ type: 'skip-enigma' })).toEqual({ type: 'skip-enigma' })
    expect(parseAction({ type: 'solve', answer: [] })).toBeNull()
    expect(parseAction({ type: 'solve', answer: [1.5] })).toBeNull()
    expect(parseAction({ type: 'solve', answer: Array(9).fill(0) })).toBeNull()
    expect(parseAction({ type: 'skip-enigma', extra: 1 })).toBeNull()
  })
})
