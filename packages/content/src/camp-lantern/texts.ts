// Textos das pistas do acampamento (v1.4) em PT-BR e inglês. Mesmas regras do bolo
// (party-cake/texts.ts): cada texto diz EXATAMENTE o efeito da carta, nada além, e a
// concordância fica nos formatadores. Marcadores: {suspects}, {places} e {source}, com forma e
// ligação opcionais ({places|in|or} → "na Fogueira ou na Cachoeira").
import type { Locale } from '../i18n.ts'
import type { ClueText } from '../party-cake/texts.ts'

type Texts = Readonly<Record<string, ClueText>>

const ptBR: Texts = {
  'clue.hiked-with-me': {
    one: '{suspects} fez a trilha comigo a tarde toda. Então não levou a lanterna.',
    other: '{suspects} fizeram a trilha comigo a tarde toda. Então não levaram a lanterna.',
  },
  'clue.setting-up-tents': {
    one: 'Eu vi {suspects} montando barracas o tempo todo. Então não levou a lanterna.',
    other: 'Eu vi {suspects} montando barracas o tempo todo. Então não levaram a lanterna.',
  },
  'clue.group-photo': {
    one: 'Achei uma foto do grupo aqui: {suspects} aparece nela a tarde toda. Então não levou a lanterna.',
    other:
      'Achei uma foto do grupo aqui: {suspects} aparecem nela a tarde toda. Então não levaram a lanterna.',
  },
  'clue.bracelet-workshop': {
    one: 'Um bilhete aqui diz: {suspects} fez pulseiras a tarde toda. Então não levou a lanterna.',
    other:
      'Um bilhete aqui diz: {suspects} fizeram pulseiras a tarde toda. Então não levaram a lanterna.',
  },
  'clue.spent-afternoon-at': {
    one: 'Passei a tarde toda {places|in}. A lanterna não está lá.',
    other: 'Passei a tarde {places|in|and}. A lanterna não está em nenhum desses lugares.',
  },
  'clue.nobody-went-by': {
    one: 'Hoje ninguém passou {places|by}. Então a lanterna não está lá.',
    other:
      'Hoje ninguém passou {places|by|nor}. Então a lanterna não está em nenhum desses lugares.',
  },
  'clue.view-from-here': {
    one: 'Daqui dá para ver {places}. A lanterna não está lá.',
    other: 'Daqui dá para ver {places}. A lanterna não está em nenhum desses lugares.',
  },
  'clue.trail-map': {
    other: 'Um mapa da trilha aqui mostra que a lanterna não está {places|in|nor}.',
  },
  'clue.sure-who-took': {
    other: 'Tenho certeza de uma coisa: quem levou a lanterna foi {suspects|def|or}.',
  },
  'clue.saw-from-far': {
    other: 'Vi de longe quem saiu correndo com a lanterna: foi {suspects|def|or}.',
  },
  'clue.footprints-here': {
    other: 'Tem pegadas aqui: quem levou a lanterna foi {suspects|def|or}.',
  },
  'clue.note-who-took': {
    other: 'Um recado aqui diz: quem levou a lanterna foi {suspects|def|or}.',
  },
  'clue.sure-where': {
    other: 'Tenho certeza: a lanterna está {places|in|or}.',
  },
  'clue.light-went-by': {
    other: 'Vi a luz da lanterna passar de longe. Ela está {places|in|or}.',
  },
  'clue.tracks-here': {
    other: 'Daqui sai um rastro na terra: a lanterna está {places|in|or}.',
  },
  'clue.hiding-map': {
    other: 'Um mapa aqui marca os esconderijos possíveis: a lanterna está {places|in|or}.',
  },
  'clue.love-marshmallow': { other: 'Adoro marshmallow assado no espeto!' },
  'clue.starry-night': { other: 'Hoje a noite vai ter muitas estrelas.' },
  'clue.smells-pine': { other: '{source} cheira a pinheiro.' },
  'clue.crickets-sing': { other: 'Tem grilos cantando por todo lado {source|in}.' },
  // ---- indícios por característica (docs/new-dynamics.md) ----
  // has: quem levou a lanterna (ou o esconderijo) TEM a característica; lacks: NÃO tem.
  'clue.trait.hat.has': {
    other: 'Vi alguém de chapéu correndo com a lanterna. Quem levou a lanterna usa chapéu ou boné.',
  },
  'clue.trait.hat.lacks': {
    other: 'O sol batia na cabeça de quem levou a lanterna. Quem levou não usa chapéu nem boné.',
  },
  'clue.trait.glasses.has': {
    other: 'Achei uma marca de óculos na tampa da caixa. Quem levou a lanterna usa óculos.',
  },
  'clue.trait.glasses.lacks': {
    other: 'Vi o rosto de quem levou a lanterna, sem nada nos olhos. Quem levou não usa óculos.',
  },
  'clue.trait.animal.has': {
    other: 'Achei pegadas de bicho em volta da caixa. Quem levou a lanterna é um bicho.',
  },
  'clue.trait.animal.lacks': {
    other: 'Quem levou a lanterna abriu o zíper da barraca com a mão. Não foi um bicho.',
  },
  'clue.trait.bag.has': {
    other: 'Achei uma alça de mochila perto da caixa. Quem levou a lanterna tem mochila.',
  },
  'clue.trait.bag.lacks': {
    other: 'Quem levou a lanterna carregou com as duas mãos. Não tinha mochila.',
  },
  'clue.trait.reach-high.has': {
    other: 'A lanterna estava num galho alto, que ficou dobrado. Quem levou alcança lugares altos.',
  },
  'clue.trait.reach-high.lacks': {
    other: 'Quem levou a lanterna precisou subir num toco. Não alcança lugares altos.',
  },
  'clue.trait.boots.has': {
    other: 'Achei marcas de botas perto da caixa. Quem levou a lanterna usa botas.',
  },
  'clue.trait.boots.lacks': {
    other: 'Perto da caixa, não tinha nenhuma marca de bota. Quem levou não usa botas.',
  },
  'clue.trait.binoculars.has': {
    other: 'Achei a tampa de um binóculo perto da caixa. Quem levou a lanterna tem binóculo.',
  },
  'clue.trait.binoculars.lacks': {
    other: 'Quem levou a lanterna chegou bem perto para ver a caixa. Não tem binóculo.',
  },
  'clue.trait.whistle.has': {
    other: 'Achei um cordão de apito perto da caixa. Quem levou a lanterna tem apito.',
  },
  'clue.trait.whistle.lacks': {
    other: 'Quem levou a lanterna chamou os outros batendo palmas. Não tem apito.',
  },
  'clue.trait.muddy.has': {
    other: 'Achei pegadas de lama perto da caixa. Quem levou a lanterna tinha lama nos pés.',
  },
  'clue.trait.muddy.lacks': {
    other: 'O chão perto da caixa estava limpinho. Quem levou não tinha lama nos pés.',
  },
  'clue.trait.water.has': {
    other: 'A caixa da lanterna está molhada. Ela está num lugar perto da água.',
  },
  'clue.trait.water.lacks': {
    other: 'A caixa da lanterna está bem sequinha. Ela não está perto da água.',
  },
  'clue.trait.roof.has': {
    other: 'A lanterna não pegou sol nem sereno. Ela está num lugar com teto.',
  },
  'clue.trait.roof.lacks': {
    other: 'Dá para ver o céu de onde a lanterna está. Ela está num lugar sem teto.',
  },
  'clue.trait.smoke.has': {
    other: 'A caixa da lanterna ficou com cheiro de fumaça. Ela está num lugar com fumaça.',
  },
  'clue.trait.smoke.lacks': {
    other: 'A caixa da lanterna não tem cheiro de fumaça. Ela não está num lugar com fumaça.',
  },
  'clue.trait.sand.has': {
    other: 'Achei areia na caixa da lanterna. Ela está num lugar com areia.',
  },
  'clue.trait.sand.lacks': {
    other: 'A caixa da lanterna não tem nenhum grão de areia. Ela não está num lugar com areia.',
  },
  'clue.trait.leaves.has': {
    other: 'Achei folhas secas na caixa da lanterna. Ela está num lugar com folhas secas.',
  },
  'clue.trait.leaves.lacks': {
    other: 'Nenhuma folha seca encostou na caixa. A lanterna não está num lugar com folhas secas.',
  },
  'clue.trait.stones.has': {
    other: 'A caixa da lanterna tem pó de pedra. Ela está num lugar com pedras.',
  },
  'clue.trait.stones.lacks': {
    other: 'Não tem nenhuma pedrinha perto da caixa. A lanterna não está num lugar com pedras.',
  },
  'clue.trait.wood.has': {
    other: 'Achei uma lasca de madeira na caixa. A lanterna está num lugar feito de madeira.',
  },
  'clue.trait.wood.lacks': {
    other: 'A caixa está sem nenhuma lasca de madeira. A lanterna não está num lugar de madeira.',
  },
  // Investigador (pistas claras): só o achado, claro, sem a frase que diz a característica
  'clue.trait.hat.has.clear': { other: 'Vi alguém de chapéu correndo com a lanterna.' },
  'clue.trait.hat.lacks.clear': {
    other: 'O sol batia na cabeça descoberta de quem levou a lanterna.',
  },
  'clue.trait.glasses.has.clear': { other: 'Achei uma marca de óculos na tampa da caixa.' },
  'clue.trait.glasses.lacks.clear': { other: 'Vi o rosto de quem levou a lanterna, sem óculos.' },
  'clue.trait.animal.has.clear': { other: 'Achei pegadas de bicho em volta da caixa.' },
  'clue.trait.animal.lacks.clear': {
    other: 'Quem levou a lanterna abriu o zíper da barraca com a mão.',
  },
  'clue.trait.bag.has.clear': { other: 'Achei uma alça de mochila perto da caixa.' },
  'clue.trait.bag.lacks.clear': {
    other: 'Quem levou a lanterna carregou com as duas mãos, sem mochila.',
  },
  'clue.trait.reach-high.has.clear': {
    other: 'A lanterna estava num galho alto, que ficou dobrado.',
  },
  'clue.trait.reach-high.lacks.clear': { other: 'Quem levou a lanterna precisou subir num toco.' },
  'clue.trait.boots.has.clear': { other: 'Achei marcas de botas perto da caixa.' },
  'clue.trait.boots.lacks.clear': { other: 'Perto da caixa, não tinha nenhuma marca de bota.' },
  'clue.trait.binoculars.has.clear': { other: 'Achei a tampa de um binóculo perto da caixa.' },
  'clue.trait.binoculars.lacks.clear': {
    other: 'Quem levou chegou bem perto para ver a caixa, sem binóculo.',
  },
  'clue.trait.whistle.has.clear': { other: 'Achei um cordão de apito perto da caixa.' },
  'clue.trait.whistle.lacks.clear': {
    other: 'Quem levou a lanterna chamou os outros batendo palmas, sem apito.',
  },
  'clue.trait.muddy.has.clear': { other: 'Achei pegadas de lama perto da caixa.' },
  'clue.trait.muddy.lacks.clear': { other: 'O chão perto da caixa estava limpinho, sem lama.' },
  'clue.trait.water.has.clear': { other: 'A caixa da lanterna está molhada.' },
  'clue.trait.water.lacks.clear': { other: 'A caixa da lanterna está bem sequinha.' },
  'clue.trait.roof.has.clear': { other: 'A lanterna não pegou sol nem sereno.' },
  'clue.trait.roof.lacks.clear': { other: 'Dá para ver o céu de onde a lanterna está.' },
  'clue.trait.smoke.has.clear': { other: 'A caixa da lanterna ficou com cheiro de fumaça.' },
  'clue.trait.smoke.lacks.clear': { other: 'A caixa da lanterna não tem cheiro de fumaça.' },
  'clue.trait.sand.has.clear': { other: 'Achei areia na caixa da lanterna.' },
  'clue.trait.sand.lacks.clear': { other: 'A caixa da lanterna não tem nenhum grão de areia.' },
  'clue.trait.leaves.has.clear': { other: 'Achei folhas secas na caixa da lanterna.' },
  'clue.trait.leaves.lacks.clear': { other: 'Nenhuma folha seca encostou na caixa.' },
  'clue.trait.stones.has.clear': { other: 'A caixa da lanterna tem pó de pedra.' },
  'clue.trait.stones.lacks.clear': { other: 'Não tem nenhuma pedrinha perto da caixa.' },
  'clue.trait.wood.has.clear': { other: 'Achei uma lasca de madeira na caixa.' },
  'clue.trait.wood.lacks.clear': { other: 'A caixa está sem nenhuma lasca de madeira.' },
  // Perito e Lenda (pistas misteriosas): só o achado, sem dizer a característica
  'clue.trait.hat.has.mystery': {
    other: 'Na lona da barraca, vi a sombra de alguém com aba na cabeça.',
  },
  'clue.trait.hat.lacks.mystery': {
    other: 'O vento bagunçou todo o cabelo de quem levou a lanterna.',
  },
  'clue.trait.glasses.has.mystery': { other: 'Achei uma lente pequena e redonda perto da caixa.' },
  'clue.trait.glasses.lacks.mystery': {
    other: 'Vi bem os olhos de quem levou a lanterna, sem nada na frente.',
  },
  'clue.trait.animal.has.mystery': { other: 'Achei pelos, penas e marcas de patinhas na lona.' },
  'clue.trait.animal.lacks.mystery': { other: 'Quem levou a lanterna desamarrou o nó da corda.' },
  'clue.trait.bag.has.mystery': {
    other: 'A lanterna sumiu de uma vez, e as mãos de quem levou ficaram livres.',
  },
  'clue.trait.bag.lacks.mystery': {
    other: 'Vi quem levou abraçado com a lanterna, sem nada nas costas.',
  },
  'clue.trait.reach-high.has.mystery': {
    other: 'A lanterna estava no galho alto, e ninguém subiu na árvore.',
  },
  'clue.trait.reach-high.lacks.mystery': {
    other: 'Achei um toco arrastado até debaixo do galho da lanterna.',
  },
  'clue.trait.boots.has.mystery': { other: 'No barro, ficaram marcas fundas de sola grossa.' },
  'clue.trait.boots.lacks.mystery': {
    other: 'No barro, não tinha nenhuma marca de sola grossa.',
  },
  'clue.trait.binoculars.has.mystery': {
    other: 'Achei duas tampinhas redondas, presas uma na outra.',
  },
  'clue.trait.binoculars.lacks.mystery': {
    other: 'Quem levou a lanterna precisou chegar bem perto para enxergar a caixa.',
  },
  'clue.trait.whistle.has.mystery': {
    other: 'Ouvi um piiii bem fino quando a lanterna sumiu.',
  },
  'clue.trait.whistle.lacks.mystery': {
    other: 'Quem levou a lanterna chamou os outros batendo palmas.',
  },
  'clue.trait.muddy.has.mystery': {
    other: 'Achei marcas marrons e úmidas no chão da barraca.',
  },
  'clue.trait.muddy.lacks.mystery': {
    other: 'O chão perto da caixa continua limpinho, sem uma marca.',
  },
  'clue.trait.water.has.mystery': { other: 'A caixa da lanterna está molhada.' },
  'clue.trait.water.lacks.mystery': { other: 'A caixa da lanterna está bem sequinha.' },
  'clue.trait.roof.has.mystery': { other: 'A lanterna não pegou sol nem sereno.' },
  'clue.trait.roof.lacks.mystery': { other: 'Dá para ver o céu de onde a lanterna está.' },
  'clue.trait.smoke.has.mystery': { other: 'A caixa ficou com cheiro de lenha queimada.' },
  'clue.trait.smoke.lacks.mystery': { other: 'A caixa da lanterna só tem cheiro de mato.' },
  'clue.trait.sand.has.mystery': { other: 'Tem grãozinhos que arranham dentro da caixa.' },
  'clue.trait.sand.lacks.mystery': {
    other: 'A caixa está lisinha por dentro, sem nenhum grãozinho.',
  },
  'clue.trait.leaves.has.mystery': {
    other: 'Ouvi um crec, crec quando alguém pisou no esconderijo.',
  },
  'clue.trait.leaves.lacks.mystery': {
    other: 'O chão do esconderijo é silencioso, sem nada que estale.',
  },
  'clue.trait.stones.has.mystery': { other: 'Tem um pó cinza e duro na caixa da lanterna.' },
  'clue.trait.stones.lacks.mystery': { other: 'A caixa está sem nenhum pó cinza.' },
  'clue.trait.wood.has.mystery': { other: 'Achei uma farpa presa na caixa da lanterna.' },
  'clue.trait.wood.lacks.mystery': { other: 'A caixa da lanterna está sem nenhuma farpa.' },
  // pistas-guia: apontam onde há uma pista que ajuda; não descartam nada
  'clue.lead-place': { other: 'Vi alguém mexendo em algo {places|in}. Vale a pena olhar lá.' },
  'clue.lead-suspect.who': {
    other: 'Acho que {suspects} viu alguma coisa. Vale a pena perguntar se viu alguém.',
  },
  'clue.lead-suspect.where': {
    other: 'Acho que {suspects} sabe de algo. Vale a pena perguntar onde esteve hoje.',
  },
  // pistas que se combinam (v1.1)
  'clue.link.culprit-visited.witness': {
    other: 'Eu estava {places|in} e vi quem levou a lanterna passar por lá.',
  },
  'clue.link.culprit-visited.note': {
    other: 'Um bilhete aqui diz: quem levou a lanterna passou {places|by}.',
  },
  'clue.fact.visitors.guestbook': {
    other: 'Esta é a lista de chegada {places|of}. Hoje só passaram por aqui {suspects}.',
  },
  'clue.fact.visitors.poster': {
    other: 'Um cartaz aqui mostra quem passou {places|by} hoje: só {suspects}.',
  },
  'clue.link.hideout-on-route.witness': {
    other: 'Tenho certeza: a lanterna está num lugar por onde {suspects} passou hoje.',
  },
  'clue.link.hideout-on-route.note': {
    other: 'Um bilhete aqui diz: a lanterna está num lugar por onde {suspects} passou hoje.',
  },
  'clue.fact.route.own': {
    other: 'Hoje passei {places|by}. Não passei por nenhum outro lugar.',
  },
  'clue.fact.route.note': {
    other: 'Um bilhete aqui diz: hoje {suspects} passou só {places|by}.',
  },
}

