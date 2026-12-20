import { describe, expect, it } from 'vitest'
import { rememberCase, savedCase } from './case-choice.ts'

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  }
}

describe('caso lembrado no aparelho (v1.4)', () => {
  it('começa no bolo, lembra a escolha e ignora valor desconhecido', () => {
    const storage = memoryStorage()
    expect(savedCase(storage)).toBe('party-cake')
    rememberCase('camp-lantern', storage)
    expect(savedCase(storage)).toBe('camp-lantern')
    // só o id do caso fica guardado
    expect(storage.getItem('magnifier-cases:case')).toBe('camp-lantern')
    storage.setItem('magnifier-cases:case', 'circus')
    expect(savedCase(storage)).toBe('party-cake')
  })

  it('aguenta armazenamento ausente ou bloqueado', () => {
    const blocked = {
      ...memoryStorage(),
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => {
        throw new Error('bloqueado')
      },
    } as Storage
    expect(savedCase(blocked)).toBe('party-cake')
    expect(() => rememberCase('camp-lantern', blocked)).not.toThrow()
    expect(savedCase(undefined)).toBe('party-cake')
  })
})
