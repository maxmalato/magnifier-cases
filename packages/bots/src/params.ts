// Parâmetros dos bots (regras, seção 9; spec, seção 9). Todos são (inicial): o bot casual é
// calibrado com partidas reais na Etapa 8. Validados por schema; mudar é mudar o JSON.
// Desde 14/12/2026 o bot casual representa uma equipe casual de jovens e adultos.
import { z } from 'zod'
import raw from '../data/bot-params.json' with { type: 'json' }

const rate = z.number().min(0).max(1)

export const BotParamsSchema = z.object({
  casual: z.object({
    /** Chance de, numa jogada, abrir uma carta qualquer em vez da melhor. */
    mistakeRate: rate,
    /** Chance de esquecer as pistas parciais (only-*) ao pensar na jogada. */
    ignorePartialRate: rate,
    /** Chance de acusar cedo quando restam poucas duplas. */
    earlyAccuseRate: rate,
    /** "Poucas duplas" para a acusação precoce. */
    earlyAccuseMaxPairs: z.int().min(1),
    /** Chance de, numa jogada, não entender as pistas misteriosas (Perito e Lenda). */
    misreadMysteryRate: rate,
    /** Chance de, numa jogada, não ligar as pistas que se combinam (v1.1). */
    missPairRate: rate,
    // ---- enigmas (v1.2, docs/v1.2-proposal.md, seção 4) ----
    /** Chance de montar o bilhete rasgado; se não, erra e acaba pulando. */
    noteSolveRate: rate,
    /** Chance de abrir o cadeado de símbolos; se não, erra e acaba pulando. */
    lockSolveRate: rate,
    /** Tentativas erradas antes de pular o enigma que não conseguiu resolver. */
    enigmaGiveUpAfter: z.int().min(0),
    // ---- prova do caso (v1.3, docs/v1.3-proposal.md, seção 2) ----
    /** Chance de provar o caso na acusação quando há evidência na maleta (o ideal sempre prova). */
    proveRate: rate,
  }),
  /** Como o bot estima o valor de abrir uma carta (só com a visão pública e os dados do nível). */
  model: z.object({
    /** Fração média do elenco que tem uma característica (tamanho do grupo de um indício). */
    traitShare: rate,
    /** Peso extra para abrir uma carta apontada por uma pista-guia já aberta. */
    leadBonus: z.number().min(1),
    /**
     * Peso extra para abrir a carta que provavelmente completa um par já começado (v1.1): o
     * lugar citado numa ligação "quem levou passou por P" ou a rota de quem aparece em "o bolo
     * está por onde X passou".
     */
    pairBonus: z.number().min(1),
    /**
     * Peso extra para abrir um lugar com enigma visível (v1.2, decisão de 18/12/2026): a pista
     * atrás dele é sempre útil e, quando dá, uma das que bastam.
     */
    enigmaBonus: z.number().min(1),
  }),
  random: z.object({
    /** O bot aleatório acusa quando restam até tantas duplas (ou na última ação). */
    accuseMaxPairs: z.int().min(1),
  }),
})
export type BotParams = z.infer<typeof BotParamsSchema>

export const botParams: BotParams = BotParamsSchema.parse(raw)
