// Estado da partida, `transition` e `viewFor` (spec, seções 4 e 5). Tudo puro: nada muta a
// entrada, nada lê relógio ou sorteia fora do PRNG. A única saída do estado é `viewFor`.
import { z } from 'zod'
import { answerFits, hintsOf, isRightAnswer } from './enigma.ts'
import { evidenceDomain, proofFits, proofHolds } from './evidence.ts'
import { generateMystery } from './generator.ts'
import { candidates, candidatesOf, clockAt, derivedEffects } from './rules.ts'
import type { DifficultyParams, ThemePack } from './schema.ts'
import {
  questions,
  type Action,
  type CandidateLists,
  type ClueCard,
  type Ctx,
  type GameEvent,
  type GameState,
  type HintData,
  type NotebookEntry,
  type EnigmaResult,
  type OpenedCard,
  type PendingEnigma,
  type PublicEnigma,
  type PublicView,
  type Reveal,
  type SeatId,
  type StoryEvidence,
  type StoryFacts,
  type TransitionResult,
} from './types.ts'

export interface NewGameInput {
  readonly params: DifficultyParams
  readonly theme: ThemePack
  /** Assentos na ordem fixa dos turnos (pessoas e bots). */
  readonly seats: readonly SeatId[]
  /** SECRETA: vem do servidor (ou do aparelho, no modo local). */
  readonly seed: number
}

/** Partida nova: gera o mistério e põe a equipe na Praça. */
export function newGame({ params, theme, seats, seed }: NewGameInput): GameState {
  if (seats.length === 0) throw new RangeError('a partida precisa de pelo menos um assento')
  if (new Set(seats).size !== seats.length) throw new RangeError('assentos repetidos')
  const mystery = generateMystery(params, theme, seed)
  return {
    themeId: theme.id,
    level: params.id,
    params,
    seed,
    cast: mystery.cast,
    solution: mystery.solution,
    cards: mystery.cards,
    oracle: mystery.oracle,
    teamAt: 'square',
    actionsLeft: params.actionsTotal,
    seats: [...seats],
    activeSeat: seats[0] as SeatId,
    turn: 0,
    wrongAccusations: [],
    phase: 'playing',
  }
}

// ---------- Ações vindas de fora ----------

const id = z.string().min(1).max(64)
const ActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('move'), placeId: id }).strict(),
  z.object({ type: z.literal('investigate') }).strict(),
  z.object({ type: z.literal('interrogate'), suspectId: id, question: z.enum(questions) }).strict(),
  z
    .object({
      type: z.literal('accuse'),
      suspectId: id,
      placeId: id,
      // v1.3: provar o caso (opcional): uma evidência para cada metade
      proof: z.object({ suspectCardId: id, placeCardId: id }).strict().optional(),
    })
    .strict(),
  // a resposta do enigma: índices de pedaços ou de opções (o formato é conferido pelo motor)
  z
    .object({ type: z.literal('solve'), answer: z.array(z.int().min(0).max(31)).min(1).max(8) })
    .strict(),
  z.object({ type: z.literal('skip-enigma') }).strict(),
])

/** Valida uma ação vinda do aparelho (formato). A regra é conferida por `transition`. */
export function parseAction(raw: unknown): Action | null {
  const parsed = ActionSchema.safeParse(raw)
  return parsed.success ? parsed.data : null
}

// ---------- Transição ----------

function openedCard(card: ClueCard): OpenedCard {
  return {
    id: card.id,
    source: card.source,
    effect: card.effect,
    textKey: card.textKey,
    slots: card.slots,
    ...(card.trait ? { trait: card.trait } : {}),
    ...(card.enigma && card.enigmaResult
      ? { enigma: { kind: card.enigma.puzzle.kind, result: card.enigmaResult } }
      : {}),
    openedAtAction: card.openedAtAction ?? 0,
    openedBySeat: card.openedBySeat ?? '',
  }
}

