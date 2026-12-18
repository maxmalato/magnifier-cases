// Enigmas da v1.2: montagem pela semente, resposta única tirada só da tela, conferência e
// ajudas (docs/v1.2-proposal.md, seções 2 a 4).
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  answerFits,
  buildLock,
  buildNote,
  hintsOf,
  isRightAnswer,
  lockAnswers,
  noteOrders,
  periodOf,
  pickEnigmaKind,
  solvePuzzle,
} from './enigma.ts'
import { createRng } from './rng.ts'
import { DifficultyParamsSchema, tearShapes } from './schema.ts'
import { difficultyOf } from './data.ts'
import { testTheme } from './testing.ts'

const seedArb = fc.integer({ min: 0, max: 2 ** 32 - 1 })
const patterns = ['AB', 'ABC', 'AAB', 'ABB']

describe('bilhete rasgado', () => {
  it('toda montagem tem uma única ordem que encaixa as bordas, e é a resposta', () => {
    fc.assert(
      fc.property(seedArb, fc.integer({ min: 2, max: 4 }), (seed, parts) => {
        const enigma = buildNote(createRng(seed), parts)
        if (enigma.puzzle.kind !== 'note') throw new Error('tipo errado')
        const orders = noteOrders(enigma.puzzle.pieces)
        expect(orders).toEqual([enigma.answer])
        expect(solvePuzzle(enigma.puzzle)).toEqual(enigma.answer)
      }),
      { numRuns: 300 },
    )
  })

  it('começa reto, termina reto, rasgos diferentes e nunca já na ordem certa', () => {
    fc.assert(
      fc.property(seedArb, fc.integer({ min: 2, max: 4 }), (seed, parts) => {
        const enigma = buildNote(createRng(seed), parts)
        if (enigma.puzzle.kind !== 'note') throw new Error('tipo errado')
        const pieces = enigma.puzzle.pieces
        const reading = enigma.answer.map((i) => pieces[i])
        expect(reading.map((p) => p?.part)).toEqual([...Array(parts).keys()])
        expect(reading[0]?.top).toBe('straight')
        expect(reading.at(-1)?.bottom).toBe('straight')
        const tears = reading.slice(0, -1).map((p) => p?.bottom)
        expect(new Set(tears).size).toBe(parts - 1)
        expect(tears.every((t) => (tearShapes as readonly unknown[]).includes(t))).toBe(true)
        expect(enigma.answer).not.toEqual([...Array(parts).keys()])
      }),
      { numRuns: 300 },
    )
  })

  it('mesma semente, mesmo bilhete', () => {
    expect(buildNote(createRng(42), 4)).toEqual(buildNote(createRng(42), 4))
  })

  it('recusa pedaços demais para os formatos de rasgo', () => {
    expect(() => buildNote(createRng(1), tearShapes.length + 2)).toThrow(RangeError)
    expect(() => buildNote(createRng(1), 1)).toThrow(RangeError)
  })
})

describe('cadeado de símbolos', () => {
  it('toda roda tem uma única resposta, e é a guardada', () => {
    fc.assert(
      fc.property(
        seedArb,
        fc.integer({ min: 1, max: 4 }),
        fc.subarray(patterns, { minLength: 1 }),
        (seed, wheels, chosen) => {
          const enigma = buildLock(createRng(seed), wheels, chosen, testTheme.symbols)
          if (enigma.puzzle.kind !== 'lock') throw new Error('tipo errado')
          expect(enigma.puzzle.wheels).toHaveLength(wheels)
          enigma.puzzle.wheels.forEach((wheel, w) => {
            expect(lockAnswers(wheel)).toEqual([enigma.answer[w]])
            // pelo menos duas voltas inteiras do padrão
            expect(wheel.sequence.length).toBeGreaterThanOrEqual(2 * periodOf(wheel.sequence))
            // 4 opções diferentes, com todos os símbolos da sequência
            expect(new Set(wheel.options).size).toBe(4)
            for (const s of wheel.sequence) expect(wheel.options).toContain(s)
          })
          expect(solvePuzzle(enigma.puzzle)).toEqual(enigma.answer)
        },
      ),
      { numRuns: 300 },
    )
  })

  it('exemplo: Estrela, Lua, Estrela, Lua → Estrela', () => {
    const wheel = { sequence: ['star', 'moon', 'star', 'moon'], options: ['moon', 'cake', 'star'] }
    expect(periodOf(wheel.sequence)).toBe(2)
    expect(lockAnswers(wheel)).toEqual([2])
    // sem duas voltas inteiras não há resposta segura
    expect(lockAnswers({ sequence: ['star', 'moon', 'star'], options: ['star'] })).toEqual([])
  })

  it('recusa um tema com menos de 4 símbolos', () => {
    expect(() => buildLock(createRng(1), 3, ['AB'], ['a', 'b', 'c'])).toThrow(RangeError)
  })
})

