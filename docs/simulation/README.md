# Simulação

Relatórios da simulação em lote com bots (regras, seção 9; spec, seção 11). Cada relatório tem um `.md` (para ler) e um `.json` (versionado, para comparar).

## Como rodar

```bash
pnpm simulate                                          # 10.000 mistérios por nível e por bot
pnpm simulate --runs 2000 --levels expert,legend       # parcial
pnpm simulate --theme camp-lantern                     # outro caso (v1.4; padrão: party-cake)
pnpm --filter @magnifier-cases/sim simulate --out ../../docs/simulation/AAAA-MM-DD-nome --label "Título"
pnpm simulate:check                                    # versão da CI (2.000, nos dois casos), quebra fora da meta
```

As sementes são fixas (`--seed`, padrão 1): a mesma versão do código e dos dados dá sempre o mesmo resultado. Os três bots jogam os mesmos mistérios. Só o tempo de geração varia com a máquina.

Onde ficam os números:

- Níveis: `packages/engine/data/difficulties.json`.
- Bots casual e aleatório: `packages/bots/data/bot-params.json`.
- Metas: `packages/sim/data/targets.json`.

## Relatórios

| Arquivo | O que é |
| --- | --- |
| `2026-11-25-baseline` | Valores iniciais das regras, antes de qualquer ajuste. |
| `2026-11-25-calibration` | Primeira calibração (só ações e custo da acusação errada). |
| `2026-12-14-new-dynamics` | Nova dinâmica (Etapa 7): indícios por característica, pistas-guia, caderno por nível e limite de acusações no Perito e na Lenda. |
| `2026-12-17-v1-1` | v1.1 (Etapa 9): duas perguntas por suspeito e pistas que se combinam, com a Lenda recalibrada. |
| `2026-12-18-v1-2-enigmas` | v1.2 (Etapa 10): enigmas (bilhete rasgado e cadeado de símbolos). |
| `2026-12-19-v1-3-proof-daily` | v1.3 (Etapa 11): prova do caso e desafio do dia, no caso do bolo. |
| `2026-12-20-v1-4-camp` | v1.4 (Etapa 12): o caso do acampamento, com os mesmos níveis, e o desafio do dia dele. |

## Resumo da v1.4 (20/12/2026)

Critério da proposta: o acampamento usa as mesmas regras, níveis e relógio do bolo, então deve cumprir as mesmas metas e ficar perto do bolo. Nenhum valor mudou: a simulação só confere o caso novo.

10.000 mistérios por nível e por bot, as mesmas sementes. Taxa de vitória (bolo na v1.3 → acampamento):

| Nível | Ideal | Casual | Aleatório | Ideal − aleatório (acampamento) |
| --- | --- | --- | --- | --- |
| Aprendiz | 99,5% → 99,6% | 97,5% → 97,8% | 63,5% → 63,2% | 36,3 pontos |
| Investigador | 92,0% → 92,5% | 87,4% → 86,1% | 38,7% → 38,3% | 54,2 pontos |
| Perito | 88,1% → 88,3% | 81,2% → 81,6% | 43,3% → 42,0% | 46,3 pontos |
| Lenda | 62,0% → 62,6% | 49,5% → 48,6% | 20,5% → 21,0% | 41,6 pontos |

- **Metas:** o bot ideal e a diferença ideal − aleatório cumprem as metas em todos os níveis. A faixa do bot casual continua só aviso, como no bolo (fica acima da faixa nos dois casos).
- **Gerador:** nenhuma falha; de 1,35 a 1,88 tentativas por mistério e até 0,16 ms em média, como no bolo.
- **Prova do caso:** vitórias com selo do bot ideal de 10,4% (Aprendiz) a 49,9% (Lenda), perto do bolo.
- **Desafio do dia:** 365 datas × 4 níveis em cada caso (de 20/12/2026 a 19/12/2027). Nos dois casos, todo desafio gera o mistério, com solução única, a folga do nível e sem repetir entre datas; a geração mais lenta levou 2,7 ms. O bolo mantém as sementes da v1.3.
- **CI:** `pnpm simulate:check` passou a conferir os dois casos (2.000 mistérios por nível e bot e 365 desafios do dia em cada um, cerca de 14 s por caso).

## Resumo da v1.1 (17/12/2026)

