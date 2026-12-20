import { botSkills } from '@magnifier-cases/bots'
import { themeIds, themes } from '@magnifier-cases/content'
import { difficultyOf } from '@magnifier-cases/engine'
import { describe, expect, it } from 'vitest'
import { checkTargets } from './check.ts'
import {
  checkDaily,
  dailyIssues,
  dailyMarkdown,
  datesFrom,
  nextDate,
  type DailyLevelResult,
} from './daily.ts'
import { FULL_RUN_SIZE } from './index.ts'
import { playGame } from './play.ts'
import { toMarkdown } from './report.ts'
import { simulate, type LevelResult } from './runner.ts'
import { wilson } from './stats.ts'
import { targets } from './targets.ts'

const partyCake = themes['party-cake'].pack

describe('simulação', () => {
  it('usa 10.000 mistérios por nível e por bot no protocolo completo', () => {
    expect(FULL_RUN_SIZE).toBe(10_000)
  })

  it('uma partida termina com causa e ações coerentes', () => {
    const params = difficultyOf('expert')
    for (let seed = 1; seed <= 20; seed++) {
      const o = playGame(params, partyCake, seed, { skill: 'ideal', seed })
      expect(o.actionsUsed).toBeLessThanOrEqual(params.actionsTotal)
      if (o.won) expect(o.solvedAt).not.toBeNull()
      else {
        expect(o.solvedAt).toBeNull()
        // tempo esgotado gasta todas as ações; acusações esgotadas podem acabar antes
        if (o.cause !== 'accusations-exhausted') expect(o.actionsUsed).toBe(params.actionsTotal)
        else expect(o.wrongAccusations).toBe((params.maxWrongAccusations ?? 0) + 1)
      }
    }
  })

  it('mesmas sementes, mesmo resultado', () => {
    const options = {
      theme: partyCake,
      levels: ['apprentice', 'legend'] as const,
      skills: botSkills,
      runs: 30,
      baseSeed: 7,
    }
    expect(simulate(options)).toEqual(simulate(options))
  })

  it('o relatório lista metas fora do alvo', () => {
    const results = simulate({
      theme: partyCake,
      levels: ['apprentice'],
      skills: botSkills,
      runs: 20,
      baseSeed: 1,
    })
    const fake: LevelResult[] = [
      {
        ...(results[0] as LevelResult),
        bots: (results[0] as LevelResult).bots.map((b) => ({ ...b, winRate: 0 })),
        idealRandomGap: 0,
      },
    ]
    const issues = checkTargets(fake)
    expect(issues.map((i) => i.message).join(' ')).toMatch(/ideal/)
    expect(issues.map((i) => i.message).join(' ')).toMatch(/aleatório/)
    // o casual só quebra o build quando os dados pedem; ideal e diferença sempre quebram
    expect(issues.find((i) => i.message.includes('casual'))?.severity).toBe(
      targets.casualEnforced ? 'error' : 'warning',
    )
    expect(issues.find((i) => i.message.includes('ideal'))?.severity).toBe('error')
    expect(
      toMarkdown(
        { label: 'teste', theme: 'party-cake', runs: 20, baseSeed: 1, engine: 'x' },
        fake,
        issues,
      ),
    ).toContain('## Metas')
  })

  it('com enigmas (v1.2), as partidas terminam e contam os enigmas', () => {
    for (const level of ['apprentice', 'legend'] as const) {
      const params = difficultyOf(level)
      expect(params.enigmaCount.max).toBeGreaterThan(0)
      for (const skill of botSkills)
        for (let seed = 1; seed <= 15; seed++) {
          const o = playGame(params, partyCake, seed, { skill, seed })
          expect(o.enigmasSolved + o.enigmasSkipped).toBeLessThanOrEqual(params.enigmaCount.max)
          if (skill === 'ideal') expect(o.enigmasSkipped).toBe(0)
          if (skill === 'random') expect(o.enigmasSolved).toBe(0)
        }
    }
    const results = simulate({
      theme: partyCake,
      levels: ['legend'],
      skills: botSkills,
      runs: 20,
      baseSeed: 1,
    })
    const md = toMarkdown(
      { label: 'teste', theme: 'party-cake', runs: 20, baseSeed: 1, engine: 'x' },
      results,
      [],
    )
    expect(md).toContain('## Enigmas')
  })

  it('metas carregam dos dados', () => {
    expect(targets.minIdealRandomGap).toBeGreaterThan(0)
  })

  it('intervalo de Wilson', () => {
    const ci = wilson(50, 100)
    expect(ci.low).toBeCloseTo(0.404, 2)
    expect(ci.high).toBeCloseTo(0.596, 2)
    expect(wilson(0, 0)).toEqual({ low: 0, high: 0 })
  })
})

describe('v1.3: prova do caso e desafio do dia', () => {
  it('o selo só vem com vitória e quando dava para provar; o aleatório nunca prova', () => {
    const params = difficultyOf('apprentice')
    for (let seed = 1; seed <= 30; seed++) {
      const ideal = playGame(params, partyCake, seed, { skill: 'ideal', seed })
      if (ideal.proved) expect(ideal.won && ideal.provable).toBe(true)
      // o ideal prova sempre que a maleta tem as duas evidências da dupla certa
      if (ideal.won && ideal.provable) expect(ideal.proved).toBe(true)
      expect(playGame(params, partyCake, seed, { skill: 'random', seed }).proved).toBe(false)
    }
  })

  it('passa os dias pelo calendário, com anos bissextos', () => {
    expect(nextDate('2026-12-31')).toBe('2027-01-01')
    expect(nextDate('2028-02-28')).toBe('2028-02-29')
    expect(nextDate('2027-02-28')).toBe('2027-03-01')
    expect(nextDate('2100-02-28')).toBe('2100-03-01')
    expect(datesFrom('2026-12-30', 3)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01'])
    expect(new Set(datesFrom('2026-01-01', 366)).size).toBe(366)
    expect(() => nextDate('2026-02-30')).toThrow(RangeError)
  })

  it.each(themeIds)('confere os desafios do dia e aponta o que sai da meta (%s)', (id) => {
    const results = checkDaily({
      theme: themes[id].pack,
      levels: ['apprentice', 'legend'],
      from: '2026-12-19',
      days: 20,
    })
    for (const r of results) {
      expect(r.days).toBe(20)
      expect(r.generationFailures + r.notUnique + r.belowSlack).toBe(0)
    }
    expect(dailyIssues(results).filter((i) => i.severity === 'error')).toEqual([])
    const bad = { ...(results[0] as DailyLevelResult), notUnique: 1, maxGenerationMs: 80 }
    expect(dailyIssues([bad]).map((i) => i.severity)).toEqual(['error', 'warning'])
    expect(dailyMarkdown(results)).toContain('de 2026-12-19 a 2027-01-07')
  })
})
