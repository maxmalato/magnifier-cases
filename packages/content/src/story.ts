// Revelação contada como história (v1.3, docs/v1.3-proposal.md, seção 4). O motor entrega
// só fatos (`Reveal.story`); aqui viram de 3 a 5 frases curtas, na ordem: por quê, por onde,
// onde, como a equipe descobriu e fim. Toda frase sai dos fatos: nada é inventado.
import type { Phase, Reveal } from '@magnifier-cases/engine'
import { renderText } from './format.ts'
import type { Locale } from './i18n.ts'
import type { ThemeContent } from './themes.ts'

/** Fase de fim de partida (a história só existe depois do fim). */
export type EndPhase = Exclude<Phase, 'playing'>

const JOIN_AND: Record<Locale, string> = { 'pt-BR': 'e', en: 'and' }

function template(theme: ThemeContent, key: string, locale: Locale): string {
  const text = theme.texts[locale][key]
  if (text === undefined) throw new RangeError(`texto do tema sem tradução: ${key}`)
  return text
}

/** Nomes das evidências em minúsculas, ligados por "e": "fita colorida e caixa molhada". */
function evidenceList(theme: ThemeContent, traits: readonly string[], locale: Locale): string {
  const parts = traits.map((trait) =>
    template(theme, `evidence.${trait}`, locale).toLocaleLowerCase(locale),
  )
  if (parts.length <= 1) return parts[0] ?? ''
  return `${parts.slice(0, -1).join(', ')} ${JOIN_AND[locale]} ${parts.at(-1)}`
}

/**
 * As frases da história, prontas para mostrar. `time` é o relógio da partida no fim ("16:30"),
 * usado só na vitória. {evidence} e {time} não são ids do elenco: entram antes dos formatadores.
 */
export function storyLines(
  theme: ThemeContent,
  reveal: Pick<Reveal, 'solution' | 'story'>,
  phase: EndPhase,
  locale: Locale,
  time: string,
): string[] {
  const { culpritId: suspectId, hideoutId: placeId } = reveal.solution
  const { culpritRoute, hideoutTrait, evidence, missedSource } = reveal.story
  const slots: Record<string, readonly string[]> = {
    culprit: [suspectId],
    hideout: [placeId],
    places: culpritRoute,
    source: missedSource ? [missedSource.id] : [],
  }
  const line = (key: string, fill: Readonly<Record<string, string>> = {}) => {
    const raw = template(theme, key, locale).replace(/\{(evidence|time)\}/g, (_m, name: string) => {
      const value = fill[name]
      if (value === undefined) throw new RangeError(`marcador sem valor: {${name}} em ${key}`)
      return value
    })
    return renderText(theme, raw, slots, locale, key)
  }

  const lines = [line(`motive.${suspectId}`)]
  if (culpritRoute.length > 0) lines.push(line('story.route'))
  const hideoutKey = `story.hideout.${hideoutTrait ?? ''}`
  lines.push(line(hideoutTrait && theme.texts[locale][hideoutKey] ? hideoutKey : 'story.hideout'))
  if (evidence.length > 0)
    lines.push(
      line('story.found', {
        evidence: evidenceList(
          theme,
          evidence.map((e) => e.trait),
          locale,
        ),
      }),
    )
  else if (missedSource) lines.push(line('story.missed'))
  lines.push(line(`story.end.${phase}`, { time }))
  return lines
}
