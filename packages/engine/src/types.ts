// Tipos do domínio (spec, seção 4). Campos marcados SECRETO nunca saem do motor ou do servidor:
// a única saída é `viewFor` (PublicView).
import type { ClueEffectKind, DifficultyParams, EnigmaKind, LevelId, TearShape } from './schema.ts'

export type SuspectId = string
export type PlaceId = string
export type CardId = string
export type SeatId = string
/** Onde a equipe está: um lugar do elenco ou a Praça (início). */
export type Location = PlaceId | 'square'

/** As duas perguntas do interrogatório (v1.1): sobre suspeitos e sobre lugares. */
export const questions = ['who', 'where'] as const
export type Question = (typeof questions)[number]

export type ClueEffect =
  | { readonly kind: 'exclude-suspects'; readonly ids: readonly SuspectId[] }
  | { readonly kind: 'exclude-places'; readonly ids: readonly PlaceId[] }
  /** Grupo com 2 ou mais. */
  | { readonly kind: 'only-suspects'; readonly ids: readonly SuspectId[] }
  /** Grupo com 2 ou mais. */
  | { readonly kind: 'only-places'; readonly ids: readonly PlaceId[] }
  /** Ruído: verdadeiro e sem efeito. */
  | { readonly kind: 'none' }
  /**
   * Pista-guia (nova dinâmica): não descarta nada; aponta a origem de uma pista-chave (do
   * caminho mais curto do solucionador). Não tem modelo no tema: o texto depende do alvo.
   */
  | { readonly kind: 'lead'; readonly target: CardSource }
  // ---- pistas que se combinam (v1.1, docs/v1.1-proposal.md): sozinhas não descartam nada ----
  /** Ligação: quem levou o bolo passou por este lugar hoje. */
  | { readonly kind: 'culprit-visited'; readonly placeId: PlaceId }
  /** Ligação: o bolo está num lugar por onde este suspeito passou hoje. */
  | { readonly kind: 'hideout-on-route'; readonly suspectId: SuspectId }
  /** Fato do mapa de visitas: quem passou por este lugar hoje (a lista completa). */
  | { readonly kind: 'visitors'; readonly placeId: PlaceId; readonly ids: readonly SuspectId[] }
  /** Fato do mapa de visitas: por onde este suspeito passou hoje (a lista completa). */
  | { readonly kind: 'route'; readonly suspectId: SuspectId; readonly ids: readonly PlaceId[] }

/** Efeitos das pistas que se combinam (ligações e fatos). */
export type LinkEffect = Extract<ClueEffect, { kind: 'culprit-visited' | 'hideout-on-route' }>
export type FactEffect = Extract<ClueEffect, { kind: 'visitors' | 'route' }>

// Garante que os tipos de efeito do schema (os que têm modelo no tema) e da união são os mesmos.
type TemplatedKind = Exclude<ClueEffect['kind'], 'lead' | LinkEffect['kind'] | FactEffect['kind']>
type _SameKinds = TemplatedKind extends ClueEffectKind
  ? ClueEffectKind extends TemplatedKind
    ? true
    : never
  : never
export const _sameKinds: _SameKinds = true

/** Origem da carta: um lugar (investigar) ou a resposta de um suspeito a uma pergunta. */
export type CardSource =
  | { readonly type: 'place'; readonly id: PlaceId }
  | { readonly type: 'suspect'; readonly id: SuspectId; readonly question: Question }

/**
 * Indício por característica (nova dinâmica): o efeito é o conjunto do elenco que tem a
 * característica (`has` → only-*, `lacks` → exclude-*). Público quando a carta abre.
 */
export interface TraitClue {
  readonly id: string
  readonly polarity: 'has' | 'lacks'
}

// ---- enigmas (v1.2, docs/v1.2-proposal.md) ----

/** Borda de um pedaço do bilhete: reta (começo e fim) ou um formato de rasgo. */
export type TearEdge = 'straight' | TearShape

/** Pedaço do bilhete, na ordem em que aparece embaralhado (A, B, C…). */
export interface NotePiece {
  /** Que pedaço do texto ele mostra (0 = começo). A interface corta o texto com isso. */
  readonly part: number
  readonly top: TearEdge
  readonly bottom: TearEdge
}

/** Roda do cadeado: a sequência para completar e as opções (ids dos símbolos do tema). */
export interface LockWheel {
  readonly sequence: readonly string[]
  readonly options: readonly string[]
}

/**
 * O enigma como todos o veem. A resposta sai da própria tela (bordas e sequências): é um
 * desafio de lógica, não um segredo.
 */
export type EnigmaPuzzle =
  | { readonly kind: 'note'; readonly pieces: readonly NotePiece[] }
  | { readonly kind: 'lock'; readonly wheels: readonly LockWheel[] }

