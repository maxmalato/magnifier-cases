// Gerador de mistérios (regras, seção 4; spec, seção 6). Determinístico a partir da semente.
// Cada tentativa sorteia elenco, solução e cartas; o solucionador aceita ou rejeita. Toda
// carta é verdadeira por construção e segue as regras de justiça (seção 4.4).
// Nova dinâmica (Etapa 7, docs/new-dynamics.md): a maior parte das pistas são indícios por
// característica (o efeito é o grupo do elenco que tem a característica); pistas-guia apontam
// uma pista-chave depois que o solucionador acha o caminho mais curto; álibis por nome ficam
// em menor quantidade.
import { createRng, normalizeSeed, type Rng } from './rng.ts'
import type { ClueTemplate, DifficultyParams, ThemePack } from './schema.ts'
import { solve } from './solver.ts'
import type {
  Cast,
  CardSource,
  ClueCard,
  ClueEffect,
  Oracle,
  Solution,
  TraitClue,
} from './types.ts'

export interface Mystery {
  readonly cast: Cast
  /** SECRETO. */
  readonly solution: Solution
  readonly cards: readonly ClueCard[]
  /** SECRETO. */
  readonly oracle: Oracle
}

/** O gerador esgotou as tentativas do nível. A mensagem não leva dados do mistério. */
export class MysteryGenerationError extends Error {
  readonly level: string
  readonly attempts: number
  constructor(level: string, attempts: number) {
    super(`não foi possível gerar um mistério válido (nível ${level}, ${attempts} tentativas)`)
    this.name = 'MysteryGenerationError'
    this.level = level
    this.attempts = attempts
  }
}

/** Id estável da carta a partir da origem (a origem é pública). */
export function cardIdOf(source: CardSource): string {
  return `${source.type}:${source.id}`
}

type Domain = 'suspects' | 'places'
/** Efeitos com texto do tema (tudo menos a pista-guia). */
type TemplatedEffect = Exclude<ClueEffect, { kind: 'lead' }>

function weightedPick(rng: Rng, templates: readonly ClueTemplate[]): ClueTemplate {
  const total = templates.reduce((sum, t) => sum + t.weight, 0)
  let r = rng.next() * total
  for (const t of templates) {
    r -= t.weight
    if (r < 0) return t
  }
  return templates[templates.length - 1] as ClueTemplate
}

/**
 * Efeito verdadeiro para a solução, que nunca descarta a própria origem. Null se o grupo pedido
 * não cabe neste domínio (o gerador tenta o outro domínio).
 */
function buildEffect(
  rng: Rng,
  params: DifficultyParams,
  kind: 'exclude' | 'only',
  domain: Domain,
  source: CardSource,
  cast: Cast,
  solution: Solution,
): TemplatedEffect | null {
  const items = domain === 'suspects' ? cast.suspects : cast.places
  const answer = domain === 'suspects' ? solution.culpritId : solution.hideoutId
  const sourceInDomain =
    (domain === 'suspects' && source.type === 'suspect') ||
    (domain === 'places' && source.type === 'place')
  if (kind === 'exclude') {
    // nunca a resposta (a carta é verdadeira) nem a própria origem (sem autoálibi)
    const eligible = items.filter((id) => id !== answer && !(sourceInDomain && id === source.id))
    const size = Math.min(
      rng.range(params.excludeGroupSize.min, params.excludeGroupSize.max),
      eligible.length,
    )
    if (size < 1) return null
    const ids = rng.shuffle(eligible).slice(0, size)
    const ordered = items.filter((id) => ids.includes(id))
    return domain === 'suspects'
      ? { kind: 'exclude-suspects', ids: ordered }
      : { kind: 'exclude-places', ids: ordered }
  }
  // only-*: o grupo contém a resposta (verdadeira) e a própria origem (para não descartá-la);
  // tem 2 ou mais itens e deixa algum item de fora (senão seria ruído).
  const required = [answer]
  if (sourceInDomain && source.id !== answer) required.push(source.id)
  const wanted = rng.range(params.includeGroupSize.min, params.includeGroupSize.max)
  const size = Math.min(Math.max(wanted, required.length, 2), items.length - 1)
  if (size < 2 || size < required.length) return null
  const others = rng.shuffle(items.filter((id) => !required.includes(id)))
  const ids = [...required, ...others.slice(0, size - required.length)]
  const ordered = items.filter((id) => ids.includes(id))
  return domain === 'suspects'
    ? { kind: 'only-suspects', ids: ordered }
    : { kind: 'only-places', ids: ordered }
}

