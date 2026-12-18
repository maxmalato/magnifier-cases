// Textos do tema que aparecem na interface (fora das pistas). Mesmos marcadores e formas das
// pistas: {culprit}, {hideout|in}. Os textos gerais da interface ficam em apps/web.
import type { Locale } from '../i18n.ts'

type Texts = Readonly<Record<string, string>>

const ptBR: Texts = {
  'theme.title': 'O bolo da festa sumiu!',
  'theme.intro':
    'Alguém levou o bolo de cenoura e escondeu no bairro. Descubram quem pegou e onde está antes da festa.',
  'theme.accuseQuestion': 'Quem pegou o bolo? E onde está?',
  // v1.1: as duas perguntas do interrogatório
  'theme.question.who': 'Viu alguém?',
  'theme.question.whoHint': 'A resposta pode falar de quem levou o bolo.',
  'theme.question.where': 'Onde você esteve hoje?',
  'theme.question.whereHint': 'A resposta pode falar de onde está o bolo.',
  // v1.2: enigmas (bilhete rasgado e cadeado de símbolos)
  'theme.enigma.noteTitle': 'Um bilhete rasgado!',
  'theme.enigma.noteIntro': 'A pista está num bilhete rasgado. Montem os pedaços na ordem certa.',
  'theme.enigma.noteSolved': 'Vocês montaram o bilhete!',
  'theme.enigma.lockTitle': 'Uma caixa com cadeado!',
  'theme.enigma.lockIntro': 'A pista está numa caixa trancada. Completem as sequências para abrir.',
  'theme.enigma.lockSolved': 'O cadeado abriu!',
  // símbolos do cadeado (desenhos em apps/web, sempre com o nome ao lado)
  'symbol.cake': 'Bolo',
  'symbol.candle': 'Vela',
  'symbol.star': 'Estrela',
  'symbol.moon': 'Lua',
  'symbol.flower': 'Flor',
  'symbol.balloon': 'Balão',
  'theme.revealCulprit': 'Foi {culprit}!',
  'theme.revealHideout': 'O bolo estava {hideout|in}.',
  'theme.timeoutTitle': 'A festa começou e o bolo não apareceu!',
  'theme.secretTitle': 'Só o jogo sabe a resposta',
  'theme.secretText':
    'O jogo sorteou quem pegou o bolo e onde ele está. Isso fica em segredo até o fim.',
  // nomes das características nas fichas (theme.ts)
  'trait.hat': 'Chapéu ou boné',
  'trait.glasses': 'Óculos',
  'trait.animal': 'É um bicho',
  'trait.wheels': 'Anda sobre rodas',
  'trait.dirt-hands': 'Terra nas mãos',
  'trait.apron': 'Avental ou jaleco',
  'trait.bag': 'Bolsa ou mochila',
  'trait.bow': 'Laço ou lenço',
  'trait.reach-high': 'Alcança lugares altos',
  'trait.roof': 'Tem telhado',
  'trait.food-smell': 'Cheiro de comida',
  'trait.books': 'Livros e papéis',
  'trait.noisy': 'Muito barulho',
  'trait.grass': 'Tem grama',
  'trait.water': 'Tem água',
  'trait.benches': 'Bancos para sentar',
}

const en: Texts = {
  'theme.title': 'The party cake is gone!',
  'theme.intro':
    'Someone took the carrot cake and hid it somewhere in the neighborhood. Find out who took it and where it is before the party.',
  'theme.accuseQuestion': 'Who took the cake? And where is it?',
  // v1.1: the two interrogation questions
  'theme.question.who': 'Did you see anyone?',
  'theme.question.whoHint': 'The answer may be about who took the cake.',
  'theme.question.where': 'Where were you today?',
  'theme.question.whereHint': 'The answer may be about where the cake is.',
  // v1.2: enigmas (torn note and symbol lock)
  'theme.enigma.noteTitle': 'A torn note!',
  'theme.enigma.noteIntro': 'The clue is on a torn note. Put the pieces in the right order.',
  'theme.enigma.noteSolved': 'You put the note back together!',
  'theme.enigma.lockTitle': 'A locked box!',
  'theme.enigma.lockIntro': 'The clue is in a locked box. Complete the patterns to open it.',
  'theme.enigma.lockSolved': 'The lock opened!',
  // lock symbols (drawings in apps/web, always with the name next to them)
  'symbol.cake': 'Cake',
  'symbol.candle': 'Candle',
  'symbol.star': 'Star',
  'symbol.moon': 'Moon',
  'symbol.flower': 'Flower',
  'symbol.balloon': 'Balloon',
  'theme.revealCulprit': 'It was {culprit}!',
  'theme.revealHideout': 'The cake was {hideout|in}.',
  'theme.timeoutTitle': 'The party started and the cake never showed up!',
  'theme.secretTitle': 'Only the game knows the answer',
  'theme.secretText':
    'The game picked who took the cake and where it is. That stays secret until the end.',
  // trait names on the cards (theme.ts)
  'trait.hat': 'Hat or cap',
  'trait.glasses': 'Glasses',
  'trait.animal': 'Is an animal',
  'trait.wheels': 'Rides on wheels',
  'trait.dirt-hands': 'Dirt on hands',
  'trait.apron': 'Apron or coat',
  'trait.bag': 'Bag or backpack',
  'trait.bow': 'Bow or scarf',
  'trait.reach-high': 'Reaches high places',
  'trait.roof': 'Has a roof',
  'trait.food-smell': 'Smells of food',
  'trait.books': 'Books and papers',
  'trait.noisy': 'Very noisy',
  'trait.grass': 'Has grass',
  'trait.water': 'Has water',
  'trait.benches': 'Benches to sit on',
}

export const themeTexts: Readonly<Record<Locale, Texts>> = { 'pt-BR': ptBR, en }