export interface Enigma {
  readonly puzzle: EnigmaPuzzle
  /**
   * SECRETO (só para conferir): no bilhete, os índices dos pedaços (na ordem embaralhada) na
   * ordem de leitura; no cadeado, o índice da opção certa de cada roda.
   */
  readonly answer: readonly number[]
}

export type EnigmaResult = 'solved' | 'skipped'

/** Enigma aberto por quem investigou, esperando resolver ou pular. */
export interface PendingEnigma {
  readonly cardId: CardId
  /** Quem recebeu o enigma: só essa pessoa resolve ou pula (a vez fica com ela). */
  readonly seat: SeatId
  /** Número da ação de investigar (numera a pista quando ela abrir). */
  readonly atAction: number
  readonly wrongTries: number
}

/** Ids que preenchem o modelo de texto (ex.: { suspects: [...], source: [...] }). */
export type Slots = Readonly<Record<string, readonly string[]>>

export interface ClueCard {
  readonly id: CardId
  readonly source: CardSource
  /** SECRETO enquanto a carta está fechada. */
  readonly effect: ClueEffect
  /** SECRETO enquanto a carta está fechada (chave i18n do modelo). */
  readonly textKey: string
  /** SECRETO enquanto a carta está fechada. */
  readonly slots: Slots
  /** SECRETO enquanto a carta está fechada: a característica do indício, se for um. */
  readonly trait?: TraitClue
  /**
   * Só em lugares (v1.2): a pista fica atrás de um enigma. O tipo é público desde o começo
   * (decisão de 18/12/2026); o desenho do enigma só ao investigar; a resposta nunca sai.
   */
  readonly enigma?: Enigma
  /** Como o enigma foi vencido (depois de abrir). */
  readonly enigmaResult?: EnigmaResult
  readonly opened: boolean
  readonly openedAtAction?: number
  readonly openedBySeat?: SeatId
}

/** SECRETO. */
export interface Solution {
  readonly culpritId: SuspectId
  readonly hideoutId: PlaceId
}

/** SECRETO: resultado do solucionador. */
export interface Oracle {
  readonly minCost: number
  readonly keyCardIds: readonly CardId[]
  readonly slack: number
  /**
   * SECRETO, v1.3: fatos para contar a história no fim. Ausente em salas criadas antes da v1.3
   * (a revelação conta a história sem eles).
   */
  readonly story?: StoryOracle
}

/** SECRETO, v1.3: o que só o gerador sabe e a história conta no fim. */
export interface StoryOracle {
  /** Por onde o culpado passou hoje (do mapa de visitas; inclui o esconderijo). */
  readonly culpritRoute: readonly PlaceId[]
  /** Uma característica do esconderijo para a frase "escondeu… na grama" (null se não houver). */
  readonly hideoutTrait: string | null
}

/**
 * v1.3: prova do caso na acusação. Uma evidência (carta aberta com indício "tem") que aponta o
 * suspeito e outra que aponta o lugar.
 */
export interface Proof {
  readonly suspectCardId: CardId
  readonly placeCardId: CardId
}

export interface Cast {
  readonly suspects: readonly SuspectId[]
  readonly places: readonly PlaceId[]
}

export interface WrongAccusation {
  readonly suspectId: SuspectId
  readonly placeId: PlaceId
  readonly atAction: number
  readonly seat: SeatId
}

/**
 * `ended`: a equipe encerrou a partida antes do fim. `exhausted`: passou do limite de
 * acusações erradas do nível. Nos dois, o jogo revela a resposta.
 */
export type Phase = 'playing' | 'won' | 'timeout' | 'ended' | 'exhausted'

export interface GameState {
  /** v1.4: o caso (tema) da partida, como `party-cake`. Público: não revela a solução. */
  readonly themeId: string
  readonly level: LevelId
  /** Cópia dos dados do nível no início da partida. */
  readonly params: DifficultyParams
  /** SECRETO (a semente revela a solução). */
  readonly seed: number
  readonly cast: Cast
  /** SECRETO. */
  readonly solution: Solution
  /** Texto e efeito SECRETOS enquanto a carta está fechada. */
  readonly cards: readonly ClueCard[]
  /** SECRETO. */
  readonly oracle: Oracle
  readonly teamAt: Location
  readonly actionsLeft: number
  readonly seats: readonly SeatId[]
  readonly activeSeat: SeatId
  /** Ações resolvidas até agora (também numera as pistas abertas). */
  readonly turn: number
  readonly wrongAccusations: readonly WrongAccusation[]
  readonly phase: Phase
  /** Enigma esperando resolver ou pular (v1.2). Ausente quando não há. */
  readonly pendingEnigma?: PendingEnigma | undefined
  /** v1.3: a prova da acusação certa (só existe depois de vencer provando o caso). */
  readonly proof?: Proof | undefined
}