/**
 * Indício por característica: verdadeiro para a solução e sem autoálibi. "Tem": a resposta tem a
 * característica, e a origem do mesmo domínio também (para não se descartar); o grupo tem 2 ou
 * mais e não é o elenco todo. "Não tem": a resposta e a origem do mesmo domínio não têm, e
 * sobram pelo menos 2. Null se nenhuma característica serve (o gerador tenta outra coisa).
 */
function traitEffect(
  rng: Rng,
  polarity: TraitClue['polarity'],
  domain: Domain,
  theme: ThemePack,
  source: CardSource,
  cast: Cast,
  solution: Solution,
): { effect: ClueEffect; trait: TraitClue } | null {
  const items = domain === 'suspects' ? cast.suspects : cast.places
  const answer = domain === 'suspects' ? solution.culpritId : solution.hideoutId
  const sourceInDomain = (domain === 'suspects') === (source.type === 'suspect')
  const fichas = domain === 'suspects' ? theme.suspects : theme.places
  const traitsOf = (id: string) => fichas.find((f) => f.id === id)?.traits ?? []
  const options: { id: string; group: string[] }[] = []
  for (const trait of theme.traits) {
    if (trait.domain !== (domain === 'suspects' ? 'suspect' : 'place')) continue
    const group = items.filter((id) => traitsOf(id).includes(trait.id))
    if (polarity === 'has') {
      if (!group.includes(answer)) continue
      if (sourceInDomain && !group.includes(source.id)) continue
      if (group.length < 2 || group.length >= items.length) continue
    } else {
      if (group.includes(answer)) continue
      if (sourceInDomain && group.includes(source.id)) continue
      if (group.length < 1 || items.length - group.length < 2) continue
    }
    options.push({ id: trait.id, group })
  }
  if (options.length === 0) return null
  const { id, group } = rng.pick(options)
  const effect: ClueEffect =
    polarity === 'has'
      ? domain === 'suspects'
        ? { kind: 'only-suspects', ids: group }
        : { kind: 'only-places', ids: group }
      : domain === 'suspects'
        ? { kind: 'exclude-suspects', ids: group }
        : { kind: 'exclude-places', ids: group }
  return { effect, trait: { id, polarity } }
}

/** Chave do texto de um indício, conforme o estilo do nível (explícito, claro ou misterioso). */
export function traitTextKey(trait: TraitClue, style: DifficultyParams['clueStyle']): string {
  const suffix = style === 'mysterious' ? '.mystery' : style === 'clear' ? '.clear' : ''
  return `clue.trait.${trait.id}.${trait.polarity}${suffix}`
}

/** Chave do texto de uma pista-guia (depende do tipo do alvo). */
export function leadTextKey(target: CardSource): string {
  return `clue.lead-${target.type}`
}

