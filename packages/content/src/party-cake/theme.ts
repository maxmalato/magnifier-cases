// Tema da v1: "O bolo da festa sumiu" (regras, seção 3). Elenco completo; o gerador sorteia
// um subconjunto por nível. Nomes, textos e arte são originais e fictícios. Validado pelo
// schema do motor ao carregar.
import { parseThemePack, type ClueEffectKind, type ThemePack } from '@magnifier-cases/engine'
import { enigmaSymbols } from './symbols.ts'

/**
 * Características das fichas (nova dinâmica, docs/new-dynamics.md, seção 3; aprovadas pelo dono
 * em 14/12/2026). O nome de cada uma está em ui.ts (`trait.ID`) e as pistas em texts.ts.
 */
const suspectTraits = [
  'hat', // chapéu ou boné
  'glasses', // óculos
  'animal', // é um bicho
  'wheels', // anda sobre rodas
  'dirt-hands', // terra nas mãos
  'apron', // avental ou jaleco
  'bag', // bolsa ou mochila
  'bow', // laço ou lenço
  'reach-high', // alcança lugares altos
] as const
const placeTraits = [
  'roof', // tem telhado
  'food-smell', // cheiro de comida
  'books', // livros e papéis
  'noisy', // muito barulho
  'grass', // tem grama
  'water', // tem água
  'benches', // bancos para sentar
] as const
type SuspectTrait = (typeof suspectTraits)[number]
type PlaceTrait = (typeof placeTraits)[number]

/** [id, gênero gramatical, ficha] */
const suspects: readonly (readonly [string, 'm' | 'f', readonly SuspectTrait[]])[] = [
  ['baker-ze', 'm', ['glasses', 'apron']],
  ['miss-lucia', 'f', ['hat', 'dirt-hands', 'bow']],
  ['dog-biscuit', 'm', ['animal', 'dirt-hands']],
  ['mail-tiao', 'm', ['hat', 'wheels', 'bag']],
  ['teacher-rita', 'f', ['glasses', 'apron', 'bag']],
  ['cat-cleo', 'f', ['animal', 'bow', 'reach-high']],
  ['gardener-nando', 'm', ['hat', 'glasses', 'dirt-hands', 'reach-high']],
  ['skater-bia', 'f', ['wheels', 'bag', 'bow']],
  ['vet-caio', 'm', ['glasses', 'wheels', 'apron']],
  ['parrot-pipa', 'm', ['animal', 'reach-high']],
]

const places: readonly (readonly [string, 'm' | 'f', readonly PlaceTrait[]])[] = [
  ['bakery', 'f', ['roof', 'food-smell']],
  ['school', 'f', ['roof', 'books', 'noisy']],
  ['market', 'm', ['roof', 'food-smell', 'water']],
  ['post-office', 'm', ['roof', 'books']],
  ['lucia-backyard', 'm', ['grass', 'water']],
  ['bandstand', 'm', ['grass', 'benches']],
  ['library', 'f', ['roof', 'books', 'benches']],
  ['fountain', 'm', ['water', 'benches']],
  ['ball-field', 'm', ['grass', 'noisy']],
  ['fair', 'f', ['food-smell', 'noisy']],
]

/**
 * O que o modelo diz sobre o mapa de visitas da v1.1 (regras de coerência aprovadas em
 * 17/12/2026): "passei a tarde lá" põe o lugar na rota de quem diz; "ninguém entrou" tira o
 * lugar de todas as rotas.
 */
const visits: Readonly<Record<string, 'source-was-there' | 'nobody-there'>> = {
  'spent-afternoon-at': 'source-was-there',
  'nobody-went-in': 'nobody-there',
}

/** Modelos de pista: [id, efeito, origem]. O texto de cada um está em texts.ts. */
const templates: readonly (readonly [string, ClueEffectKind, 'suspect' | 'place'])[] = [
  ['with-me-afternoon', 'exclude-suspects', 'suspect'],
  ['decorating-square', 'exclude-suspects', 'suspect'],
  ['party-photo', 'exclude-suspects', 'place'],
  ['ice-cream-line', 'exclude-suspects', 'place'],
  ['spent-afternoon-at', 'exclude-places', 'suspect'],
  ['nobody-went-in', 'exclude-places', 'suspect'],
  ['view-from-here', 'exclude-places', 'place'],
  ['map-not-there', 'exclude-places', 'place'],
  ['sure-who-took', 'only-suspects', 'suspect'],
  ['saw-from-far', 'only-suspects', 'suspect'],
  ['footprints-here', 'only-suspects', 'place'],
  ['note-who-took', 'only-suspects', 'place'],
  ['sure-where', 'only-places', 'suspect'],
  ['cake-went-by', 'only-places', 'suspect'],
  ['crumb-trail', 'only-places', 'place'],
  ['hiding-map', 'only-places', 'place'],
  ['love-carrot-cake', 'none', 'suspect'],
  ['lovely-day', 'none', 'suspect'],
  ['smells-cinnamon', 'none', 'place'],
  ['colorful-flags', 'none', 'place'],
]

export const partyCake: ThemePack = parseThemePack({
  id: 'party-cake',
  startPlaceId: 'square',
  suspects: suspects.map(([id, gender, traits]) => ({
    id,
    nameKey: `suspect.${id}`,
    gender,
    traits,
  })),
  places: places.map(([id, gender, traits]) => ({ id, nameKey: `place.${id}`, gender, traits })),
  traits: [
    ...suspectTraits.map((id) => ({ id, domain: 'suspect' as const, nameKey: `trait.${id}` })),
    ...placeTraits.map((id) => ({ id, domain: 'place' as const, nameKey: `trait.${id}` })),
  ],
  // símbolos do cadeado (v1.2): nomes em ui.ts (`symbol.ID`), desenhos em apps/web
  symbols: [...enigmaSymbols],
  templates: templates.map(([id, effectKind, sourceType]) => ({
    id,
    effectKind,
    sourceType,
    textKey: `clue.${id}`,
    weight: 1,
    ...(visits[id] ? { visits: visits[id] } : {}),
  })),
})