export function hintOf(state: GameState): HintData {
  return { keyCardIds: state.oracle.keyCardIds, minCost: state.oracle.minCost }
}

/** Revelação: só quando a partida acaba (quem chama garante). */
function revealOf(state: GameState): Reveal {
  const keyCards = state.cards
    .filter((c) => state.oracle.keyCardIds.includes(c.id))
    .map(({ id, source, effect, textKey, slots, trait, opened }) => ({
      id,
      source,
      effect,
      textKey,
      slots,
      ...(trait ? { trait } : {}),
      opened,
    }))
  return {
    solution: state.solution,
    keyCardIds: state.oracle.keyCardIds,
    keyCards,
    hint: hintOf(state),
    story: storyOf(state),
    proved: state.phase === 'won' && proofHolds(state, state.proof),
  }
}

/**
 * Fatos da história (v1.3): por onde o culpado passou, uma característica do esconderijo, as
 * evidências achadas que apontavam a verdade e a primeira pista que bastava e ficou fechada.
 * Só na revelação. Toda evidência é verdadeira; o filtro pela solução é só uma garantia.
 */
function storyOf(state: GameState): StoryFacts {
  const { culpritId, hideoutId } = state.solution
  const evidence: StoryEvidence[] = []
  const opened = state.cards
    .filter((c) => c.opened)
    .sort((a, b) => (a.openedAtAction ?? 0) - (b.openedAtAction ?? 0))
  for (const card of opened) {
    const domain = evidenceDomain(card)
    // no máximo uma do culpado e uma do esconderijo (escolha do dono, 19/12/2026)
    if (!domain || !card.trait || evidence.some((e) => e.domain === domain)) continue
    const ids = 'ids' in card.effect ? (card.effect.ids as readonly string[]) : []
    if (!ids.includes(domain === 'suspect' ? culpritId : hideoutId)) continue
    evidence.push({ cardId: card.id, trait: card.trait.id, domain, source: card.source })
  }
  const missed = state.oracle.keyCardIds
    .map((id) => state.cards.find((c) => c.id === id))
    .find((c) => c !== undefined && !c.opened)
  return {
    culpritRoute: (state.oracle.story?.culpritRoute ?? []).filter((id) => id !== hideoutId),
    hideoutTrait: state.oracle.story?.hideoutTrait ?? null,
    evidence,
    missedSource: missed?.source ?? null,
  }
}

const refuse = (reason: Extract<TransitionResult, { ok: false }>['reason']): TransitionResult => ({
  ok: false,
  reason,
})

/** Abre a carta (cópia nova; a lista original não muda). */
function openCard(state: GameState, cardId: string, seat: SeatId): readonly ClueCard[] {
  return state.cards.map((c) =>
    c.id === cardId
      ? { ...c, opened: true, openedAtAction: state.turn + 1, openedBySeat: seat }
      : c,
  )
}

/** Abre a carta do enigma pendente (resolvido ou pulado) e tira o enigma do estado. */
function openEnigmaCard(state: GameState, pending: PendingEnigma, result: EnigmaResult): GameState {
  const cards = state.cards.map((c) =>
    c.id === pending.cardId
      ? {
          ...c,
          opened: true,
          openedAtAction: pending.atAction,
          openedBySeat: pending.seat,
          enigmaResult: result,
        }
      : c,
  )
  return { ...state, cards, pendingEnigma: undefined }
}

/** A vez passa ao próximo assento, em ordem fixa. */
function passTurn(state: GameState, from: GameState, events: GameEvent[]): GameState {
  const index = state.seats.indexOf(from.activeSeat)
  const activeSeat = state.seats[(index + 1) % state.seats.length] as SeatId
  events.push({ type: 'turn-started', seat: activeSeat, turn: state.turn })
  return { ...state, activeSeat }
}

/** Evento de candidatos, se a lista mudou. */
function candidatesEvent(before: GameState, after: GameState, events: GameEvent[]): void {
  const a = candidates(before)
  const b = candidates(after)
  if (a.suspects.length !== b.suspects.length || a.places.length !== b.places.length)
    events.push({ type: 'candidates-changed', candidates: b })
}