const en: Texts = {
  'clue.hiked-with-me': {
    one: '{suspects} hiked with me all afternoon. So they did not take the lantern.',
    other: '{suspects} hiked with me all afternoon. So none of them took the lantern.',
  },
  'clue.setting-up-tents': {
    one: 'I saw {suspects} setting up tents the whole time. So they did not take the lantern.',
    other: 'I saw {suspects} setting up tents the whole time. So none of them took the lantern.',
  },
  'clue.group-photo': {
    one: 'I found a group photo here: {suspects} is in it all afternoon. So they did not take the lantern.',
    other:
      'I found a group photo here: {suspects} are in it all afternoon. So none of them took the lantern.',
  },
  'clue.bracelet-workshop': {
    one: 'A note here says: {suspects} made bracelets all afternoon. So they did not take the lantern.',
    other:
      'A note here says: {suspects} made bracelets all afternoon. So none of them took the lantern.',
  },
  'clue.spent-afternoon-at': {
    one: 'I spent the whole afternoon {places|in}. The lantern is not there.',
    other: 'I spent the afternoon {places|in|and}. The lantern is in none of those places.',
  },
  'clue.nobody-went-by': {
    one: 'Nobody went {places|by} today. So the lantern is not there.',
    other: 'Nobody went {places|by|or} today. So the lantern is in none of those places.',
  },
  'clue.view-from-here': {
    one: 'From here you can see {places}. The lantern is not there.',
    other: 'From here you can see {places}. The lantern is in none of those places.',
  },
  'clue.trail-map': {
    other: 'A trail map here shows that the lantern is not {places|in|nor}.',
  },
  'clue.sure-who-took': {
    other: 'I am sure of one thing: the lantern was taken by {suspects|def|or}.',
  },
  'clue.saw-from-far': {
    other: 'From far away, I saw who ran off with the lantern: it was {suspects|def|or}.',
  },
  'clue.footprints-here': {
    other: 'There are footprints here: the lantern was taken by {suspects|def|or}.',
  },
  'clue.note-who-took': {
    other: 'A note here says: the lantern was taken by {suspects|def|or}.',
  },
  'clue.sure-where': {
    other: 'I am sure: the lantern is {places|in|or}.',
  },
  'clue.light-went-by': {
    other: 'I saw the lantern light go by from far away. It is {places|in|or}.',
  },
  'clue.tracks-here': {
    other: 'A trail in the dirt starts here: the lantern is {places|in|or}.',
  },
  'clue.hiding-map': {
    other: 'A map here marks the possible hiding places: the lantern is {places|in|or}.',
  },
  'clue.love-marshmallow': { other: 'I love toasted marshmallows on a stick!' },
  'clue.starry-night': { other: 'Tonight there will be lots of stars.' },
  'clue.smells-pine': { other: '{source} smells of pine trees.' },
  'clue.crickets-sing': { other: 'There are crickets singing all over {source}.' },
  // ---- trait clues ----
  'clue.trait.hat.has': {
    other: 'I saw someone in a hat running off with the lantern. The thief wears a hat or cap.',
  },
  'clue.trait.hat.lacks': {
    other: "The sun was on the thief's head. The thief does not wear a hat or cap.",
  },
  'clue.trait.glasses.has': {
    other: 'I found a glasses mark on the box lid. The thief wears glasses.',
  },
  'clue.trait.glasses.lacks': {
    other: "I saw the thief's face, with nothing over the eyes. The thief does not wear glasses.",
  },
  'clue.trait.animal.has': {
    other: 'I found animal tracks around the box. The thief is an animal.',
  },
  'clue.trait.animal.lacks': {
    other: 'The thief opened the tent zipper by hand. It was not an animal.',
  },
  'clue.trait.bag.has': {
    other: 'I found a backpack strap near the box. The thief has a backpack.',
  },
  'clue.trait.bag.lacks': {
    other: 'The thief carried the lantern with both hands. There was no backpack.',
  },
  'clue.trait.reach-high.has': {
    other: 'The lantern was on a high branch, now bent. The thief reaches high places.',
  },
  'clue.trait.reach-high.lacks': {
    other: 'The thief had to climb on a stump. The thief does not reach high places.',
  },
  'clue.trait.boots.has': {
    other: 'I found boot prints near the box. The thief wears boots.',
  },
  'clue.trait.boots.lacks': {
    other: 'Near the box, there were no boot prints at all. The thief does not wear boots.',
  },
  'clue.trait.binoculars.has': {
    other: 'I found a binocular cap near the box. The thief has binoculars.',
  },
  'clue.trait.binoculars.lacks': {
    other: 'The thief came very close to see the box. The thief has no binoculars.',
  },
  'clue.trait.whistle.has': {
    other: 'I found a whistle cord near the box. The thief has a whistle.',
  },
  'clue.trait.whistle.lacks': {
    other: 'The thief called the others by clapping. The thief has no whistle.',
  },
  'clue.trait.muddy.has': {
    other: 'I found muddy footprints near the box. The thief had muddy feet.',
  },
  'clue.trait.muddy.lacks': {
    other: 'The ground near the box was clean. The thief did not have muddy feet.',
  },
  'clue.trait.water.has': {
    other: 'The lantern box is wet. It is somewhere near water.',
  },
  'clue.trait.water.lacks': {
    other: 'The lantern box is completely dry. It is not near water.',
  },
  'clue.trait.roof.has': {
    other: 'The lantern got no sun and no dew. It is somewhere with a roof.',
  },
  'clue.trait.roof.lacks': {
    other: 'You can see the sky from where the lantern is. It is somewhere without a roof.',
  },
  'clue.trait.smoke.has': {
    other: 'The lantern box smells of smoke. It is somewhere smoky.',
  },
  'clue.trait.smoke.lacks': {
    other: 'The lantern box does not smell of smoke. It is not somewhere smoky.',
  },
  'clue.trait.sand.has': {
    other: 'I found sand in the lantern box. It is somewhere with sand.',
  },
  'clue.trait.sand.lacks': {
    other: 'There is not one grain of sand in the box. It is not somewhere with sand.',
  },
  'clue.trait.leaves.has': {
    other: 'I found dry leaves in the lantern box. It is somewhere with dry leaves.',
  },
  'clue.trait.leaves.lacks': {
    other: 'No dry leaf touched the box. The lantern is not somewhere with dry leaves.',
  },
  'clue.trait.stones.has': {
    other: 'The lantern box has stone dust on it. It is somewhere with stones.',
  },
  'clue.trait.stones.lacks': {
    other: 'There are no pebbles near the box. The lantern is not somewhere with stones.',
  },
  'clue.trait.wood.has': {
    other: 'I found a wood splinter in the box. The lantern is somewhere made of wood.',
  },
  'clue.trait.wood.lacks': {
    other: 'The box has no wood splinters. The lantern is not somewhere made of wood.',
  },
  // Investigator (clear clues): just the finding, without the sentence that names the trait
  'clue.trait.hat.has.clear': { other: 'I saw someone in a hat running off with the lantern.' },
  'clue.trait.hat.lacks.clear': { other: "The sun was on the thief's bare head." },
  'clue.trait.glasses.has.clear': { other: 'I found a glasses mark on the box lid.' },
  'clue.trait.glasses.lacks.clear': { other: "I saw the thief's face, with no glasses." },
  'clue.trait.animal.has.clear': { other: 'I found animal tracks around the box.' },
  'clue.trait.animal.lacks.clear': { other: 'The thief opened the tent zipper by hand.' },
  'clue.trait.bag.has.clear': { other: 'I found a backpack strap near the box.' },
  'clue.trait.bag.lacks.clear': {
    other: 'The thief carried the lantern with both hands, with no backpack.',
  },
  'clue.trait.reach-high.has.clear': { other: 'The lantern was on a high branch, now bent.' },
  'clue.trait.reach-high.lacks.clear': { other: 'The thief had to climb on a stump.' },
  'clue.trait.boots.has.clear': { other: 'I found boot prints near the box.' },
  'clue.trait.boots.lacks.clear': { other: 'Near the box, there were no boot prints at all.' },
  'clue.trait.binoculars.has.clear': { other: 'I found a binocular cap near the box.' },
  'clue.trait.binoculars.lacks.clear': {
    other: 'The thief came very close to see the box, with no binoculars.',
  },
  'clue.trait.whistle.has.clear': { other: 'I found a whistle cord near the box.' },
  'clue.trait.whistle.lacks.clear': {
    other: 'The thief called the others by clapping, with no whistle.',
  },
  'clue.trait.muddy.has.clear': { other: 'I found muddy footprints near the box.' },
  'clue.trait.muddy.lacks.clear': { other: 'The ground near the box was clean, with no mud.' },
  'clue.trait.water.has.clear': { other: 'The lantern box is wet.' },
  'clue.trait.water.lacks.clear': { other: 'The lantern box is completely dry.' },
  'clue.trait.roof.has.clear': { other: 'The lantern got no sun and no dew.' },
  'clue.trait.roof.lacks.clear': { other: 'You can see the sky from where the lantern is.' },
  'clue.trait.smoke.has.clear': { other: 'The lantern box smells of smoke.' },
  'clue.trait.smoke.lacks.clear': { other: 'The lantern box does not smell of smoke.' },
  'clue.trait.sand.has.clear': { other: 'I found sand in the lantern box.' },
  'clue.trait.sand.lacks.clear': { other: 'There is not one grain of sand in the box.' },
  'clue.trait.leaves.has.clear': { other: 'I found dry leaves in the lantern box.' },
  'clue.trait.leaves.lacks.clear': { other: 'No dry leaf touched the box.' },
  'clue.trait.stones.has.clear': { other: 'The lantern box has stone dust on it.' },
  'clue.trait.stones.lacks.clear': { other: 'There are no pebbles near the box.' },
  'clue.trait.wood.has.clear': { other: 'I found a wood splinter in the box.' },
  'clue.trait.wood.lacks.clear': { other: 'The box has no wood splinters.' },
  // Expert and Legend (mystery clues): just the finding, without naming the trait
  'clue.trait.hat.has.mystery': {
    other: 'On the tent canvas, I saw the shadow of someone with a brim on their head.',
  },
  'clue.trait.hat.lacks.mystery': { other: "The wind messed up all the thief's hair." },
  'clue.trait.glasses.has.mystery': { other: 'I found a small round lens near the box.' },
  'clue.trait.glasses.lacks.mystery': {
    other: "I clearly saw the thief's eyes, with nothing in front of them.",
  },
  'clue.trait.animal.has.mystery': { other: 'I found fur, feathers and paw marks on the canvas.' },
  'clue.trait.animal.lacks.mystery': { other: 'The thief untied the knot in the rope.' },
  'clue.trait.bag.has.mystery': {
    other: "The lantern vanished at once, and the thief's hands stayed free.",
  },
  'clue.trait.bag.lacks.mystery': {
    other: 'I saw the thief hugging the lantern, with nothing on their back.',
  },
  'clue.trait.reach-high.has.mystery': {
    other: 'The lantern was on the high branch, and nobody climbed the tree.',
  },
  'clue.trait.reach-high.lacks.mystery': {
    other: "I found a stump dragged under the lantern's branch.",
  },
  'clue.trait.boots.has.mystery': { other: 'In the mud, there were deep marks of thick soles.' },
  'clue.trait.boots.lacks.mystery': { other: 'In the mud, there were no marks of thick soles.' },
  'clue.trait.binoculars.has.mystery': { other: 'I found two small round caps, tied together.' },
  'clue.trait.binoculars.lacks.mystery': {
    other: 'The thief had to get very close to see the box.',
  },
  'clue.trait.whistle.has.mystery': {
    other: 'I heard a very high peeeep when the lantern vanished.',
  },
  'clue.trait.whistle.lacks.mystery': { other: 'The thief called the others by clapping.' },
  'clue.trait.muddy.has.mystery': { other: 'I found damp brown marks on the tent floor.' },
  'clue.trait.muddy.lacks.mystery': {
    other: 'The ground near the box is still clean, without a single mark.',
  },
  'clue.trait.water.has.mystery': { other: 'The lantern box is wet.' },
  'clue.trait.water.lacks.mystery': { other: 'The lantern box is completely dry.' },
  'clue.trait.roof.has.mystery': { other: 'The lantern got no sun and no dew.' },
  'clue.trait.roof.lacks.mystery': { other: 'You can see the sky from where the lantern is.' },
  'clue.trait.smoke.has.mystery': { other: 'The box smells of burnt firewood.' },
  'clue.trait.smoke.lacks.mystery': { other: 'The lantern box only smells of the woods.' },
  'clue.trait.sand.has.mystery': { other: 'There are scratchy little grains inside the box.' },
  'clue.trait.sand.lacks.mystery': {
    other: 'The box is smooth inside, without a single little grain.',
  },
  'clue.trait.leaves.has.mystery': {
    other: 'I heard a crunch, crunch when someone stepped into the hiding place.',
  },
  'clue.trait.leaves.lacks.mystery': {
    other: 'The floor of the hiding place is silent, with nothing that crackles.',
  },
  'clue.trait.stones.has.mystery': { other: 'There is hard gray dust on the lantern box.' },
  'clue.trait.stones.lacks.mystery': { other: 'The box has no gray dust at all.' },
  'clue.trait.wood.has.mystery': { other: 'I found a splinter stuck in the lantern box.' },
  'clue.trait.wood.lacks.mystery': { other: 'The lantern box has no splinters at all.' },
  // leads: point to where a helpful clue is; they rule nothing out
  'clue.lead-place': { other: 'I saw someone moving something {places|in}. It is worth a look.' },
  'clue.lead-suspect.who': {
    other: 'I think {suspects} saw something. It is worth asking if they saw anyone.',
  },
  'clue.lead-suspect.where': {
    other: 'I think {suspects} knows something. It is worth asking where they were today.',
  },
  // clues that combine (v1.1)
  'clue.link.culprit-visited.witness': {
    other: 'I was {places|in} and saw whoever took the lantern go by.',
  },
  'clue.link.culprit-visited.note': {
    other: 'A note here says: whoever took the lantern went {places|by}.',
  },
  'clue.fact.visitors.guestbook': {
    other: 'This is the check-in list {places|of}. Today only {suspects} came by here.',
  },
  'clue.fact.visitors.poster': {
    other: 'A poster here shows who went {places|by} today: only {suspects}.',
  },
  'clue.link.hideout-on-route.witness': {
    other: 'I am sure: the lantern is somewhere {suspects} went by today.',
  },
  'clue.link.hideout-on-route.note': {
    other: 'A note here says: the lantern is somewhere {suspects} went by today.',
  },
  'clue.fact.route.own': {
    other: 'Today I went {places|by}. I went nowhere else.',
  },
  'clue.fact.route.note': {
    other: 'A note here says: today {suspects} went only {places|by}.',
  },
}

export const campClueTexts: Readonly<Record<Locale, Texts>> = { 'pt-BR': ptBR, en }
