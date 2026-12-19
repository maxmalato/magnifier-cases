// Maleta de evidências e prova do caso (v1.3, docs/v1.3-proposal.md). Evidência é toda carta
// aberta com indício positivo de característica ("tem"): de lugar ou de suspeito. A prova é
// conferida em duas partes: o formato na hora da acusação (cartas abertas, evidências do tipo
// certo) e a verdade só no fim, com a solução, para não entregar nada antes.
import type { ClueCard, ClueEffect, GameState, Proof, TraitClue } from './types.ts'

type EvidenceLike = { readonly trait?: TraitClue | undefined; readonly effect: ClueEffect }

/** A que metade do caso a evidência aponta: o suspeito, o lugar, ou nenhuma (não é evidência). */
export function evidenceDomain(card: EvidenceLike): 'suspect' | 'place' | null {
  if (card.trait?.polarity !== 'has') return null
  if (card.effect.kind === 'only-suspects') return 'suspect'
  if (card.effect.kind === 'only-places') return 'place'
  return null
}

/** As evidências entre as cartas abertas (a maleta), na ordem em que abriram. */
export function evidenceOf<C extends EvidenceLike & { readonly openedAtAction: number }>(
  opened: readonly C[],
): C[] {
  return opened
    .filter((c) => evidenceDomain(c) !== null)
    .sort((a, b) => a.openedAtAction - b.openedAtAction)
}

const openedById = (state: GameState, id: string): ClueCard | undefined =>
  state.cards.find((c) => c.id === id && c.opened)

/** A prova tem o formato certo: duas cartas abertas, evidência de suspeito e de lugar. */
export function proofFits(state: GameState, proof: Proof): boolean {
  const suspect = openedById(state, proof.suspectCardId)
  const place = openedById(state, proof.placeCardId)
  return (
    suspect !== undefined &&
    place !== undefined &&
    evidenceDomain(suspect) === 'suspect' &&
    evidenceDomain(place) === 'place'
  )
}

/** A prova aponta de fato o culpado e o esconderijo (só no fim: usa a solução). */
export function proofHolds(state: GameState, proof: Proof | undefined): boolean {
  if (!proof || !proofFits(state, proof)) return false
  const ids = (id: string) => {
    const effect = openedById(state, id)?.effect
    return effect && 'ids' in effect ? (effect.ids as readonly string[]) : []
  }
  return (
    ids(proof.suspectCardId).includes(state.solution.culpritId) &&
    ids(proof.placeCardId).includes(state.solution.hideoutId)
  )
}
