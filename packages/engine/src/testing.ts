// Tema fictício para os testes do motor (o motor não importa packages/content). Mesmo
// tamanho do tema da v1: 10 suspeitos e 10 lugares, um modelo por efeito e origem, e fichas
// com 2 de 5 características para cada lado.
import { clueEffectKinds, parseThemePack, type ThemePack } from './schema.ts'

const letters = 'abcdefghij'.split('')

/** As 10 duplas de 5 características: 10 fichas diferentes, cada característica em 4. */
const pairs = [1, 2, 3, 4, 5].flatMap((a) =>
  [1, 2, 3, 4, 5].filter((b) => b > a).map((b) => [a, b] as const),
)
const traitCard = (prefix: string, i: number) => (pairs[i] ?? [1, 2]).map((n) => `${prefix}-${n}`)

export const testTheme: ThemePack = parseThemePack({
  id: 'test-theme',
  startPlaceId: 'square',
  suspects: letters.map((l, i) => ({
    id: `suspect-${l}`,
    nameKey: `s.${l}`,
    gender: i % 2 ? 'f' : 'm',
    traits: traitCard('st', i),
  })),
  places: letters.map((l, i) => ({
    id: `place-${l}`,
    nameKey: `p.${l}`,
    gender: i % 2 ? 'm' : 'f',
    traits: traitCard('pt', i),
  })),
  traits: [1, 2, 3, 4, 5].flatMap((n) => [
    { id: `st-${n}`, domain: 'suspect' as const, nameKey: `st.${n}` },
    { id: `pt-${n}`, domain: 'place' as const, nameKey: `pt.${n}` },
  ]),
  symbols: ['sym-a', 'sym-b', 'sym-c', 'sym-d', 'sym-e', 'sym-f'],
  templates: [
    // "ninguém entrou": tira os lugares de todas as rotas do mapa de visitas (v1.1)
    {
      id: 'nobody-there',
      effectKind: 'exclude-places',
      sourceType: 'suspect',
      textKey: 't.nobody-there',
      weight: 1,
      visits: 'nobody-there',
    },
    ...clueEffectKinds.flatMap((kind) => [
      {
        id: `${kind}-suspect`,
        effectKind: kind,
        sourceType: 'suspect',
        textKey: `t.${kind}.s`,
        weight: 1,
        // "passei a tarde lá": os lugares estão na rota de quem diz (v1.1)
        ...(kind === 'exclude-places' ? { visits: 'source-was-there' as const } : {}),
      },
      {
        id: `${kind}-place`,
        effectKind: kind,
        sourceType: 'place',
        textKey: `t.${kind}.p`,
        weight: 1,
      },
    ]),
  ],
})

import { difficultyOf } from './data.ts'
import type { DifficultyParams, LevelId } from './schema.ts'
import type { Cast, ClueCard, ClueEffect, GameState, Question, Solution } from './types.ts'

/** Pergunta natural para um efeito: lugares respondem a "Onde você esteve?". */
const questionFor = (effect: ClueEffect): Question =>
  ['exclude-places', 'only-places', 'hideout-on-route', 'route'].includes(effect.kind)
    ? 'where'
    : 'who'

/**
 * Carta fechada a partir da origem e do efeito (para montar casos de teste à mão). A carta de
 * um suspeito responde à pergunta do domínio do efeito, salvo se `question` for dada.
 */
export function card(
  type: 'suspect' | 'place',
  sourceId: string,
  effect: ClueEffect,
  question: Question = questionFor(effect),
): ClueCard {
  return {
    id: type === 'suspect' ? `suspect:${sourceId}:${question}` : `place:${sourceId}`,
    source: type === 'suspect' ? { type, id: sourceId, question } : { type, id: sourceId },
    effect,
    textKey: `t.${effect.kind}`,
    slots: { source: [sourceId] },
    opened: false,
  }
}

/**
 * Caso da seção 4.7 das regras (Aprendiz, 5 × 5): culpado Biscoito, esconderijo Quintal da
 * Lúcia. As cartas sem papel no exemplo são ruído.
 */
export const exampleCast: Cast = {
  suspects: ['baker-ze', 'miss-lucia', 'dog-biscuit', 'mail-tiao', 'teacher-rita'],
  places: ['bakery', 'school', 'market', 'post-office', 'lucia-backyard'],
}
export const exampleSolution: Solution = { culpritId: 'dog-biscuit', hideoutId: 'lucia-backyard' }
export const exampleCards: readonly ClueCard[] = [
  card('suspect', 'baker-ze', { kind: 'exclude-suspects', ids: ['miss-lucia', 'teacher-rita'] }),
  card('suspect', 'miss-lucia', { kind: 'exclude-suspects', ids: ['baker-ze', 'mail-tiao'] }),
  card('suspect', 'dog-biscuit', { kind: 'none' }),
  card('suspect', 'mail-tiao', { kind: 'exclude-places', ids: ['post-office'] }),
  card('suspect', 'teacher-rita', { kind: 'none' }),
  card('place', 'bakery', { kind: 'exclude-places', ids: ['school', 'market'] }),
  card('place', 'school', { kind: 'exclude-places', ids: ['bakery'] }),
  card('place', 'market', { kind: 'none' }),
  card('place', 'post-office', { kind: 'none' }),
  card('place', 'lucia-backyard', { kind: 'none' }),
]

/** Estado montado à mão (sem gerador), com valores padrão do caso da seção 4.7. */
export function makeState(
  overrides: Partial<GameState> = {},
  level: LevelId = 'apprentice',
): GameState {
  const params = difficultyOf(level)
  return {
    themeId: 'test-theme',
    level,
    params,
    seed: 12345,
    cast: exampleCast,
    solution: exampleSolution,
    cards: exampleCards,
    oracle: {
      minCost: 7,
      keyCardIds: [
        'suspect:baker-ze:who',
        'suspect:miss-lucia:who',
        'suspect:mail-tiao:where',
        'place:bakery',
        'place:school',
      ],
      slack: 3,
    },
    teamAt: 'square',
    actionsLeft: params.actionsTotal,
    seats: ['seat-1', 'seat-2'],
    activeSeat: 'seat-1',
    turn: 0,
    wrongAccusations: [],
    phase: 'playing',
    ...overrides,
  }
}

/** Congela o objeto inteiro (para provar que nada é mutado). */
export function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const v of Object.values(value)) deepFreeze(v)
  }
  return value
}

/**
 * Dados do nível com a contagem de enigmas pedida (v1.2). Sem `count`, usa a contagem inicial da
 * proposta (a mesma de difficulties.json desde o passo 4).
 */
export function withEnigmas(
  level: LevelId,
  count?: { readonly min: number; readonly max: number },
): DifficultyParams {
  const initial: Record<LevelId, { min: number; max: number }> = {
    apprentice: { min: 1, max: 1 },
    investigator: { min: 1, max: 1 },
    expert: { min: 1, max: 2 },
    legend: { min: 2, max: 2 },
  }
  return { ...difficultyOf(level), enigmaCount: count ?? initial[level] }
}
