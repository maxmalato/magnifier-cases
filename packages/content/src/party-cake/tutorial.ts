// Partida de treino ("Como jogar"): o mistério é sempre o mesmo, gerado pelo motor a partir
// desta semente, no nível Aprendiz. A semente foi escolhida porque o caminho mais curto até a
// resposta é didático: 3 interrogatórios e 1 lugar para investigar (5 ações), e as 4 pistas são
// indícios por característica (com "tem" e "não tem", de suspeitos e de lugares), cada um
// riscando 2 itens do caderno. Na v1.1 (duas perguntas por suspeito), a semente também faz a
// equipe voltar a um suspeito para a outra pergunta. Um teste em apps/web confere o formato; se o
// gerador mudar, o teste avisa para escolher outra semente.
//
// v1.2: a pista do lugar que o treino investiga fica num bilhete rasgado de 3 pedaços, sempre o
// mesmo (para o caminho do treino não mudar, o bilhete entra depois de gerar o mistério). Os
// pedaços aparecem embaralhados (B, A, C na leitura) e as bordas se encaixam.
import type { Enigma, LevelId } from '@magnifier-cases/engine'

/** O treino é sempre no caso original, o bolo (v1.4, decisão de 19/12/2026). */
export const tutorial: {
  readonly themeId: 'party-cake'
  readonly level: LevelId
  readonly seed: number
  readonly note: Enigma
} = {
  themeId: 'party-cake',
  level: 'apprentice',
  seed: 510,
  note: {
    puzzle: {
      kind: 'note',
      pieces: [
        { part: 1, top: 'zigzag', bottom: 'teeth' },
        { part: 0, top: 'straight', bottom: 'zigzag' },
        { part: 2, top: 'teeth', bottom: 'straight' },
      ],
    },
    answer: [1, 0, 2],
  },
}