describe('conferência e ajudas', () => {
  const note = buildNote(createRng(7), 3)
  const lock = buildLock(createRng(7), 3, ['AB'], testTheme.symbols)

  it('só aceita respostas com o formato do enigma', () => {
    expect(answerFits(note.puzzle, note.answer)).toBe(true)
    expect(answerFits(note.puzzle, [0, 0, 1])).toBe(false)
    expect(answerFits(note.puzzle, [0, 1])).toBe(false)
    expect(answerFits(note.puzzle, [0, 1, 3])).toBe(false)
    expect(answerFits(lock.puzzle, lock.answer)).toBe(true)
    expect(answerFits(lock.puzzle, [0, 0, 0])).toBe(true)
    expect(answerFits(lock.puzzle, [0, 0, 4])).toBe(false)
    expect(answerFits(lock.puzzle, [0, 0])).toBe(false)
  })

  it('confere a resposta', () => {
    expect(isRightAnswer(note, note.answer)).toBe(true)
    expect(isRightAnswer(note, [...note.answer].reverse())).toBe(false)
  })

  it('uma ajuda a cada 3 erros, nunca a resposta inteira', () => {
    expect([0, 2, 3, 5, 6, 9, 30].map((tries) => hintsOf(note, tries, 3))).toEqual([
      0, 0, 1, 1, 2, 2, 2,
    ])
  })

  it('sorteia o tipo pelos pesos', () => {
    const rng = createRng(3)
    const only = (note: number, lock: number) =>
      new Set(Array.from({ length: 50 }, () => pickEnigmaKind(rng, { note, lock })))
    expect(only(1, 0)).toEqual(new Set(['note']))
    expect(only(0, 1)).toEqual(new Set(['lock']))
    expect(only(1, 1)).toEqual(new Set(['note', 'lock']))
  })
})

describe('dados dos enigmas', () => {
  const base = difficultyOf('expert')
  const check = (patch: object) => DifficultyParamsSchema.safeParse({ ...base, ...patch }).success

  it('aceita os dados da proposta e recusa padrões ruins', () => {
    expect(check({})).toBe(true)
    expect(check({ lockPatterns: ['ABAB'] })).toBe(false)
    expect(check({ lockPatterns: ['BA'] })).toBe(false)
    expect(check({ lockPatterns: ['AA'] })).toBe(false)
    expect(check({ lockPatterns: ['ACB'] })).toBe(false)
    expect(check({ lockPatterns: [] })).toBe(false)
  })

  it('recusa números fora do lugar', () => {
    expect(check({ noteParts: tearShapes.length + 2 })).toBe(false)
    expect(check({ enigmaKinds: { note: 0, lock: 0 } })).toBe(false)
    expect(check({ enigmaCount: { min: 0, max: base.placeCount + 1 } })).toBe(false)
    expect(check({ enigmaSkipCost: 0 })).toBe(false)
    expect(check({ enigmaHintAfter: 0 })).toBe(false)
  })
})
