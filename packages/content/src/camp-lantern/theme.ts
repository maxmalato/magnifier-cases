// Tema da v1.4: "A lanterna do acampamento sumiu" (docs/v1.4-proposal.md, aprovada pelo dono em
// 19/12/2026). Mesmas regras, níveis e relógio do bolo; muda o elenco, os lugares, as
// características e os textos. Nomes, textos e arte são originais e fictícios. Validado pelo
// schema do motor ao carregar.
import { parseThemePack, type ClueEffectKind, type ThemePack } from '@magnifier-cases/engine'
import { campSymbols } from './symbols.ts'

/**
 * Características das fichas (proposta, seção 2.1). Sete repetem o id e o desenho do bolo
 * (hat, glasses, animal, bag, reach-high, water, roof); o nome de cada uma está em ui.ts
 * (`trait.ID`) e as pistas em texts.ts.
 */
const suspectTraits = [
  'hat', // chapéu ou boné
  'glasses', // óculos
  'animal', // é um bicho
  'bag', // mochila
  'reach-high', // alcança lugares altos
  'boots', // botas
  'binoculars', // binóculo
  'whistle', // apito
  'muddy', // lama nos pés
] as const
const placeTraits = [
  'water', // perto da água
  'roof', // tem teto
  'smoke', // cheiro de fumaça
  'sand', // tem areia
  'leaves', // folhas secas
  'stones', // tem pedras
  'wood', // feito de madeira
] as const
type SuspectTrait = (typeof suspectTraits)[number]
type PlaceTrait = (typeof placeTraits)[number]

/** [id, gênero gramatical, ficha] (proposta, seção 2.2) */
const suspects: readonly (readonly [string, 'm' | 'f', readonly SuspectTrait[]])[] = [
  ['monitor-lena', 'f', ['hat', 'whistle', 'bag']],
  ['cook-juca', 'm', ['glasses', 'boots']],
  ['ranger-nina', 'f', ['hat', 'boots', 'binoculars']],
  ['rabbit-fuba', 'm', ['animal', 'reach-high']],
  ['scout-teo', 'm', ['bag', 'whistle', 'muddy']],
  ['birder-celeste', 'f', ['hat', 'glasses', 'binoculars']],
  ['rower-iara', 'f', ['boots', 'muddy', 'reach-high']],
  ['dog-farol', 'm', ['animal', 'bag', 'muddy']],
  ['owl-pipoca', 'f', ['animal', 'glasses', 'reach-high']],
  ['photographer-kaua', 'm', ['glasses', 'bag', 'whistle']],
]

/** [id, gênero gramatical, ficha] (proposta, seção 2.3) */
const places: readonly (readonly [string, 'm' | 'f', readonly PlaceTrait[]])[] = [
  ['lake-shore', 'f', ['water', 'sand']],
  ['campfire', 'f', ['smoke', 'stones']],
  ['big-tent', 'f', ['roof', 'sand']],
  ['stone-trail', 'f', ['stones', 'leaves']],
  ['treehouse', 'f', ['roof', 'wood', 'leaves']],
  ['camp-kitchen', 'f', ['roof', 'smoke', 'wood']],
  ['wood-bridge', 'f', ['wood', 'water']],
  ['waterfall', 'f', ['water', 'stones']],
  ['canoe-shed', 'f', ['roof', 'water', 'wood']],
  ['flag-hill', 'm', ['leaves', 'sand']],
]

/** Mapa de visitas (v1.1), como no bolo: quem diz "passei a tarde lá" passou pelo lugar. */
const visits: Readonly<Record<string, 'source-was-there' | 'nobody-there'>> = {
  'spent-afternoon-at': 'source-was-there',
  'nobody-went-by': 'nobody-there',
}

/** Modelos de pista: [id, efeito, origem]. Mesma mistura do bolo; textos em texts.ts. */
const templates: readonly (readonly [string, ClueEffectKind, 'suspect' | 'place'])[] = [
  ['hiked-with-me', 'exclude-suspects', 'suspect'],
  ['setting-up-tents', 'exclude-suspects', 'suspect'],
  ['group-photo', 'exclude-suspects', 'place'],
  ['bracelet-workshop', 'exclude-suspects', 'place'],
  ['spent-afternoon-at', 'exclude-places', 'suspect'],
  ['nobody-went-by', 'exclude-places', 'suspect'],
  ['view-from-here', 'exclude-places', 'place'],
  ['trail-map', 'exclude-places', 'place'],
  ['sure-who-took', 'only-suspects', 'suspect'],
  ['saw-from-far', 'only-suspects', 'suspect'],
  ['footprints-here', 'only-suspects', 'place'],
  ['note-who-took', 'only-suspects', 'place'],
  ['sure-where', 'only-places', 'suspect'],
  ['light-went-by', 'only-places', 'suspect'],
  ['tracks-here', 'only-places', 'place'],
  ['hiding-map', 'only-places', 'place'],
  ['love-marshmallow', 'none', 'suspect'],
  ['starry-night', 'none', 'suspect'],
  ['smells-pine', 'none', 'place'],
  ['crickets-sing', 'none', 'place'],
]

export const campLantern: ThemePack = parseThemePack({
  id: 'camp-lantern',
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
  symbols: [...campSymbols],
  templates: templates.map(([id, effectKind, sourceType]) => ({
    id,
    effectKind,
    sourceType,
    textKey: `clue.${id}`,
    weight: 1,
    ...(visits[id] ? { visits: visits[id] } : {}),
  })),
})