export type Action =
  | { readonly type: 'move'; readonly placeId: PlaceId }
  | { readonly type: 'investigate' }
  | { readonly type: 'interrogate'; readonly suspectId: SuspectId; readonly question: Question }
  | {
      readonly type: 'accuse'
      readonly suspectId: SuspectId
      readonly placeId: PlaceId
      /** v1.3: provar o caso (opcional). Não muda vitória nem tempo; só dá o selo no fim. */
      readonly proof?: Proof | undefined
    }
  /** Resposta do enigma pendente (de graça; errar não gasta tempo). */
  | { readonly type: 'solve'; readonly answer: readonly number[] }
  /** Pula o enigma pendente: gasta `enigmaSkipCost` ações e mostra a pista. */
  | { readonly type: 'skip-enigma' }

/** Quem age (o servidor confere antes; o motor confere de novo). */
export interface Ctx {
  readonly seat: SeatId
}

/** Carta aberta como todos a veem. */
export interface OpenedCard {
  readonly id: CardId
  readonly source: CardSource
  readonly effect: ClueEffect
  readonly textKey: string
  readonly slots: Slots
  readonly trait?: TraitClue
  /** A pista estava atrás de um enigma (v1.2): o tipo e como foi vencido. */
  readonly enigma?: { readonly kind: EnigmaKind; readonly result: EnigmaResult }
  readonly openedAtAction: number
  readonly openedBySeat: SeatId
}

export interface CandidateLists {
  readonly suspects: readonly SuspectId[]
  readonly places: readonly PlaceId[]
}

/** Dica da revelação: as cartas que bastavam (conjunto de custo mínimo do solucionador). */
export interface HintData {
  readonly keyCardIds: readonly CardId[]
  readonly minCost: number
}

/** Carta-chave na revelação: o conteúdo fica público só depois do fim da partida. */
export interface RevealedCard {
  readonly id: CardId
  readonly source: CardSource
  readonly effect: ClueEffect
  readonly textKey: string
  readonly slots: Slots
  readonly trait?: TraitClue
  /** Já tinha sido aberta pela equipe? */
  readonly opened: boolean
}

export interface Reveal {
  readonly solution: Solution
  readonly keyCardIds: readonly CardId[]
  /** As cartas do conjunto de custo mínimo, com o texto (para mostrar "as pistas que bastavam"). */
  readonly keyCards: readonly RevealedCard[]
  readonly hint: HintData
  /** v1.3: fatos para contar o caso como história. */
  readonly story: StoryFacts
  /** v1.3: a equipe venceu provando o caso com as evidências certas (selo "Caso provado"). */
  readonly proved: boolean
}

/** v1.3: evidência da maleta usada na história (carta aberta com indício "tem"). */
export interface StoryEvidence {
  readonly cardId: CardId
  readonly trait: string
  /** Aponta o culpado (suspect) ou o esconderijo (place). */
  readonly domain: 'suspect' | 'place'
  readonly source: CardSource
}

/** v1.3: os fatos da história, só na revelação (depois do fim da partida). */
export interface StoryFacts {
  /** Lugares por onde o culpado passou antes de esconder o bolo (sem o esconderijo). */
  readonly culpritRoute: readonly PlaceId[]
  readonly hideoutTrait: string | null
  /**
   * Evidências achadas que apontavam a verdade, na ordem em que abriram: no máximo a primeira
   * do culpado e a primeira do esconderijo (frase curta, como a prova do caso).
   */
  readonly evidence: readonly StoryEvidence[]
  /** Origem da primeira pista que bastava e a equipe não abriu (null se abriu todas). */
  readonly missedSource: CardSource | null
}

