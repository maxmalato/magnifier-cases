import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { difficulties, difficultyOf } from './data.ts'
import {
  cardIdOf,
  fairnessProblems,
  leadTextKey,
  pairTextKey,
  traitTextKey,
  generateMystery,
  generateMysteryWithStats,
  MysteryGenerationError,
} from './generator.ts'
import { candidatesOf, isFact, isLink, matchingPairs } from './rules.ts'
import { levelIds } from './schema.ts'
import { eliminationMask, solve } from './solver.ts'
import { solvePuzzle } from './enigma.ts'
import { testTheme, withEnigmas } from './testing.ts'
import type { ClueCard } from './types.ts'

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
        // uma carta por pergunta a cada suspeito (v1.1) e uma por lugar
        expect(m.cards).toHaveLength(2 * p.suspectCount + p.placeCount)
        expect(new Set(m.cards.map((c) => c.id)).size).toBe(m.cards.length)
        for (const c of m.cards) expect(c.id).toBe(cardIdOf(c.source))
        // enigmas (v1.2): o solucionador conta o pior caso (pular)
        const result = solve(m.cards, m.cast, Number.POSITIVE_INFINITY, p.enigmaSkipCost)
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
        else if (isLink(card.effect) || isFact(card.effect))
          expect(card.textKey).toBe(pairTextKey(card.effect, card.source))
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
    // pistas-guia: a pergunta do suspeito apontado entra na chave
    expect(leadTextKey({ type: 'suspect', id: 'x', question: 'where' })).toBe(
      'clue.lead-suspect.where',
    )
    expect(leadTextKey({ type: 'place', id: 'x' })).toBe('clue.lead-place')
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
          const key = m.cards.find((c) => c.id === cardIdOf(target))
          expect(key && m.oracle.keyCardIds.includes(key.id)).toBe(true)
          // nem a própria origem, nem a outra pergunta do mesmo suspeito
          expect(target.id).not.toBe(card.source.id)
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

  it('v1.1: cada resposta fala do domínio da pergunta', () => {
    const placeKinds = ['exclude-places', 'only-places', 'hideout-on-route', 'route']
    const suspectKinds = ['exclude-suspects', 'only-suspects', 'culprit-visited']
    fc.assert(
      fc.property(levelArb, seedArb, (level, seed) => {
        for (const c of generateMystery(difficultyOf(level), testTheme, seed).cards) {
          if (c.source.type !== 'suspect') continue
          const allowed = c.source.question === 'who' ? suspectKinds : placeKinds
          if (c.effect.kind !== 'none' && c.effect.kind !== 'lead')
            expect(allowed, `${c.id} ${c.effect.kind}`).toContain(c.effect.kind)
        }
      }),
      { numRuns: 200 },
    )
  })

  it('v1.1: pares que se combinam só a partir do Investigador, sempre completos e justos', () => {
    const pairsByLevel: Record<string, number> = {}
    for (const level of levelIds) {
      const p = difficultyOf(level)
      pairsByLevel[level] = 0
      for (let seed = 0; seed < 150; seed++) {
        const m = generateMystery(p, testTheme, seed)
        const links = m.cards.filter((c) => isLink(c.effect))
        const facts = m.cards.filter((c) => isFact(c.effect))
        const pairs = matchingPairs(m.cards)
        pairsByLevel[level] += pairs.length
        // toda ligação tem o seu fato (e vice-versa), e cada carta está em um par só
        expect(pairs).toHaveLength(links.length)
        expect(pairs).toHaveLength(facts.length)
        expect(pairs.length).toBeLessThanOrEqual(p.pairCount.max)
        expect(new Set(pairs.flat()).size).toBe(2 * pairs.length)
        for (const [linkId, factId] of pairs) {
          const link = m.cards.find((c) => c.id === linkId) as ClueCard
          const fact = m.cards.find((c) => c.id === factId) as ClueCard
          const all = { suspects: m.cast.suspects, places: m.cast.places }
          // sozinhas não descartam nada
          expect(candidatesOf(m.cast, [link])).toEqual(all)
          expect(candidatesOf(m.cast, [fact])).toEqual(all)
          // juntas: grupo de 2 ou mais, nunca o elenco todo, com a solução
          const both = candidatesOf(m.cast, [link, fact])
          const suspects = link.effect.kind === 'culprit-visited'
          const group = suspects ? both.suspects : both.places
          const items = suspects ? m.cast.suspects : m.cast.places
          expect(group.length).toBeGreaterThanOrEqual(2)
          expect(group.length).toBeLessThan(items.length)
          expect(group).toContain(suspects ? m.solution.culpritId : m.solution.hideoutId)
        }
      }
    }
    expect(pairsByLevel.apprentice).toBe(0)
    for (const level of ['investigator', 'expert', 'legend'])
      expect(pairsByLevel[level]).toBeGreaterThan(100)
  })

  it('v1.1: o mapa de visitas que aparece nas pistas é coerente', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('investigator', 'expert', 'legend' as const),
        seedArb,
        (level, seed) => {
          const m = generateMystery(difficultyOf(level as 'expert'), testTheme, seed)
          const visitors = new Map<string, readonly string[]>()
          const routes = new Map<string, readonly string[]>()
          for (const { effect: e } of m.cards) {
            if (e.kind === 'visitors') visitors.set(e.placeId, e.ids)
            if (e.kind === 'route') routes.set(e.suspectId, e.ids)
          }
          // as duas listas contam a mesma história
          for (const [placeId, ids] of visitors)
            for (const [suspectId, route] of routes)
              expect(ids.includes(suspectId)).toBe(route.includes(placeId))
          // quem levou o bolo passou pelo esconderijo
          expect(routes.get(m.solution.culpritId)?.includes(m.solution.hideoutId) ?? true).toBe(
            true,
          )
          const visited = (placeId: string) =>
            (visitors.get(placeId)?.length ?? 0) > 0 ||
            [...routes.values()].some((r) => r.includes(placeId))
          for (const card of m.cards) {
            const e = card.effect
            const template = testTheme.templates.find((t) => t.textKey === card.textKey)
            // "ninguém entrou": nenhuma pista mostra alguém passando por lá
            if (template?.visits === 'nobody-there' && e.kind === 'exclude-places')
              for (const id of e.ids) expect(visited(id)).toBe(false)
            // "passei a tarde lá": está na rota de quem diz, quando a rota aparece
            if (template?.visits === 'source-was-there' && e.kind === 'exclude-places')
              for (const id of e.ids)
                expect(routes.get(card.source.id)?.includes(id) ?? true).toBe(true)
            // a testemunha passou pelo lugar e não é quem levou o bolo
            if (e.kind === 'culprit-visited' && card.source.type === 'suspect') {
              expect(card.source.id).not.toBe(m.solution.culpritId)
              expect(visitors.get(e.placeId) ?? [card.source.id]).toContain(card.source.id)
            }
            // pista-guia para um lugar: alguém passou por lá, quando aparece
            if (e.kind === 'lead' && e.target.type === 'place')
              expect(visitors.get(e.target.id)?.length ?? 1).toBeGreaterThan(0)
          }
        },
      ),
      { numRuns: 300 },
    )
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