function buildCard(
  rng: Rng,
  params: DifficultyParams,
  theme: ThemePack,
  source: CardSource,
  cast: Cast,
  solution: Solution,
): ClueCard {
  const base = { id: cardIdOf(source), source, opened: false as const }
  const roll = rng.next()
  if (roll < params.noiseRate) return withTemplate(rng, theme, base, { kind: 'none' })
  // pista-guia: o alvo só é escolhido depois do solucionador (resolveLeads)
  if (roll < params.noiseRate + params.leadRate)
    return { ...base, effect: { kind: 'lead', target: source }, textKey: '', slots: {} }
  const first: Domain = rng.next() < params.placeTargetRate ? 'places' : 'suspects'
  const second: Domain = first === 'places' ? 'suspects' : 'places'
  if (rng.next() < params.traitRate) {
    const polarity = rng.next() < params.traitLacksRate ? 'lacks' : 'has'
    const other = polarity === 'has' ? 'lacks' : 'has'
    const found =
      traitEffect(rng, polarity, first, theme, source, cast, solution) ??
      traitEffect(rng, polarity, second, theme, source, cast, solution) ??
      traitEffect(rng, other, first, theme, source, cast, solution) ??
      traitEffect(rng, other, second, theme, source, cast, solution)
    if (found)
      return {
        ...base,
        effect: found.effect,
        trait: found.trait,
        textKey: traitTextKey(found.trait, params.clueStyle),
        slots: { source: [source.id] },
      }
  }
  // álibi por nome (como antes da nova dinâmica)
  const kind = rng.next() < params.includeRate ? 'only' : 'exclude'
  const effect =
    buildEffect(rng, params, kind, first, source, cast, solution) ??
    buildEffect(rng, params, kind, second, source, cast, solution) ??
    ({ kind: 'none' } as const)
  return withTemplate(rng, theme, base, effect)
}

/** Carta com modelo de texto do tema (álibis e ruído). */
function withTemplate(
  rng: Rng,
  theme: ThemePack,
  base: { id: string; source: CardSource; opened: false },
  effect: TemplatedEffect,
): ClueCard {
  const source = base.source
  const options = theme.templates.filter(
    (t) =>
      t.effectKind === effect.kind && (t.sourceType === source.type || t.sourceType === 'both'),
  )
  // o schema do tema garante um modelo para cada efeito e origem
  const template = weightedPick(rng, options)
  const slots: Record<string, readonly string[]> = { source: [source.id] }
  if (effect.kind === 'exclude-suspects' || effect.kind === 'only-suspects')
    slots.suspects = effect.ids
  if (effect.kind === 'exclude-places' || effect.kind === 'only-places') slots.places = effect.ids
  return { ...base, effect, textKey: template.textKey, slots }
}

/**
 * Pistas-guia: cada uma aponta a origem de uma pista-chave (do caminho mais curto), sempre
 * verdadeira: lá existe mesmo uma pista que ajuda. Determinístico (mesmo sorteador).
 */
function resolveLeads(
  rng: Rng,
  cards: readonly ClueCard[],
  keyCardIds: readonly string[],
): ClueCard[] {
  return cards.map((card) => {
    if (card.effect.kind !== 'lead') return card
    const targets = cards.filter((c) => keyCardIds.includes(c.id) && c.id !== card.id)
    const target = rng.pick(targets).source
    return {
      ...card,
      effect: { kind: 'lead', target },
      textKey: leadTextKey(target),
      slots: {
        source: [card.source.id],
        [target.type === 'suspect' ? 'suspects' : 'places']: [target.id],
      },
    }
  })
}

/** Uma tentativa: elenco, solução e cartas (ainda sem passar pelo solucionador). */
function draft(rng: Rng, params: DifficultyParams, theme: ThemePack) {
  if (theme.suspects.length < params.suspectCount || theme.places.length < params.placeCount)
    throw new RangeError('o tema tem menos itens do que o nível pede')
  const pickedS = new Set(
    rng.shuffle(theme.suspects.map((s) => s.id)).slice(0, params.suspectCount),
  )
  const pickedP = new Set(rng.shuffle(theme.places.map((p) => p.id)).slice(0, params.placeCount))
  // ordem do tema: estável e sem relação com a solução
  const cast: Cast = {
    suspects: theme.suspects.map((s) => s.id).filter((id) => pickedS.has(id)),
    places: theme.places.map((p) => p.id).filter((id) => pickedP.has(id)),
  }
  const solution: Solution = {
    culpritId: rng.pick(cast.suspects),
    hideoutId: rng.pick(cast.places),
  }
  const sources: CardSource[] = [
    ...cast.suspects.map((id) => ({ type: 'suspect' as const, id })),
    ...cast.places.map((id) => ({ type: 'place' as const, id })),
  ]
  const cards = sources.map((source) => buildCard(rng, params, theme, source, cast, solution))
  return { cast, solution, cards }
}

