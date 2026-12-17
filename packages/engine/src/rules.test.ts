import { describe, expect, it } from 'vitest'
import { difficulties, difficultyOf } from './data.ts'
import {
  canShowTable,
  candidatesOf,
  cardCost,
  clockAt,
  combinedEffect,
  derivedEffects,
  matchingPairs,
  startTime,
} from './rules.ts'
import type { Cast } from './types.ts'

const cast: Cast = { suspects: ['a', 'b', 'c', 'd'], places: ['p', 'q', 'r'] }

describe('pistas que se combinam (v1.1)', () => {
  const link = { kind: 'culprit-visited', placeId: 'p' } as const
  const visitors = { kind: 'visitors', placeId: 'p', ids: ['a', 'b'] } as const
  const routeOf = (suspectId: string, ids: string[]) => ({ kind: 'route', suspectId, ids }) as const
  const onRoute = { kind: 'hideout-on-route', suspectId: 'c' } as const

  it('o par feito um para o outro fecha um grupo; cruzado, descarta quem não passou', () => {
    expect(combinedEffect(link, visitors)).toEqual({ kind: 'only-suspects', ids: ['a', 'b'] })
    expect(combinedEffect(link, { ...visitors, placeId: 'q' })).toBeNull()
    expect(combinedEffect(link, routeOf('d', ['q', 'r']))).toEqual({
      kind: 'exclude-suspects',
      ids: ['d'],
    })
    expect(combinedEffect(link, routeOf('d', ['p']))).toBeNull()
    expect(combinedEffect(onRoute, routeOf('c', ['p', 'q']))).toEqual({
      kind: 'only-places',
      ids: ['p', 'q'],
    })
    expect(combinedEffect(onRoute, routeOf('d', ['p']))).toBeNull()
    expect(combinedEffect(onRoute, visitors)).toEqual({ kind: 'exclude-places', ids: ['p'] })
    expect(combinedEffect(onRoute, { ...visitors, ids: ['c'] })).toBeNull()
  })

  it('sozinhas não mudam os candidatos; juntas, sim', () => {
    const all = candidatesOf(cast, [])
    expect(candidatesOf(cast, [{ effect: link }])).toEqual(all)
    expect(candidatesOf(cast, [{ effect: visitors }])).toEqual(all)
    expect(candidatesOf(cast, [{ effect: link }, { effect: visitors }]).suspects).toEqual([
      'a',
      'b',
    ])
    expect(
      candidatesOf(cast, [{ effect: onRoute }, { effect: routeOf('c', ['q', 'r']) }]).places,
    ).toEqual(['q', 'r'])
  })

  it('efeitos derivados guardam as duas cartas; o aviso "combina" só pega o par feito junto', () => {
    const cards = [
      { id: 'l', effect: link },
      { id: 'v', effect: visitors },
      { id: 'r', effect: routeOf('d', ['q']) },
    ]
    expect(derivedEffects(cards).map((d) => d.cardIds)).toEqual([
      ['l', 'v'],
      ['l', 'r'],
    ])
    expect(matchingPairs(cards)).toEqual([['l', 'v']])
  })
})

describe('candidates', () => {
  it('sem cartas, todo o elenco', () => {
    expect(candidatesOf(cast, [])).toEqual({
      suspects: ['a', 'b', 'c', 'd'],
      places: ['p', 'q', 'r'],
    })
  })

  it('cada tipo de efeito', () => {
    const one = (effect: Parameters<typeof candidatesOf>[1][number]['effect']) =>
      candidatesOf(cast, [{ effect }])
    expect(one({ kind: 'exclude-suspects', ids: ['a', 'c'] }).suspects).toEqual(['b', 'd'])
    expect(one({ kind: 'exclude-places', ids: ['q'] }).places).toEqual(['p', 'r'])
    expect(one({ kind: 'only-suspects', ids: ['b', 'd'] }).suspects).toEqual(['b', 'd'])
    expect(one({ kind: 'only-places', ids: ['p', 'r'] }).places).toEqual(['p', 'r'])
    expect(one({ kind: 'none' })).toEqual(candidatesOf(cast, []))
  })

  it('grupos que se cruzam', () => {
    const result = candidatesOf(cast, [
      { effect: { kind: 'only-suspects', ids: ['a', 'b', 'c'] } },
      { effect: { kind: 'only-suspects', ids: ['b', 'c', 'd'] } },
      { effect: { kind: 'exclude-suspects', ids: ['c'] } },
    ])
    expect(result.suspects).toEqual(['b'])
  })
})

describe('custo das cartas', () => {
  it('suspeito custa 1 e lugar custa 2', () => {
    expect(cardCost({ source: { type: 'suspect', id: 'a', question: 'who' } })).toBe(1)
    expect(cardCost({ source: { type: 'place', id: 'p' } })).toBe(2)
  })
})

describe('relógio derivado', () => {
  // A fórmula, com os valores iniciais das regras (10, 8, 8 e 7 ações → 13:00, 14:00, 14:00 e
  // 14:30). Os valores atuais vêm dos dados e mudam com a calibração.
  it('início derivado: 18:00 − ações × 30 min', () => {
    const base = difficultyOf('apprentice')
    const start = (actionsTotal: number) => startTime({ ...base, actionsTotal })
    expect(start(10)).toBe('13:00')
    expect(start(8)).toBe('14:00')
    expect(start(7)).toBe('14:30')
    expect(start(12)).toBe('12:00')
  })

  it('o início de todo nível dos dados segue a fórmula', () => {
    for (const p of difficulties) {
      const [h, m] = startTime(p).split(':').map(Number)
      expect((h ?? 0) * 60 + (m ?? 0)).toBe(18 * 60 - p.actionsTotal * p.actionMinutes)
    }
  })

  it('horário atual pelas ações restantes, sem passar do fim', () => {
    const p = { ...difficultyOf('investigator'), actionsTotal: 8 }
    expect(clockAt(p, 8)).toBe('14:00')
    expect(clockAt(p, 3)).toBe('16:30')
    expect(clockAt(p, 0)).toBe('18:00')
    expect(clockAt(p, -2)).toBe('18:00')
  })
})

describe('canShowTable', () => {
  it.each([
    ['celular em pé', 390, 844, false],
    ['celular deitado', 844, 390, false],
    ['tablet', 768, 1024, true],
    ['notebook', 1280, 720, true],
    ['dobrável aberto', 673, 841, true],
    ['dobrável fechado', 344, 882, false],
    ['TV full HD', 1920, 1080, true],
    ['no limite', 600, 960, true],
    ['um pixel abaixo', 599, 960, false],
  ])('%s (%i × %i) → %s', (_name, width, height, expected) => {
    expect(canShowTable({ width, height })).toBe(expected)
  })
})
