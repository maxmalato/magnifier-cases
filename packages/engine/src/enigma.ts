// Enigmas da v1.2 (docs/v1.2-proposal.md): bilhete rasgado e cadeado de símbolos. Tudo puro e
// pela semente. A resposta sempre sai do que está na tela (bordas e sequências): as funções
// `noteOrders` e `lockAnswers` resolvem só com a parte pública, como um jogador (e os bots).
import type { Rng } from './rng.ts'
import { LOCK_OPTIONS, tearShapes, type DifficultyParams, type EnigmaKind } from './schema.ts'
import type { Enigma, EnigmaPuzzle, LockWheel, NotePiece } from './types.ts'

const indexes = (n: number): number[] => Array.from({ length: n }, (_, i) => i)

/** Sorteia o tipo do enigma pelos pesos do nível. */
export function pickEnigmaKind(rng: Rng, weights: DifficultyParams['enigmaKinds']): EnigmaKind {
  return rng.next() * (weights.note + weights.lock) < weights.note ? 'note' : 'lock'
}

/**
 * Bilhete rasgado em `parts` pedaços. Cada rasgo tem um formato diferente; o primeiro pedaço tem
 * a borda de cima reta e o último, a de baixo. Os pedaços chegam embaralhados e nunca já na
 * ordem certa.
 */
export function buildNote(rng: Rng, parts: number): Enigma {
  if (parts < 2 || parts > tearShapes.length + 1)
    throw new RangeError(`pedaços inválidos: ${parts}`)
  const tears = rng.shuffle(tearShapes).slice(0, parts - 1)
  const inOrder: NotePiece[] = indexes(parts).map((part) => ({
    part,
    top: part === 0 ? 'straight' : (tears[part - 1] ?? 'straight'),
    bottom: part === parts - 1 ? 'straight' : (tears[part] ?? 'straight'),
  }))
  let order = rng.shuffle(indexes(parts))
  // já na ordem certa não é enigma: gira um passo (continua determinístico)
  if (order.every((part, i) => part === i)) order = [...order.slice(1), order[0] as number]
  return {
    puzzle: { kind: 'note', pieces: order.map((part) => inOrder[part] as NotePiece) },
    answer: indexes(parts).map((part) => order.indexOf(part)),
  }
}

/**
 * Uma roda: o padrão repetido pelo menos duas vezes inteiras (mais um pedaço sorteado) e a
 * resposta é o símbolo que continua. As opções trazem todos os símbolos da sequência, para que
 * a escolha não seja óbvia.
 */
function buildWheel(
  rng: Rng,
  pattern: string,
  symbols: readonly string[],
): { wheel: LockWheel; answer: number } {
  const letters = [...new Set(pattern)]
  const chosen = rng.shuffle(symbols).slice(0, letters.length)
  const symbolOf = (letter: string) => chosen[letters.indexOf(letter)] as string
  const offset = rng.int(pattern.length)
  const sequence = indexes(2 * pattern.length + offset).map((i) =>
    symbolOf(pattern[i % pattern.length] as string),
  )
  const right = symbolOf(pattern[offset] as string)
  const others = rng
    .shuffle(symbols.filter((s) => !chosen.includes(s)))
    .slice(0, LOCK_OPTIONS - chosen.length)
  const options = rng.shuffle([...chosen, ...others])
  return { wheel: { sequence, options }, answer: options.indexOf(right) }
}

/** Cadeado de símbolos: uma roda por padrão sorteado entre os do nível. */
export function buildLock(
  rng: Rng,
  wheels: number,
  patterns: readonly string[],
  symbols: readonly string[],
): Enigma {
  if (symbols.length < LOCK_OPTIONS) throw new RangeError('símbolos de menos para o cadeado')
  const built = indexes(wheels).map(() => buildWheel(rng, rng.pick(patterns), symbols))
  return {
    puzzle: { kind: 'lock', wheels: built.map((b) => b.wheel) },
    answer: built.map((b) => b.answer),
  }
}

