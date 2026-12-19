// Desafio do dia no aparelho: data local, título legível e memória mínima ("jogado" e horário).
import { describe, expect, it } from 'vitest'
import { dailyLabel, dailyRecord, localDate, rememberDaily } from './daily.ts'

/** Armazenamento de mentira (como o localStorage). */
function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  }
}

describe('desafio do dia no aparelho', () => {
  it('usa a data local do aparelho', () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(localDate(new Date(2026, 11, 31, 0, 1))).toBe('2026-12-31')
  })

  it('mostra a data por extenso no idioma', () => {
    expect(dailyLabel('2026-12-19', 'pt-BR')).toBe('19 de dezembro')
    expect(dailyLabel('2026-12-19', 'en')).toBe('December 19')
  })

  it('lembra só "jogado" e o horário, por data e nível, e fica com a vitória', () => {
    const storage = memoryStorage()
    expect(dailyRecord('2026-12-19', 'apprentice', storage)).toBeNull()
    rememberDaily('2026-12-19', 'apprentice', null, storage)
    expect(dailyRecord('2026-12-19', 'apprentice', storage)).toEqual({ solvedAt: null })
    rememberDaily('2026-12-19', 'apprentice', '16:30', storage)
    rememberDaily('2026-12-19', 'apprentice', null, storage)
    expect(dailyRecord('2026-12-19', 'apprentice', storage)).toEqual({ solvedAt: '16:30' })
    rememberDaily('2026-12-19', 'apprentice', '15:00', storage)
    expect(dailyRecord('2026-12-19', 'apprentice', storage)).toEqual({ solvedAt: '15:00' })
    expect(dailyRecord('2026-12-19', 'legend', storage)).toBeNull()
    // nada além da data, do nível e do horário
    expect(storage.getItem('magnifier-cases:daily')).toBe(
      '{"2026-12-19|apprentice":{"solvedAt":"15:00"}}',
    )
  })

  it('guarda só os últimos 7 dias', () => {
    const storage = memoryStorage()
    for (let d = 1; d <= 10; d++)
      rememberDaily(`2026-12-${String(d).padStart(2, '0')}`, 'expert', null, storage)
    expect(dailyRecord('2026-12-03', 'expert', storage)).toBeNull()
    expect(dailyRecord('2026-12-04', 'expert', storage)).toEqual({ solvedAt: null })
    expect(dailyRecord('2026-12-10', 'expert', storage)).toEqual({ solvedAt: null })
  })

  it('aguenta armazenamento quebrado ou bloqueado', () => {
    const broken = memoryStorage()
    broken.setItem('magnifier-cases:daily', '{não é json')
    expect(dailyRecord('2026-12-19', 'apprentice', broken)).toBeNull()
    const blocked = {
      ...memoryStorage(),
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => {
        throw new Error('bloqueado')
      },
    } as Storage
    expect(() => rememberDaily('2026-12-19', 'apprentice', '15:00', blocked)).not.toThrow()
    expect(dailyRecord('2026-12-19', 'apprentice', undefined)).toBeNull()
  })
})
