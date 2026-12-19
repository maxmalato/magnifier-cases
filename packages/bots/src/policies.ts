// Políticas dos bots (spec, seção 9). Funções puras sobre a PublicView: a mesma visão e a mesma
// semente de decisão dão sempre a mesma jogada. A política do bot ideal:
//
//   1. Se resta uma dupla, acusa.
//   2. Se acusar todas as duplas restantes, uma por vez, cabe no relógio, acusa (vitória certa).
//   3. Se é a última ação, acusa (chute).
//   4. Senão, abre a carta com maior ganho esperado por ação (log2 das duplas antes e depois,
//      pela mistura de pistas do nível; suspeito = 1 ação, lugar = 2, ou 1 se a equipe já está
//      lá), desde que sobre ao menos 1 ação para acusar depois.
//   5. Sem carta útil que caiba no relógio, acusa (chute).
//
// O casual é o ideal com defeitos (dados em bot-params.json). O aleatório abre cartas ao acaso.
//
// Enigmas (v1.2): a resposta sai da tela (bordas e sequências, `solvePuzzle`). O ideal resolve
// sempre; o casual resolve com uma taxa por tipo e, se não, erra algumas vezes e pula; o
// aleatório pula. Sem tempo para pular, todos acabam resolvendo (errar é de graça).
//
// Prova do caso (v1.3): na acusação, o ideal prova sempre que a maleta tem uma evidência que
// inclui o suspeito e outra que inclui o lugar acusados; o casual, às vezes; o aleatório, nunca.
// A prova sai só das cartas abertas (visão pública) e nunca muda a jogada.
import {
  evidenceDomain,
  solvePuzzle,
  type Action,
  type CardSource,
  type EnigmaKind,
  type EnigmaPuzzle,
  type PublicEnigma,
  type Proof,
  type PublicView,
} from '@magnifier-cases/engine'
import type { Rng } from '@magnifier-cases/engine'
import {
  beliefOf,
  completesPair,
  costToOpen,
  enigmaAt,
  expectedGain,
  guessingIsSafe,
  openPairs,
  pointedByLead,
  type Pair,
} from './belief.ts'
import { botParams, type BotParams } from './params.ts'

/** Ação que abre (ou vai abrir) a carta desta origem. */
function actionToOpen(view: PublicView, source: CardSource): Action {
  if (source.type === 'suspect')
    return { type: 'interrogate', suspectId: source.id, question: source.question }
  return view.teamAt === source.id ? { type: 'investigate' } : { type: 'move', placeId: source.id }
}

const accuse = (pair: Pair): Action => ({
  type: 'accuse',
  suspectId: pair.suspectId,
  placeId: pair.placeId,
})

/**
 * Prova para a dupla acusada: a primeira evidência aberta que inclui o suspeito e a primeira
 * que inclui o lugar. Null se a maleta não tem as duas.
 */
export function proofFor(view: PublicView, suspectId: string, placeId: string): Proof | null {
  const evidence = [...view.opened].sort((a, b) => a.openedAtAction - b.openedAtAction)
  const first = (domain: 'suspect' | 'place', id: string) =>
    evidence.find(
      (c) =>
        evidenceDomain(c) === domain &&
        'ids' in c.effect &&
        (c.effect.ids as readonly string[]).includes(id),
    )?.id
  const suspectCardId = first('suspect', suspectId)
  const placeCardId = first('place', placeId)
  return suspectCardId && placeCardId ? { suspectCardId, placeCardId } : null
}

/** Põe a prova na acusação, quando a maleta tem; as outras jogadas seguem iguais. */
export function withProof(view: PublicView, decision: Decision): Decision {
  const action = decision.action
  if (action.type !== 'accuse') return decision
  const proof = proofFor(view, action.suspectId, action.placeId)
  return proof ? { ...decision, action: { ...action, proof } } : decision
}

/** Cartas fechadas que cabem no relógio deixando 1 ação para acusar. */
function affordable(view: PublicView): CardSource[] {
  return view.unopened
    .map((u) => u.source)
    .filter((source) => costToOpen(view, source) <= view.actionsLeft - 1)
}

export interface Decision {
  readonly action: Action
  /** Por que o bot escolheu (para a dica de jogada e os testes). */
  readonly reason:
    | 'solved'
    | 'safe-guess'
    | 'last-action'
    | 'best-card'
    | 'no-useful-card'
    | 'mistake'
    | 'early-guess'
    | 'random-card'
    | 'enigma-solve'
    | 'enigma-wrong'
    | 'enigma-skip'
}

// ---------- Enigmas (v1.2) ----------

/** Resposta tirada só da tela; sem uma única resposta (não acontece), a ordem que aparece. */
function rightAnswer(puzzle: EnigmaPuzzle): number[] {
  const answer = solvePuzzle(puzzle)
  if (answer) return answer
  const n = puzzle.kind === 'note' ? puzzle.pieces.length : puzzle.wheels.length
  return Array.from({ length: n }, (_, i) => (puzzle.kind === 'note' ? i : 0))
}

/** Uma resposta errada com o formato do enigma (gira os pedaços ou muda a primeira roda). */
function wrongAnswer(puzzle: EnigmaPuzzle): number[] {
  const right = rightAnswer(puzzle)
  if (puzzle.kind === 'note') return [...right.slice(1), right[0] as number]
  const options = puzzle.wheels[0]?.options.length ?? 1
  return [((right[0] ?? 0) + 1) % options, ...right.slice(1)]
}

const solveIt = (enigma: PublicEnigma): Decision => ({
  action: { type: 'solve', answer: rightAnswer(enigma.puzzle) },
  reason: 'enigma-solve',
})
const skipOrSolve = (enigma: PublicEnigma): Decision =>
  enigma.canSkip ? { action: { type: 'skip-enigma' }, reason: 'enigma-skip' } : solveIt(enigma)