/** Monta o enigma do tipo pedido com os números do nível. */
export function buildEnigma(
  rng: Rng,
  kind: EnigmaKind,
  params: DifficultyParams,
  symbols: readonly string[],
): Enigma {
  return kind === 'note'
    ? buildNote(rng, params.noteParts)
    : buildLock(rng, params.lockWheels, params.lockPatterns, symbols)
}

// ---------- Resolver só com a parte pública ----------

/**
 * Todas as ordens (índices dos pedaços embaralhados, na ordem de leitura) em que as bordas se
 * encaixam: começa reto, cada borda de baixo igual à de cima do próximo, termina reto.
 */
export function noteOrders(pieces: readonly NotePiece[]): number[][] {
  const found: number[][] = []
  const walk = (path: number[]) => {
    const last = pieces[path[path.length - 1] as number] as NotePiece
    if (path.length === pieces.length) {
      if (last.bottom === 'straight') found.push(path)
      return
    }
    if (last.bottom === 'straight') return
    pieces.forEach((p, i) => {
      if (!path.includes(i) && p.top === last.bottom) walk([...path, i])
    })
  }
  pieces.forEach((p, i) => {
    if (p.top === 'straight') walk([i])
  })
  return found
}

/** Menor período da sequência (o padrão que se repete). */
export function periodOf(sequence: readonly string[]): number {
  for (let size = 1; size < sequence.length; size++) {
    if (sequence.every((s, i) => i < size || s === sequence[i - size])) return size
  }
  return sequence.length
}

/**
 * Opções que continuam a sequência (pelo menor padrão que se repete pelo menos duas vezes).
 * Vazio se a sequência não mostrar duas voltas inteiras.
 */
export function lockAnswers(wheel: LockWheel): number[] {
  const size = periodOf(wheel.sequence)
  if (wheel.sequence.length < 2 * size) return []
  const next = wheel.sequence[wheel.sequence.length - size]
  return wheel.options.flatMap((o, i) => (o === next ? [i] : []))
}

/** A resposta tirada só da tela; null se não houver exatamente uma. */
export function solvePuzzle(puzzle: EnigmaPuzzle): number[] | null {
  if (puzzle.kind === 'note') {
    const orders = noteOrders(puzzle.pieces)
    return orders.length === 1 ? (orders[0] as number[]) : null
  }
  const answers = puzzle.wheels.map(lockAnswers)
  return answers.every((a) => a.length === 1) ? answers.map((a) => a[0] as number) : null
}

// ---------- Conferir ----------

/** A resposta tem o formato do enigma? (bilhete: cada pedaço uma vez; cadeado: uma opção por roda) */
export function answerFits(puzzle: EnigmaPuzzle, answer: readonly number[]): boolean {
  if (puzzle.kind === 'note') {
    const n = puzzle.pieces.length
    return (
      answer.length === n &&
      new Set(answer).size === n &&
      answer.every((i) => Number.isInteger(i) && i >= 0 && i < n)
    )
  }
  return (
    answer.length === puzzle.wheels.length &&
    answer.every(
      (i, w) => Number.isInteger(i) && i >= 0 && i < (puzzle.wheels[w]?.options.length ?? 0),
    )
  )
}

export const isRightAnswer = (enigma: Enigma, answer: readonly number[]): boolean =>
  answer.length === enigma.answer.length && answer.every((a, i) => a === enigma.answer[i])

/**
 * Quantas ajudas já valem: uma a cada `hintAfter` erros, nunca a resposta inteira (sobra sempre
 * pelo menos um pedaço ou uma roda para a equipe).
 */
export function hintsOf(enigma: Enigma, wrongTries: number, hintAfter: number): number {
  return Math.min(Math.floor(wrongTries / hintAfter), enigma.answer.length - 1)
}
