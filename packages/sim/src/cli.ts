// CLI da simulação: `pnpm simulate [opções]`.
//   --runs N        mistérios por nível e por bot (padrão: 10000)
//   --seed N        semente do primeiro mistério (padrão: 1)
//   --levels a,b    níveis (padrão: todos)
//   --skills a,b    bots (padrão: ideal,casual,random)
//   --out caminho   grava caminho.md e caminho.json (ex.: docs/simulation/2026-11-25-baseline)
//   --label texto   título do relatório
//   --check         sai com erro se algum nível ficar fora da meta (usado na CI)
//   --daily         confere também os desafios do dia (v1.3)
//   --days N        datas conferidas por nível (padrão: 365)
//   --from data     primeira data, AAAA-MM-DD (padrão: hoje, no calendário UTC)
//   --theme id      caso simulado (padrão: party-cake; v1.4: camp-lantern)
import { writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { botSkills, type BotSkill } from '@magnifier-cases/bots'
import { defaultThemeId, isThemeId, themeIds, themes } from '@magnifier-cases/content'
import { ENGINE_ID, levelIds, type LevelId } from '@magnifier-cases/engine'
import { checkTargets } from './check.ts'
import { checkDaily, dailyIssues, dailyMarkdown } from './daily.ts'
import { FULL_RUN_SIZE } from './index.ts'
import { toJson, toMarkdown } from './report.ts'
import { simulate } from './runner.ts'

const { values } = parseArgs({
  options: {
    runs: { type: 'string' },
    seed: { type: 'string' },
    levels: { type: 'string' },
    skills: { type: 'string' },
    out: { type: 'string' },
    label: { type: 'string' },
    check: { type: 'boolean', default: false },
    daily: { type: 'boolean', default: false },
    days: { type: 'string' },
    from: { type: 'string' },
    theme: { type: 'string' },
  },
})

function list<T extends string>(raw: string | undefined, allowed: readonly T[]): T[] {
  if (!raw) return [...allowed]
  const items = raw.split(',').map((s) => s.trim())
  for (const item of items)
    if (!(allowed as readonly string[]).includes(item))
      throw new Error(`valor desconhecido: ${item}`)
  return items as T[]
}

const runs = Number(values.runs ?? FULL_RUN_SIZE)
const baseSeed = Number(values.seed ?? 1)
if (!Number.isInteger(runs) || runs < 1) throw new Error('--runs precisa ser um inteiro positivo')
if (!Number.isInteger(baseSeed) || baseSeed < 0)
  throw new Error('--seed precisa ser um inteiro ≥ 0')

const themeId = values.theme ?? defaultThemeId
if (!isThemeId(themeId)) throw new Error(`--theme precisa ser um destes: ${themeIds.join(', ')}`)
const theme = themes[themeId].pack
const levels = list<LevelId>(values.levels, levelIds)
const skills = list<BotSkill>(values.skills, botSkills)
const started = performance.now()
const results = simulate({
  theme,
  levels,
  skills,
  runs,
  baseSeed,
  now: () => performance.now(),
})
const days = Number(values.days ?? 365)
if (!Number.isInteger(days) || days < 1) throw new Error('--days precisa ser um inteiro positivo')
const daily = values.daily
  ? checkDaily({
      theme,
      levels,
      from: values.from ?? new Date().toISOString().slice(0, 10),
      days,
      now: () => performance.now(),
    })
  : []
const issues = [...checkTargets(results), ...dailyIssues(daily)]
const meta = {
  label: values.label ?? 'simulação',
  theme: themeId,
  runs,
  baseSeed,
  engine: ENGINE_ID,
}
const markdown = toMarkdown(meta, results, issues, dailyMarkdown(daily))
console.log(markdown)
console.log(`Tempo total: ${((performance.now() - started) / 1000).toFixed(1)} s`)
if (values.out) {
  writeFileSync(`${values.out}.md`, markdown)
  writeFileSync(
    `${values.out}.json`,
    `${JSON.stringify({ ...toJson(meta, results, issues), daily }, null, 2)}\n`,
  )
  console.log(`Relatório gravado em ${values.out}.md e ${values.out}.json`)
}
const errors = issues.filter((i) => i.severity === 'error')
if (values.check && errors.length > 0) {
  console.error(`${errors.length} meta(s) fora do alvo.`)
  process.exitCode = 1
}
