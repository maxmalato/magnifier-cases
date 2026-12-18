// Schemas dos dados do jogo (níveis e tema). O schema é a fonte única: os tipos saem dele
// (z.infer). Dado inválido nunca chega ao motor. Nenhum valor de nível fica no código: os
// valores (inicial) vivem em data/difficulties.json e no tema (packages/content).
import { z } from 'zod'

export const levelIds = ['apprentice', 'investigator', 'expert', 'legend'] as const
export const LevelIdSchema = z.enum(levelIds)
export type LevelId = z.infer<typeof LevelIdSchema>

export const clueEffectKinds = [
  'exclude-suspects',
  'exclude-places',
  'only-suspects',
  'only-places',
  'none',
] as const
export const ClueEffectKindSchema = z.enum(clueEffectKinds)
export type ClueEffectKind = z.infer<typeof ClueEffectKindSchema>

/** Ponto de partida da equipe: não tem carta e não pode ser esconderijo. */
export const START_PLACE_ID = 'square'

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use letras minúsculas, números e hífens')
const rate = z.number().min(0).max(1)
const range = (min: number) =>
  z
    .object({ min: z.int().min(min), max: z.int().min(min) })
    .refine((r) => r.min <= r.max, 'min maior que max')

// ---- enigmas (v1.2, docs/v1.2-proposal.md) ----
/** Tipos de enigma: bilhete rasgado e cadeado de símbolos. */
export const enigmaKinds = ['note', 'lock'] as const
export type EnigmaKind = (typeof enigmaKinds)[number]
/**
 * Formatos dos rasgos do bilhete. Num bilhete, cada rasgo tem um formato diferente: assim só uma
 * ordem encaixa as bordas, e o bilhete tem no máximo um pedaço a mais que os formatos.
 */
export const tearShapes = ['zigzag', 'waves', 'teeth'] as const
export type TearShape = (typeof tearShapes)[number]
/** Opções de cada roda do cadeado (regras do enigma, seção 4 da proposta). */
export const LOCK_OPTIONS = 4

/**
 * Padrão de uma roda do cadeado ("AB", "AAB"…): letras A a D, começando por A e na ordem em que
 * aparecem, sem ser repetição de um padrão menor ("ABAB" não vale: é "AB").
 */
const LockPatternSchema = z
  .string()
  .regex(/^[A-D]{2,6}$/, 'use de 2 a 6 letras de A a D')
  .refine((p) => {
    const order = [...new Set(p)].join('')
    return 'ABCD'.startsWith(order) && order.length >= 2
  }, 'as letras começam por A, seguem a ordem e usam pelo menos 2')
  .refine(
    (p) =>
      ![...Array(p.length).keys()]
        .slice(1)
        .some((size) => p.length % size === 0 && p.slice(0, size).repeat(p.length / size) === p),
    'o padrão repete um padrão menor',
  )

