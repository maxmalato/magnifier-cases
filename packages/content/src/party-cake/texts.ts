// Textos dos modelos de pista em PT-BR e inglês. Cada texto diz EXATAMENTE o efeito da carta
// (regras, seção 4.4): nada além. Marcadores: {suspects}, {places} e {source}, com forma e
// ligação opcionais: {places|in|or} → "na Padaria ou no Coreto". Formas: def (padrão), of, in,
// to. Ligações: and (padrão), or, nor. `one` é usado quando a lista tem um item só.
// A concordância (o/a, no/na, à/ao) fica nos formatadores, nunca nas frases.
import type { Locale } from '../i18n.ts'

export interface ClueText {
  readonly one?: string
  readonly other: string
}

type Texts = Readonly<Record<string, ClueText>>

const ptBR: Texts = {
  'clue.with-me-afternoon': {
    one: '{suspects} passou a tarde toda comigo. Então não levou o bolo.',
    other: '{suspects} passaram a tarde toda comigo. Então não levaram o bolo.',
  },
  'clue.decorating-square': {
    one: 'Eu vi {suspects} enfeitando a praça o tempo todo. Então não levou o bolo.',
    other: 'Eu vi {suspects} enfeitando a praça o tempo todo. Então não levaram o bolo.',
  },
  'clue.party-photo': {
    one: 'Achei uma foto da festa aqui: {suspects} aparece nela a tarde toda. Então não levou o bolo.',
    other:
      'Achei uma foto da festa aqui: {suspects} aparecem nela a tarde toda. Então não levaram o bolo.',
  },
  'clue.ice-cream-line': {
    one: 'Um bilhete aqui diz: {suspects} ficou na fila do sorvete a tarde toda. Então não levou o bolo.',
    other:
      'Um bilhete aqui diz: {suspects} ficaram na fila do sorvete a tarde toda. Então não levaram o bolo.',
  },
  'clue.spent-afternoon-at': {
    one: 'Passei a tarde toda {places|in}. O bolo não está lá.',
    other: 'Passei a tarde {places|in|and}. O bolo não está em nenhum desses lugares.',
  },
  'clue.nobody-went-in': {
    one: 'Hoje ninguém entrou {places|in}. Então o bolo não está lá.',
    other: 'Hoje ninguém entrou {places|in|nor}. Então o bolo não está em nenhum desses lugares.',
  },
  'clue.view-from-here': {
    one: 'Daqui dá para ver {places}. O bolo não está lá.',
    other: 'Daqui dá para ver {places}. O bolo não está em nenhum desses lugares.',
  },
  'clue.map-not-there': {
    other: 'Um mapa aqui mostra que o bolo não está {places|in|nor}.',
  },
  'clue.sure-who-took': {
    other: 'Tenho certeza de uma coisa: quem levou o bolo foi {suspects|def|or}.',
  },
  'clue.saw-from-far': {
    other: 'Vi de longe quem saiu correndo com o bolo: foi {suspects|def|or}.',
  },
  'clue.footprints-here': {
    other: 'Tem pegadas aqui: quem levou o bolo foi {suspects|def|or}.',
  },
  'clue.note-who-took': {
    other: 'Um recado aqui diz: quem levou o bolo foi {suspects|def|or}.',
  },
  'clue.sure-where': {
    other: 'Tenho certeza: o bolo está {places|in|or}.',
  },
  'clue.cake-went-by': {
    other: 'Vi o bolo passar de longe. Ele está {places|in|or}.',
  },
  'clue.crumb-trail': {
    other: 'Daqui sai um rastro de migalhas: o bolo está {places|in|or}.',
  },
  'clue.hiding-map': {
    other: 'Um mapa aqui marca os esconderijos possíveis: o bolo está {places|in|or}.',
  },
  'clue.love-carrot-cake': { other: 'Adoro bolo de cenoura com cobertura de chocolate!' },
  'clue.lovely-day': { other: 'Hoje o dia está lindo para uma festa.' },
  'clue.smells-cinnamon': { other: '{source} cheira a canela.' },
  'clue.colorful-flags': { other: 'Tem bandeirinhas coloridas por todo lado {source|in}.' },
  // ---- nova dinâmica (docs/new-dynamics.md): indícios por característica ----
  // has: quem levou o bolo (ou o esconderijo) TEM a característica; lacks: NÃO tem.
  'clue.trait.hat.has': {
    other: 'Vi alguém de chapéu correndo com o bolo. Quem levou o bolo usa chapéu ou boné.',
  },
  'clue.trait.hat.lacks': {
    other: 'O sol batia na cabeça de quem levou o bolo. Quem levou não usa chapéu nem boné.',
  },
  'clue.trait.glasses.has': {
    other: 'Achei uma marca de óculos no vidro da janela. Quem levou o bolo usa óculos.',
  },
  'clue.trait.glasses.lacks': {
    other: 'Vi o rosto de quem levou o bolo, sem nada nos olhos. Quem levou não usa óculos.',
  },
  'clue.trait.animal.has': {
    other: 'Achei pegadas de bicho em volta da mesa. Quem levou o bolo é um bicho.',
  },
  'clue.trait.animal.lacks': {
    other: 'Quem levou o bolo abriu a porta com a mão. Não foi um bicho.',
  },
  'clue.trait.wheels.has': {
    other: 'Vi marcas de rodinhas no chão, perto do bolo. Quem levou o bolo anda sobre rodas.',
  },
  'clue.trait.wheels.lacks': {
    other:
      'Perto do bolo só tinha pegadas, nenhuma marca de roda. Quem levou não anda sobre rodas.',
  },
  'clue.trait.dirt-hands.has': {
    other: 'Tinha terra no pano que cobria o bolo. Quem levou o bolo estava com terra nas mãos.',
  },
  'clue.trait.dirt-hands.lacks': {
    other: 'O pano do bolo estava limpinho. Quem levou o bolo não tinha terra nas mãos.',
  },
  'clue.trait.apron.has': {
    other: 'Achei um botão de avental perto do bolo. Quem levou o bolo usa avental ou jaleco.',
  },
  'clue.trait.apron.lacks': {
    other: 'Vi a roupa de quem levou o bolo. Não tinha avental nem jaleco.',
  },
  'clue.trait.bag.has': {
    other: 'O bolo sumiu de uma vez, dentro de uma bolsa. Quem levou o bolo tem bolsa ou mochila.',
  },
  'clue.trait.bag.lacks': {
    other: 'Quem levou o bolo carregou com as duas mãos. Não tinha bolsa nem mochila.',
  },
  'clue.trait.bow.has': {
    other: 'Achei uma fita colorida caída perto do bolo. Quem levou o bolo usa laço ou lenço.',
  },
  'clue.trait.bow.lacks': {
    other: 'Vi quem levou o bolo de costas. Não tinha laço nem lenço.',
  },
  'clue.trait.reach-high.has': {
    other: 'O bolo estava no alto da prateleira. Quem levou o bolo alcança lugares altos.',
  },
  'clue.trait.reach-high.lacks': {
    other: 'Quem levou o bolo precisou subir num banquinho. Não alcança lugares altos.',
  },
  'clue.trait.roof.has': {
    other: 'O bolo não pegou sol nem chuva. Ele está num lugar com telhado.',
  },
  'clue.trait.roof.lacks': {
    other: 'Caiu uma folha seca em cima do bolo. Ele está num lugar sem telhado.',
  },
  'clue.trait.food-smell.has': {
    other: 'O bolo ficou com cheiro de outras comidas. Ele está num lugar com cheiro de comida.',
  },
  'clue.trait.food-smell.lacks': {
    other: 'O bolo só tem cheiro de bolo. Ele não está num lugar com cheiro de comida.',
  },
  'clue.trait.books.has': {
    other: 'Tinha pó de papel na caixa do bolo. Ele está num lugar com livros e papéis.',
  },
  'clue.trait.books.lacks': {
    other: 'Quem viu o esconderijo não viu nenhum livro. O bolo não está num lugar com livros.',
  },
  'clue.trait.noisy.has': {
    other: 'Ouvi muito barulho perto do esconderijo. O bolo está num lugar barulhento.',
  },
  'clue.trait.noisy.lacks': {
    other: 'O esconderijo é bem quietinho. O bolo não está num lugar barulhento.',
  },
  'clue.trait.grass.has': {
    other: 'Achei grama grudada na caixa do bolo. Ele está num lugar com grama.',
  },
  'clue.trait.grass.lacks': {
    other: 'A caixa do bolo não tem nenhuma grama. Ele não está num lugar com grama.',
  },
  'clue.trait.water.has': {
    other: 'A caixa do bolo está molhada. Ele está num lugar com água.',
  },
  'clue.trait.water.lacks': {
    other: 'A caixa do bolo está bem sequinha. Ele não está num lugar com água.',
  },
  'clue.trait.benches.has': {
    other: 'Alguém sentou num banco para esconder o bolo. Ele está num lugar com bancos.',
  },
  'clue.trait.benches.lacks': {
    other: 'Não tinha onde sentar perto do esconderijo. O bolo não está num lugar com bancos.',
  },
  // Investigador (pistas claras): só o achado, claro, sem a frase que diz a característica
  'clue.trait.hat.has.clear': { other: 'Vi alguém de chapéu correndo com o bolo.' },
  'clue.trait.hat.lacks.clear': { other: 'O sol batia na cabeça descoberta de quem levou o bolo.' },
  'clue.trait.glasses.has.clear': { other: 'Achei uma marca de óculos no vidro da janela.' },
  'clue.trait.glasses.lacks.clear': { other: 'Vi o rosto de quem levou o bolo, sem óculos.' },
  'clue.trait.animal.has.clear': { other: 'Achei pegadas de bicho em volta da mesa.' },
  'clue.trait.animal.lacks.clear': { other: 'Quem levou o bolo abriu a porta com a mão.' },
  'clue.trait.wheels.has.clear': { other: 'Vi marcas de rodinhas no chão, perto do bolo.' },
  'clue.trait.wheels.lacks.clear': {
    other: 'Perto do bolo só tinha pegadas, nenhuma marca de roda.',
  },
  'clue.trait.dirt-hands.has.clear': { other: 'Tinha terra no pano que cobria o bolo.' },
  'clue.trait.dirt-hands.lacks.clear': {
    other: 'O pano do bolo estava limpinho, sem nenhuma terra.',
  },
  'clue.trait.apron.has.clear': { other: 'Achei um botão de avental perto do bolo.' },
  'clue.trait.apron.lacks.clear': {
    other: 'Vi a roupa de quem levou o bolo: sem avental e sem jaleco.',
  },
  'clue.trait.bag.has.clear': { other: 'O bolo sumiu de uma vez, dentro de uma bolsa.' },
  'clue.trait.bag.lacks.clear': {
    other: 'Quem levou o bolo carregou com as duas mãos, sem bolsa.',
  },
  'clue.trait.bow.has.clear': { other: 'Achei uma fita colorida caída perto do bolo.' },
  'clue.trait.bow.lacks.clear': { other: 'Vi quem levou o bolo de costas: nenhum laço ou lenço.' },
  'clue.trait.reach-high.has.clear': { other: 'O bolo estava no alto da prateleira.' },
  'clue.trait.reach-high.lacks.clear': { other: 'Quem levou o bolo precisou subir num banquinho.' },
  'clue.trait.roof.has.clear': { other: 'O bolo não pegou sol nem chuva.' },
  'clue.trait.roof.lacks.clear': { other: 'Caiu uma folha seca em cima do bolo.' },
  'clue.trait.food-smell.has.clear': { other: 'O bolo ficou com cheiro de outras comidas.' },
  'clue.trait.food-smell.lacks.clear': { other: 'O bolo só tem cheiro de bolo.' },
  'clue.trait.books.has.clear': { other: 'Tinha pó de papel na caixa do bolo.' },
  'clue.trait.books.lacks.clear': { other: 'Quem viu o esconderijo não viu nenhum livro.' },
  'clue.trait.noisy.has.clear': { other: 'Ouvi muito barulho perto do esconderijo.' },
  'clue.trait.noisy.lacks.clear': { other: 'O esconderijo é bem quietinho.' },
  'clue.trait.grass.has.clear': { other: 'Achei grama grudada na caixa do bolo.' },
  'clue.trait.grass.lacks.clear': { other: 'A caixa do bolo não tem nenhuma grama.' },
  'clue.trait.water.has.clear': { other: 'A caixa do bolo está molhada.' },
  'clue.trait.water.lacks.clear': { other: 'A caixa do bolo está bem sequinha.' },
  'clue.trait.benches.has.clear': { other: 'Alguém sentou num banco para esconder o bolo.' },
  'clue.trait.benches.lacks.clear': { other: 'Não tinha onde sentar perto do esconderijo.' },
  // Perito e Lenda (pistas misteriosas): só o achado, sem dizer a característica
  'clue.trait.hat.has.mystery': { other: 'Na parede, vi a sombra de alguém com aba na cabeça.' },
  'clue.trait.hat.lacks.mystery': { other: 'O vento bagunçou todo o cabelo de quem levou o bolo.' },
  'clue.trait.glasses.has.mystery': { other: 'Achei uma lente pequena e redonda perto do bolo.' },
  'clue.trait.glasses.lacks.mystery': {
    other: 'Vi bem os olhos de quem levou o bolo, sem nada na frente.',
  },
  'clue.trait.animal.has.mystery': {
    other: 'Achei pelos, penas e marcas de patinhas na toalha da mesa.',
  },
  'clue.trait.animal.lacks.mystery': {
    other: 'Quem levou o bolo abriu a porta girando a maçaneta.',
  },
  'clue.trait.wheels.has.mystery': { other: 'No chão de terra, tinha duas linhas finas e retas.' },
  'clue.trait.wheels.lacks.mystery': { other: 'No chão, só pegadas, nenhuma linha reta.' },
  'clue.trait.dirt-hands.has.mystery': {
    other: 'O pano do bolo ficou com cheiro de terra molhada.',
  },
  'clue.trait.dirt-hands.lacks.mystery': {
    other: 'O pano do bolo continua branquinho, sem uma sujeira.',
  },
  'clue.trait.apron.has.mystery': {
    other: 'Perto do bolo, achei um bolso de pano, de roupa de trabalho.',
  },
  'clue.trait.apron.lacks.mystery': { other: 'Quem levou o bolo estava de roupa de passeio.' },
  'clue.trait.bag.has.mystery': {
    other: 'O bolo sumiu de uma vez, sem cair nenhuma migalha no caminho.',
  },
  'clue.trait.bag.lacks.mystery': {
    other: 'Caíram migalhas por todo o caminho, como se o bolo fosse no colo.',
  },
  'clue.trait.bow.has.mystery': { other: 'Achei uma fita colorida caída perto do bolo.' },
  'clue.trait.bow.lacks.mystery': { other: 'Vi quem levou o bolo de costas, sem nada amarrado.' },
  'clue.trait.reach-high.has.mystery': {
    other: 'O bolo estava no alto da prateleira, e ninguém usou escada.',
  },
  'clue.trait.reach-high.lacks.mystery': {
    other: 'Achei um banquinho arrastado até a prateleira do bolo.',
  },
  'clue.trait.roof.has.mystery': { other: 'O bolo não pegou sol nem chuva.' },
  'clue.trait.roof.lacks.mystery': { other: 'Caiu uma folha seca em cima do bolo.' },
  'clue.trait.food-smell.has.mystery': { other: 'O bolo ficou com cheiro de pão e de fruta.' },
  'clue.trait.food-smell.lacks.mystery': { other: 'O bolo só tem cheiro de bolo.' },
  'clue.trait.books.has.mystery': { other: 'Tinha pó de papel na caixa do bolo.' },
  'clue.trait.books.lacks.mystery': { other: 'Nenhuma folha de papel encostou na caixa do bolo.' },
  'clue.trait.noisy.has.mystery': { other: 'Perto do esconderijo, ouvi gritos e apitos.' },
  'clue.trait.noisy.lacks.mystery': {
    other: 'O esconderijo é tão quieto que dava para ouvir um grilo.',
  },
  'clue.trait.grass.has.mystery': { other: 'Achei grama grudada na caixa do bolo.' },
  'clue.trait.grass.lacks.mystery': { other: 'A caixa do bolo está sem nenhum fiapo verde.' },
  'clue.trait.water.has.mystery': { other: 'A caixa do bolo está molhada.' },
  'clue.trait.water.lacks.mystery': { other: 'A caixa do bolo está bem sequinha.' },
  'clue.trait.benches.has.mystery': {
    other: 'Achei a caixa do bolo embaixo de um assento de madeira.',
  },
  'clue.trait.benches.lacks.mystery': {
    other: 'Quem escondeu o bolo ficou de pé, sem onde descansar.',
  },
  // pistas-guia: apontam onde há uma pista que ajuda; não descartam nada
  'clue.lead-place': { other: 'Vi alguém mexendo em algo {places|in}. Vale a pena olhar lá.' },
  'clue.lead-suspect': { other: 'Acho que {suspects} viu alguma coisa. Vale a pena perguntar.' },
  // ---- v1.1 (docs/v1.1-proposal.md) ----
  // pistas-guia com a pergunta: apontam a resposta de uma das duas perguntas do suspeito
  'clue.lead-suspect.who': {
    other: 'Acho que {suspects} viu alguma coisa. Vale a pena perguntar se viu alguém.',
  },
  'clue.lead-suspect.where': {
    other: 'Acho que {suspects} sabe de algo. Vale a pena perguntar onde esteve hoje.',
  },
  // pistas que se combinam: sozinhas não descartam nada; a ligação e o fato juntos fecham um grupo
  // par de suspeitos: quem levou o bolo passou pelo lugar P + quem passou por P hoje
  'clue.link.culprit-visited.witness': {
    other: 'Eu estava {places|in} e vi quem levou o bolo passar por lá.',
  },
  'clue.link.culprit-visited.note': {
    other: 'Um bilhete aqui diz: quem levou o bolo passou {places|by}.',
  },
  'clue.fact.visitors.guestbook': {
    other: 'Este é o caderno de visitas {places|of}. Hoje só passaram por aqui {suspects}.',
  },
  'clue.fact.visitors.poster': {
    other: 'Um cartaz aqui mostra quem passou {places|by} hoje: só {suspects}.',
  },
  // par de lugares: o bolo está num lugar por onde X passou + por onde X passou hoje
  'clue.link.hideout-on-route.witness': {
    other: 'Tenho certeza: o bolo está num lugar por onde {suspects} passou hoje.',
  },
  'clue.link.hideout-on-route.note': {
    other: 'Um bilhete aqui diz: o bolo está num lugar por onde {suspects} passou hoje.',
  },
  'clue.fact.route.own': {
    other: 'Hoje passei {places|by}. Não passei por nenhum outro lugar.',
  },
  'clue.fact.route.note': {
    other: 'Um bilhete aqui diz: hoje {suspects} passou só {places|by}.',
  },
}

