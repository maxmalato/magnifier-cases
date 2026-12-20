// Roteiro da partida de treino ("Como jogar"). O mistério vem do motor, sempre com a mesma
// semente (packages/content, `tutorial`); o roteiro segue o caminho mais curto do solucionador
// (o oráculo): interrogar quem tem as pistas-chave, ir ao lugar da pista-chave, investigar e
// acusar a resposta. No modo de um aparelho o segredo já vive no aparelho (jogo cooperativo); as
// telas continuam desenhadas só com a PublicView.
import { themes, tutorial } from '@magnifier-cases/content'
import {
  candidatesOf,
  difficultyOf,
  newGame,
  type Action,
  evidenceDomain,
  type ClueCard,
  type DifficultyParams,
  type GameState,
  type Question,
} from '@magnifier-cases/engine'

export const TUTORIAL_SEAT = 'seat-1'

export type StepKey =
  | 'intro'
  | 'clock'
  | 'questions'
  | 'interrogateFirst'
  | 'interrogate'
  | 'interrogateAgain'
  | 'readFirstClue'
  | 'readClue'
  | 'crossFirst'
  | 'cross'
  | 'case'
  | 'move'
  | 'investigate'
  | 'enigma'
  | 'accuse'
  | 'done'

/**
 * Um passo. `info`: o painel explica e a pessoa toca em Continuar. `act`: só a ação esperada é
 * aceita. `ok`: a pessoa lê a pista e toca em OK. `cross`: a pessoa risca no caderno os itens
 * que a pista descarta (cruzando com as fichas). `tab`: a pessoa abre a aba da maleta (v1.3).
 * `end`: a partida acabou.
 * `guide`: o que fica destacado na tela (valores de `guided` nos componentes).
 */
export interface Step {
  readonly key: StepKey
  readonly kind: 'info' | 'act' | 'ok' | 'cross' | 'tab' | 'end'
  readonly action?: Action
  /** Itens a riscar (passo `cross`). */
  readonly marks?: readonly string[]
  readonly guide: readonly string[]
  readonly suspect?: string
  /** Pergunta a fazer ao suspeito (v1.1). */
  readonly question?: Question
  readonly place?: string
}

/**
 * Nível do treino: o Aprendiz, mas com o caderno que a equipe preenche (com a conferência do
 * Investigador), para ensinar a cruzar a pista com as fichas, e com a frase final que diz a
 * característica. Sem a dica de jogada: o próprio treino já diz o que fazer. O gerador não põe
 * enigmas (com 0, o mistério não muda): o bilhete do treino entra em `tutorialState`.
 */
export function tutorialParams(): DifficultyParams {
  return {
    ...difficultyOf(tutorial.level),
    suggestEnabled: false,
    notebookMode: 'checked',
    clueStyle: 'explicit',
    enigmaCount: { min: 0, max: 0 },
  }
}

/**
 * O mistério do treino. A pista do lugar que o roteiro investiga ganha o bilhete rasgado fixo do
 * conteúdo (v1.2), para ensinar o enigma sem mudar o caminho do treino.
 */
export function tutorialState(): GameState {
  const state = newGame({
    params: tutorialParams(),
    theme: themes[tutorial.themeId].pack,
    seats: [TUTORIAL_SEAT],
    seed: tutorial.seed,
  })
  const place = state.oracle.keyCardIds.find((id) =>
    state.cards.some((c) => c.id === id && c.source.type === 'place'),
  )
  return {
    ...state,
    cards: state.cards.map((c) => (c.id === place ? { ...c, enigma: tutorial.note } : c)),
  }
}

/** Primeiro as pistas que descartam suspeitos, depois as que descartam lugares. */
const bySuspectEffect = (a: ClueCard, b: ClueCard) =>
  Number(!a.effect.kind.endsWith('suspects')) - Number(!b.effect.kind.endsWith('suspects'))