Critério: as partidas reais da v1.0 correram bem, sem queixa de dificuldade (decisão de 17/12/2026). Então a v1.1 deve ficar perto da v1.0 nos bots ideal e casual, cumprindo as metas do bot ideal e da diferença ideal − aleatório. Os bots passaram a escolher a pergunta (a resposta só fala do domínio dela), ligam as pistas que se combinam e vão atrás da outra metade de um par começado (`pairBonus`); o casual às vezes não liga as pistas (`missPairRate`).

10.000 mistérios por nível e por bot. Taxa de vitória (v1.0 → v1.1):

| Nível | Ideal | Casual | Aleatório | Ideal − aleatório |
| --- | --- | --- | --- | --- |
| Aprendiz | 99,4% → 99,3% | 96,7% → 97,5% | 73,3% → 68,6% | 30,7 pontos |
| Investigador | 93,9% → 91,4% | 87,8% → 86,7% | 50,0% → 42,5% | 48,9 pontos |
| Perito | 84,9% → 87,5% | 79,5% → 81,1% | 54,6% → 47,2% | 40,3 pontos |
| Lenda | 59,2% → 61,0% | 50,4% → 48,9% | 28,8% → 22,4% | 38,6 pontos |

Mudança nos dados: só o ruído da Lenda, de 10% para 15%. Com o código da v1.1 e os dados da v1.0, a Lenda ficava mais fácil (ideal 66,3%, casual 52,7%); os outros níveis já ficavam a menos de 3 pontos da v1.0 no ideal e no casual.

Alternativas medidas para a Lenda (10.000 mistérios cada, salvo indicação):

| Variante | Ideal | Casual | Aleatório |
| --- | --- | --- | --- |
| Dados da v1.0 | 66,3% | 52,7% | 25,8% |
| **Ruído 15% (escolhida)** | **61,0%** | **48,9%** | **22,4%** |
| 10 ações (o relógio começaria às 13:00) | 57,6% | 45,6% | 20,7% |
| 2 a 3 pares (2.000) | 65,1% | 51,0% | 25,6% |
| Rotas de 3 a 4 lugares (2.000) | 66,0% | 53,2% | 25,4% |
| Sem pares (2.000) | 72,0% | 59,3% | 32,2% |

Outras medidas (2.000 mistérios): Perito sem pares → ideal 91,8%; Perito com 2 pares → 85,8%; Investigador com 1 a 2 pares → 89,5% (abaixo da meta de 90%). Os pares deixam o jogo mais difícil, como esperado.

Gerador: nenhuma falha em 40.000 mistérios, de 1,4 a 1,9 tentativas por mistério, até 0,14 ms por mistério. Com duas cartas por suspeito, o custo mínimo médio caiu de cerca de 5,5 para cerca de 4,9 ações, mas o bot ideal precisa de mais cartas para achar o caminho (cada resposta fala de um domínio só).

## Resumo da Etapa 2 (25/11/2026)

10.000 mistérios por nível e por bot. Taxa de vitória:

| Nível | Ideal (antes → depois) | Casual (antes → depois) | Aleatório (antes → depois) | Ideal − aleatório (depois) | Metas (ideal / casual) |
| --- | --- | --- | --- | --- | --- |
| Aprendiz | 97,1% → 99,2% | 90,1% → 93,0% | 51,7% → 62,0% | 37,2 pontos | ≥ 98% / 85–95% |
| Investigador | 55,8% → 92,3% | 49,6% → 82,3% | 27,0% → 44,7% | 47,6 pontos | ≥ 90% / 65–80% |
| Perito | 48,3% → 80,0% | 40,9% → 74,7% | 21,4% → 50,1% | 29,9 pontos | ≥ 75% / 45–60% |
| Lenda | 30,3% → 61,7% | 26,9% → 51,7% | 14,0% → 29,9% | 31,8 pontos | ≥ 55% / 25–40% |

Mudanças (só dados, na ordem da seção 9 das regras: ações primeiro):

| Nível | Ações | Início | Acusação errada |
| --- | --- | --- | --- |
| Aprendiz | 10 → 11 | 13:00 → 12:30 | 1 ação |
| Investigador | 8 → 10 | 14:00 → 13:00 | 2 → 1 ação |
| Perito | 8 → 12 | 14:00 → 12:00 | 2 ações |
| Lenda | 7 → 10 | 14:30 → 13:00 | 3 ações |

O gerador fez 100% dos mistérios resolvíveis em todos os níveis (nenhuma falha em 80.000), em menos de 0,1 ms por mistério.

