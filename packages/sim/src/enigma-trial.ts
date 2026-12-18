// Ensaio dos enigmas (v1.2, Etapa 10, passo 3). Nos dados do motor, a contagem de enigmas fica
// em 0 até a interface do enigma existir (passo 4); a simulação liga a contagem inicial da
// proposta a partir de data/enigma-trial.json (`pnpm simulate --enigmas`). Quando a contagem
// entrar em difficulties.json, este arquivo sai.
import {
  difficultyOf,
  DifficultyParamsSchema,
  levelIds,
  type DifficultyParams,
  type LevelId,
} from '@magnifier-cases/engine'
import { z } from 'zod'
import raw from '../data/enigma-trial.json' with { type: 'json' }

const CountSchema = z
  .object({ min: z.int().min(0), max: z.int().min(0) })
  .refine((r) => r.min <= r.max, 'min maior que max')

export const EnigmaTrialSchema = z.record(z.enum(levelIds), CountSchema)
export const enigmaTrial = EnigmaTrialSchema.parse(raw)

/** Dados do nível com a contagem de enigmas do ensaio (validados de novo pelo schema). */
export function enigmaTrialParams(level: LevelId): DifficultyParams {
  const count = enigmaTrial[level]
  if (!count) throw new RangeError(`sem contagem de enigmas para o nível ${level}`)
  return DifficultyParamsSchema.parse({ ...difficultyOf(level), enigmaCount: count })
}
