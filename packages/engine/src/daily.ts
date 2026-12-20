// Desafio do dia (v1.3, docs/v1.3-proposal.md): a semente sai da data e do nível, então no
// mesmo dia e no mesmo nível todos jogam o mesmo caso. A data vem de fora (o motor nunca lê o
// relógio). A semente é pública por desenho: exceção registrada em 18/12/2026.
import type { LevelId } from './schema.ts'

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** Dias do mês (calendário gregoriano), sem usar Date. */
function daysIn(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

/** A data existe no calendário e está no formato AAAA-MM-DD. */
export function isDailyDate(date: string): boolean {
  const match = DATE.exec(date)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  return (
    year >= 2000 &&
    year <= 2999 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysIn(year, month)
  )
}

/**
 * Semente do desafio do dia: mesma data, mesmo nível e mesmo caso, mesma semente (FNV-1a +
 * mistura). v1.4: o caso (`themeId`) entra na conta; sem ele, a conta é a da v1.3, para o desafio
 * do caso original (o bolo) não mudar. Quem chama decide qual caso vai sem id (o conteúdo).
 */
export function dailySeed(date: string, level: LevelId, themeId?: string): number {
  if (!isDailyDate(date)) throw new RangeError('data do desafio inválida')
  let h = 0x811c9dc5
  for (const ch of `daily|${date}|${level}${themeId === undefined ? '' : `|${themeId}`}`) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 0x01000193)
  }
  // mistura final (murmur3) para espalhar datas vizinhas
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return h >>> 0
}
