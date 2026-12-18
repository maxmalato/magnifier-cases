// Símbolos do cadeado (v1.2), na ordem em que o tema os entrega ao motor. Arquivo à parte para o
// tema (theme.ts) e os textos (enigma.ts) usarem sem importar um ao outro. Nomes em ui.ts
// (`symbol.ID`), desenhos em apps/web.
export const enigmaSymbols = ['cake', 'candle', 'star', 'moon', 'flower', 'balloon'] as const
export type EnigmaSymbol = (typeof enigmaSymbols)[number]
