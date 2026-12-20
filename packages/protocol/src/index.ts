// Protocolo do jogo (magnifier-cases) entre o aparelho e a sala (spec, seção 8). O envelope é o do kit;
// aqui ficam os conteúdos deste jogo, validados com Zod. O servidor nunca confia no aparelho:
// toda ação passa por parseAction (formato) e depois pelo motor (regra). O estado só sai como
// PublicView, nunca o estado completo.
import {
  answerFits,
  candidatesOf,
  isDailyDate,
  LevelIdSchema,
  questions,
  type Question,
  type GameEvent,
  type GameState,
  type LevelId,
  type PublicView,
} from '@magnifier-cases/engine'
import type { RoomView, ServerMessage } from '@magnifier-cases/kit'
import { z } from 'zod'
import raw from '../data/room-params.json' with { type: 'json' }

/** Versão do protocolo (o /api/health do servidor a devolve). */
export const PROTOCOL_ID = 'magnifier-cases/v1'

/** Configuração da partida escolhida no lobby. */
export interface RoomConfig {
  readonly level: LevelId
  /**
   * Desafio do dia (v1.3): a data (AAAA-MM-DD) do aparelho de quem liga o desafio. O mistério sai
   * de `dailySeed(data, nível)`; sem ela, a semente é sorteada pelo servidor (secreta).
   */
  readonly daily?: string | undefined
  /**
   * v1.4: o caso (tema) da partida, como `camp-lantern`. Ausente: o caso original (o bolo), para
   * salas e aparelhos de antes da v1.4. O protocolo só confere o formato; o servidor confere se o
   * caso existe (o protocolo não depende do conteúdo).
   */
  readonly theme?: string | undefined
}

export const defaultRoomConfig: RoomConfig = { level: 'apprentice' }

const RoomConfigSchema = z.strictObject({
  level: LevelIdSchema,
  daily: z.string().refine(isDailyDate).optional(),
  theme: z
    .string()
    .regex(/^[a-z][a-z0-9-]{0,31}$/)
    .optional(),
})

export function parseRoomConfig(value: unknown): RoomConfig | null {
  const result = RoomConfigSchema.safeParse(value)
  if (!result.success) return null
  const { level, daily, theme } = result.data
  return { level, ...(daily ? { daily } : {}), ...(theme ? { theme } : {}) }
}

const DAY_MS = 86_400_000

/**
 * A data do desafio vale se for ontem, hoje ou amanhã no calendário UTC do servidor (os fusos do
 * mundo cabem nessa janela). `now` vem de quem chama (o protocolo não lê o relógio).
 */
export function dailyDateAllowed(date: string, now: number): boolean {
  if (!isDailyDate(date)) return false
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  const day = Date.UTC(y, m - 1, d)
  const today = Math.floor(now / DAY_MS) * DAY_MS
  return Math.abs(day - today) <= DAY_MS
}

/** Configuração aceita agora: formato válido e, no desafio do dia, a data na janela. */
export function roomConfigAllowed(config: RoomConfig, now: number): boolean {
  return config.daily === undefined || dailyDateAllowed(config.daily, now)
}

/** Parâmetros da sala que são (a testar): vivem em data/room-params.json. */
export const RoomParamsSchema = z.object({
  /** Quantas vezes cada jogador marca ou troca a sugestão num mesmo turno. */
  maxSuggestionChangesPerTurn: z.int().min(1),
})
export const roomParams = RoomParamsSchema.parse(raw)

/**
 * Sugestão (opinar, regras, seção 8): uma opção do menu de ações, um lugar, um suspeito (com a
 * pergunta, v1.1) ou uma dupla de acusação. No fio vai como objeto; na sala fica como texto curto
 * ("place:bakery", "suspect:lucia:where").
 */
export type SuggestionTarget =
  | { readonly kind: 'option'; readonly option: 'investigate' | 'interrogate' | 'move' | 'accuse' }
  | { readonly kind: 'suspect'; readonly id: string; readonly question?: Question | undefined }
  | { readonly kind: 'place'; readonly id: string }
  | { readonly kind: 'pair'; readonly suspectId: string; readonly placeId: string }
  /** Resposta do enigma pendente (v1.2): os mesmos números da ação `solve`. */
  | { readonly kind: 'answer'; readonly answer: readonly number[] }

