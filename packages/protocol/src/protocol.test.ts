import { difficultyOf } from '@magnifier-cases/engine'
import { makeState } from '@magnifier-cases/engine/testing'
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

const state = { cast: { suspects: ['baker-ze', 'cat-cleo'], places: ['bakery', 'school'] } }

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