export function buildScript(state: GameState): Step[] {
  const keyCards = state.oracle.keyCardIds.map((id) => {
    const card = state.cards.find((c) => c.id === id)
    if (!card) throw new Error('carta-chave sem carta')
    return card
  })
  const steps: Step[] = [
    { key: 'intro', kind: 'info', guide: [] },
    { key: 'clock', kind: 'info', guide: [] },
    // v1.1: as duas perguntas do interrogatório
    { key: 'questions', kind: 'info', guide: [] },
  ]
  // o que cada pista descarta, na ordem em que o roteiro abre as cartas
  const opened: ClueCard[] = []
  let crossings = 0
  /** v1.3: depois de riscar a primeira evidência, a aba da maleta. */
  let caseShown = false
  const caseStep = (card: ClueCard): Step[] => {
    if (caseShown || evidenceDomain(card) === null) return []
    caseShown = true
    return [{ key: 'case', kind: 'tab', guide: ['case-tab'] }]
  }
  const crossStep = (card: ClueCard): Step => {
    const before = candidatesOf(state.cast, opened)
    opened.push(card)
    const after = candidatesOf(state.cast, opened)
    const marks = [
      ...before.suspects.filter((id) => !after.suspects.includes(id)),
      ...before.places.filter((id) => !after.places.includes(id)),
    ]
    return {
      key: crossings++ === 0 ? 'crossFirst' : 'cross',
      kind: 'cross',
      marks,
      guide: ['notebook', ...marks.map((id) => `mark:${id}`)],
    }
  }
  const suspects = keyCards.filter((c) => c.source.type === 'suspect').sort(bySuspectEffect)
  suspects.forEach((card, i) => {
    const suspect = card.source.id
    const question = card.source.type === 'suspect' ? card.source.question : 'who'
    // voltar a quem já respondeu, agora com a outra pergunta
    const again = suspects.slice(0, i).some((c) => c.source.id === suspect)
    steps.push(
      {
        key: i === 0 ? 'interrogateFirst' : again ? 'interrogateAgain' : 'interrogate',
        kind: 'act',
        action: {
          type: 'interrogate',
          suspectId: suspect,
          question,
        },
        guide: [
          'notebook-back',
          'interrogate',
          `suspect:${suspect}`,
          `question:${question}`,
          'confirm',
        ],
        question,
        suspect,
      },
      { key: i === 0 ? 'readFirstClue' : 'readClue', kind: 'ok', guide: ['ok'] },
      crossStep(card),
      ...caseStep(card),
    )
  })
  let at = state.teamAt
  for (const card of keyCards.filter((c) => c.source.type === 'place')) {
    const place = card.source.id
    if (at !== place) {
      steps.push({
        key: 'move',
        kind: 'act',
        action: { type: 'move', placeId: place },
        guide: ['notebook-back', 'move', `place:${place}`, 'confirm'],
        place,
      })
      at = place
    }
    steps.push({
      key: 'investigate',
      kind: 'act',
      action: { type: 'investigate' },
      guide: ['investigate', 'confirm'],
      place,
    })
    // v1.2: o bilhete rasgado; os pedaços ficam destacados um de cada vez, na ordem de leitura
    if (card.enigma)
      steps.push({
        key: 'enigma',
        kind: 'act',
        action: { type: 'solve', answer: [...card.enigma.answer] },
        guide: [...card.enigma.answer.map((i) => `piece:${i}`), 'enigma-check'],
      })
    steps.push({ key: 'readClue', kind: 'ok', guide: ['ok'] }, crossStep(card), ...caseStep(card))
  }
  const { culpritId, hideoutId } = state.solution
  steps.push(
    {
      key: 'accuse',
      kind: 'act',
      action: { type: 'accuse', suspectId: culpritId, placeId: hideoutId },
      guide: [
        'notebook-back',
        'accuse',
        `accuse-suspect:${culpritId}`,
        `accuse-place:${hideoutId}`,
        'accuse-submit',
      ],
      suspect: culpritId,
      place: hideoutId,
    },
    { key: 'done', kind: 'end', guide: [] },
  )
  return steps
}

/** A ação é a esperada pelo passo (mesmo tipo e mesmos alvos). */
export function sameAction(a: Action, b: Action | undefined): boolean {
  return b !== undefined && JSON.stringify(a) === JSON.stringify(b)
}
