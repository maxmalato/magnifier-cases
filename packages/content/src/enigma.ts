// Enigmas da v1.2 (docs/v1.2-proposal.md): o que é texto fica aqui. O motor sorteia a ordem dos
// pedaços, os formatos dos rasgos e as sequências do cadeado; o conteúdo corta o texto da pista
// e dá nome aos símbolos.
import type { Locale } from './i18n.ts'
import { themeText } from './format.ts'

/** Símbolos do cadeado, na ordem em que o motor os conhece (desenhos em apps/web). */
export const enigmaSymbols = ['cake', 'candle', 'star', 'moon', 'flower', 'balloon'] as const
export type EnigmaSymbol = (typeof enigmaSymbols)[number]

/** Nome do símbolo no idioma pedido ("Estrela", "Star"). */
export const symbolName = (symbol: EnigmaSymbol, locale: Locale): string =>
  themeText(`symbol.${symbol}`, locale)

/**
 * Corta o texto da pista em `parts` pedaços para o bilhete rasgado, sempre entre palavras e com
 * tamanhos parecidos (pelo número de letras). O pedaço 1 é o começo do texto, em qualquer
 * idioma: por isso a ordem certa é a mesma em todos os aparelhos. Juntar os pedaços com um
 * espaço devolve o texto (com os espaços normalizados).
 */
export function splitNote(text: string, parts: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  if (!Number.isInteger(parts) || parts < 1) throw new RangeError(`pedaços inválidos: ${parts}`)
  if (words.length < parts)
    throw new RangeError(`texto curto demais para ${parts} pedaços: ${words.length} palavras`)
  // escolhe os cortes um a um: cada pedaço fica perto do tamanho ideal do que falta, deixando
  // pelo menos uma palavra para cada pedaço seguinte
  const pieces: string[] = []
  let start = 0
  for (let piece = 0; piece < parts - 1; piece++) {
    const rest = words.slice(start)
    const restLength = rest.join(' ').length
    const target = restLength / (parts - piece)
    const maxEnd = words.length - (parts - piece - 1)
    let end = start + 1
    let best = Math.abs(words.slice(start, end).join(' ').length - target)
    for (let e = start + 2; e <= maxEnd; e++) {
      const gap = Math.abs(words.slice(start, e).join(' ').length - target)
      if (gap >= best) break
      best = gap
      end = e
    }
    pieces.push(words.slice(start, end).join(' '))
    start = end
  }
  pieces.push(words.slice(start).join(' '))
  return pieces
}