/** Bot ideal: resolve sempre. */
export function idealEnigma(enigma: PublicEnigma): Decision {
  return solveIt(enigma)
}

/**
 * Bot casual: na primeira tentativa, resolve com a taxa do tipo. Se não conseguiu, erra até
 * `enigmaGiveUpAfter` vezes e pula (ou resolve, se não der tempo de pular).
 */
export function casualEnigma(
  enigma: PublicEnigma,
  rng: Rng,
  params: BotParams['casual'],
): Decision {
  const rate = enigma.puzzle.kind === 'note' ? params.noteSolveRate : params.lockSolveRate
  if (enigma.wrongTries === 0 && rng.next() < rate) return solveIt(enigma)
  if (enigma.wrongTries < params.enigmaGiveUpAfter)
    return { action: { type: 'solve', answer: wrongAnswer(enigma.puzzle) }, reason: 'enigma-wrong' }
  return skipOrSolve(enigma)
}

/** Bot aleatório: pula. */
export function randomEnigma(enigma: PublicEnigma): Decision {
  return skipOrSolve(enigma)
}

function idealDecision(
  view: PublicView,
  ignorePartial: boolean,
  pick: (pairs: Pair[]) => Pair,
  ignoreMystery = false,
  ignorePairs = false,
  /** Ações a mais que o bot espera gastar num enigma (o casual às vezes pula). */
  enigmaRisk: (kind: EnigmaKind) => number = () => 0,
): Decision | null {
  const belief = beliefOf(view, ignorePartial, ignoreMystery, ignorePairs)
  const pairs = openPairs(view, belief)
  // sem dupla possível na crença (não deveria acontecer): usa os candidatos do motor
  const options = pairs.length > 0 ? pairs : openPairs(view)
  if (options.length === 0) return null
  if (options.length === 1) return { action: accuse(options[0] as Pair), reason: 'solved' }
  if (guessingIsSafe(view, options.length))
    return { action: accuse(pick(options)), reason: 'safe-guess' }
  if (view.actionsLeft <= 1) return { action: accuse(pick(options)), reason: 'last-action' }
  let best: { source: CardSource; score: number } | null = null
  for (const source of affordable(view)) {
    // carta apontada por uma pista-guia vale mais: ela é do caminho mais curto
    const bonus = pointedByLead(view, source) ? botParams.model.leadBonus : 1
    // carta que completa um par começado: juntas, as duas fecham um grupo (quem não liga as
    // pistas também não procura a outra metade)
    const pair = !ignorePairs && completesPair(view, source) ? botParams.model.pairBonus : 1
    // lugar com enigma visível (v1.2): a pista atrás dele é forte, mas pode custar o pular
    const kind = enigmaAt(view, source)
    const enigma = kind ? botParams.model.enigmaBonus : 1
    const cost = costToOpen(view, source) + (kind ? enigmaRisk(kind) : 0)
    const score = (bonus * pair * enigma * expectedGain(view, source, belief)) / cost
    if (score > 1e-9 && (best === null || score > best.score)) best = { source, score }
  }
  if (best) return { action: actionToOpen(view, best.source), reason: 'best-card' }
  return { action: accuse(pick(options)), reason: 'no-useful-card' }
}

/** Bot ideal: determinístico (empate fica com a primeira opção). */
export function idealMove(view: PublicView): Decision | null {
  return idealDecision(view, false, (pairs) => pairs[0] as Pair)
}

export function casualMove(
  view: PublicView,
  rng: Rng,
  params: BotParams['casual'],
): Decision | null {
  const pick = (pairs: Pair[]) => rng.pick(pairs)
  const pairs = openPairs(view)
  if (pairs.length === 0) return null
  if (
    pairs.length > 1 &&
    pairs.length <= params.earlyAccuseMaxPairs &&
    rng.next() < params.earlyAccuseRate
  )
    return { action: accuse(pick(pairs)), reason: 'early-guess' }
  if (pairs.length > 1 && view.actionsLeft > 1 && rng.next() < params.mistakeRate) {
    const options = affordable(view)
    if (options.length > 0)
      return { action: actionToOpen(view, rng.pick(options)), reason: 'mistake' }
  }
  return idealDecision(
    view,
    rng.next() < params.ignorePartialRate,
    pick,
    rng.next() < params.misreadMysteryRate,
    rng.next() < params.missPairRate,
    // sem resolver, pula: o custo esperado do enigma é a chance de pular vezes o custo
    (kind) =>
      (1 - (kind === 'note' ? params.noteSolveRate : params.lockSolveRate)) *
      view.params.enigmaSkipCost,
  )
}

export function randomMove(
  view: PublicView,
  rng: Rng,
  params: BotParams['random'],
): Decision | null {
  const pairs = openPairs(view)
  if (pairs.length === 0) return null
  if (pairs.length <= params.accuseMaxPairs || view.actionsLeft <= 1)
    return {
      action: accuse(rng.pick(pairs)),
      reason: pairs.length === 1 ? 'solved' : 'last-action',
    }
  // já está num lugar com carta fechada: investiga; senão, escolhe uma carta fechada qualquer
  const here = view.unopened.find((u) => u.source.type === 'place' && u.source.id === view.teamAt)
  if (here) return { action: { type: 'investigate' }, reason: 'random-card' }
  const options = view.unopened.map((u) => u.source)
  if (options.length === 0) return { action: accuse(rng.pick(pairs)), reason: 'no-useful-card' }
  return { action: actionToOpen(view, rng.pick(options)), reason: 'random-card' }
}

export const defaultBotParams = botParams
