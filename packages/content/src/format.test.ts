import { describe, expect, it } from 'vitest'
import { forms } from './format.ts'
import { themeKit } from './kit.ts'
import { themeTexts } from './party-cake/ui.ts'
import { locales } from './i18n.ts'
import { partyCake } from './party-cake/theme.ts'

// o caso original (bolo): os textos esperados abaixo são os dele
const { formatItem, formatList, nameOf, renderClue, renderText, themeText, titleOf } =
  themeKit('party-cake')
const allIds = [...partyCake.suspects, ...partyCake.places].map((i) => i.id)

describe('formatadores de concordância', () => {
  it('artigos em PT-BR pelo gênero', () => {
    expect(formatItem('bakery', 'pt-BR')).toBe('a Padaria')
    expect(formatItem('bakery', 'pt-BR', 'of')).toBe('da Padaria')
    expect(formatItem('bakery', 'pt-BR', 'in')).toBe('na Padaria')
    expect(formatItem('bakery', 'pt-BR', 'to')).toBe('à Padaria')
    expect(formatItem('bandstand', 'pt-BR')).toBe('o Coreto')
    expect(formatItem('bandstand', 'pt-BR', 'of')).toBe('do Coreto')
    expect(formatItem('bandstand', 'pt-BR', 'in')).toBe('no Coreto')
    expect(formatItem('bandstand', 'pt-BR', 'to')).toBe('ao Coreto')
    expect(formatItem('miss-lucia', 'pt-BR')).toBe('a Dona Lúcia')
    expect(formatItem('baker-ze', 'pt-BR', 'of')).toBe('do Seu Zé')
    expect(formatItem('square', 'pt-BR', 'in')).toBe('na Praça')
    expect(formatItem('bakery', 'pt-BR', 'by')).toBe('pela Padaria')
    expect(formatItem('bandstand', 'pt-BR', 'by')).toBe('pelo Coreto')
  })

  it('artigos em inglês', () => {
    expect(formatItem('bakery', 'en')).toBe('the Bakery')
    expect(formatItem('bakery', 'en', 'in')).toBe('at the Bakery')
    expect(formatItem('lucia-backyard', 'en', 'in')).toBe("at Lúcia's Backyard")
    expect(formatItem('baker-ze', 'en')).toBe('Mr. Zé')
    expect(formatItem('bakery', 'en', 'by')).toBe('by the Bakery')
  })

  it('listas nos dois idiomas', () => {
    const three = ['bakery', 'school', 'bandstand']
    expect(formatList(three, 'pt-BR')).toBe('a Padaria, a Escola e o Coreto')
    expect(formatList(three, 'pt-BR', 'in', 'or')).toBe('na Padaria, na Escola ou no Coreto')
    expect(formatList(three.slice(0, 2), 'pt-BR', 'in', 'nor')).toBe('na Padaria nem na Escola')
    expect(formatList(three, 'en')).toBe('the Bakery, the School and the Bandstand')
    expect(formatList(three.slice(0, 2), 'en', 'in', 'nor')).toBe('at the Bakery or at the School')
    expect(formatList(three, 'pt-BR', 'by')).toBe('pela Padaria, pela Escola e pelo Coreto')
    expect(formatList(['bakery'], 'en')).toBe('the Bakery')
    expect(formatList([], 'en')).toBe('')
  })

  it('todo item do elenco tem nome e título nos dois idiomas, em todas as formas', () => {
    for (const locale of locales) {
      for (const id of [...allIds, 'square']) {
        expect(nameOf(id, locale).length).toBeGreaterThan(0)
        expect(titleOf(id, locale).startsWith(nameOf(id, locale))).toBe(true)
        for (const form of forms) expect(formatItem(id, locale, form)).toContain(nameOf(id, locale))
      }
    }
  })

  it('item desconhecido é erro', () => {
    expect(() => nameOf('nobody', 'en')).toThrow()
  })
})