/**
 * Resposta do enigma (v1.2): de graça. Errada, conta a tentativa (e dá uma ajuda a cada
 * `enigmaHintAfter` erros); certa, abre a pista e a vez passa.
 */
function solveEnigma(
  state: GameState,
  pending: PendingEnigma,
  answer: readonly number[],
  seat: SeatId,
): TransitionResult {
  const card = state.cards.find((c) => c.id === pending.cardId)
  const enigma = card?.enigma
  if (!card || !enigma) return refuse('no-enigma')
  if (!answerFits(enigma.puzzle, answer)) return refuse('invalid-answer')
  const events: GameEvent[] = []
  const kind = enigma.puzzle.kind
  if (!isRightAnswer(enigma, answer)) {
    const wrongTries = pending.wrongTries + 1
    events.push({ type: 'enigma-wrong', seat, wrongTries })
    const hintAfter = state.params.enigmaHintAfter
    const hints = hintsOf(enigma, wrongTries, hintAfter)
    if (hints > hintsOf(enigma, pending.wrongTries, hintAfter))
      events.push({ type: 'enigma-hint', seat, hints })
    return { ok: true, state: { ...state, pendingEnigma: { ...pending, wrongTries } }, events }
  }
  let next = { ...openEnigmaCard(state, pending, 'solved'), turn: state.turn + 1 }
  const opened = next.cards.find((c) => c.id === card.id) as ClueCard
  events.push({ type: 'enigma-solved', seat, kind })
  events.push({ type: 'clue-found', seat, card: openedCard(opened) })
  candidatesEvent(state, next, events)
  next = passTurn(next, state, events)
  return { ok: true, state: next, events }
}

/**
 * Aplica uma ação. Pura: devolve um estado novo e os eventos, ou o motivo da recusa (só um
 * código, nunca dados do mistério).
 */
