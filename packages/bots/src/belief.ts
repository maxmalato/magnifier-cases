// O que o bot acredita a partir da visão pública: candidatos, duplas que ainda podem ser
// acusadas e o valor esperado de abrir cada carta fechada. Nunca usa o conteúdo de cartas
// fechadas nem a solução: só a mistura de pistas do nível (dados), como informação a priori.
import {
  candidatesOf,
  cardCost,
  cardIdOf,
  isFact,
  isLink,
  type CandidateLists,
  type CardSource,
  type EnigmaKind,
  type PublicView,
} from '@magnifier-cases/engine'
import { botParams } from './params.ts'

/**
 * Candidatos segundo o bot. `ignorePartial` esquece as pistas only-*; `ignoreMystery` não
 * entende os indícios misteriosos (Perito e Lenda); `ignorePairs` não liga as pistas que se
 * combinam (v1.1). Os três são defeitos do bot casual.
 */
export function beliefOf(
  view: PublicView,
  ignorePartial = false,
  ignoreMystery = false,
  ignorePairs = false,
): CandidateLists {
  const mysterious = view.params.clueStyle === 'mysterious'
  const cards = view.opened.filter(
    (c) =>
      !(ignorePartial && c.effect.kind.startsWith('only')) &&
      !(ignoreMystery && mysterious && c.trait) &&
      !(ignorePairs && (isLink(c.effect) || isFact(c.effect))),
  )
  return candidatesOf(view.cast, cards)
}

/**
 * A carta desta origem provavelmente completa um par já começado (v1.1)? Toda ligação tem o
 * seu fato no mistério: "quem levou passou por P" pede o caderno de visitas de P (no próprio
 * lugar, quase sempre); "o bolo está por onde X passou" pede a rota de X (na resposta de X a
 * "Onde você esteve hoje?", quase sempre). Só a visão pública: as cartas abertas.
 */
export function completesPair(view: PublicView, source: CardSource): boolean {
  const effects = view.opened.map((c) => c.effect)
  return effects.some((e) => {
    if (e.kind === 'culprit-visited')
      return (
        source.type === 'place' &&
        source.id === e.placeId &&
        !effects.some((f) => f.kind === 'visitors' && f.placeId === e.placeId)
      )
    if (e.kind === 'hideout-on-route')
      return (
        source.type === 'suspect' &&
        source.question === 'where' &&
        source.id === e.suspectId &&
        !effects.some((f) => f.kind === 'route' && f.suspectId === e.suspectId)
      )
    return false
  })
}

/** Erros de acusação que ainda cabem no limite do nível (Infinity: sem limite). */
export function wrongAccusationsLeft(view: PublicView): number {
  const max = view.params.maxWrongAccusations
  return max === null ? Infinity : Math.max(0, max - view.wrongAccusations.length)
}

/** A carta desta origem foi apontada por uma pista-guia já aberta? */
export function pointedByLead(view: PublicView, source: CardSource): boolean {
  return view.opened.some(
    (c) => c.effect.kind === 'lead' && cardIdOf(c.effect.target) === cardIdOf(source),
  )
}

/** Tipo do enigma visível no mapa nesta origem (v1.2); undefined se não houver. */
export function enigmaAt(view: PublicView, source: CardSource): EnigmaKind | undefined {
  return view.unopened.find((u) => cardIdOf(u.source) === cardIdOf(source))?.enigma
}

export interface Pair {
  readonly suspectId: string
  readonly placeId: string
}

/** Duplas que ainda podem ser acusadas: candidatas, sem as já acusadas por engano. */
export function openPairs(view: PublicView, belief: CandidateLists = view.candidates): Pair[] {
  // a acusação só aceita itens que o motor ainda considera candidatos
  const suspects = belief.suspects.filter((id) => view.candidates.suspects.includes(id))
  const places = belief.places.filter((id) => view.candidates.places.includes(id))
  const pairs: Pair[] = []
  for (const suspectId of suspects)
    for (const placeId of places)
      if (!view.wrongAccusations.some((w) => w.suspectId === suspectId && w.placeId === placeId))
        pairs.push({ suspectId, placeId })
  return pairs
}

/**
 * Acusar todas as duplas, uma por vez, cabe no relógio? Com k duplas, são k − 1 erros (cada um
 * custa `wrongAccusationCost`) e um acerto (custo 0), e cada acusação exige ainda ter 1 ação.
 */
export function guessingIsSafe(view: PublicView, pairs: number): boolean {
  return (
    pairs >= 1 &&
    (pairs - 1) * view.params.wrongAccusationCost + 1 <= view.actionsLeft &&
    // com limite de erros (Perito e Lenda), os k − 1 erros precisam caber no que resta
    pairs - 1 <= wrongAccusationsLeft(view)
  )
}

/** Custo, em ações, de abrir a carta agora (lugar: ir + investigar; já no lugar: só investigar). */
export function costToOpen(view: PublicView, source: CardSource): number {
  if (source.type === 'place' && view.teamAt === source.id) return 1
  return cardCost({ source })
}

