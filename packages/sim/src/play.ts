// Uma partida inteira jogada por bots (todos os assentos com a mesma política).
import {
  clockAt,
  evidenceDomain,
  newGame,
  transition,
  viewFor,
  type DifficultyParams,
  type GameState,
  type ThemePack,
} from '@magnifier-cases/engine'
import { botMove, type BotOptions } from '@magnifier-cases/bots'

/** `accusations-exhausted`: passou do limite de acusações erradas do nível (Perito e Lenda). */
export type EndCause = 'won' | 'timeout-actions' | 'timeout-accusation' | 'accusations-exhausted'

export interface GameOutcome {
  readonly won: boolean
  readonly cause: EndCause
  /** Ações gastas (o relógio): ações do nível − ações restantes. */
  readonly actionsUsed: number
  /** Horário da vitória ("16:30"); null se o tempo esgotou. */
  readonly solvedAt: string | null
  readonly wrongAccusations: number
  readonly cardsOpened: number
  /** Enigmas resolvidos e pulados (v1.2) e tentativas erradas (de graça). */
  readonly enigmasSolved: number
  readonly enigmasSkipped: number
  readonly enigmaWrongTries: number
  /** Prova do caso (v1.3): venceu com o selo "Caso provado". */
  readonly proved: boolean
  /** No fim, a maleta tinha uma evidência do culpado e uma do esconderijo (dava para provar). */
  readonly provable: boolean
}

export const SIM_SEATS = ['seat-1', 'seat-2', 'seat-3'] as const

export function playGame(
  params: DifficultyParams,
  theme: ThemePack,
  seed: number,
  bot: BotOptions,
): GameOutcome {
  let state: GameState = newGame({ params, theme, seats: SIM_SEATS, seed })
  let lastWasWrongAccusation = false
  let enigmaWrongTries = 0
  // limite de segurança: toda ação gasta tempo ou encerra a partida, menos as tentativas de
  // enigma (de graça, mas limitadas pela política dos bots)
  for (let step = 0; step < 200 && state.phase === 'playing'; step++) {
    const seat = state.activeSeat
    const action = botMove(viewFor(state, seat), seat, bot)
    const result = transition(state, action, { seat })
    if (!result.ok) throw new Error(`o bot ${bot.skill} fez uma ação recusada: ${result.reason}`)
    if (result.events.some((e) => e.type === 'enigma-wrong')) {
      enigmaWrongTries++
      state = result.state
      continue
    }
    lastWasWrongAccusation = result.events.some((e) => e.type === 'accused-wrong')
    state = result.state
  }
  if (state.phase === 'playing') throw new Error('a partida não terminou')
  const won = state.phase === 'won'
  const actionsUsed = params.actionsTotal - Math.max(0, state.actionsLeft)
  return {
    won,
    cause: won
      ? 'won'
      : state.phase === 'exhausted'
        ? 'accusations-exhausted'
        : lastWasWrongAccusation
          ? 'timeout-accusation'
          : 'timeout-actions',
    actionsUsed,
    solvedAt: won ? clockAt(params, state.actionsLeft) : null,
    wrongAccusations: state.wrongAccusations.length,
    cardsOpened: state.cards.filter((c) => c.opened).length,
    enigmasSolved: state.cards.filter((c) => c.enigmaResult === 'solved').length,
    enigmasSkipped: state.cards.filter((c) => c.enigmaResult === 'skipped').length,
    enigmaWrongTries,
    proved: viewFor(state).reveal?.proved ?? false,
    provable: hasEvidence(state, 'suspect') && hasEvidence(state, 'place'),
  }
}

/** A maleta tem uma evidência aberta que inclui o culpado (suspect) ou o esconderijo (place). */
function hasEvidence(state: GameState, domain: 'suspect' | 'place'): boolean {
  const target = domain === 'suspect' ? state.solution.culpritId : state.solution.hideoutId
  return state.cards.some(
    (c) =>
      c.opened &&
      evidenceDomain(c) === domain &&
      'ids' in c.effect &&
      (c.effect.ids as readonly string[]).includes(target),
  )
}