/** "18:00" → minutos desde a meia-noite. */
export function minutesOf(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

export const DifficultyParamsSchema = z
  .object({
    id: LevelIdSchema,
    suspectCount: z.int().min(2),
    placeCount: z.int().min(2),
    /** Ações do nível; o início do relógio é derivado (deadline − ações × minutos). */
    actionsTotal: z.int().min(1),
    actionMinutes: z.int().min(1),
    deadline: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'use HH:MM'),
    wrongAccusationCost: z.int().min(1),
    /** Taxa de cartas de ruído (sem efeito). */
    noiseRate: rate,
    /** Tamanho do grupo nas cartas exclude-*. */
    excludeGroupSize: range(1),
    /** Taxa de cartas only-* (pistas parciais). */
    includeRate: rate,
    /** Tamanho do grupo nas cartas only-* (nunca 1). */
    includeGroupSize: range(2),
    /** Taxa de cartas (não ruído) que falam de lugares; o resto fala de suspeitos. */
    placeTargetRate: rate,
    minSlack: z.int().min(0),
    suggestEnabled: z.boolean(),
    // ---- nova dinâmica (Etapa 7, docs/new-dynamics.md) ----
    /** Taxa de pistas-guia (apontam onde há uma pista-chave; não descartam nada). */
    leadRate: rate,
    /** Das pistas com efeito, a taxa de indícios por característica; o resto são álibis. */
    traitRate: rate,
    /** Dos indícios, a taxa dos negativos ("não tem"); o resto são positivos ("tem"). */
    traitLacksRate: rate,
    /**
     * explicit: o achado e a frase que diz a característica (Aprendiz); clear: só o achado, claro
     * (Investigador); mysterious: só o achado, mais sutil (Perito e Lenda).
     */
    clueStyle: z.enum(['explicit', 'clear', 'mysterious']),
    /**
     * auto: o caderno risca sozinho e a acusação bloqueia o que foi descartado; checked: a equipe
     * risca e o jogo confere; free: a equipe risca, sem conferência. Nos dois últimos, qualquer
     * dupla pode ser acusada.
     */
    notebookMode: z.enum(['auto', 'checked', 'free']),
    /** Acusações erradas permitidas; a seguinte encerra a partida. null: sem limite. */
    maxWrongAccusations: z.int().min(0).nullable(),
    // ---- v1.1 (Etapa 9, docs/v1.1-proposal.md) ----
    /** Pares de pistas que se combinam por mistério (ligação + fato do mapa de visitas). */
    pairCount: range(0),
    /** Quantos lugares cada suspeito visitou hoje no mapa de visitas (escondido). */
    routeSize: range(1),
    /** O caderno mostra "Combina com a pista N" quando as duas pistas de um par estão abertas. */
    pairHints: z.boolean(),
    // ---- v1.2 (Etapa 10, docs/v1.2-proposal.md) ----
    /** Quantos lugares guardam a pista atrás de um enigma, por mistério. */
    enigmaCount: range(0),
    /** Pesos do sorteio do tipo de cada enigma. */
    enigmaKinds: z
      .object({ note: z.number().min(0), lock: z.number().min(0) })
      .strict()
      .refine((w) => w.note + w.lock > 0, 'pelo menos um tipo com peso'),
    /** Pedaços do bilhete rasgado (no máximo um a mais que os formatos de rasgo). */
    noteParts: z
      .int()
      .min(2)
      .max(tearShapes.length + 1),
    /** Rodas do cadeado de símbolos. */
    lockWheels: z.int().min(1).max(6),
    /** Padrões das rodas do cadeado (sorteados por roda). */
    lockPatterns: z.array(LockPatternSchema).min(1),
    /** Ações que custa pular um enigma (mostra a pista do mesmo jeito). */
    enigmaSkipCost: z.int().min(1),
    /** A cada tantas tentativas erradas, o jogo coloca um pedaço ou acerta uma roda. */
    enigmaHintAfter: z.int().min(1),
    /** Tentativas do gerador antes de desistir (MysteryGenerationError). */
    maxAttempts: z.int().min(1),
  })
  .refine((p) => p.noiseRate + p.includeRate <= 1, 'noiseRate + includeRate passa de 1')
  .refine((p) => p.noiseRate + p.leadRate <= 1, 'noiseRate + leadRate passa de 1')
  .refine(
    (p) => p.actionsTotal * p.actionMinutes <= minutesOf(p.deadline),
    'o relógio começaria antes da meia-noite',
  )
  .refine((p) => p.enigmaCount.max <= p.placeCount, 'mais enigmas do que lugares')
export type DifficultyParams = z.infer<typeof DifficultyParamsSchema>

export const DifficultiesSchema = z
  .array(DifficultyParamsSchema)
  .refine(
    (list) =>
      list.length === levelIds.length && levelIds.every((id) => list.some((p) => p.id === id)),
    'precisa de exatamente um item por nível',
  )

/**
 * Característica visível na ficha de um suspeito ou de um lugar (nova dinâmica, Etapa 7:
 * docs/new-dynamics.md). As pistas por característica falam dela; a equipe cruza com as fichas.
 */
export const TraitSchema = z.object({
  id: slug,
  /** De quem é a característica: suspeitos ou lugares. */
  domain: z.enum(['suspect', 'place']),
  /** Chave i18n do nome mostrado na ficha (packages/content). */
  nameKey: z.string().min(1),
})
export type Trait = z.infer<typeof TraitSchema>

const CastItemSchema = z.object({
  id: slug,
  /** Chave i18n do nome (packages/content). */
  nameKey: z.string().min(1),
  /** Gênero gramatical, para os formatadores de concordância. */
  gender: z.enum(['m', 'f']),
  /** Ficha: ids das características (do mesmo domínio). */
  traits: z.array(slug).min(1),
})
export type CastItem = z.infer<typeof CastItemSchema>