describe('textos das pistas', () => {
  it('v1.1: o exemplo da proposta vira texto nos dois idiomas', () => {
    const route = { places: ['bakery', 'school', 'bandstand'], suspects: ['skater-bia'] }
    const visitors = { places: ['fair'], suspects: ['skater-bia', 'mail-tiao', 'vet-caio'] }
    const text = (key: string, slots: Record<string, string[]>, locale: 'pt-BR' | 'en') =>
      renderClue({ textKey: key, slots }, locale)
    expect(text('clue.link.culprit-visited.note', { places: ['fair'] }, 'pt-BR')).toBe(
      'Um bilhete aqui diz: quem levou o bolo passou pela Feira.',
    )
    expect(text('clue.fact.visitors.poster', visitors, 'pt-BR')).toBe(
      'Um cartaz aqui mostra quem passou pela Feira hoje: só a Bia, o Tião e o Dr. Caio.',
    )
    expect(text('clue.fact.route.own', route, 'pt-BR')).toBe(
      'Hoje passei pela Padaria, pela Escola e pelo Coreto. Não passei por nenhum outro lugar.',
    )
    expect(text('clue.fact.route.note', route, 'en')).toBe(
      'A note here says: today Bia went only by the Bakery, by the School and by the Bandstand.',
    )
    expect(renderText('{places|by|or}', { places: ['fair', 'bandstand'] }, 'pt-BR')).toBe(
      'Pela Feira ou pelo Coreto',
    )
  })

  it('um e vários itens escolhem a frase certa', () => {
    const one = {
      textKey: 'clue.with-me-afternoon',
      slots: { source: ['baker-ze'], suspects: ['miss-lucia'] },
    }
    expect(renderClue(one, 'pt-BR')).toBe(
      'A Dona Lúcia passou a tarde toda comigo. Então não levou o bolo.',
    )
    const two = {
      ...one,
      slots: { source: ['baker-ze'], suspects: ['miss-lucia', 'teacher-rita'] },
    }
    expect(renderClue(two, 'pt-BR')).toBe(
      'A Dona Lúcia e a Profª Rita passaram a tarde toda comigo. Então não levaram o bolo.',
    )
    expect(renderClue(two, 'en')).toBe(
      'Miss Lúcia and Teacher Rita spent the whole afternoon with me. So none of them took the cake.',
    )
  })

  it('pistas de grupo usam "ou" e lugares levam a preposição certa', () => {
    const card = {
      textKey: 'clue.crumb-trail',
      slots: { source: ['school'], places: ['school', 'bandstand'] },
    }
    expect(renderClue(card, 'pt-BR')).toBe(
      'Daqui sai um rastro de migalhas: o bolo está na Escola ou no Coreto.',
    )
    expect(renderClue(card, 'en')).toBe(
      'A trail of crumbs starts here: the cake is at the School or at the Bandstand.',
    )
  })

  it('ruído pode citar a própria origem', () => {
    const card = { textKey: 'clue.smells-cinnamon', slots: { source: ['bakery'] } }
    expect(renderClue(card, 'pt-BR')).toBe('A Padaria cheira a canela.')
    expect(renderClue(card, 'en')).toBe('The Bakery smells of cinnamon.')
  })
})

describe('textos do tema', () => {
  it('revelação com concordância nos dois idiomas', () => {
    expect(themeText('theme.revealCulprit', 'pt-BR', { culprit: ['dog-biscuit'] })).toBe(
      'Foi o Biscoito!',
    )
    expect(themeText('theme.revealCulprit', 'en', { culprit: ['dog-biscuit'] })).toBe(
      'It was Biscuit!',
    )
    expect(themeText('theme.revealHideout', 'pt-BR', { hideout: ['lucia-backyard'] })).toBe(
      'O bolo estava no Quintal da Lúcia.',
    )
    expect(themeText('theme.revealHideout', 'en', { hideout: ['bakery'] })).toBe(
      'The cake was at the Bakery.',
    )
  })

  it('os dois idiomas têm as mesmas chaves e marcadores', () => {
    const marks = (t: string) => [...t.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort()
    expect(Object.keys(themeTexts.en).sort()).toEqual(Object.keys(themeTexts['pt-BR']).sort())
    for (const [key, text] of Object.entries(themeTexts['pt-BR']))
      expect(marks(themeTexts.en[key] ?? '')).toEqual(marks(text))
  })
})
