import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { difficulties, difficultyOf } from './data.ts'
import {
  fairnessProblems,
  leadTextKey,
  traitTextKey,
  generateMystery,
  generateMysteryWithStats,
  MysteryGenerationError,
} from './generator.ts'
import { candidatesOf } from './rules.ts'
import { levelIds } from './schema.ts'
import { solve } from './solver.ts'
import { testTheme } from './testing.ts'

const seedArb = fc.integer({ min: 0, max: 2 ** 32 - 1 })
const levelArb = fc.constantFrom(...levelIds)

describe('gerador de mistérios', () => {
  it('mesma semente, mesmo mistério', () => {
    fc.assert(
      fc.property(levelArb, seedArb, (level, seed) => {
        const p = difficultyOf(level)
        expect(generateMystery(p, testTheme, seed)).toEqual(generateMystery(p, testTheme, seed))
      }),
      { numRuns: 100 },
    )
  })

  it('todo mistério é único, tem a folga do nível e o tamanho do elenco do nível', () => {
    fc.assert(
      fc.property(levelArb, seedArb, (level, seed) => {
        const p = difficultyOf(level)
        const m = generateMystery(p, testTheme, seed)
        expect(m.cast.suspects).toHaveLength(p.suspectCount)
        expect(m.cast.places).toHaveLength(p.placeCount)
        expect(m.cards).toHaveLength(p.suspectCount + p.placeCount)
        const result = solve(m.cards, m.cast)
        expect(result.unique).toBe(true)
        expect(result.solution).toEqual(m.solution)
        expect(result.minCost).toBe(m.oracle.minCost)
        expect(m.oracle.slack).toBe(p.actionsTotal - m.oracle.minCost)
        expect(m.oracle.slack).toBeGreaterThanOrEqual(p.minSlack)
      }),
      { numRuns: 200 },
    )
  })

  it('toda carta é verdadeira e segue as regras de justiça', () => {
    fc.assert(
      fc.property(levelArb, seedArb, (level, seed) => {
        const m = generateMystery(difficultyOf(level), testTheme, seed)
        expect(fairnessProblems(m.cards, m.solution)).toEqual([])
        // cada carta, sozinha, mantém a solução entre os candidatos
        for (const card of m.cards) {
          const lists = candidatesOf(m.cast, [card])
          expect(lists.suspects).toContain(m.solution.culpritId)
          expect(lists.places).toContain(m.solution.hideoutId)
        }
        // grupos dentro dos limites do nível (álibis por nome); grupos only-* com 2 ou mais
        const p = difficultyOf(level)
        for (const { effect, trait } of m.cards) {
          if (effect.kind.startsWith('only'))
            expect((effect as { ids: readonly string[] }).ids.length).toBeGreaterThanOrEqual(2)
          if (effect.kind.startsWith('exclude') && !trait)
            expect((effect as { ids: readonly string[] }).ids.length).toBeLessThanOrEqual(
              p.excludeGroupSize.max,
            )
        }
      }),
      { numRuns: 200 },
    )
  })

  it('cada carta tem o texto do seu tipo: álibi do tema, indício ou pista-guia', () => {
    for (const level of levelIds) {
      const p = difficultyOf(level)
      const m = generateMystery(p, testTheme, 99)
      for (const card of m.cards) {
        expect(card.slots.source).toEqual([card.source.id])
        expect(card.opened).toBe(false)
        if (card.trait) expect(card.textKey).toBe(traitTextKey(card.trait, p.clueStyle))
        else if (card.effect.kind === 'lead')
          expect(card.textKey).toBe(leadTextKey(card.effect.target))
        else expect(testTheme.templates.some((t) => t.textKey === card.textKey)).toBe(true)
      }
    }
    // Perito e Lenda: indícios misteriosos (só o achado)
    expect(traitTextKey({ id: 'x', polarity: 'has' }, 'mysterious')).toBe(
      'clue.trait.x.has.mystery',
    )
    // Investigador: só o achado, claro; Aprendiz: com a frase final
    expect(traitTextKey({ id: 'x', polarity: 'lacks' }, 'clear')).toBe('clue.trait.x.lacks.clear')
    expect(traitTextKey({ id: 'x', polarity: 'has' }, 'explicit')).toBe('clue.trait.x.has')
  })

  it('indício por característica: o grupo é exatamente quem tem a característica no elenco', () => {
    fc.assert(
      fc.property(levelArb, seedArb, (level, seed) => {
        const m = generateMystery(difficultyOf(level), testTheme, seed)
        for (const card of m.cards) {
          if (!card.trait) continue
          const suspects = card.effect.kind.endsWith('suspects')
          const items = suspects ? m.cast.suspects : m.cast.places
          const fichas = suspects ? testTheme.suspects : testTheme.places
          const group = items.filter((id) =>
            fichas.find((f) => f.id === id)?.traits.includes(card.trait?.id ?? ''),
          )
          const e = card.effect as { kind: string; ids: readonly string[] }
          expect(e.ids).toEqual(group)
          expect(e.kind.startsWith(card.trait.polarity === 'has' ? 'only' : 'exclude')).toBe(true)
          const answer = suspects ? m.solution.culpritId : m.solution.hideoutId
          expect(group.includes(answer)).toBe(card.trait.polarity === 'has')
          // nunca aponta uma só, nunca vale para todos, e sempre sobram pelo menos 2
          if (card.trait.polarity === 'has') {
            expect(group.length).toBeGreaterThanOrEqual(2)
            expect(group.length).toBeLessThan(items.length)
          } else expect(items.length - group.length).toBeGreaterThanOrEqual(2)
        }
      }),
      { numRuns: 200 },
    )
  })

  it('pista-guia: aponta a origem de uma pista-chave, nunca a si mesma, e não descarta nada', () => {
    let leads = 0
    fc.assert(
      fc.property(levelArb, seedArb, (level, seed) => {
        const m = generateMystery(difficultyOf(level), testTheme, seed)
        for (const card of m.cards) {
          if (card.effect.kind !== 'lead') continue
          leads++
          const target = card.effect.target
          const key = m.cards.find(
            (c) => c.source.type === target.type && c.source.id === target.id,
          )
          expect(key && m.oracle.keyCardIds.includes(key.id)).toBe(true)
          expect(key?.id).not.toBe(card.id)
          expect(card.slots[target.type === 'suspect' ? 'suspects' : 'places']).toEqual([target.id])
          expect(candidatesOf(m.cast, [card])).toEqual({
            suspects: m.cast.suspects,
            places: m.cast.places,
          })
        }
      }),
      { numRuns: 200 },
    )
    expect(leads).toBeGreaterThan(0)
  })

  it('mistura dos dados: Aprendiz sem ruído, indícios na maior parte, pistas-guia em todos', () => {
    const mix = (level: (typeof levelIds)[number]) => {
      const count = { none: 0, lead: 0, trait: 0, alibi: 0 }
      for (let seed = 0; seed < 200; seed++)
        for (const c of generateMystery(difficultyOf(level), testTheme, seed).cards) {
          if (c.effect.kind === 'none') count.none++
          else if (c.effect.kind === 'lead') count.lead++
          else if (c.trait) count.trait++
          else count.alibi++
        }
      return count
    }
    const apprentice = mix('apprentice')
    expect(apprentice.none).toBe(0)
    for (const level of levelIds) {
      const m = mix(level)
      expect(m.trait, level).toBeGreaterThan(m.alibi)
      expect(m.lead, level).toBeGreaterThan(0)
    }
    expect(mix('legend').none).toBeGreaterThan(0)
  })

  it('erro tipado quando o nível é impossível (folga maior que as ações)', () => {
    const impossible = { ...difficultyOf('apprentice'), minSlack: 10, maxAttempts: 5 }
    expect(() => generateMystery(impossible, testTheme, 1)).toThrow(MysteryGenerationError)
    try {
      generateMystery(impossible, testTheme, 1)
    } catch (error) {
      expect((error as MysteryGenerationError).attempts).toBe(5)
      expect((error as Error).message).not.toMatch(/suspect-|place-/)
    }
  })

  it('gera um mistério por nível em menos de 50 ms (média)', () => {
    for (const p of difficulties) {
      const runs = 50
      const start = performance.now()
      let attempts = 0
      for (let seed = 0; seed < runs; seed++)
        attempts += generateMysteryWithStats(p, testTheme, seed).attempts
      const average = (performance.now() - start) / runs
      expect(average, p.id).toBeLessThan(50)
      expect(attempts).toBeGreaterThanOrEqual(runs)
    }
  })
})
