// O jogo (magnifier-cases) visto pelo kit de salas (GameDefinition): liga o motor, o tema e os bots às
// salas. O estado só sai por viewFor (PublicView); o bot joga só com a visão.
import { botMove } from '@magnifier-cases/bots'
import { isThemeId, themeDailySeed, themeIdOr, themes } from '@magnifier-cases/content'
import {
  activeSeatOf,
  actorsOf,
  difficultyOf,
  endGame,
  newGame,
  parseAction,
  transition,
  viewFor,
  type Action,
  type GameEvent,
  type GameState,
  type PublicView,
} from '@magnifier-cases/engine'
import type { GameDefinition } from '@magnifier-cases/kit'
import {
  defaultRoomConfig,
  parseRoomConfig,
  parseMark,
  parseSuggestion,
  roomParams,
  type RoomConfig,
} from '@magnifier-cases/protocol'

/** Semente de decisão do bot a partir do assento (nunca a semente do mistério). */
function botSeedOf(seat: string): number {
  let h = 2166136261
  for (const ch of seat) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return h >>> 0
}

export const magnifierCases: GameDefinition<GameState, Action, GameEvent, RoomConfig, PublicView> =
  {
    id: 'magnifier-cases',
    minSeats: 2,
    maxSeats: 6,
    defaultConfig: defaultRoomConfig,
    // v1.4: caso desconhecido é recusado; sem caso, o original (o bolo)
    parseConfig: (value) => {
      const config = parseRoomConfig(value)
      return config && (config.theme === undefined || isThemeId(config.theme)) ? config : null
    },
    parseAction,
    parseSuggestion,
    parseMark,
    maxSuggestionChangesPerTurn: roomParams.maxSuggestionChangesPerTurn,
    // desafio do dia (v1.3): a semente sai da data, do nível e do caso (pública, exceção
    // aprovada em 18/12/2026); sem ele, a semente sorteada pela sala (secreta). v1.4: o caso da
    // sala; sem caso, o original
    newGame: (config, seats, seed) => {
      const themeId = themeIdOr(config.theme)
      return newGame({
        params: difficultyOf(config.level),
        theme: themes[themeId].pack,
        seats,
        seed: config.daily ? themeDailySeed(config.daily, config.level, themeId) : seed,
      })
    },
    transition(state, action, seat) {
      const result = transition(state, action, { seat })
      return result.ok
        ? { ok: true, state: result.state, events: result.events }
        : { ok: false, reason: result.reason }
    },
    endGame(state) {
      const result = endGame(state)
      return result.ok
        ? { ok: true, state: result.state, events: result.events }
        : { ok: false, reason: result.reason }
    },
    activeSeat: activeSeatOf,
    actorsOf,
    turnKey: (state) => String(state.turn),
    isOver: (state) => state.phase !== 'playing',
    viewFor: (state, viewer) => viewFor(state, viewer),
    // Os eventos só levam a solução no fim (revealed), quando ela já é pública.
    eventsFor: (events) => events,
    botMove: (view, seat) => botMove(view, seat, { skill: 'casual', seed: botSeedOf(seat) }),
  }
