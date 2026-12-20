// Relatório da simulação em Markdown (para ler) e JSON (versionado, para comparar).
import type { CheckIssue } from './check.ts'
import type { LevelResult } from './runner.ts'
import { targetOf, targets } from './targets.ts'

export interface ReportMeta {
  readonly label: string
  /** v1.4: o caso simulado (`party-cake`, `camp-lantern`). */
  readonly theme: string
  readonly runs: number
  readonly baseSeed: number
  readonly engine: string
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`
const num = (x: number) => x.toFixed(2)

export function toJson(
  meta: ReportMeta,
  results: readonly LevelResult[],
  issues: readonly CheckIssue[],
) {
  return { meta, targets, results, issues }
}

export function toMarkdown(
  meta: ReportMeta,
  results: readonly LevelResult[],
  issues: readonly CheckIssue[],
  /** Seção extra antes das metas (desafio do dia, v1.3). */
  extra = '',
): string {
  const lines: string[] = []
  lines.push(`# Simulação: ${meta.label}`, '')
  lines.push(
    `Caso \`${meta.theme}\`: ${meta.runs} mistérios por nível e por bot, sementes ${meta.baseSeed} a ${meta.baseSeed + meta.runs - 1} (${meta.engine}).`,
    '',
  )
  lines.push('## Taxa de vitória', '')
  lines.push('| Nível | Ideal | Casual | Aleatório | Ideal − aleatório | Metas (ideal / casual) |')
  lines.push('| --- | --- | --- | --- | --- | --- |')
  for (const r of results) {
    const t = targetOf(r.level)
    const cell = (skill: string) => {
      const b = r.bots.find((x) => x.skill === skill)
      return b ? `${pct(b.winRate)} (${pct(b.winRateCi95.low)}–${pct(b.winRateCi95.high)})` : '–'
    }
    const gap = r.idealRandomGap === null ? '–' : pct(r.idealRandomGap)
    lines.push(
      `| ${r.level} | ${cell('ideal')} | ${cell('casual')} | ${cell('random')} | ${gap} | ≥ ${pct(t.idealMin)} / ${pct(t.casual.min)}–${pct(t.casual.max)} |`,
    )
  }
  lines.push('', `Meta da diferença ideal − aleatório: ≥ ${pct(targets.minIdealRandomGap)}.`, '')
  lines.push('## Partidas', '')
  lines.push(
    '| Nível | Bot | Ações usadas | Horário médio da vitória | Vitória | Tempo (ações) | Tempo (acusação) | Acusações esgotadas | Acusações erradas | Cartas abertas |',
  )
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const r of results)
    for (const b of r.bots)
      lines.push(
        `| ${r.level} | ${b.skill} | ${num(b.avgActionsUsed)} | ${b.avgSolvedAt ?? '–'} | ${b.endCauses.won} | ${b.endCauses['timeout-actions']} | ${b.endCauses['timeout-accusation']} | ${b.endCauses['accusations-exhausted']} | ${num(b.avgWrongAccusations)} | ${num(b.avgCardsOpened)} |`,
      )
  // enigmas (v1.2): só quando algum nível tem enigmas
  if (results.some((r) => r.bots.some((b) => b.avgEnigmasSolved + b.avgEnigmasSkipped > 0))) {
    lines.push('', '## Enigmas', '')
    for (const r of results)
      if (r.enigmaKeyRate !== null)
        lines.push(
          `- ${r.level}: ${pct(r.enigmaKeyRate)} das pistas atrás de enigmas são do caminho mais curto.`,
        )
    lines.push('')
    lines.push(
      '| Nível | Bot | Partidas com enigma | Resolvidos por partida | Pulados por partida | Pulados (dos abertos) | Tentativas erradas por partida |',
    )
    lines.push('| --- | --- | --- | --- | --- | --- | --- |')
    for (const r of results)
      for (const b of r.bots) {
        const opened = b.avgEnigmasSolved + b.avgEnigmasSkipped
        lines.push(
          `| ${r.level} | ${b.skill} | ${pct(b.enigmaGameRate)} | ${num(b.avgEnigmasSolved)} | ${num(b.avgEnigmasSkipped)} | ${opened > 0 ? pct(b.avgEnigmasSkipped / opened) : '–'} | ${num(b.avgEnigmaWrongTries)} |`,
        )
      }
  }
  // prova do caso (v1.3): o selo nunca muda vitória nem tempo; aqui só a frequência
  lines.push('', '## Prova do caso', '')
  lines.push(
    'Entre as vitórias: com o selo "Caso provado" e com evidência na maleta para provar.',
    '',
  )
  lines.push('| Nível | Bot | Vitórias com selo | Vitórias em que dava para provar |')
  lines.push('| --- | --- | --- | --- |')
  for (const r of results)
    for (const b of r.bots)
      lines.push(`| ${r.level} | ${b.skill} | ${pct(b.provedRate)} | ${pct(b.provableRate)} |`)
  lines.push('', '## Gerador', '')
  lines.push(
    '| Nível | Mistérios | Falhas | Tentativas por mistério | Custo mínimo médio | Folga (distribuição) | Tempo médio (ms) |',
  )
  lines.push('| --- | --- | --- | --- | --- | --- | --- |')
  for (const r of results) {
    const slack = Object.entries(r.slack)
      .map(([k, v]) => `${k}: ${pct(v / Math.max(1, r.mysteries))}`)
      .join(', ')
    lines.push(
      `| ${r.level} | ${r.mysteries} | ${r.generationFailures} | ${num(r.avgAttempts)} | ${num(r.avgMinCost)} | ${slack} | ${r.avgGenerationMs.toFixed(3)} |`,
    )
  }
  if (extra) lines.push('', extra.trimEnd())
  lines.push('', '## Metas', '')
  if (issues.length === 0) lines.push('Todos os níveis dentro das metas.')
  else
    for (const i of issues)
      lines.push(
        `- ${i.severity === 'error' ? 'Fora da meta' : 'Aviso'} — **${i.level}:** ${i.message}`,
      )
  if (!targets.casualEnforced)
    lines.push(
      '',
      'A faixa do bot casual é só aviso até ele ser calibrado com partidas reais (Etapa 8).',
    )
  lines.push('')
  return lines.join('\n')
}
