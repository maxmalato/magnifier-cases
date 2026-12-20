// Desafio do dia (v1.3, docs/v1.3-proposal.md, seção 3): a data vem do calendário do aparelho
// (funciona sem internet). O aparelho lembra só, por data, nível e caso (v1.4), que o desafio
// foi jogado e, na vitória, o horário do relógio. Nada de nome, apelido, sequência de dias ou
// ranking.
import { defaultThemeId, type ThemeId } from '@magnifier-cases/content'
import { isDailyDate, type LevelId } from '@magnifier-cases/engine'

const STORAGE_KEY = 'magnifier-cases:daily'
/** Dias guardados (o resto é apagado ao gravar): o bastante para "hoje" em qualquer fuso. */
const KEEP_DAYS = 7

export interface DailyRecord {
  /** Horário da vitória ("15:30"); null se jogaram e não venceram. */
  readonly solvedAt: string | null
}

type Store = Record<string, DailyRecord>

const pad = (n: number) => String(n).padStart(2, '0')

/** A data local do aparelho no formato AAAA-MM-DD. */
export function localDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Data legível para o título: "19 de dezembro" / "December 19". */
export function dailyLabel(date: string, locale: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(
    new Date(y, m - 1, d),
  )
}

/** O caso original fica com a chave da v1.3 (o que já foi jogado continua lembrado). */
const keyOf = (date: string, level: LevelId, theme: ThemeId) =>
  theme === defaultThemeId ? `${date}|${level}` : `${date}|${level}|${theme}`

function read(storage: Storage | undefined): Store {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    const value = raw ? (JSON.parse(raw) as unknown) : null
    if (!value || typeof value !== 'object') return {}
    const out: Store = {}
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      const solvedAt = (entry as { solvedAt?: unknown } | null)?.solvedAt
      if (typeof solvedAt === 'string' || solvedAt === null) out[key] = { solvedAt }
    }
    return out
  } catch {
    return {}
  }
}

const defaultStorage = (): Storage | undefined => {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

/** O que o aparelho lembra deste desafio (null se ainda não jogaram). */
export function dailyRecord(
  date: string,
  level: LevelId,
  theme: ThemeId,
  storage: Storage | undefined = defaultStorage(),
): DailyRecord | null {
  return read(storage)[keyOf(date, level, theme)] ?? null
}

/**
 * Grava que o desafio foi jogado. Uma vitória nunca é trocada por uma derrota (fica o melhor
 * resultado); só os últimos dias ficam guardados.
 */
export function rememberDaily(
  date: string,
  level: LevelId,
  theme: ThemeId,
  solvedAt: string | null,
  storage: Storage | undefined = defaultStorage(),
): void {
  if (!isDailyDate(date)) return
  const store = read(storage)
  const previous = store[keyOf(date, level, theme)]
  const best =
    previous?.solvedAt && (!solvedAt || previous.solvedAt < solvedAt) ? previous.solvedAt : solvedAt
  store[keyOf(date, level, theme)] = { solvedAt: best }
  const recent = [...new Set(Object.keys(store).map((k) => k.split('|')[0] ?? ''))]
    .sort()
    .slice(-KEEP_DAYS)
  const kept = Object.fromEntries(
    Object.entries(store).filter(([k]) => recent.includes(k.split('|')[0] ?? '')),
  )
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(kept))
  } catch {
    // sem espaço ou bloqueado: o aviso de "já jogaram" só não aparece
  }
}