export const ClueTemplateSchema = z.object({
  id: slug,
  effectKind: ClueEffectKindSchema,
  sourceType: z.enum(['place', 'suspect', 'both']),
  /** Chave i18n do texto, com marcadores {suspects}, {places} e {source}. */
  textKey: z.string().min(1),
  weight: z.number().positive(),
  /**
   * O que o texto diz sobre o mapa de visitas (v1.1, regras de coerência): `source-was-there`
   * ("Passei a tarde na Padaria": os lugares estão na rota de quem diz); `nobody-there` ("Hoje
   * ninguém entrou na Padaria": ninguém tem esses lugares na rota).
   */
  visits: z.enum(['source-was-there', 'nobody-there']).optional(),
})
export type ClueTemplate = z.infer<typeof ClueTemplateSchema>

export const ThemePackSchema = z
  .object({
    id: slug,
    startPlaceId: z.literal(START_PLACE_ID),
    suspects: z.array(CastItemSchema).min(2),
    places: z.array(CastItemSchema).min(2),
    templates: z.array(ClueTemplateSchema).min(1),
    traits: z.array(TraitSchema).min(2),
    /** Símbolos do cadeado (v1.2): o nome e o desenho de cada um ficam no conteúdo e na web. */
    symbols: z.array(slug).min(LOCK_OPTIONS),
  })
  .superRefine((theme, ctx) => {
    const ids = [...theme.suspects, ...theme.places].map((i) => i.id)
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: 'custom', message: 'ids repetidos no elenco' })
    if (theme.places.some((p) => p.id === START_PLACE_ID))
      ctx.addIssue({ code: 'custom', message: 'a Praça não pode ser um lugar do elenco' })
    const templateIds = theme.templates.map((t) => t.id)
    if (new Set(templateIds).size !== templateIds.length)
      ctx.addIssue({ code: 'custom', message: 'ids de modelo repetidos' })
    if (new Set(theme.symbols).size !== theme.symbols.length)
      ctx.addIssue({ code: 'custom', message: 'símbolos repetidos' })
    traitProblems(theme).forEach((message) => ctx.addIssue({ code: 'custom', message }))
    // todo tipo de efeito precisa de um modelo para cada origem (lugar e suspeito)
    for (const kind of clueEffectKinds) {
      for (const source of ['place', 'suspect'] as const) {
        const ok = theme.templates.some(
          (t) => t.effectKind === kind && (t.sourceType === source || t.sourceType === 'both'),
        )
        if (!ok)
          ctx.addIssue({ code: 'custom', message: `falta modelo de ${kind} para origem ${source}` })
      }
    }
  })
export type ThemePack = z.infer<typeof ThemePackSchema>

/**
 * Regras das fichas (docs/new-dynamics.md, seção 3): característica conhecida e do domínio
 * certo, sem repetir na mesma ficha; toda característica vale para pelo menos 2 e não para
 * todos (nenhuma aponta uma só pessoa nem é inútil); duas fichas nunca são iguais.
 */
function traitProblems(theme: {
  readonly suspects: readonly CastItem[]
  readonly places: readonly CastItem[]
  readonly traits: readonly Trait[]
}): string[] {
  const problems: string[] = []
  const ids = theme.traits.map((t) => t.id)
  if (new Set(ids).size !== ids.length) problems.push('ids de característica repetidos')
  for (const [domain, items] of [
    ['suspect', theme.suspects],
    ['place', theme.places],
  ] as const) {
    const known = new Set(theme.traits.filter((t) => t.domain === domain).map((t) => t.id))
    for (const item of items) {
      if (new Set(item.traits).size !== item.traits.length)
        problems.push(`característica repetida na ficha de ${item.id}`)
      for (const trait of item.traits)
        if (!known.has(trait)) problems.push(`${item.id}: característica desconhecida ${trait}`)
    }
    for (const trait of known) {
      const count = items.filter((i) => i.traits.includes(trait)).length
      if (count < 2) problems.push(`${trait} vale para menos de 2`)
      if (count === items.length) problems.push(`${trait} vale para todos`)
    }
    const cards = items.map((i) => [...i.traits].sort().join('+'))
    if (new Set(cards).size !== cards.length) problems.push(`fichas iguais entre ${domain}s`)
  }
  return problems
}

/** Valida os níveis; lança um erro legível se o arquivo estiver errado. */
export function parseDifficulties(raw: unknown): readonly DifficultyParams[] {
  return DifficultiesSchema.parse(raw)
}

/** Valida um tema; lança um erro legível se estiver errado. */
export function parseThemePack(raw: unknown): ThemePack {
  return ThemePackSchema.parse(raw)
}