export type GameEvent =
  | { readonly type: 'moved'; readonly seat: SeatId; readonly placeId: PlaceId }
  | { readonly type: 'clue-found'; readonly seat: SeatId; readonly card: OpenedCard }
  | { readonly type: 'testimony-given'; readonly seat: SeatId; readonly card: OpenedCard }
  | { readonly type: 'candidates-changed'; readonly candidates: CandidateLists }
  | {
      readonly type: 'accused-wrong'
      readonly seat: SeatId
      readonly suspectId: SuspectId
      readonly placeId: PlaceId
    }
  | { readonly type: 'clock-advanced'; readonly actionsLeft: number; readonly clock: string }
  | { readonly type: 'turn-started'; readonly seat: SeatId; readonly turn: number }
  | {
      readonly type: 'won'
      readonly seat: SeatId
      readonly suspectId: SuspectId
      readonly placeId: PlaceId
    }
  | { readonly type: 'timed-out' }
  /** A equipe encerrou a partida antes do fim. */
  | { readonly type: 'ended' }
  /** Passou do limite de acusações erradas do nível. */
  | { readonly type: 'accusations-exhausted' }
  | { readonly type: 'revealed'; readonly reveal: Reveal }
  // ---- enigmas (v1.2): o conteúdo do enigma vai na PublicView ----
  | { readonly type: 'enigma-found'; readonly seat: SeatId; readonly kind: EnigmaKind }
  | { readonly type: 'enigma-wrong'; readonly seat: SeatId; readonly wrongTries: number }
  /** Uma ajuda: mais um pedaço no lugar ou mais uma roda certa (`hinted` na PublicView). */
  | { readonly type: 'enigma-hint'; readonly seat: SeatId; readonly hints: number }
  | { readonly type: 'enigma-solved'; readonly seat: SeatId; readonly kind: EnigmaKind }
  | { readonly type: 'enigma-skipped'; readonly seat: SeatId; readonly kind: EnigmaKind }

/** Motivos de recusa: só códigos, nunca dados do mistério. */
export type RefusalReason =
  | 'game-over'
  | 'not-your-turn'
  | 'unknown-place'
  | 'already-here'
  | 'not-at-place'
  | 'already-investigated'
  | 'unknown-suspect'
  | 'already-interrogated'
  | 'no-time'
  | 'suspect-eliminated'
  | 'place-eliminated'
  | 'already-accused'
  | 'enigma-pending'
  | 'no-enigma'
  | 'invalid-answer'
  | 'invalid-proof'

export type TransitionResult =
  | { readonly ok: true; readonly state: GameState; readonly events: readonly GameEvent[] }
  | { readonly ok: false; readonly reason: RefusalReason }

export interface NotebookEntry {
  readonly id: string
  readonly status: 'open' | 'eliminated'
  /** Pistas abertas que descartaram o item. */
  readonly byCardIds: readonly CardId[]
  /**
   * Pistas only-* abertas cujo grupo contém o item ("um dos 2"). Nas pistas que se combinam,
   * entram as duas cartas do par.
   */
  readonly inGroupOf: readonly CardId[]
}

/** Enigma pendente como todos o veem (v1.2). Nunca leva a resposta pronta. */
export interface PublicEnigma {
  readonly source: CardSource
  /** Quem recebeu e resolve. */
  readonly seat: SeatId
  readonly puzzle: EnigmaPuzzle
  readonly wrongTries: number
  /**
   * Ajudas já dadas: o começo da resposta (no bilhete, os primeiros pedaços na ordem de leitura;
   * no cadeado, as primeiras rodas).
   */
  readonly hinted: readonly number[]
  /** Dá tempo de pular (sobram pelo menos `enigmaSkipCost` ações). */
  readonly canSkip: boolean
  /**
   * Só no bilhete (exceção aprovada em 18/12/2026): o texto da pista, que a interface corta em
   * pedaços. O efeito só vale depois de montar ou pular. No cadeado, nada da pista sai.
   */
  readonly note?: { readonly textKey: string; readonly slots: Slots }
}

/** Decisão de 25/11/2026: todos os parâmetros do nível são públicos. */
export type PublicDifficultyParams = DifficultyParams

export interface PublicView {
  /** v1.4: o caso (tema) da partida. A interface escolhe os textos e os nomes por ele. */
  readonly themeId: string
  readonly level: LevelId
  readonly params: PublicDifficultyParams
  readonly cast: Cast
  readonly teamAt: Location
  readonly actionsLeft: number
  /** Horário atual, derivado ("15:30"). */
  readonly clock: string
  readonly seats: readonly SeatId[]
  readonly activeSeat: SeatId
  readonly turn: number
  readonly opened: readonly OpenedCard[]
  /**
   * Só as origens das cartas fechadas, sem conteúdo. v1.2 (decisão de 18/12/2026): o tipo do
   * enigma é público ("na Padaria há uma caixa trancada"); o enigma em si só ao investigar.
   */
  readonly unopened: readonly { readonly source: CardSource; readonly enigma?: EnigmaKind }[]
  readonly candidates: CandidateLists
  readonly notebook: {
    readonly suspects: readonly NotebookEntry[]
    readonly places: readonly NotebookEntry[]
  }
  readonly wrongAccusations: readonly { readonly suspectId: SuspectId; readonly placeId: PlaceId }[]
  readonly phase: Phase
  /** Só enquanto há um enigma esperando resolver ou pular. */
  readonly enigma?: PublicEnigma
  /** Só quando a partida acabou. */
  readonly reveal?: Reveal
}