export function transition(state: GameState, action: Action, ctx: Ctx): TransitionResult {
  if (state.phase !== 'playing') return refuse('game-over')
  if (ctx.seat !== state.activeSeat) return refuse('not-your-turn')
  const seat = ctx.seat
  // enigma pendente (v1.2): quem recebeu só resolve ou pula
  const pending = state.pendingEnigma
  if (pending && action.type !== 'solve' && action.type !== 'skip-enigma')
    return refuse('enigma-pending')
  if (action.type === 'solve')
    return pending ? solveEnigma(state, pending, action.answer, seat) : refuse('no-enigma')
  const events: GameEvent[] = []
  let next: GameState
  let cost = 1

  switch (action.type) {
    case 'move': {
      if (!state.cast.places.includes(action.placeId)) return refuse('unknown-place')
      if (state.teamAt === action.placeId) return refuse('already-here')
      next = { ...state, teamAt: action.placeId }
      events.push({ type: 'moved', seat, placeId: action.placeId })
      break
    }
    case 'investigate': {
      if (state.teamAt === 'square') return refuse('not-at-place')
      const card = state.cards.find(
        (c) => c.source.type === 'place' && c.source.id === state.teamAt,
      )
      if (!card) return refuse('unknown-place')
      if (card.opened) return refuse('already-investigated')
      if (card.enigma) {
        // a pista está atrás de um enigma: a carta só abre ao resolver ou pular
        next = {
          ...state,
          pendingEnigma: { cardId: card.id, seat, atAction: state.turn + 1, wrongTries: 0 },
        }
        events.push({ type: 'enigma-found', seat, kind: card.enigma.puzzle.kind })
        break
      }
      next = { ...state, cards: openCard(state, card.id, seat) }
      const opened = next.cards.find((c) => c.id === card.id) as ClueCard
      events.push({ type: 'clue-found', seat, card: openedCard(opened) })
      break
    }
    case 'skip-enigma': {
      if (!pending) return refuse('no-enigma')
      // sem tempo para pular, a equipe ainda pode resolver (de graça)
      if (state.actionsLeft < state.params.enigmaSkipCost) return refuse('no-time')
      const kind = state.cards.find((c) => c.id === pending.cardId)?.enigma?.puzzle.kind
      if (!kind) return refuse('no-enigma')
      cost = state.params.enigmaSkipCost
      next = openEnigmaCard(state, pending, 'skipped')
      const opened = next.cards.find((c) => c.id === pending.cardId) as ClueCard
      events.push({ type: 'enigma-skipped', seat, kind })
      events.push({ type: 'clue-found', seat, card: openedCard(opened) })
      break
    }
    case 'interrogate': {
      // cada pergunta a um suspeito é uma carta (v1.1)
      const card = state.cards.find(
        (c) =>
          c.source.type === 'suspect' &&
          c.source.id === action.suspectId &&
          c.source.question === action.question,
      )
      if (!card || !state.cast.suspects.includes(action.suspectId)) return refuse('unknown-suspect')
      if (card.opened) return refuse('already-interrogated')
      next = { ...state, cards: openCard(state, card.id, seat) }
      const opened = next.cards.find((c) => c.id === card.id) as ClueCard
      events.push({ type: 'testimony-given', seat, card: openedCard(opened) })
      break
    }
    case 'accuse': {
      if (state.actionsLeft < 1) return refuse('no-time')
      if (!state.cast.suspects.includes(action.suspectId)) return refuse('unknown-suspect')
      if (!state.cast.places.includes(action.placeId)) return refuse('unknown-place')
      // caderno automático: o jogo bloqueia o que já foi descartado. Nos níveis em que a equipe
      // risca (checked/free), qualquer dupla pode ser acusada: bloquear entregaria a dedução.
      if (state.params.notebookMode === 'auto') {
        const now = candidates(state)
        if (!now.suspects.includes(action.suspectId)) return refuse('suspect-eliminated')
        if (!now.places.includes(action.placeId)) return refuse('place-eliminated')
      }
      if (
        state.wrongAccusations.some(
          (w) => w.suspectId === action.suspectId && w.placeId === action.placeId,
        )
      )
        return refuse('already-accused')
      // v1.3: a prova só é conferida no formato agora; a verdade, só no fim (não entrega nada)
      if (action.proof && !proofFits(state, action.proof)) return refuse('invalid-proof')
      const right =
        action.suspectId === state.solution.culpritId && action.placeId === state.solution.hideoutId
      if (right) {
        // acerto: vitória imediata, sem custo de tempo (a prova não muda nada além do selo)
        const won: GameState = {
          ...state,
          turn: state.turn + 1,
          phase: 'won',
          ...(action.proof ? { proof: action.proof } : {}),
        }
        events.push({
          type: 'won',
          seat,
          suspectId: action.suspectId,
          placeId: action.placeId,
        })
        events.push({ type: 'revealed', reveal: revealOf(won) })
        return { ok: true, state: won, events }
      }
      // erro: diz só que a dupla está errada (sem dizer qual metade) e custa tempo
      cost = state.params.wrongAccusationCost
      next = {
        ...state,
        wrongAccusations: [
          ...state.wrongAccusations,
          {
            suspectId: action.suspectId,
            placeId: action.placeId,
            atAction: state.turn + 1,
            seat,
          },
        ],
      }
      events.push({
        type: 'accused-wrong',
        seat,
        suspectId: action.suspectId,
        placeId: action.placeId,
      })
      // passou do limite de acusações erradas do nível: a partida acaba e revela a resposta
      const max = state.params.maxWrongAccusations
      if (max !== null && next.wrongAccusations.length > max) {
        next = { ...next, turn: state.turn + 1, phase: 'exhausted' }
        events.push({ type: 'accusations-exhausted' })
        events.push({ type: 'revealed', reveal: revealOf(next) })
        return { ok: true, state: next, events }
      }
      break
    }
  }

  const actionsLeft = next.actionsLeft - cost
  next = { ...next, actionsLeft, turn: state.turn + 1 }
  candidatesEvent(state, next, events)
  events.push({
    type: 'clock-advanced',
    actionsLeft: Math.max(0, actionsLeft),
    clock: clockAt(next.params, actionsLeft),
  })

  if (actionsLeft <= 0) {
    // tempo esgotado (por ações ou por erro de acusação): revela a solução, sem punição. Um
    // enigma achado com a última ação fica fechado, como qualquer carta não aberta.
    next = { ...next, phase: 'timeout', pendingEnigma: undefined }
    events.push({ type: 'timed-out' })
    events.push({ type: 'revealed', reveal: revealOf(next) })
    return { ok: true, state: next, events }
  }

  // enigma achado: a vez fica com quem recebeu até resolver ou pular
  if (next.pendingEnigma) return { ok: true, state: next, events }
  next = passTurn(next, state, events)
  return { ok: true, state: next, events }
}