describe('enigmas no gerador (v1.2)', () => {
  it('os níveis ligam os enigmas na contagem aprovada (inicial); com 0, nenhuma carta tem', () => {
    for (const p of difficulties) {
      expect(p.enigmaCount).toEqual(withEnigmas(p.id).enigmaCount)
      const off = { ...p, enigmaCount: { min: 0, max: 0 } }
      expect(generateMystery(off, testTheme, 1).cards.some((c) => c.enigma)).toBe(false)
    }
  })

  it('enigmas só em lugares, na contagem do nível, com resposta única tirada da tela', () => {
    fc.assert(
      fc.property(levelArb, seedArb, (level, seed) => {
        const p = withEnigmas(level)
        const m = generateMystery(p, testTheme, seed)
        const withEnigma = m.cards.filter((c) => c.enigma)
        expect(withEnigma.length).toBeGreaterThanOrEqual(p.enigmaCount.min)
        expect(withEnigma.length).toBeLessThanOrEqual(p.enigmaCount.max)
        for (const c of withEnigma) {
          expect(c.source.type).toBe('place')
          const enigma = c.enigma as NonNullable<ClueCard['enigma']>
          expect(solvePuzzle(enigma.puzzle)).toEqual(enigma.answer)
          if (enigma.puzzle.kind === 'note') expect(enigma.puzzle.pieces).toHaveLength(p.noteParts)
          else expect(enigma.puzzle.wheels).toHaveLength(p.lockWheels)
        }
      }),
      { numRuns: 200 },
    )
  })

  it('a pista atrás do enigma é sempre útil (descarta algo sozinha)', () => {
    fc.assert(
      fc.property(levelArb, seedArb, (level, seed) => {
        const m = generateMystery(withEnigmas(level), testTheme, seed)
        for (const c of m.cards.filter((card) => card.enigma)) {
          expect(eliminationMask(c, m.cast)).not.toBe(0)
          expect(['none', 'lead']).not.toContain(c.effect.kind)
        }
        expect(fairnessProblems(m.cards, m.solution)).toEqual([])
      }),
      { numRuns: 200 },
    )
  })

  it('o mistério é resolvível no pior caso (pulando todos os enigmas)', () => {
    fc.assert(
      fc.property(levelArb, seedArb, (level, seed) => {
        const p = withEnigmas(level)
        const m = generateMystery(p, testTheme, seed)
        const worst = solve(m.cards, m.cast, Number.POSITIVE_INFINITY, p.enigmaSkipCost)
        expect(worst.minCost).toBe(m.oracle.minCost)
        expect(m.oracle.slack).toBeGreaterThanOrEqual(p.minSlack)
        // o custo de pular entra nas cartas-chave com enigma
        const plain = solve(m.cards, m.cast).minCost ?? 0
        expect(m.oracle.minCost).toBeGreaterThanOrEqual(plain)
      }),
      { numRuns: 200 },
    )
  })

  it('mesma semente, mesmos enigmas', () => {
    const p = withEnigmas('legend')
    expect(generateMystery(p, testTheme, 99)).toEqual(generateMystery(p, testTheme, 99))
  })
})
