// Funções de texto já ligadas a um caso (v1.4). A interface, a simulação e os testes pedem o kit do
// caso da partida (`themeKit(view.themeId)`) e usam os nomes de sempre: kit.formatItem(id, locale).
import type { Slots } from '@magnifier-cases/engine'
import { symbolName } from './enigma.ts'
import {
  formatItem,
  formatList,
  nameOf,
  renderClue,
  renderText,
  themeText,
  titleOf,
  type Form,
  type Joiner,
} from './format.ts'
import type { Locale } from './i18n.ts'
import { storyLines } from './story.ts'
import { themeIdOr, themeIds, themes, type ThemeContent, type ThemeId } from './themes.ts'

type Bound<F> = F extends (theme: ThemeContent, ...args: infer A) => infer R
  ? (...args: A) => R
  : never

export interface ThemeKit {
  readonly id: ThemeId
  readonly content: ThemeContent
  /** Nome curto (o das pistas): "Seu Zé", "Lena". */
  readonly nameOf: Bound<typeof nameOf>
  /** Nome completo (o da interface): "Seu Zé, o padeiro". */
  readonly titleOf: Bound<typeof titleOf>
  /** Um item na forma pedida: "na Padaria", "pela Lena". */
  readonly formatItem: Bound<typeof formatItem>
  /** Lista na forma pedida: "na Padaria, na Escola e no Coreto". */
  readonly formatList: Bound<typeof formatList>
  readonly renderText: Bound<typeof renderText>
  /** Texto de uma carta aberta. */
  readonly renderClue: (
    card: { readonly textKey: string; readonly slots: Slots },
    locale: Locale,
  ) => string
  /** Texto do caso para a interface (`theme.*`, `evidence.*`, `trait.*`...). */
  readonly themeText: Bound<typeof themeText>
  /** A revelação contada como história. */
  readonly storyLines: Bound<typeof storyLines>
  /** Nome do símbolo do cadeado. */
  readonly symbolName: Bound<typeof symbolName>
}

function build(id: ThemeId): ThemeKit {
  const content = themes[id]
  return {
    id,
    content,
    nameOf: (item, locale) => nameOf(content, item, locale),
    titleOf: (item, locale) => titleOf(content, item, locale),
    formatItem: (item, locale, form?: Form) => formatItem(content, item, locale, form),
    formatList: (ids, locale, form?: Form, joiner?: Joiner) =>
      formatList(content, ids, locale, form, joiner),
    renderText: (template, slots, locale, where) =>
      renderText(content, template, slots, locale, where),
    renderClue: (card, locale) => renderClue(content, card, locale),
    themeText: (key, locale, slots, values) => themeText(content, key, locale, slots, values),
    storyLines: (reveal, phase, locale, time) => storyLines(content, reveal, phase, locale, time),
    symbolName: (symbol, locale) => symbolName(content, symbol, locale),
  }
}

const kits = Object.fromEntries(themeIds.map((id) => [id, build(id)])) as Record<ThemeId, ThemeKit>

/** O kit do caso. Id desconhecido ou ausente (visão antiga) vira o caso original. */
export const themeKit = (id: unknown): ThemeKit => kits[themeIdOr(id)]
