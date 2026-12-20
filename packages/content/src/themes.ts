// Registro dos casos (temas) do jogo (v1.4, docs/v1.4-proposal.md). Cada caso junta a ficha do
// motor (elenco, características, modelos de pista e símbolos) e os textos em PT-BR e inglês.
// Um caso novo entra aqui; a interface, o servidor e a simulação recebem o caso pelo id.
import { dailySeed, type LevelId, type ThemePack } from '@magnifier-cases/engine'
import { campNames } from './camp-lantern/names.ts'
import { campClueTexts } from './camp-lantern/texts.ts'
import { campLantern } from './camp-lantern/theme.ts'
import { campThemeTexts } from './camp-lantern/ui.ts'
import type { Locale } from './i18n.ts'
import { names, type Noun } from './party-cake/names.ts'
import { clueTexts, type ClueText } from './party-cake/texts.ts'
import { partyCake } from './party-cake/theme.ts'
import { themeTexts } from './party-cake/ui.ts'

/** Tudo o que um caso traz: a ficha do motor e os textos nos dois idiomas. */
export interface ThemeContent {
  readonly pack: ThemePack
  /** Nomes do elenco e da Praça (`place.square`). */
  readonly names: Readonly<Record<Locale, Readonly<Record<string, Noun>>>>
  /** Textos dos modelos de pista (`clue.*`). */
  readonly clueTexts: Readonly<Record<Locale, Readonly<Record<string, ClueText>>>>
  /** Textos do caso para a interface e a história (`theme.*`, `story.*`, `symbol.*`...). */
  readonly texts: Readonly<Record<Locale, Readonly<Record<string, string>>>>
}

/** Os casos, na ordem em que aparecem na escolha do lobby. */
export const themeIds = ['party-cake', 'camp-lantern'] as const
export type ThemeId = (typeof themeIds)[number]

/** O caso original (v1): salas e aparelhos que não dizem o caso ficam nele. */
export const defaultThemeId: ThemeId = 'party-cake'

export const themes: Readonly<Record<ThemeId, ThemeContent>> = {
  'party-cake': { pack: partyCake, names, clueTexts, texts: themeTexts },
  'camp-lantern': {
    pack: campLantern,
    names: campNames,
    clueTexts: campClueTexts,
    texts: campThemeTexts,
  },
}

export const isThemeId = (value: unknown): value is ThemeId =>
  typeof value === 'string' && (themeIds as readonly string[]).includes(value)

/** O caso pedido, ou o original quando o id falta ou é desconhecido (visão antiga, sala antiga). */
export const themeIdOr = (value: unknown): ThemeId => (isThemeId(value) ? value : defaultThemeId)

/**
 * Semente do desafio do dia do caso. O caso original vai sem id, para a semente do bolo continuar
 * a mesma da v1.3 (decisão de 19/12/2026); os outros casos entram na conta pelo id.
 */
export const themeDailySeed = (date: string, level: LevelId, themeId: ThemeId): number =>
  dailySeed(date, level, themeId === defaultThemeId ? undefined : themeId)
