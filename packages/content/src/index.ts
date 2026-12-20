// Conteúdo do jogo: os casos (temas) com elenco e modelos de pista, textos PT-BR e EN e
// formatadores de concordância. v1.4: os textos dependem do caso; peça o kit do caso da partida
// com `themeKit(view.themeId)`.
export { appName, locales, type Locale } from './i18n.ts'
export {
  defaultThemeId,
  isThemeId,
  themeDailySeed,
  themeIdOr,
  themeIds,
  themes,
  type ThemeContent,
  type ThemeId,
} from './themes.ts'
export { themeKit, type ThemeKit } from './kit.ts'
export type { Noun } from './party-cake/names.ts'
export type { ClueText } from './party-cake/texts.ts'
export { forms, joiners, type Form, type Joiner } from './format.ts'
export { tutorial } from './party-cake/tutorial.ts'
export { type EndPhase } from './story.ts'
export { splitNote } from './enigma.ts'
