// Símbolos do cadeado do acampamento (v1.4), na ordem em que o tema os entrega ao motor. Nomes
// em ui.ts (`symbol.ID`), desenhos em apps/web. Estrela e lua repetem os desenhos do bolo.
export const campSymbols = ['star', 'moon', 'leaf', 'fish', 'tent', 'pinecone'] as const
export type CampSymbol = (typeof campSymbols)[number]