const en: Texts = {
  'clue.with-me-afternoon': {
    one: '{suspects} spent the whole afternoon with me. So they did not take the cake.',
    other: '{suspects} spent the whole afternoon with me. So none of them took the cake.',
  },
  'clue.decorating-square': {
    one: 'I saw {suspects} decorating the square the whole time. So they did not take the cake.',
    other: 'I saw {suspects} decorating the square the whole time. So none of them took the cake.',
  },
  'clue.party-photo': {
    one: 'I found a party photo here: {suspects} is in it all afternoon. So they did not take the cake.',
    other:
      'I found a party photo here: {suspects} are in it all afternoon. So none of them took the cake.',
  },
  'clue.ice-cream-line': {
    one: 'A note here says: {suspects} waited in the ice cream line all afternoon. So they did not take the cake.',
    other:
      'A note here says: {suspects} waited in the ice cream line all afternoon. So none of them took the cake.',
  },
  'clue.spent-afternoon-at': {
    one: 'I spent the whole afternoon {places|in}. The cake is not there.',
    other: 'I spent the afternoon {places|in|and}. The cake is in none of those places.',
  },
  'clue.nobody-went-in': {
    one: 'Nobody went into {places} today. So the cake is not there.',
    other: 'Nobody went into {places|def|or} today. So the cake is in none of those places.',
  },
  'clue.view-from-here': {
    one: 'From here you can see {places}. The cake is not there.',
    other: 'From here you can see {places}. The cake is in none of those places.',
  },
  'clue.map-not-there': {
    other: 'A map here shows that the cake is not {places|in|nor}.',
  },
  'clue.sure-who-took': {
    other: 'I am sure of one thing: the cake was taken by {suspects|def|or}.',
  },
  'clue.saw-from-far': {
    other: 'From far away, I saw who ran off with the cake: it was {suspects|def|or}.',
  },
  'clue.footprints-here': {
    other: 'There are footprints here: the cake was taken by {suspects|def|or}.',
  },
  'clue.note-who-took': {
    other: 'A note here says: the cake was taken by {suspects|def|or}.',
  },
  'clue.sure-where': {
    other: 'I am sure: the cake is {places|in|or}.',
  },
  'clue.cake-went-by': {
    other: 'I saw the cake go by from far away. It is {places|in|or}.',
  },
  'clue.crumb-trail': {
    other: 'A trail of crumbs starts here: the cake is {places|in|or}.',
  },
  'clue.hiding-map': {
    other: 'A map here marks the possible hiding places: the cake is {places|in|or}.',
  },
  'clue.love-carrot-cake': { other: 'I love carrot cake with chocolate frosting!' },
  'clue.lovely-day': { other: 'Today is a lovely day for a party.' },
  'clue.smells-cinnamon': { other: '{source} smells of cinnamon.' },
  'clue.colorful-flags': { other: 'There are colorful flags all over {source}.' },
  // ---- new dynamic (docs/new-dynamics.md): trait clues ----
  'clue.trait.hat.has': {
    other: 'I saw someone in a hat running off with the cake. The thief wears a hat or cap.',
  },
  'clue.trait.hat.lacks': {
    other: "The sun was on the thief's head. The thief does not wear a hat or cap.",
  },
  'clue.trait.glasses.has': {
    other: 'I found a glasses mark on the window. The thief wears glasses.',
  },
  'clue.trait.glasses.lacks': {
    other: "I saw the thief's face, with nothing over the eyes. The thief does not wear glasses.",
  },
  'clue.trait.animal.has': {
    other: 'I found animal footprints around the table. The thief is an animal.',
  },
  'clue.trait.animal.lacks': {
    other: 'The thief opened the door by hand. It was not an animal.',
  },
  'clue.trait.wheels.has': {
    other: 'I saw little wheel marks on the floor near the cake. The thief rides on wheels.',
  },
  'clue.trait.wheels.lacks': {
    other:
      'Near the cake there were only footprints, no wheel marks. The thief does not ride on wheels.',
  },
  'clue.trait.dirt-hands.has': {
    other: 'There was dirt on the cloth over the cake. The thief had dirt on their hands.',
  },
  'clue.trait.dirt-hands.lacks': {
    other: 'The cloth over the cake was clean. The thief had no dirt on their hands.',
  },
  'clue.trait.apron.has': {
    other: 'I found an apron button near the cake. The thief wears an apron or coat.',
  },
  'clue.trait.apron.lacks': {
    other: "I saw the thief's clothes. No apron and no coat.",
  },
  'clue.trait.bag.has': {
    other: 'The cake vanished all at once, inside a bag. The thief has a bag or backpack.',
  },
  'clue.trait.bag.lacks': {
    other: 'The thief carried the cake with both hands. No bag and no backpack.',
  },
  'clue.trait.bow.has': {
    other: 'I found a colorful ribbon near the cake. The thief wears a bow or scarf.',
  },
  'clue.trait.bow.lacks': {
    other: 'I saw the thief from behind. No bow and no scarf.',
  },
  'clue.trait.reach-high.has': {
    other: 'The cake was on a high shelf. The thief reaches high places.',
  },
  'clue.trait.reach-high.lacks': {
    other: 'The thief had to climb on a stool. The thief does not reach high places.',
  },
  'clue.trait.roof.has': {
    other: 'The cake got no sun and no rain. It is in a place with a roof.',
  },
  'clue.trait.roof.lacks': {
    other: 'A dry leaf fell on the cake. It is in a place without a roof.',
  },
  'clue.trait.food-smell.has': {
    other: 'The cake smells of other food. It is in a place that smells of food.',
  },
  'clue.trait.food-smell.lacks': {
    other: 'The cake only smells of cake. It is not in a place that smells of food.',
  },
  'clue.trait.books.has': {
    other: 'There was paper dust on the cake box. It is in a place with books and papers.',
  },
  'clue.trait.books.lacks': {
    other: 'Whoever saw the hiding place saw no books. The cake is not in a place with books.',
  },
  'clue.trait.noisy.has': {
    other: 'I heard a lot of noise near the hiding place. The cake is in a noisy place.',
  },
  'clue.trait.noisy.lacks': {
    other: 'The hiding place is very quiet. The cake is not in a noisy place.',
  },
  'clue.trait.grass.has': {
    other: 'I found grass stuck to the cake box. It is in a place with grass.',
  },
  'clue.trait.grass.lacks': {
    other: 'The cake box has no grass at all. It is not in a place with grass.',
  },
  'clue.trait.water.has': {
    other: 'The cake box is wet. It is in a place with water.',
  },
  'clue.trait.water.lacks': {
    other: 'The cake box is very dry. It is not in a place with water.',
  },
  'clue.trait.benches.has': {
    other: 'Someone sat on a bench to hide the cake. It is in a place with benches.',
  },
  'clue.trait.benches.lacks': {
    other:
      'There was nowhere to sit near the hiding place. The cake is not in a place with benches.',
  },
  // Investigator (clear clues): only the finding, plain, without naming the trait
  'clue.trait.hat.has.clear': { other: 'I saw someone in a hat running off with the cake.' },
  'clue.trait.hat.lacks.clear': { other: "The sun was on the thief's bare head." },
  'clue.trait.glasses.has.clear': { other: 'I found a glasses mark on the window.' },
  'clue.trait.glasses.lacks.clear': { other: "I saw the thief's face, with no glasses." },
  'clue.trait.animal.has.clear': { other: 'I found animal footprints around the table.' },
  'clue.trait.animal.lacks.clear': { other: 'The thief opened the door by hand.' },
  'clue.trait.wheels.has.clear': { other: 'I saw little wheel marks on the floor near the cake.' },
  'clue.trait.wheels.lacks.clear': {
    other: 'Near the cake there were only footprints, no wheel marks.',
  },
  'clue.trait.dirt-hands.has.clear': { other: 'There was dirt on the cloth over the cake.' },
  'clue.trait.dirt-hands.lacks.clear': {
    other: 'The cloth over the cake was clean, with no dirt.',
  },
  'clue.trait.apron.has.clear': { other: 'I found an apron button near the cake.' },
  'clue.trait.apron.lacks.clear': { other: "I saw the thief's clothes: no apron and no coat." },
  'clue.trait.bag.has.clear': { other: 'The cake vanished all at once, inside a bag.' },
  'clue.trait.bag.lacks.clear': {
    other: 'The thief carried the cake with both hands, with no bag.',
  },
  'clue.trait.bow.has.clear': { other: 'I found a colorful ribbon near the cake.' },
  'clue.trait.bow.lacks.clear': { other: 'I saw the thief from behind: no bow and no scarf.' },
  'clue.trait.reach-high.has.clear': { other: 'The cake was on a high shelf.' },
  'clue.trait.reach-high.lacks.clear': { other: 'The thief had to climb on a stool.' },
  'clue.trait.roof.has.clear': { other: 'The cake got no sun and no rain.' },
  'clue.trait.roof.lacks.clear': { other: 'A dry leaf fell on the cake.' },
  'clue.trait.food-smell.has.clear': { other: 'The cake smells of other food.' },
  'clue.trait.food-smell.lacks.clear': { other: 'The cake only smells of cake.' },
  'clue.trait.books.has.clear': { other: 'There was paper dust on the cake box.' },
  'clue.trait.books.lacks.clear': { other: 'Whoever saw the hiding place saw no books.' },
  'clue.trait.noisy.has.clear': { other: 'I heard a lot of noise near the hiding place.' },
  'clue.trait.noisy.lacks.clear': { other: 'The hiding place is very quiet.' },
  'clue.trait.grass.has.clear': { other: 'I found grass stuck to the cake box.' },
  'clue.trait.grass.lacks.clear': { other: 'The cake box has no grass at all.' },
  'clue.trait.water.has.clear': { other: 'The cake box is wet.' },
  'clue.trait.water.lacks.clear': { other: 'The cake box is very dry.' },
  'clue.trait.benches.has.clear': { other: 'Someone sat on a bench to hide the cake.' },
  'clue.trait.benches.lacks.clear': { other: 'There was nowhere to sit near the hiding place.' },
  // Expert and Legend (mysterious clues): only the finding, without naming the trait
  'clue.trait.hat.has.mystery': {
    other: 'On the wall, I saw the shadow of someone with a brim on their head.',
  },
  'clue.trait.hat.lacks.mystery': { other: "The wind messed up all the thief's hair." },
  'clue.trait.glasses.has.mystery': { other: 'I found a small round lens near the cake.' },
  'clue.trait.glasses.lacks.mystery': {
    other: "I saw the thief's eyes clearly, with nothing in front of them.",
  },
  'clue.trait.animal.has.mystery': {
    other: 'I found fur, feathers and little paw prints on the tablecloth.',
  },
  'clue.trait.animal.lacks.mystery': { other: 'The thief opened the door by turning the knob.' },
  'clue.trait.wheels.has.mystery': {
    other: 'On the dirt floor, there were two thin straight lines.',
  },
  'clue.trait.wheels.lacks.mystery': { other: 'On the floor, only footprints, no straight lines.' },
  'clue.trait.dirt-hands.has.mystery': { other: 'The cloth over the cake smells of wet soil.' },
  'clue.trait.dirt-hands.lacks.mystery': { other: 'The cloth over the cake is still spotless.' },
  'clue.trait.apron.has.mystery': {
    other: 'Near the cake, I found a cloth pocket from work clothes.',
  },
  'clue.trait.apron.lacks.mystery': { other: 'The thief was wearing going-out clothes.' },
  'clue.trait.bag.has.mystery': {
    other: 'The cake vanished all at once, without dropping a single crumb.',
  },
  'clue.trait.bag.lacks.mystery': {
    other: 'Crumbs fell all along the way, as if the cake was carried in arms.',
  },
  'clue.trait.bow.has.mystery': { other: 'I found a colorful ribbon on the floor near the cake.' },
  'clue.trait.bow.lacks.mystery': { other: 'I saw the thief from behind, with nothing tied on.' },
  'clue.trait.reach-high.has.mystery': {
    other: 'The cake was on a high shelf, and nobody used a ladder.',
  },
  'clue.trait.reach-high.lacks.mystery': { other: 'I found a stool dragged up to the cake shelf.' },
  'clue.trait.roof.has.mystery': { other: 'The cake got no sun and no rain.' },
  'clue.trait.roof.lacks.mystery': { other: 'A dry leaf fell on top of the cake.' },
  'clue.trait.food-smell.has.mystery': { other: 'The cake now smells of bread and fruit.' },
  'clue.trait.food-smell.lacks.mystery': { other: 'The cake only smells of cake.' },
  'clue.trait.books.has.mystery': { other: 'There was paper dust on the cake box.' },
  'clue.trait.books.lacks.mystery': { other: 'Not a single sheet of paper touched the cake box.' },
  'clue.trait.noisy.has.mystery': { other: 'Near the hiding place, I heard shouts and whistles.' },
  'clue.trait.noisy.lacks.mystery': {
    other: 'The hiding place is so quiet you could hear a cricket.',
  },
  'clue.trait.grass.has.mystery': { other: 'I found grass stuck to the cake box.' },
  'clue.trait.grass.lacks.mystery': { other: 'The cake box has not a single green blade.' },
  'clue.trait.water.has.mystery': { other: 'The cake box is wet.' },
  'clue.trait.water.lacks.mystery': { other: 'The cake box is completely dry.' },
  'clue.trait.benches.has.mystery': { other: 'I found the cake box under a wooden seat.' },
  'clue.trait.benches.lacks.mystery': {
    other: 'Whoever hid the cake stood the whole time, with nowhere to rest.',
  },
  // leads: point to where a helpful clue is; they rule nothing out
  'clue.lead-place': { other: 'I saw someone moving something {places|in}. It is worth a look.' },
  'clue.lead-suspect': { other: 'I think {suspects} saw something. It is worth asking.' },
  // ---- v1.1 (docs/v1.1-proposal.md) ----
  // leads with the question: point to the answer of one of the suspect's two questions
  'clue.lead-suspect.who': {
    other: 'I think {suspects} saw something. It is worth asking if they saw anyone.',
  },
  'clue.lead-suspect.where': {
    other: 'I think {suspects} knows something. It is worth asking where they were today.',
  },
  // clues that combine: alone they rule nothing out; the link and the fact together close a group
  // suspect pair: whoever took the cake went by place P + who went by P today
  'clue.link.culprit-visited.witness': {
    other: 'I was {places|in} and saw whoever took the cake go by.',
  },
  'clue.link.culprit-visited.note': {
    other: 'A note here says: whoever took the cake went {places|by}.',
  },
  'clue.fact.visitors.guestbook': {
    other: "This is the visitors' book {places|of}. Today only {suspects} came by here.",
  },
  'clue.fact.visitors.poster': {
    other: 'A poster here shows who went {places|by} today: only {suspects}.',
  },
  // place pair: the cake is somewhere X went by + where X went today
  'clue.link.hideout-on-route.witness': {
    other: 'I am sure: the cake is somewhere {suspects} went by today.',
  },
  'clue.link.hideout-on-route.note': {
    other: 'A note here says: the cake is somewhere {suspects} went by today.',
  },
  'clue.fact.route.own': {
    other: 'Today I went {places|by}. I went nowhere else.',
  },
  'clue.fact.route.note': {
    other: 'A note here says: today {suspects} went only {places|by}.',
  },
}

export const clueTexts: Readonly<Record<Locale, Texts>> = { 'pt-BR': ptBR, en }
