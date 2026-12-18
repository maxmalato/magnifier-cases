import { difficultyOf, type Enigma } from '@magnifier-cases/engine'
import { exampleCards, makeState } from '@magnifier-cases/engine/testing'
import { describe, expect, it } from 'vitest'
import {
  decodeSuggestion,
  encodeSuggestion,
  parseMark,
  parseRoomConfig,
  parseSuggestion,
  PROTOCOL_ID,
  roomParams,
  type SuggestionTarget,
} from './index.ts'

const state = {
  cast: { suspects: ['baker-ze', 'cat-cleo'], places: ['bakery', 'school'] },
  cards: [],
}

describe('protocolo', () => {
  it('exporta a versão do protocolo', () => {
    expect(PROTOCOL_ID).toBe('magnifier-cases/v1')
  })

  it('configuração da sala: só nível conhecido', () => {
    expect(parseRoomConfig({ level: 'expert' })).toEqual({ level: 'expert' })
    expect(parseRoomConfig({ level: 'boss' })).toBeNull()
    expect(parseRoomConfig({ level: 'expert', extra: 1 })).toBeNull()
  })

  it('sugestão: valida contra o elenco e vai e volta como texto curto', () => {
    const targets: SuggestionTarget[] = [
      { kind: 'option', option: 'investigate' },
      { kind: 'suspect', id: 'cat-cleo' },
      { kind: 'suspect', id: 'cat-cleo', question: 'where' },
      { kind: 'suspect', id: 'baker-ze', question: 'who' },
      { kind: 'place', id: 'school' },
      { kind: 'pair', suspectId: 'baker-ze', placeId: 'bakery' },
    ]
    for (const target of targets) {
      const text = parseSuggestion(state, target)
      expect(text).toBe(encodeSuggestion(target))
      expect(decodeSuggestion(text ?? '')).toEqual(target)
    }
    expect(parseSuggestion(state, { kind: 'suspect', id: 'vet-caio' })).toBeNull()
    expect(parseSuggestion(state, { kind: 'option', option: 'fly' })).toBeNull()
    expect(parseSuggestion(state, 'place:bakery')).toBeNull()
    expect(parseSuggestion(state, { kind: 'suspect', id: 'cat-cleo', question: 'why' })).toBeNull()
    expect(decodeSuggestion('nada')).toBeNull()
    expect(decodeSuggestion('suspect:cat-cleo:why')).toBeNull()
  })

  it('sugestão de resposta: só com enigma pendente e no formato dele', () => {
    const lock: Enigma = {
      puzzle: {
        kind: 'lock',
        wheels: [
          { sequence: ['sym-a', 'sym-b', 'sym-a'], options: ['sym-a', 'sym-b', 'sym-c', 'sym-d'] },
          { sequence: ['sym-c', 'sym-d', 'sym-c'], options: ['sym-d', 'sym-c', 'sym-a', 'sym-b'] },
        ],
      },
      answer: [1, 0],
    }
    const cards = exampleCards.map((c) => (c.id === 'place:bakery' ? { ...c, enigma: lock } : c))
    const pending = makeState({
      cards,
      pendingEnigma: { cardId: 'place:bakery', seat: 'seat-1', atAction: 1, wrongTries: 0 },
    })
    // a resposta errada também vale como sugestão: o servidor nunca diz se está certa
    for (const answer of [
      [1, 0],
      [3, 3],
    ]) {
      const text = parseSuggestion(pending, { kind: 'answer', answer })
      expect(text).toBe(`answer:${answer.join('-')}`)
      expect(decodeSuggestion(text ?? '')).toEqual({ kind: 'answer', answer })
    }
    expect(parseSuggestion(pending, { kind: 'answer', answer: [4, 0] })).toBeNull()
    expect(parseSuggestion(pending, { kind: 'answer', answer: [1] })).toBeNull()
    expect(parseSuggestion(makeState({ cards }), { kind: 'answer', answer: [1, 0] })).toBeNull()
    expect(decodeSuggestion('answer:')).toBeNull()
    expect(decodeSuggestion('answer:1-x')).toBeNull()
  })

  it('limite de trocas da sugestão vem dos dados', () => {
    expect(roomParams.maxSuggestionChangesPerTurn).toBeGreaterThanOrEqual(1)
  })
})

describe('caderno compartilhado (parseMark)', () => {
  const base = makeState()
  const at = (level: 'apprentice' | 'investigator' | 'expert') => ({
    ...base,
    params: difficultyOf(level),
  })
  // Seu Zé (aberto) descarta Dona Lúcia e Profª Rita
  const opened = (level: 'apprentice' | 'investigator' | 'expert') => {
    const s = at(level)
    return {
      ...s,
      cards: s.cards.map((c) => (c.id === 'suspect:baker-ze:who' ? { ...c, opened: true } : c)),
    }
  }

  it('Aprendiz: não existe (o caderno é automático)', () => {
    expect(parseMark(opened('apprentice'), 'miss-lucia', true)).toBeNull()
  })

  it('Investigador: só risca o que as pistas já descartaram; desfazer vale sempre', () => {
    const s = opened('investigator')
    expect(parseMark(s, 'miss-lucia', true)).toBe('miss-lucia')
    expect(parseMark(s, 'dog-biscuit', true)).toBeNull()
    expect(parseMark(s, 'dog-biscuit', false)).toBe('dog-biscuit')
  })

  it('Perito e Lenda: risca qualquer item do elenco, e nada de fora', () => {
    const s = opened('expert')
    expect(parseMark(s, 'dog-biscuit', true)).toBe('dog-biscuit')
    expect(parseMark(s, 'bakery', true)).toBe('bakery')
    expect(parseMark(s, 'nobody', true)).toBeNull()
    expect(parseMark(s, { id: 'bakery' }, true)).toBeNull()
  })
})
