// Regras como funções puras (spec, seção 5).
import { minutesOf, type DifficultyParams } from './schema.ts'
import type {
  Cast,
  CandidateLists,
  CardId,
  ClueCard,
  ClueEffect,
  FactEffect,
  GameState,
  LinkEffect,
} from './types.ts'

/**
 * Custo de uma carta para o solucionador e as métricas: interrogar = 1 ação; investigar um
 * lugar = 2 ações (ir até lá e investigar). No jogo, `move` e `investigate` custam 1 cada.
 * v1.2: uma carta com enigma soma o custo de pular (`enigmaSkipCost`), o pior caso: o mistério
 * continua resolvível mesmo para quem pula todos os enigmas.
 */
export function cardCost(card: Pick<ClueCard, 'source' | 'enigma'>, enigmaSkipCost = 0): number {
  return (card.source.type === 'suspect' ? 1 : 2) + (card.enigma ? enigmaSkipCost : 0)
}

/** Aplica um efeito a listas de candidatos (mantém a ordem do elenco). */
export function applyEffect(lists: CandidateLists, effect: ClueEffect): CandidateLists {
  switch (effect.kind) {
    case 'exclude-suspects':
      return { ...lists, suspects: lists.suspects.filter((id) => !effect.ids.includes(id)) }
    case 'exclude-places':
      return { ...lists, places: lists.places.filter((id) => !effect.ids.includes(id)) }
    case 'only-suspects':
      return { ...lists, suspects: lists.suspects.filter((id) => effect.ids.includes(id)) }
    case 'only-places':
      return { ...lists, places: lists.places.filter((id) => effect.ids.includes(id)) }
    // ligações e fatos sozinhos não descartam nada (o efeito do par vem de derivedEffects)
    case 'none':
    case 'lead':
    case 'culprit-visited':
    case 'hideout-on-route':
    case 'visitors':
    case 'route':
      return lists
  }
}

export const isLink = (effect: ClueEffect): effect is LinkEffect =>
  effect.kind === 'culprit-visited' || effect.kind === 'hideout-on-route'
export const isFact = (effect: ClueEffect): effect is FactEffect =>
  effect.kind === 'visitors' || effect.kind === 'route'

/**
 * O que uma ligação e um fato dizem juntos (v1.1). Cada fato é a lista completa do mapa de
 * visitas, então:
 * - "quem levou passou por P" + "quem passou por P" → o culpado é um deles (only-suspects);
 * - "quem levou passou por P" + "X passou só por …" sem P → X não é o culpado;
 * - "o bolo está por onde X passou" + "X passou só por …" → o bolo está num deles (only-places);
 * - "o bolo está por onde X passou" + "quem passou por P" sem X → o bolo não está em P.
 * Null quando os dois não dizem nada juntos.
 */
export function combinedEffect(link: LinkEffect, fact: FactEffect): ClueEffect | null {
  if (link.kind === 'culprit-visited') {
    if (fact.kind === 'visitors')
      return fact.placeId === link.placeId ? { kind: 'only-suspects', ids: fact.ids } : null
    return fact.ids.includes(link.placeId)
      ? null
      : { kind: 'exclude-suspects', ids: [fact.suspectId] }
  }
  if (fact.kind === 'route')
    return fact.suspectId === link.suspectId ? { kind: 'only-places', ids: fact.ids } : null
  return fact.ids.includes(link.suspectId) ? null : { kind: 'exclude-places', ids: [fact.placeId] }
}

/** Efeito de um par de cartas abertas juntas, com as duas cartas que o formam. */
export interface DerivedEffect {
  readonly effect: ClueEffect
  readonly cardIds: readonly [CardId, CardId]
}

/** Todos os efeitos que as ligações e os fatos destas cartas formam juntos. */
export function derivedEffects(
  cards: readonly { readonly id?: CardId; readonly effect: ClueEffect }[],
): DerivedEffect[] {
  const out: DerivedEffect[] = []
  for (const link of cards) {
    if (!isLink(link.effect)) continue
    for (const fact of cards) {
      if (!isFact(fact.effect)) continue
      const effect = combinedEffect(link.effect, fact.effect)
      if (effect) out.push({ effect, cardIds: [link.id ?? '', fact.id ?? ''] })
    }
  }
  return out
}

/**
 * Pares feitos um para o outro (a ligação e o fato do mesmo lugar ou da mesma pessoa), para o
 * aviso "Combina com a pista N". As deduções cruzadas não entram.
 */
export function matchingPairs(
  cards: readonly { readonly id: CardId; readonly effect: ClueEffect }[],
): (readonly [CardId, CardId])[] {
  return derivedEffects(cards)
    .filter((d) => d.effect.kind.startsWith('only'))
    .map((d) => d.cardIds)
}

/**
 * Candidatos a partir do elenco e dos efeitos de cartas (abertas, na partida), incluindo o que
 * as pistas que se combinam dizem juntas.
 */
export function candidatesOf(
  cast: Cast,
  cards: readonly { readonly effect: ClueEffect }[],
): CandidateLists {
  const effects = [...cards.map((c) => c.effect), ...derivedEffects(cards).map((d) => d.effect)]
  return effects.reduce<CandidateLists>((lists, effect) => applyEffect(lists, effect), {
    suspects: cast.suspects,
    places: cast.places,
  })
}

/** Candidatos da partida: só as cartas abertas contam. Fonte do caderno (nunca guardado). */
export function candidates(state: GameState): CandidateLists {
  return candidatesOf(
    state.cast,
    state.cards.filter((c) => c.opened),
  )
}

/** Minutos → "HH:MM". */
export function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Horário de início do nível: deadline − ações × minutos por ação. */
export function startTime(params: DifficultyParams): string {
  return formatTime(minutesOf(params.deadline) - params.actionsTotal * params.actionMinutes)
}

/** Horário atual: deadline − ações restantes × minutos (nunca depois do deadline). */
export function clockAt(params: DifficultyParams, actionsLeft: number): string {
  return formatTime(minutesOf(params.deadline) - Math.max(0, actionsLeft) * params.actionMinutes)
}

/** Menor lado da tela física (px CSS) para oferecer a tela da mesa (regras, seção 8). */
export const TABLE_MIN_SCREEN_SIDE = 600

/** A tela da mesa só aparece em tela grande. Usar `window.screen`, não a janela. */
export function canShowTable(screen: { readonly width: number; readonly height: number }): boolean {
  return Math.min(screen.width, screen.height) >= TABLE_MIN_SCREEN_SIDE
}