const log2 = (x: number) => Math.log2(Math.max(1, x))

/** Média sobre os tamanhos de grupo possíveis do nível. */
function averageOver(min: number, max: number, f: (k: number) => number): number {
  let sum = 0
  for (let k = min; k <= max; k++) sum += f(k)
  return sum / (max - min + 1)
}

/**
 * Candidatos esperados num domínio depois de abrir uma carta do tipo `kind` que fala desse
 * domínio. `n` = itens do domínio no elenco, `c` = candidatos atuais (pode ser fracionário no
 * planejamento), `srcIn`/`srcCand` = a origem é do domínio / ainda é candidata.
 */
function remainingAfter(
  view: PublicView,
  kind: 'exclude' | 'only',
  n: number,
  c: number,
  srcIn: boolean,
  srcCand: boolean,
  sizes?: { readonly min: number; readonly max: number },
): number {
  if (c <= 1) return c
  const p = view.params
  const removable = Math.max(0, c - 1 - (srcCand ? 1 : 0))
  if (kind === 'exclude') {
    const eligible = n - 1 - (srcIn ? 1 : 0)
    if (eligible <= 0) return c
    const range = sizes ?? p.excludeGroupSize
    return averageOver(range.min, range.max, (wanted) => {
      const k = Math.min(wanted, eligible)
      return c - (k * removable) / eligible
    })
  }
  const required = 1 + (srcIn ? 1 : 0)
  const range = sizes ?? p.includeGroupSize
  return averageOver(range.min, range.max, (wanted) => {
    const k = Math.min(Math.max(wanted, required, 2), n - 1)
    const others = n - required
    const keptOthers = others > 0 ? ((k - required) * removable) / others : 0
    return Math.min(c, 1 + (srcCand ? 1 : 0) + keptOthers)
  })
}

/** Contagem de candidatos (pode ser fracionária no planejamento). */
export interface Counts {
  readonly suspects: number
  readonly places: number
}

/**
 * Candidatos esperados depois de abrir a carta, pela mistura de pistas do nível (dados).
 * `inBelief` diz se a origem ainda é candidata (uma carta nunca descarta a própria origem).
 */
export function expectedAfter(
  view: PublicView,
  source: CardSource,
  counts: Counts,
  inBelief: boolean,
): Counts {
  const p = view.params
  // mistura do nível (dados): ruído e pistas-guia não descartam; o resto são indícios por
  // característica (grupo de tamanho médio traitShare do elenco) e álibis por nome. Atrás de um
  // enigma visível (v1.2) a pista sempre descarta algo: sem ruído nem pista-guia.
  const pBlank = enigmaAt(view, source) ? 0 : Math.min(1, p.noiseRate + p.leadRate)
  const pTrait = (1 - pBlank) * p.traitRate
  const pAlibi = (1 - pBlank) * (1 - p.traitRate)
  const pHas = pTrait * (1 - p.traitLacksRate)
  const pLacks = pTrait * p.traitLacksRate
  const pOnly = pAlibi * p.includeRate
  const pExclude = pAlibi * (1 - p.includeRate)
  const domain = (type: 'suspect' | 'place') => {
    const n = type === 'suspect' ? view.cast.suspects.length : view.cast.places.length
    const c = type === 'suspect' ? counts.suspects : counts.places
    const srcIn = source.type === type
    const srcCand = srcIn && inBelief
    const k = Math.max(1, Math.round(n * botParams.model.traitShare))
    const traitGroup = { min: Math.max(2, k), max: Math.max(2, k) }
    return (
      pBlank * c +
      pExclude * remainingAfter(view, 'exclude', n, c, srcIn, srcCand) +
      pOnly * remainingAfter(view, 'only', n, c, srcIn, srcCand) +
      pLacks * remainingAfter(view, 'exclude', n, c, srcIn, srcCand, { min: k, max: k }) +
      pHas * remainingAfter(view, 'only', n, c, srcIn, srcCand, traitGroup)
    )
  }
  // a resposta de um suspeito fala do domínio da pergunta (v1.1); a carta de um lugar, de
  // qualquer um, pela taxa do nível
  const pt = source.type === 'suspect' ? (source.question === 'where' ? 1 : 0) : p.placeTargetRate
  return {
    suspects: pt * counts.suspects + (1 - pt) * domain('suspect'),
    places: (1 - pt) * counts.places + pt * domain('place'),
  }
}

/** Ganho esperado (bits) de abrir a carta: log2 das duplas antes e depois. */
export function expectedGain(view: PublicView, source: CardSource, belief: CandidateLists): number {
  const counts = { suspects: belief.suspects.length, places: belief.places.length }
  const inBelief =
    source.type === 'suspect'
      ? belief.suspects.includes(source.id)
      : belief.places.includes(source.id)
  const after = expectedAfter(view, source, counts, inBelief)
  return log2(counts.suspects * counts.places) - log2(after.suspects * after.places)
}