/**
 * Encerra a partida antes do fim, a pedido da equipe (decisão de 27/11/2026): não é uma jogada
 * (não depende de quem tem a vez) e não gasta tempo. A partida termina e a resposta é revelada.
 * Quem pode pedir é decidido fora do motor (no online, só quem comanda a sala).
 */
export function endGame(state: GameState): TransitionResult {
  if (state.phase !== 'playing') return refuse('game-over')
  const next: GameState = { ...state, phase: 'ended', pendingEnigma: undefined }
  return {
    ok: true,
    state: next,
    events: [{ type: 'ended' }, { type: 'revealed', reveal: revealOf(next) }],
  }
}

// ---------- Quem age ----------

/** Quem pode agir agora (o servidor recusa ação de qualquer outro). */
export function actorsOf(state: GameState): SeatId[] {
  return state.phase === 'playing' ? [state.activeSeat] : []
}

export function activeSeatOf(state: GameState): SeatId | null {
  return state.phase === 'playing' ? state.activeSeat : null
}

// ---------- Visão pública ----------

function notebookOf(
  ids: readonly string[],
  open: readonly string[],
  cards: readonly OpenedCard[],
  domain: 'suspects' | 'places',
): NotebookEntry[] {
  const exclude = domain === 'suspects' ? 'exclude-suspects' : 'exclude-places'
  const only = domain === 'suspects' ? 'only-suspects' : 'only-places'
  // efeitos das cartas e dos pares (uma ligação e um fato juntos contam pelas duas cartas)
  const effects = [
    ...cards.map((c) => ({ effect: c.effect, cardIds: [c.id] })),
    ...derivedEffects(cards),
  ]
  return ids.map((itemId) => {
    const byCardIds: string[] = []
    const inGroupOf: string[] = []
    const push = (list: string[], cardIds: readonly string[]) =>
      cardIds.forEach((cardId) => list.includes(cardId) || list.push(cardId))
    for (const { effect: e, cardIds } of effects) {
      if (e.kind === exclude && e.ids.includes(itemId)) push(byCardIds, cardIds)
      if (e.kind === only) push(e.ids.includes(itemId) ? inGroupOf : byCardIds, cardIds)
    }
    return {
      id: itemId,
      status: open.includes(itemId) ? 'open' : 'eliminated',
      byCardIds,
      inGroupOf,
    }
  })
}

/**
 * O enigma pendente como todos o veem: o desenho do enigma, sem a resposta pronta. No bilhete
 * vai o texto da pista (exceção aprovada); no cadeado, nada da pista. O efeito nunca vai.
 */
function publicEnigmaOf(state: GameState): PublicEnigma | undefined {
  const pending = state.pendingEnigma
  const card = pending && state.cards.find((c) => c.id === pending.cardId)
  const enigma = card?.enigma
  if (!pending || !card || !enigma) return undefined
  const hints = hintsOf(enigma, pending.wrongTries, state.params.enigmaHintAfter)
  return {
    source: card.source,
    seat: pending.seat,
    puzzle: enigma.puzzle,
    wrongTries: pending.wrongTries,
    hinted: enigma.answer.slice(0, hints),
    canSkip: state.actionsLeft >= state.params.enigmaSkipCost,
    ...(enigma.puzzle.kind === 'note'
      ? { note: { textKey: card.textKey, slots: card.slots } }
      : {}),
  }
}