const Id = z.string().min(1).max(64)
const SuggestionSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('option'),
    option: z.enum(['investigate', 'interrogate', 'move', 'accuse']),
  }),
  z.strictObject({ kind: z.literal('suspect'), id: Id, question: z.enum(questions).optional() }),
  z.strictObject({ kind: z.literal('place'), id: Id }),
  z.strictObject({ kind: z.literal('pair'), suspectId: Id, placeId: Id }),
  z.strictObject({
    kind: z.literal('answer'),
    answer: z.array(z.int().min(0).max(31)).min(1).max(8),
  }),
])

/** Texto curto da sugestão, guardado na sala e mostrado a todos. */
export function encodeSuggestion(target: SuggestionTarget): string {
  switch (target.kind) {
    case 'option':
      return `option:${target.option}`
    case 'suspect':
      return target.question ? `suspect:${target.id}:${target.question}` : `suspect:${target.id}`
    case 'place':
      return `place:${target.id}`
    case 'pair':
      return `pair:${target.suspectId}:${target.placeId}`
    case 'answer':
      return `answer:${target.answer.join('-')}`
  }
}

/** Lê o texto curto de volta (para a interface). */
export function decodeSuggestion(text: string): SuggestionTarget | null {
  const [kind, a, b] = text.split(':')
  if (
    kind === 'option' &&
    (a === 'investigate' || a === 'interrogate' || a === 'move' || a === 'accuse')
  )
    return { kind, option: a }
  if (kind === 'suspect' && a) {
    if (b === undefined) return { kind, id: a }
    const question = questions.find((q) => q === b)
    return question ? { kind, id: a, question } : null
  }
  if (kind === 'place' && a) return { kind, id: a }
  if (kind === 'pair' && a && b) return { kind, suspectId: a, placeId: b }
  if (kind === 'answer' && a && b === undefined && /^\d{1,2}(-\d{1,2}){0,7}$/.test(a))
    return { kind, answer: a.split('-').map(Number) }
  return null
}

/**
 * Valida a sugestão contra o elenco da partida; devolve o texto curto ou null. A resposta de
 * enigma só vale com um enigma pendente e no formato dele (nunca diz se está certa).
 */
export function parseSuggestion(
  state: Pick<GameState, 'cast' | 'cards' | 'pendingEnigma'>,
  value: unknown,
): string | null {
  const result = SuggestionSchema.safeParse(value)
  if (!result.success) return null
  const target = result.data
  if (target.kind === 'answer') {
    const pending = state.pendingEnigma
    const puzzle = pending && state.cards.find((c) => c.id === pending.cardId)?.enigma?.puzzle
    return puzzle && answerFits(puzzle, target.answer) ? encodeSuggestion(target) : null
  }
  const { suspects, places } = state.cast
  if (target.kind === 'suspect' && !suspects.includes(target.id)) return null
  if (target.kind === 'place' && !places.includes(target.id)) return null
  if (
    target.kind === 'pair' &&
    (!suspects.includes(target.suspectId) || !places.includes(target.placeId))
  )
    return null
  return encodeSuggestion(target)
}

/**
 * Caderno compartilhado (nova dinâmica, docs/new-dynamics.md, seção 5): a marca é o id de um
 * suspeito ou lugar do elenco. Não existe no caderno automático (Aprendiz). No Investigador o
 * jogo confere: riscar o que as pistas ainda não descartam é recusado (desfazer vale sempre).
 */
export function parseMark(
  state: Pick<GameState, 'cast' | 'params' | 'cards'>,
  value: unknown,
  crossed: boolean,
): string | null {
  if (typeof value !== 'string') return null
  const { suspects, places } = state.cast
  if (!suspects.includes(value) && !places.includes(value)) return null
  const mode = state.params.notebookMode
  if (mode === 'auto') return null
  if (crossed && mode === 'checked') {
    const open = candidatesOf(
      state.cast,
      state.cards.filter((c) => c.opened),
    )
    if (open.suspects.includes(value) || open.places.includes(value)) return null
  }
  return value
}

/** O que cada aparelho recebe: a sala com a visão pública do jogo. */
export type MagnifierRoomView = RoomView<PublicView, RoomConfig>
export type MagnifierServerMessage = ServerMessage<MagnifierRoomView, GameEvent>