export interface GenerationResult {
  readonly mystery: Mystery
  /** Tentativas usadas (1 = aceito de primeira). Métrica da simulação. */
  readonly attempts: number
}

/** Gera um mistério e informa quantas tentativas foram necessárias. */
export function generateMysteryWithStats(
  params: DifficultyParams,
  theme: ThemePack,
  seed: number,
): GenerationResult {
  const rng = createRng(normalizeSeed(seed))
  const maxCost = params.actionsTotal - params.minSlack
  for (let attempt = 1; attempt <= params.maxAttempts; attempt++) {
    const { cast, solution, cards } = draft(rng, params, theme)
    const result = solve(cards, cast, maxCost)
    if (!result.unique || result.minCost === null) continue
    // segurança: o par que sobra é a solução sorteada (toda carta é verdadeira)
    if (
      result.solution?.culpritId !== solution.culpritId ||
      result.solution.hideoutId !== solution.hideoutId
    )
      continue
    // sem pista-chave não há para onde apontar (não acontece com a folga dos níveis)
    if (result.keyCardIds.length === 0) continue
    const oracle: Oracle = {
      minCost: result.minCost,
      keyCardIds: result.keyCardIds,
      slack: params.actionsTotal - result.minCost,
    }
    const final = resolveLeads(rng, cards, result.keyCardIds)
    return { mystery: { cast, solution, cards: final, oracle }, attempts: attempt }
  }
  throw new MysteryGenerationError(params.id, params.maxAttempts)
}

/** Gera um mistério provado resolvível com a folga do nível. Mesma semente, mesmo mistério. */
export function generateMystery(params: DifficultyParams, theme: ThemePack, seed: number): Mystery {
  return generateMysteryWithStats(params, theme, seed).mystery
}

/** Problemas de justiça de um conjunto de cartas (vazio = tudo certo). Usado nos testes. */
export function fairnessProblems(
  cards: readonly Pick<ClueCard, 'id' | 'source' | 'effect'>[],
  solution: Solution,
): string[] {
  const problems: string[] = []
  for (const card of cards) {
    const e = card.effect
    if (e.kind === 'none') continue
    if (e.kind === 'lead') {
      if (e.target.type === card.source.type && e.target.id === card.source.id)
        problems.push(`${card.id}: pista-guia aponta para si mesma`)
      continue
    }
    const isSuspectList = e.kind === 'exclude-suspects' || e.kind === 'only-suspects'
    const answer = isSuspectList ? solution.culpritId : solution.hideoutId
    const sameDomain = (card.source.type === 'suspect') === isSuspectList
    const excludes = e.kind.startsWith('exclude')
    if (excludes && e.ids.includes(answer)) problems.push(`${card.id}: descarta a solução`)
    if (!excludes && !e.ids.includes(answer)) problems.push(`${card.id}: grupo sem a solução`)
    if (!excludes && e.ids.length < 2) problems.push(`${card.id}: grupo de tamanho 1`)
    if (sameDomain && excludes && e.ids.includes(card.source.id))
      problems.push(`${card.id}: descarta a própria origem`)
    if (sameDomain && !excludes && !e.ids.includes(card.source.id))
      problems.push(`${card.id}: descarta a própria origem`)
    if (e.ids.length === 0) problems.push(`${card.id}: grupo vazio`)
  }
  return problems
}
