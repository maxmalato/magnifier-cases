// Conferência do desafio do dia (v1.3, docs/v1.3-proposal.md, seção 3): para cada data e cada
// nível, o mistério da semente do dia (`dailySeed`; na v1.4, também pelo caso) precisa ser
// gerado, ter solução única e a folga do nível. Também mede o tempo de geração, mistérios repetidos entre datas e a vitória
// do bot ideal nesses casos (só informação: o desafio usa os mesmos níveis de sempre).
import { isThemeId, themeDailySeed } from '@magnifier-cases/content'
import {
  dailySeed,
  difficultyOf,
  generateMysteryWithStats,
  isDailyDate,
  MysteryGenerationError,
  solve,
  type DifficultyParams,
  type LevelId,
  type ThemePack,
} from '@magnifier-cases/engine'
import type { CheckIssue } from './check.ts'
import { playGame } from './play.ts'
import { mean } from './stats.ts'

/** Meta de tempo de geração por mistério (roadmap, Etapa 11). Varia com a máquina: só aviso. */
export const DAILY_MAX_GENERATION_MS = 50

export interface DailyOptions {
  readonly theme: ThemePack
  readonly levels: readonly LevelId[]
  /** Primeira data (AAAA-MM-DD). */
  readonly from: string
  readonly days: number
  readonly paramsOf?: (level: LevelId) => DifficultyParams
  /** Relógio para medir o tempo de geração (injetado: a função continua testável). */
  readonly now?: () => number
}

export interface DailyLevelResult {
  readonly level: LevelId
  readonly from: string
  readonly to: string
  readonly days: number
  readonly generationFailures: number
  /** Mistérios sem solução única ao conferir com o solucionador (meta: 0). */
  readonly notUnique: number
  /** Mistérios com folga menor que a do nível (meta: 0). */
  readonly belowSlack: number
  /** Datas com o mesmo mistério de outra data do mesmo nível. */
  readonly repeated: number
  readonly avgGenerationMs: number
  readonly maxGenerationMs: number
  /** Vitória do bot ideal nos desafios gerados. */
  readonly idealWinRate: number
}

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0

/** O dia seguinte no calendário: "2026-12-31" → "2027-01-01". */
export function nextDate(date: string): string {
  if (!isDailyDate(date)) throw new RangeError(`data inválida: ${date}`)
  let [y, m, d] = date.split('-').map(Number) as [number, number, number]
  const last = m === 2 && isLeap(y) ? 29 : (DAYS_IN_MONTH[m - 1] ?? 31)
  d++
  if (d > last) {
    d = 1
    m++
    if (m > 12) {
      m = 1
      y++
    }
  }
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** As datas a partir de `from`, uma por dia. */
export function datesFrom(from: string, days: number): string[] {
  const out: string[] = []
  let date = from
  for (let i = 0; i < days; i++) {
    out.push(date)
    date = nextDate(date)
  }
  return out
}

export function checkDailyLevel(level: LevelId, options: DailyOptions): DailyLevelResult {
  const params = options.paramsOf?.(level) ?? difficultyOf(level)
  const now = options.now ?? (() => 0)
  const dates = datesFrom(options.from, options.days)
  const seen = new Set<string>()
  const times: number[] = []
  let failures = 0
  let notUnique = 0
  let belowSlack = 0
  let repeated = 0
  let wins = 0
  let played = 0
  for (const [i, date] of dates.entries()) {
    // v1.4: a semente do caso (o bolo mantém a da v1.3)
    const themeId = options.theme.id
    const seed = isThemeId(themeId)
      ? themeDailySeed(date, level, themeId)
      : dailySeed(date, level, themeId)
    const start = now()
    let mystery
    try {
      mystery = generateMysteryWithStats(params, options.theme, seed).mystery
    } catch (error) {
      if (!(error instanceof MysteryGenerationError)) throw error
      failures++
      continue
    }
    times.push(now() - start)
    const check = solve(mystery.cards, mystery.cast, Infinity, params.enigmaSkipCost)
    if (
      !check.unique ||
      check.solution?.culpritId !== mystery.solution.culpritId ||
      check.solution?.hideoutId !== mystery.solution.hideoutId
    )
      notUnique++
    if (mystery.oracle.slack < params.minSlack) belowSlack++
    const fingerprint = JSON.stringify([mystery.solution, mystery.cards.map((c) => c.effect)])
    if (seen.has(fingerprint)) repeated++
    seen.add(fingerprint)
    played++
    if (playGame(params, options.theme, seed, { skill: 'ideal', seed: (0x5eed + i) >>> 0 }).won)
      wins++
  }
  return {
    level,
    from: options.from,
    to: dates.at(-1) ?? options.from,
    days: dates.length,
    generationFailures: failures,
    notUnique,
    belowSlack,
    repeated,
    avgGenerationMs: mean(times),
    maxGenerationMs: times.length ? Math.max(...times) : 0,
    idealWinRate: played ? wins / played : 0,
  }
}

export function checkDaily(options: DailyOptions): DailyLevelResult[] {
  return options.levels.map((level) => checkDailyLevel(level, options))
}

/** Falha, solução não única ou folga menor quebram o build; repetição e tempo são aviso. */
export function dailyIssues(results: readonly DailyLevelResult[]): CheckIssue[] {
  const issues: CheckIssue[] = []
  for (const r of results) {
    const add = (severity: CheckIssue['severity'], message: string) =>
      issues.push({ level: `${r.level} (desafio do dia)`, severity, message })
    if (r.generationFailures > 0) add('error', `${r.generationFailures} data(s) sem mistério`)
    if (r.notUnique > 0) add('error', `${r.notUnique} mistério(s) sem solução única`)
    if (r.belowSlack > 0) add('error', `${r.belowSlack} mistério(s) com folga abaixo do nível`)
    if (r.repeated > 0) add('warning', `${r.repeated} data(s) repetem o mistério de outra`)
    if (r.maxGenerationMs > DAILY_MAX_GENERATION_MS)
      add(
        'warning',
        `geração levou até ${r.maxGenerationMs.toFixed(1)} ms (meta: < ${DAILY_MAX_GENERATION_MS} ms)`,
      )
  }
  return issues
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`

/** Seção do relatório em Markdown. */
export function dailyMarkdown(results: readonly DailyLevelResult[]): string {
  const first = results[0]
  if (!first) return ''
  const lines = [
    '## Desafio do dia',
    '',
    `${first.days} datas por nível, de ${first.from} a ${first.to}, com a semente do dia de cada caso.`,
    '',
    '| Nível | Sem mistério | Sem solução única | Folga abaixo | Repetidos | Geração média (ms) | Geração máxima (ms) | Vitória do ideal |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ]
  for (const r of results)
    lines.push(
      `| ${r.level} | ${r.generationFailures} | ${r.notUnique} | ${r.belowSlack} | ${r.repeated} | ${r.avgGenerationMs.toFixed(3)} | ${r.maxGenerationMs.toFixed(2)} | ${pct(r.idealWinRate)} |`,
    )
  lines.push('')
  return lines.join('\n')
}