/**
 * O que um assento ou a mesa pode ver. NÃO é a identidade: sem a solução, a semente, o oráculo
 * e o conteúdo das cartas fechadas. A revelação só entra quando a partida acaba. Neste jogo
 * cooperativo todos veem o mesmo; o parâmetro `_viewer` fica para o kit.
 */
export function viewFor(state: GameState, _viewer?: SeatId): PublicView {
  const opened = state.cards
    .filter((c) => c.opened)
    .map(openedCard)
    .sort((a, b) => a.openedAtAction - b.openedAtAction)
  const lists: CandidateLists = candidatesOf(state.cast, opened)
  const view: PublicView = {
    themeId: state.themeId,
    level: state.level,
    params: state.params,
    cast: state.cast,
    teamAt: state.teamAt,
    actionsLeft: Math.max(0, state.actionsLeft),
    clock: clockAt(state.params, state.actionsLeft),
    seats: state.seats,
    activeSeat: state.activeSeat,
    turn: state.turn,
    opened,
    unopened: state.cards
      .filter((c) => !c.opened)
      .map((c) =>
        c.enigma ? { source: c.source, enigma: c.enigma.puzzle.kind } : { source: c.source },
      ),
    candidates: lists,
    notebook: {
      suspects: notebookOf(state.cast.suspects, lists.suspects, opened, 'suspects'),
      places: notebookOf(state.cast.places, lists.places, opened, 'places'),
    },
    wrongAccusations: state.wrongAccusations.map(({ suspectId, placeId }) => ({
      suspectId,
      placeId,
    })),
    phase: state.phase,
  }
  if (state.phase !== 'playing') return { ...view, reveal: revealOf(state) }
  const enigma = publicEnigmaOf(state)
  return enigma ? { ...view, enigma } : view
}

/**
 * Ações permitidas agora, a partir só da visão pública (para os bots e para a interface
 * mostrar o que está bloqueado). `transition` aceita todas elas.
 */
export function legalActions(view: PublicView): Action[] {
  if (view.phase !== 'playing') return []
  // enigma pendente: só resolver ou pular. As respostas não são listadas (qualquer resposta com
  // o formato do enigma é aceita; a certa sai da tela, ver solvePuzzle).
  if (view.enigma) return view.enigma.canSkip ? [{ type: 'skip-enigma' }] : []
  const actions: Action[] = []
  for (const placeId of view.cast.places) {
    if (placeId !== view.teamAt) actions.push({ type: 'move', placeId })
  }
  if (
    view.teamAt !== 'square' &&
    view.unopened.some((u) => u.source.type === 'place' && u.source.id === view.teamAt)
  )
    actions.push({ type: 'investigate' })
  for (const suspectId of view.cast.suspects) {
    for (const question of questions) {
      const closed = view.unopened.some(
        (u) =>
          u.source.type === 'suspect' &&
          u.source.id === suspectId &&
          u.source.question === question,
      )
      if (closed) actions.push({ type: 'interrogate', suspectId, question })
    }
  }
  if (view.actionsLeft >= 1) {
    // nos níveis em que a equipe risca, qualquer dupla vale (o motor não bloqueia)
    const auto = view.params.notebookMode === 'auto'
    for (const suspectId of auto ? view.candidates.suspects : view.cast.suspects) {
      for (const placeId of auto ? view.candidates.places : view.cast.places) {
        const tried = view.wrongAccusations.some(
          (w) => w.suspectId === suspectId && w.placeId === placeId,
        )
        if (!tried) actions.push({ type: 'accuse', suspectId, placeId })
      }
    }
  }
  return actions
}
