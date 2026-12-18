// Gerador de mistérios (regras, seção 4; spec, seção 6). Determinístico a partir da semente.
// Cada tentativa sorteia elenco, solução e cartas; o solucionador aceita ou rejeita. Toda
// carta é verdadeira por construção e segue as regras de justiça (seção 4.4).
// Nova dinâmica (Etapa 7, docs/new-dynamics.md): a maior parte das pistas são indícios por
// característica (o efeito é o grupo do elenco que tem a característica); pistas-guia apontam
// uma pista-chave depois que o solucionador acha o caminho mais curto; álibis por nome ficam
// em menor quantidade.
// v1.1 (docs/v1.1-proposal.md): cada suspeito tem uma carta por pergunta ("Viu alguém?" fala de
// suspeitos; "Onde você esteve hoje?" fala de lugares). Um mapa de visitas escondido, coerente
// com as outras pistas, alimenta os pares de pistas que se combinam (ligação + fato).
import { createRng, normalizeSeed, type Rng } from './rng.ts'
import { derivedEffects } from './rules.ts'
import type { ClueTemplate, DifficultyParams, ThemePack } from './schema.ts'
import { buildEnigma, pickEnigmaKind } from './enigma.ts'
import { eliminationMask, solve } from './solver.ts'
import {
  questions,
  type Cast,
  type CardId,
  type CardSource,
  type ClueCard,
  type ClueEffect,
  type FactEffect,
  type LinkEffect,
  type Oracle,
  type PlaceId,
  type Solution,
  type StoryOracle,
  type SuspectId,
  type TraitClue,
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
  return source.type === 'suspect'
    ? `suspect:${source.id}:${source.question}`
    : `place:${source.id}`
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

/** Chave do texto de uma pista-guia (depende do alvo: um lugar ou a pergunta a um suspeito). */
export function leadTextKey(target: CardSource): string {
  return target.type === 'suspect' ? `clue.lead-suspect.${target.question}` : 'clue.lead-place'
}

/**
 * Chave do texto de uma pista que se combina (v1.1). Ligação: dita por um suspeito ("witness")
 * ou achada num lugar ("note"). Fato de visitas: no próprio lugar ("guestbook") ou em outro
 * ("poster"). Fato de rota: dito pela própria pessoa ("own") ou achado num lugar ("note").
 */
export function pairTextKey(effect: LinkEffect | FactEffect, source: CardSource): string {
  switch (effect.kind) {
    case 'culprit-visited':
    case 'hideout-on-route':
      return `clue.link.${effect.kind}.${source.type === 'suspect' ? 'witness' : 'note'}`
    case 'visitors':
      return `clue.fact.visitors.${source.type === 'place' && source.id === effect.placeId ? 'guestbook' : 'poster'}`
    case 'route':
      return `clue.fact.route.${source.type === 'suspect' ? 'own' : 'note'}`
  }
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
  // a resposta de um suspeito fala do domínio da pergunta; a carta de um lugar, de qualquer um
  const fixed: Domain | null =
    source.type === 'suspect' ? (source.question === 'who' ? 'suspects' : 'places') : null
  const first: Domain = fixed ?? (rng.next() < params.placeTargetRate ? 'places' : 'suspects')
  const second: Domain | null = fixed ? null : first === 'places' ? 'suspects' : 'places'
  const trait = (polarity: TraitClue['polarity'], domain: Domain | null) =>
    domain ? traitEffect(rng, polarity, domain, theme, source, cast, solution) : null
  if (rng.next() < params.traitRate) {
    const polarity = rng.next() < params.traitLacksRate ? 'lacks' : 'has'
    const other = polarity === 'has' ? 'lacks' : 'has'
    const found =
      trait(polarity, first) ??
      trait(polarity, second) ??
      trait(other, first) ??
      trait(other, second)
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
    (second ? buildEffect(rng, params, kind, second, source, cast, solution) : null) ??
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

// ---------- Mapa de visitas e pistas que se combinam (v1.1) ----------

/** SECRETO: por onde cada suspeito do elenco passou hoje. Nunca sai do gerador. */
type Visits = ReadonlyMap<SuspectId, readonly PlaceId[]>

const routeOf = (visits: Visits, suspectId: SuspectId): readonly PlaceId[] =>
  visits.get(suspectId) ?? []

const visitorsOf = (visits: Visits, cast: Cast, placeId: PlaceId): SuspectId[] =>
  cast.suspects.filter((id) => routeOf(visits, id).includes(placeId))

/**
 * Mapa de visitas coerente com as cartas (regras de coerência aprovadas em 17/12/2026): quem
 * levou o bolo passou pelo esconderijo; "passei a tarde na Padaria" põe a Padaria na rota de
 * quem diz; "ninguém entrou na Padaria" tira a Padaria de todas as rotas. Null se duas cartas
 * se contradizem (o gerador tenta de novo).
 */
function buildVisits(
  rng: Rng,
  params: DifficultyParams,
  theme: ThemePack,
  cast: Cast,
  solution: Solution,
  cards: readonly ClueCard[],
): Visits | null {
  const nobody = new Set<PlaceId>()
  const required = new Map<SuspectId, Set<PlaceId>>(cast.suspects.map((id) => [id, new Set()]))
  required.get(solution.culpritId)?.add(solution.hideoutId)
  for (const card of cards) {
    const visits = theme.templates.find((t) => t.textKey === card.textKey)?.visits
    const e = card.effect
    if (!visits || (e.kind !== 'exclude-places' && e.kind !== 'only-places')) continue
    if (visits === 'nobody-there') e.ids.forEach((id) => nobody.add(id))
    else if (card.source.type === 'suspect')
      e.ids.forEach((id) => required.get(card.source.id)?.add(id))
  }
  const allowed = cast.places.filter((id) => !nobody.has(id))
  const visits = new Map<SuspectId, readonly PlaceId[]>()
  for (const suspectId of cast.suspects) {
    const must = [...(required.get(suspectId) ?? [])]
    if (must.some((id) => nobody.has(id))) return null
    const size = rng.range(params.routeSize.min, params.routeSize.max)
    const extra = rng
      .shuffle(allowed.filter((id) => !must.includes(id)))
      .slice(0, Math.max(0, size - must.length))
    visits.set(
      suspectId,
      cast.places.filter((id) => must.includes(id) || extra.includes(id)),
    )
  }
  return visits
}

/** Escolhe um tipo de origem com opções (ao acaso) e depois uma origem desse tipo. */
function pickFromKinds(rng: Rng, kinds: readonly (readonly number[])[]): number | null {
  const available = kinds.filter((k) => k.length > 0)
  return available.length > 0 ? rng.pick(rng.pick(available)) : null
}

/** Carta de uma pista que se combina, no lugar do que a origem diria antes. */
function pairCard(card: ClueCard, effect: LinkEffect | FactEffect): ClueCard {
  const slots: Record<string, readonly string[]> = { source: [card.source.id] }
  switch (effect.kind) {
    case 'culprit-visited':
      slots.places = [effect.placeId]
      break
    case 'hideout-on-route':
      slots.suspects = [effect.suspectId]
      break
    case 'visitors':
      slots.places = [effect.placeId]
      slots.suspects = effect.ids
      break
    case 'route':
      if (card.source.type === 'place') slots.suspects = [effect.suspectId]
      slots.places = effect.ids
      break
  }
  return {
    id: card.id,
    source: card.source,
    opened: false,
    effect,
    textKey: pairTextKey(effect, card.source),
    slots,
  }
}

/**
 * Troca algumas cartas por pares de pistas que se combinam (regras de justiça da proposta):
 * a ligação e o fato são verdadeiros pelo mapa; juntos formam um grupo de 2 ou mais, nunca o
 * elenco todo; nenhum dos dois descarta a própria origem; cada carta entra em um par só.
 */
function addPairs(
  rng: Rng,
  params: DifficultyParams,
  cast: Cast,
  solution: Solution,
  cards: readonly ClueCard[],
  visits: Visits,
): ClueCard[] {
  const out = [...cards]
  const used = new Set<number>()
  const usedPlaces = new Set<PlaceId>()
  const usedSuspects = new Set<SuspectId>()
  const indexes = (test: (s: CardSource) => boolean, not: number | null = null) =>
    out.flatMap((c, i) => (!used.has(i) && i !== not && test(c.source) ? [i] : []))
  const asked = (s: CardSource, question: string) => s.type === 'suspect' && s.question === question

  // par de suspeitos: "quem levou o bolo passou por P" + "quem passou por P hoje"
  const suspectPair = (): [number, LinkEffect, number, FactEffect] | null => {
    const options = cast.places.filter((id) => {
      const group = visitorsOf(visits, cast, id).length
      return (
        !usedPlaces.has(id) &&
        routeOf(visits, solution.culpritId).includes(id) &&
        group >= 2 &&
        group < cast.suspects.length
      )
    })
    if (options.length === 0) return null
    const placeId = rng.pick(options)
    const group = visitorsOf(visits, cast, placeId)
    // a testemunha passou por P e não é quem levou o bolo; o bilhete fica em outro lugar
    const link = pickFromKinds(rng, [
      indexes((s) => asked(s, 'who') && group.includes(s.id) && s.id !== solution.culpritId),
      indexes((s) => s.type === 'place' && s.id !== placeId),
    ])
    if (link === null) return null
    const fact = pickFromKinds(rng, [
      indexes((s) => s.type === 'place' && s.id === placeId, link),
      indexes((s) => s.type === 'place' && s.id !== placeId, link),
    ])
    if (fact === null) return null
    usedPlaces.add(placeId)
    return [
      link,
      { kind: 'culprit-visited', placeId },
      fact,
      { kind: 'visitors', placeId, ids: group },
    ]
  }

  // par de lugares: "o bolo está por onde X passou" + "por onde X passou hoje"
  const placePair = (): [number, LinkEffect, number, FactEffect] | null => {
    const options = cast.suspects.filter((id) => {
      const route = routeOf(visits, id)
      return (
        !usedSuspects.has(id) &&
        route.includes(solution.hideoutId) &&
        route.length >= 2 &&
        route.length < cast.places.length
      )
    })
    if (options.length === 0) return null
    const suspectId = rng.pick(options)
    const route = routeOf(visits, suspectId)
    // um lugar que guarda a ligação ou a rota está na rota (não se descarta)
    const link = pickFromKinds(rng, [
      indexes((s) => asked(s, 'where') && s.id !== suspectId),
      indexes((s) => s.type === 'place' && route.includes(s.id)),
    ])
    if (link === null) return null
    const fact = pickFromKinds(rng, [
      indexes((s) => asked(s, 'where') && s.id === suspectId, link),
      indexes((s) => s.type === 'place' && route.includes(s.id), link),
    ])
    if (fact === null) return null
    usedSuspects.add(suspectId)
    return [
      link,
      { kind: 'hideout-on-route', suspectId },
      fact,
      { kind: 'route', suspectId, ids: route },
    ]
  }

  const count = rng.range(params.pairCount.min, params.pairCount.max)
  for (let k = 0; k < count; k++) {
    for (const side of rng.shuffle(['suspects', 'places'] as const)) {
      const made = side === 'suspects' ? suspectPair() : placePair()
      if (!made) continue
      const [link, linkEffect, fact, factEffect] = made
      out[link] = pairCard(out[link] as ClueCard, linkEffect)
      out[fact] = pairCard(out[fact] as ClueCard, factEffect)
      used.add(link)
      used.add(fact)
      break
    }
  }
  return out
}

/**
 * Pistas-guia: cada uma aponta a origem de uma pista-chave (do caminho mais curto), sempre
 * verdadeira: lá existe mesmo uma pista que ajuda. Nunca aponta a própria origem (nem a outra
 * pergunta do mesmo suspeito) e só aponta um lugar por onde alguém passou ("Vi alguém mexendo
 * em algo na Padaria"). Sem alvo possível, vira ruído. Determinístico (mesmo sorteador).
 */
function resolveLeads(
  rng: Rng,
  theme: ThemePack,
  cast: Cast,
  cards: readonly ClueCard[],
  keyCardIds: readonly string[],
  visits: Visits,
): ClueCard[] {
  return cards.map((card) => {
    if (card.effect.kind !== 'lead') return card
    const targets = cards.filter(
      (c) =>
        keyCardIds.includes(c.id) &&
        c.source.id !== card.source.id &&
        (c.source.type === 'suspect' || visitorsOf(visits, cast, c.source.id).length > 0),
    )
    if (targets.length === 0) {
      const noise = withTemplate(
        rng,
        theme,
        { id: card.id, source: card.source, opened: false },
        { kind: 'none' },
      )
      // o enigma do lugar continua (só o conteúdo virou ruído)
      return card.enigma ? { ...noise, enigma: card.enigma } : noise
    }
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

/**
 * Enigmas (v1.2): sorteia quantos e em que lugares (só lugares) e monta cada um. Decisão de
 * 18/12/2026 (enigma visível no mapa): a pista atrás do enigma é sempre útil (descarta algo
 * sozinha: nunca ruído, pista-guia ou metade de um par) e, quando dá, uma das pistas que
 * bastam (`keyCardIds` da prova sem enigmas). O conteúdo da pista não muda. Null se o
 * mistério não tem lugares úteis suficientes (o gerador tenta de novo).
 */
function addEnigmas(
  rng: Rng,
  params: DifficultyParams,
  theme: ThemePack,
  cast: Cast,
  cards: readonly ClueCard[],
  keyCardIds: readonly string[],
): ClueCard[] | null {
  const count = rng.range(params.enigmaCount.min, params.enigmaCount.max)
  const useful = cards.filter((c) => c.source.type === 'place' && eliminationMask(c, cast) !== 0)
  if (useful.length < count) return null
  const key = useful.filter((c) => keyCardIds.includes(c.id)).map((c) => c.id)
  const others = useful.filter((c) => !keyCardIds.includes(c.id)).map((c) => c.id)
  const chosen = [...rng.shuffle(key), ...rng.shuffle(others)].slice(0, count)
  return cards.map((card) =>
    chosen.includes(card.id)
      ? {
          ...card,
          enigma: buildEnigma(rng, pickEnigmaKind(rng, params.enigmaKinds), params, theme.symbols),
        }
      : card,
  )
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
  // uma carta por pergunta a cada suspeito e uma por lugar
  const sources: CardSource[] = [
    ...cast.suspects.flatMap((id) =>
      questions.map((question) => ({ type: 'suspect' as const, id, question })),
    ),
    ...cast.places.map((id) => ({ type: 'place' as const, id })),
  ]
  const plain = sources.map((source) => buildCard(rng, params, theme, source, cast, solution))
  const visits = buildVisits(rng, params, theme, cast, solution, plain)
  if (!visits) return null
  const cards = addPairs(rng, params, cast, solution, plain, visits)
  // os pares, sozinhos ou cruzados com outros, nunca descartam a solução nem a própria origem
  if (pairProblems(cards, solution).length > 0) return null
  return { cast, solution, cards, visits }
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
    const drafted = draft(rng, params, theme)
    if (!drafted) continue
    const { cast, solution, visits } = drafted
    const plain = solve(drafted.cards, cast, maxCost)
    if (!plain.unique || plain.minCost === null) continue
    // enigmas depois da primeira prova (para preferir as pistas que bastam) e prova de novo com o
    // custo de pular (pior caso). Sem enigmas no nível, o sorteador não é chamado: as sementes
    // antigas geram o mesmo mistério.
    const withEnigmas = params.enigmaCount.max > 0
    const cards = withEnigmas
      ? addEnigmas(rng, params, theme, cast, drafted.cards, plain.keyCardIds)
      : drafted.cards
    if (!cards) continue
    const result = withEnigmas ? solve(cards, cast, maxCost, params.enigmaSkipCost) : plain
    if (!result.unique || result.minCost === null) continue
    // segurança: o par que sobra é a solução sorteada (toda carta é verdadeira)
    if (
      result.solution?.culpritId !== solution.culpritId ||
      result.solution.hideoutId !== solution.hideoutId
    )
      continue
    // sem pista-chave não há para onde apontar (não acontece com a folga dos níveis)
    if (result.keyCardIds.length === 0) continue
    const final = resolveLeads(rng, theme, cast, cards, result.keyCardIds, visits)
    const oracle: Oracle = {
      minCost: result.minCost,
      keyCardIds: result.keyCardIds,
      slack: params.actionsTotal - result.minCost,
      story: storyOracle(theme, solution, final, result.keyCardIds, visits),
    }
    return { mystery: { cast, solution, cards: final, oracle }, attempts: attempt }
  }
  throw new MysteryGenerationError(params.id, params.maxAttempts)
}

/**
 * Fatos da história (v1.3), sem gastar o sorteio (as sementes antigas geram o mesmo mistério):
 * a rota do culpado e uma característica do esconderijo. Prefere a característica de uma pista
 * que bastava ("Achei grama…"), para a história bater com as pistas; senão, a primeira da ficha.
 */
function storyOracle(
  theme: ThemePack,
  solution: Solution,
  cards: readonly ClueCard[],
  keyCardIds: readonly CardId[],
  visits: Visits,
): StoryOracle {
  const hideoutTraits = theme.places.find((p) => p.id === solution.hideoutId)?.traits ?? []
  const fromKey = cards.find(
    (c) =>
      keyCardIds.includes(c.id) &&
      c.trait?.polarity === 'has' &&
      c.effect.kind === 'only-places' &&
      hideoutTraits.includes(c.trait.id),
  )?.trait?.id
  return {
    culpritRoute: routeOf(visits, solution.culpritId),
    hideoutTrait: fromKey ?? hideoutTraits[0] ?? null,
  }
}

/** Gera um mistério provado resolvível com a folga do nível. Mesma semente, mesmo mistério. */
export function generateMystery(params: DifficultyParams, theme: ThemePack, seed: number): Mystery {
  return generateMysteryWithStats(params, theme, seed).mystery
}

type FairCard = Pick<ClueCard, 'id' | 'source' | 'effect'>

/**
 * Problemas de um efeito que descarta (exclude-* ou only-*) vindo destas origens: descartar a
 * solução, grupo sem a solução ou de tamanho 1, descartar a própria origem.
 */
function effectProblems(
  label: string,
  effect: ClueEffect,
  sources: readonly CardSource[],
  solution: Solution,
): string[] {
  const e = effect
  if (
    e.kind !== 'exclude-suspects' &&
    e.kind !== 'exclude-places' &&
    e.kind !== 'only-suspects' &&
    e.kind !== 'only-places'
  )
    return []
  const problems: string[] = []
  const isSuspectList = e.kind === 'exclude-suspects' || e.kind === 'only-suspects'
  const answer = isSuspectList ? solution.culpritId : solution.hideoutId
  const excludes = e.kind.startsWith('exclude')
  if (excludes && e.ids.includes(answer)) problems.push(`${label}: descarta a solução`)
  if (!excludes && !e.ids.includes(answer)) problems.push(`${label}: grupo sem a solução`)
  if (!excludes && e.ids.length < 2) problems.push(`${label}: grupo de tamanho 1`)
  for (const source of sources) {
    if ((source.type === 'suspect') !== isSuspectList) continue
    if (excludes === e.ids.includes(source.id)) problems.push(`${label}: descarta a própria origem`)
  }
  if (e.ids.length === 0) problems.push(`${label}: grupo vazio`)
  return problems
}

/** Problemas do que as ligações e os fatos dizem juntos (pares feitos e cruzados). */
function pairProblems(cards: readonly FairCard[], solution: Solution): string[] {
  const sourceOf = new Map(cards.map((c) => [c.id, c.source]))
  return derivedEffects(cards).flatMap((d) =>
    effectProblems(
      `${d.cardIds[0]} + ${d.cardIds[1]}`,
      d.effect,
      d.cardIds.flatMap((id) => sourceOf.get(id) ?? []),
      solution,
    ),
  )
}

/** Problemas de justiça de um conjunto de cartas (vazio = tudo certo). Usado nos testes. */
export function fairnessProblems(cards: readonly FairCard[], solution: Solution): string[] {
  const problems: string[] = []
  for (const card of cards) {
    const e = card.effect
    if (e.kind === 'lead') {
      if (e.target.id === card.source.id)
        problems.push(`${card.id}: pista-guia aponta para a própria origem`)
      continue
    }
    problems.push(...effectProblems(card.id, e, [card.source], solution))
  }
  return [...problems, ...pairProblems(cards, solution)]
}
