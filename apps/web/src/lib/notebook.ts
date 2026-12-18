// Caderno do detetive na nova dinâmica (docs/new-dynamics.md, seção 5). No Aprendiz o caderno é
// automático: mostra o que as pistas descartaram. Nos outros níveis quem risca é a equipe
// (marcas do aparelho, ou compartilhadas no online e na mesa): a tela mostra as marcas, nunca a
// dedução do motor, para não entregar a resposta.
import { matchingPairs, type NotebookEntry, type PublicView } from '@magnifier-cases/engine'

export type Domain = 'suspects' | 'places'

export interface NotebookRow {
  readonly id: string
  /** crossed: descartado (Aprendiz) ou riscado pela equipe (demais níveis). */
  readonly status: 'open' | 'crossed'
  /** "Um dos N" (só no caderno automático). */
  readonly groupSize: number | null
}

/** A equipe risca o caderno neste nível? */
export const isManual = (view: PublicView): boolean => view.params.notebookMode !== 'auto'

function groupSize(view: PublicView, entry: NotebookEntry): number | null {
  const id = entry.inGroupOf.at(-1)
  const card = view.opened.find((c) => c.id === id)
  return card && 'ids' in card.effect ? card.effect.ids.length : null
}

/**
 * Linhas do caderno, com os itens ainda possíveis primeiro e os riscados depois (decisão de
 * 16/12/2026), cada grupo na ordem do elenco.
 */
export function notebookRows(
  view: PublicView,
  marks: readonly string[],
  domain: Domain,
): NotebookRow[] {
  const rows: NotebookRow[] = isManual(view)
    ? view.cast[domain].map((id) => ({
        id,
        status: marks.includes(id) ? 'crossed' : 'open',
        groupSize: null,
      }))
    : view.notebook[domain].map((entry) => ({
        id: entry.id,
        status: entry.status === 'eliminated' ? 'crossed' : 'open',
        groupSize: entry.status === 'open' ? groupSize(view, entry) : null,
      }))
  return [...rows.filter((r) => r.status === 'open'), ...rows.filter((r) => r.status === 'crossed')]
}

/** Itens riscados (Aprendiz: descartados pelas pistas; demais: marcados pela equipe). */
export function crossedIds(view: PublicView, marks: readonly string[]): readonly string[] {
  if (isManual(view)) return marks
  return [
    ...view.cast.suspects.filter((id) => !view.candidates.suspects.includes(id)),
    ...view.cast.places.filter((id) => !view.candidates.places.includes(id)),
  ]
}

/**
 * Pode riscar este item? No Investigador o jogo confere: só o que as pistas já descartaram. No
 * Perito e na Lenda, qualquer item. Desfazer vale sempre.
 */
export function canCross(view: PublicView, id: string): boolean {
  if (view.params.notebookMode !== 'checked') return isManual(view)
  return !view.candidates.suspects.includes(id) && !view.candidates.places.includes(id)
}

/** Acusações erradas que ainda cabem no limite do nível (null: sem limite). */
export function wrongAccusationsLeft(view: PublicView): number | null {
  const max = view.params.maxWrongAccusations
  return max === null ? null : Math.max(0, max - view.wrongAccusations.length)
}

/**
 * v1.1: pistas que se combinam. Para cada pista aberta, os números (ordem de abertura) das pistas
 * que formam par com ela e já dizem algo juntas. Vazio nos níveis sem a ajuda (`pairHints`).
 */
export function pairMatches(view: PublicView): ReadonlyMap<string, readonly number[]> {
  const result = new Map<string, number[]>()
  if (!view.params.pairHints) return result
  const numberOf = (id: string) => view.opened.findIndex((c) => c.id === id) + 1
  for (const [a, b] of matchingPairs(view.opened)) {
    result.set(a, [...(result.get(a) ?? []), numberOf(b)])
    result.set(b, [...(result.get(b) ?? []), numberOf(a)])
  }
  return result
}
