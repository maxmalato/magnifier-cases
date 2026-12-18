import { difficultyOf, viewFor } from '@magnifier-cases/engine'
import { card, makeState } from '@magnifier-cases/engine/testing'
import { describe, expect, it } from 'vitest'
import {
  canCross,
  crossedIds,
  notebookRows,
  pairMatches,
  wrongAccusationsLeft,
} from './notebook.ts'

// Seu Zé (aberto) descarta Dona Lúcia e Profª Rita
const viewAt = (level: 'apprentice' | 'investigator' | 'expert' | 'legend') => {
  const s = makeState({}, level)
  return viewFor({
    ...s,
    params: difficultyOf(level),
    cards: s.cards.map((c) =>
      c.id === 'suspect:baker-ze:who'
        ? { ...c, opened: true, openedAtAction: 1, openedBySeat: 'seat-1' }
        : c,
    ),
  })
}

describe('caderno por nível', () => {
  it('Aprendiz: mostra o que as pistas descartaram; marcas não contam', () => {
    const view = viewAt('apprentice')
    const rows = notebookRows(view, ['dog-biscuit'], 'suspects')
    expect(rows.filter((r) => r.status === 'crossed').map((r) => r.id)).toEqual([
      'miss-lucia',
      'teacher-rita',
    ])
    expect(crossedIds(view, ['dog-biscuit'])).toEqual(['miss-lucia', 'teacher-rita'])
    expect(canCross(view, 'miss-lucia')).toBe(false)
  })

  it('Investigador e acima: mostra só as marcas da equipe, nunca a dedução do motor', () => {
    for (const level of ['investigator', 'expert', 'legend'] as const) {
      const view = viewAt(level)
      expect(notebookRows(view, [], 'suspects').every((r) => r.status === 'open')).toBe(true)
      expect(crossedIds(view, ['bakery'])).toEqual(['bakery'])
    }
  })

  it('Investigador confere a marca; Perito e Lenda deixam riscar qualquer item', () => {
    const investigator = viewAt('investigator')
    expect(canCross(investigator, 'miss-lucia')).toBe(true)
    expect(canCross(investigator, 'dog-biscuit')).toBe(false)
    expect(canCross(viewAt('expert'), 'dog-biscuit')).toBe(true)
  })

  it('os riscados vão para o fim da lista, nos dois tipos de caderno', () => {
    const auto = notebookRows(viewAt('apprentice'), [], 'suspects').map((r) => r.id)
    expect(auto.slice(-2)).toEqual(['miss-lucia', 'teacher-rita'])
    const manual = notebookRows(viewAt('expert'), ['baker-ze'], 'suspects').map((r) => r.id)
    expect(manual.at(-1)).toBe('baker-ze')
    expect(manual[0]).not.toBe('baker-ze')
  })

  it('acusações erradas que restam', () => {
    expect(wrongAccusationsLeft(viewAt('apprentice'))).toBeNull()
    expect(wrongAccusationsLeft(viewAt('expert'))).toBe(2)
    expect(wrongAccusationsLeft(viewAt('legend'))).toBe(1)
  })
})

describe('pistas que se combinam (v1.1)', () => {
  // pista 1: Seu Zé (aberta pelo viewAt); pista 2: ligação; pista 3: ruído; pista 4: o fato do par
  const withPair = (level: 'apprentice' | 'investigator' | 'expert' | 'legend') => {
    const base = viewAt(level)
    const opened = (c: ReturnType<typeof card>, n: number) => ({
      id: c.id,
      source: c.source,
      effect: c.effect,
      textKey: c.textKey,
      slots: c.slots,
      openedAtAction: n,
      openedBySeat: 'seat-1',
    })
    return {
      ...base,
      opened: [
        ...base.opened,
        opened(card('suspect', 'mail-tiao', { kind: 'culprit-visited', placeId: 'bakery' }), 2),
        opened(card('place', 'market', { kind: 'none' }), 3),
        opened(
          card('place', 'bakery', {
            kind: 'visitors',
            placeId: 'bakery',
            ids: ['dog-biscuit', 'baker-ze'],
          }),
          4,
        ),
      ],
    }
  }

  it('Aprendiz e Investigador: as duas pistas do par apontam uma para a outra', () => {
    for (const level of ['apprentice', 'investigator'] as const) {
      const matches = pairMatches(withPair(level))
      expect(matches.get('suspect:mail-tiao:who')).toEqual([4])
      expect(matches.get('place:bakery')).toEqual([2])
      expect(matches.has('place:market')).toBe(false)
    }
  })

  it('Perito e Lenda: a equipe percebe sozinha', () => {
    for (const level of ['expert', 'legend'] as const) {
      expect(pairMatches(withPair(level)).size).toBe(0)
    }
  })

  it('metade de um par sozinha não aponta nada', () => {
    const view = withPair('investigator')
    const half = { ...view, opened: view.opened.filter((c) => c.id !== 'place:bakery') }
    expect(pairMatches(half).size).toBe(0)
  })
})
