// Nomes do elenco do acampamento (v1.4) em PT-BR e inglês. Mesmo formato do bolo
// (party-cake/names.ts): `name` nas pistas, `title` na interface, `article` se leva artigo.
// O início do mapa (`place.square`) aqui é a Clareira.
import type { Locale } from '../i18n.ts'
import type { Noun } from '../party-cake/names.ts'

type Names = Readonly<Record<string, Noun>>

const n = (name: string, title = name, article = true): Noun => ({ name, title, article })

const ptBR: Names = {
  'suspect.monitor-lena': n('Lena', 'Lena, a monitora'),
  'suspect.cook-juca': n('Juca', 'Juca, o cozinheiro'),
  'suspect.ranger-nina': n('Nina', 'Nina, a guarda-parque'),
  'suspect.rabbit-fuba': n('Fubá', 'Fubá, o coelho'),
  'suspect.scout-teo': n('Téo', 'Téo, o escoteiro'),
  'suspect.birder-celeste': n('Dona Celeste', 'Dona Celeste, a observadora de pássaros'),
  'suspect.rower-iara': n('Iara', 'Iara, a remadora'),
  'suspect.dog-farol': n('Farol', 'Farol, o cão de trilha'),
  'suspect.owl-pipoca': n('Pipoca', 'Pipoca, a coruja'),
  'suspect.photographer-kaua': n('Kauã', 'Kauã, o fotógrafo mirim'),
  'place.lake-shore': n('Beira do Lago'),
  'place.campfire': n('Fogueira'),
  'place.big-tent': n('Barraca Grande'),
  'place.stone-trail': n('Trilha das Pedras'),
  'place.treehouse': n('Casa da Árvore'),
  'place.camp-kitchen': n('Cozinha do Campo'),
  'place.wood-bridge': n('Ponte de Madeira'),
  'place.waterfall': n('Cachoeira'),
  'place.canoe-shed': n('Garagem das Canoas'),
  'place.flag-hill': n('Morro da Bandeira'),
  'place.square': n('Clareira'),
}

const en: Names = {
  'suspect.monitor-lena': n('Lena', 'Lena, the counselor', false),
  'suspect.cook-juca': n('Juca', 'Juca, the cook', false),
  'suspect.ranger-nina': n('Nina', 'Nina, the ranger', false),
  'suspect.rabbit-fuba': n('Fubá', 'Fubá, the rabbit', false),
  'suspect.scout-teo': n('Téo', 'Téo, the scout', false),
  'suspect.birder-celeste': n('Miss Celeste', 'Miss Celeste, the birdwatcher', false),
  'suspect.rower-iara': n('Iara', 'Iara, the rower', false),
  'suspect.dog-farol': n('Farol', 'Farol, the trail dog', false),
  'suspect.owl-pipoca': n('Pipoca', 'Pipoca, the owl', false),
  'suspect.photographer-kaua': n('Kauã', 'Kauã, the young photographer', false),
  'place.lake-shore': n('Lake Shore'),
  'place.campfire': n('Campfire'),
  'place.big-tent': n('Big Tent'),
  'place.stone-trail': n('Stone Trail'),
  'place.treehouse': n('Treehouse'),
  'place.camp-kitchen': n('Camp Kitchen'),
  'place.wood-bridge': n('Wooden Bridge'),
  'place.waterfall': n('Waterfall'),
  'place.canoe-shed': n('Canoe Shed'),
  'place.flag-hill': n('Flag Hill'),
  'place.square': n('Clearing'),
}

export const campNames: Readonly<Record<Locale, Names>> = { 'pt-BR': ptBR, en }
