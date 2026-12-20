// Textos montados a partir da visão pública (nomes vêm do conteúdo, frases da interface).
// v1.4: o que depende do caso recebe o kit do caso primeiro (`useTheme()` nas telas).
import type { Locale, ThemeKit } from '@magnifier-cases/content'
import type { ClueEffect, EnigmaPuzzle, LevelId, Phase, Question } from '@magnifier-cases/engine'
import type { SuggestionTarget } from '@magnifier-cases/protocol'
import { t, type MessageKey } from '../i18n.ts'

/** Chave i18n do nome do nível. */
export const levelKey = (id: LevelId): MessageKey => `level.${id}`

/** A pergunta do interrogatório, dita pelo tema ("Onde você esteve hoje?"). */
export const questionText = (theme: ThemeKit, question: Question, locale: Locale): string =>
  theme.themeText(`theme.question.${question}`, locale)

/** A dica da pergunta ("A resposta pode falar de onde está o bolo."). */
export const questionHint = (theme: ThemeKit, question: Question, locale: Locale): string =>
  theme.themeText(`theme.question.${question}Hint`, locale)

/**
 * Parâmetros para frases com suspeito e pergunta: {name} ("a Bia", "Bia" em inglês), {nameTo}
 * ("à Bia"; em inglês, igual a {name}) e {question}.
 */
export function askParams(
  theme: ThemeKit,
  suspectId: string,
  question: Question,
  locale: Locale,
): { name: string; nameTo: string; question: string } {
  return {
    name: theme.formatItem(suspectId, locale),
    nameTo: theme.formatItem(suspectId, locale, locale === 'pt-BR' ? 'to' : 'def'),
    question: questionText(theme, question, locale),
  }
}

/** Título de uma resposta: "Bia, onde você esteve hoje?". */
export function askedTitle(
  theme: ThemeKit,
  suspectId: string,
  question: Question,
  locale: Locale,
): string {
  const text = questionText(theme, question, locale)
  return t(locale, 'result.askedTitle', {
    name: theme.nameOf(suspectId, locale),
    question: text.charAt(0).toLocaleLowerCase(locale) + text.slice(1),
  })
}

/** "O que ela mostra": o efeito da pista dito de forma simples. */
export function effectSummary(theme: ThemeKit, effect: ClueEffect, locale: Locale): string {
  switch (effect.kind) {
    case 'exclude-suspects':
    case 'exclude-places':
      return t(locale, 'result.exclude', { list: theme.formatList(effect.ids, locale) })
    case 'only-suspects':
    case 'only-places':
      return t(locale, 'result.only', { list: theme.formatList(effect.ids, locale, 'def', 'or') })
    case 'none':
      return t(locale, 'result.none')
    case 'lead':
      return t(locale, 'result.lead')
    // pistas que se combinam (v1.1): só descartam junto com a outra metade do par
    case 'culprit-visited':
    case 'hideout-on-route':
    case 'visitors':
    case 'route':
      return t(locale, 'result.pairPart')
  }
}

/** Título da revelação conforme o fim da partida. */
export function endTitleKey(phase: Phase): MessageKey {
  if (phase === 'won') return 'reveal.solved'
  if (phase === 'ended') return 'reveal.ended'
  if (phase === 'exhausted') return 'reveal.exhausted'
  return 'reveal.timeout'
}

/** Letra do pedaço do bilhete, na ordem embaralhada (A, B, C, D). */
export const pieceLetter = (index: number): string => String.fromCharCode(65 + index)

/** Nome de um símbolo do cadeado ("Estrela"). Os ids vêm do tema. */
export const symbolText = (theme: ThemeKit, id: string, locale: Locale): string =>
  theme.symbolName(id, locale)

/**
 * Resposta de enigma em palavras: no bilhete, as letras dos pedaços ("B, A, C"); no cadeado, os
 * símbolos escolhidos ("Estrela, Lua, Flor"). Sem o enigma (já resolvido), só os números.
 */
export function answerText(
  theme: ThemeKit,
  answer: readonly number[],
  puzzle: EnigmaPuzzle | undefined,
  locale: Locale,
): string {
  if (puzzle?.kind === 'note') return answer.map(pieceLetter).join(', ')
  if (puzzle?.kind === 'lock')
    return answer
      .map((option, wheel) => {
        const id = puzzle.wheels[wheel]?.options[option]
        return id ? symbolText(theme, id, locale) : '?'
      })
      .join(', ')
  return answer.map((n) => n + 1).join(', ')
}

/** Texto de uma sugestão (opinar): "interrogar o Seu Zé", "ir à Padaria". */
export function suggestionText(
  theme: ThemeKit,
  target: SuggestionTarget,
  locale: Locale,
  puzzle?: EnigmaPuzzle,
): string {
  switch (target.kind) {
    case 'option': {
      const key: Record<typeof target.option, MessageKey> = {
        investigate: 'action.investigate',
        interrogate: 'action.interrogate',
        move: 'action.move',
        accuse: 'turn.accuse',
      }
      return t(locale, key[target.option], { place: '' }).trim()
    }
    case 'suspect':
      return target.question
        ? t(locale, 'suggest.suspectQuestion', askParams(theme, target.id, target.question, locale))
        : t(locale, 'suggest.suspect', { name: theme.formatItem(target.id, locale) })
    case 'place':
      return t(locale, 'suggest.place', { place: theme.formatItem(target.id, locale, 'to') })
    case 'pair':
      return t(locale, 'suggest.pairText', {
        suspect: theme.formatItem(target.suspectId, locale),
        place: theme.formatItem(target.placeId, locale, 'in'),
      })
    case 'answer':
      return answerText(theme, target.answer, puzzle, locale)
  }
}