### Alternativas medidas (2.000 mistérios cada)

- **Investigador só com mais ações** (erro de 2 ações): 12 ações → ideal 85%; 13 → ideal 93%, mas a diferença ideal − aleatório cai para 24 pontos (abaixo da meta). Por isso o custo do erro caiu para 1.
- **Perito com erro de 1 ação:** 10 ações → ideal 87%, diferença de 48 pontos. Dá mais peso à decisão, mas muda dois valores; ficou a opção com uma mudança só (12 ações).
- **Lenda com 9 ações:** ideal 52% (abaixo da meta de 55%).
- **Menos ruído ou grupos maiores** mexem pouco (1 a 7 pontos no ideal).

## Recomendações para os pontos em aberto (regras, seção 11)

1. **Decisão ou sorte? (itens 1 e 3).** Depois da calibração, a diferença ideal − aleatório fica entre 30 e 48 pontos em todos os níveis: as escolhas pesam. Não é preciso criar pistas que apontam onde procurar (`lead`) agora. Perito e Lenda são viáveis com 12 e 10 ações. O problema nunca foi o gerador (a folga do oráculo é grande); o difícil é achar o caminho sem saber o que as cartas dizem.
2. **Acusar dupla por dupla (item 12, novo).** É a estratégia vencedora: o bot ideal vence assim em 98% das partidas do Aprendiz, 85% do Investigador e 68% do Perito (3.000 partidas por nível). Na Lenda, o par único é deduzido em 18% das partidas (cerca de 30% das vitórias); o resto das vitórias vem de chutes. Decisão do dono: manter como gestão de risco ("vale a pena chutar?") ou fazer a acusação pesar mais. Qualquer mudança de regra exige nova calibração.
3. **Acusação final com o relógio zerado (item 4).** Não recomendo criar: a última ação já pode ser uma acusação, e os bots sempre a usam assim. A interface deve avisar "última ação: dá para acusar". Validar com crianças.
4. **Dica de jogada (item 5).** Decidido: só no Aprendiz. A dica é a jogada do bot ideal, então ela vai sugerir "acusar dupla por dupla" quando isso couber no relógio. Ver o item 2.
5. **Bot casual (item 6).** Com os defeitos iniciais (20% de erro de escolha, 30% de esquecer pistas parciais, 30% de acusar cedo), o casual fica só 5 a 12 pontos abaixo do ideal, e as metas pedem 15 a 25 nos níveis altos. O casual é um palpite até as partidas reais (Etapa 7). Por isso a faixa dele virou aviso na CI, e o build só quebra por ideal, diferença e resolvibilidade.

### Erro mais caro (pedido do dono, 25/11/2026)

2.000 mistérios por variante; "dedução" e "dupla por dupla" são a forma da primeira acusação nas vitórias do bot ideal (1.000 partidas).

| Nível | Variante | Ideal | Ideal − aleatório | Vitórias por dedução | Vitórias dupla por dupla |
| --- | --- | --- | --- | --- | --- |
| Aprendiz | atual (erro 1, 11 ações) | 99,5% | 37,0 | 0% | 98% |
| Aprendiz | erro 2 | 83,7% | 28,3 | 2% | 73% |
| Aprendiz | erro 2, 12 ações | 92,5% | 25,7 | 1% | 87% |
| Aprendiz | erro 2, exclusão 2 a 3 | 98,9% | 11,8 | 1% | 98% |
| Investigador | atual (erro 1, 10 ações) | 91,7% | 46,1 | 0% | 85% |
| Investigador | erro 2, 12 ações | 85,3% | 26,3 | 2% | 74% |
| Investigador | erro 2, exclusão 2 a 4, 11 ações | 95,8% | 22,2 | 3% | 91% |

Conclusão: com acusação que só custa tempo, acusar todas as duplas é a jogada racional sempre que cabe no relógio. Um custo maior só muda quando isso passa a valer, deixa o jogo mais difícil e mais dependente de sorte. Os níveis continuam com a calibração aprovada.

## Para aprovar (portão da Etapa 3)

- A calibração da tabela acima (aprovada em 25/11/2026).
- O bot casual como aviso na CI até a Etapa 7 (`casualEnforced: false`) (aprovado em 25/11/2026).
- Uma decisão sobre o item 12 (acusar dupla por dupla): manter na v1 e rever na Etapa 7 (aprovado em 25/11/2026).
