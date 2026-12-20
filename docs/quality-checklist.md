# Checklist de acessibilidade e desempenho

Etapa 6 (acabamento), 27/11/2026; revisto na v1.1 (Etapa 9), 17/12/2026, na v1.2 (Etapa 10), 18/12/2026, na v1.3 (Etapa 11), 19/12/2026, e na v1.4 (Etapa 12), 20/12/2026. Cada item diz como é verificado. Os testes automáticos rodam no CI a cada envio; os itens manuais ficam com o dono do projeto, em aparelho real.

## Acessibilidade

| Item | Situação | Como é verificado |
| --- | --- | --- |
| axe-core sem violações em todas as telas (início, lobby, vez, escolher suspeito e lugar, confirmação, pista, caderno, acusação, acusação errada, revelação, entrada online, lobby online, mesa), nos temas claro e escuro | Cumprido | E2E `a11y`, `home`, `online` e `table`. O axe espera as animações de entrada terminarem e mede o estado final. |
| Alvos de toque de pelo menos 44 × 44 px (botões, campos, rádios pelo rótulo) | Cumprido | E2E `a11y` mede todos os controles visíveis nas telas do modo local, no celular, no tablet e no desktop; `online` e `table` medem as telas online, a mesa e o celular de quem sugere |
| Contraste mínimo de 4,5:1 | Cumprido | axe-core (regra `color-contrast`), nos dois temas |
| Foco visível e jogada inteira só com o teclado (Tab e Enter) | Cumprido | E2E `a11y`: interrogar, escolher, confirmar e fechar a pista só com o teclado; o contorno de foco aparece; a tela da pista leva o foco ao OK |
| Confirmação em diálogo nativo (`<dialog>`), que prende o foco | Cumprido | E2E `game` e `a11y` |
| Pistas, relógio e avisos em `aria-live` | Cumprido | Revisão de código; os E2E conferem os textos |
| Estados sem depender só de cor (riscado + tarja "descartado", tarja pontilhada "um dos 2") | Cumprido | Revisão das telas; regras, seção 12 |
| `prefers-reduced-motion` respeitado | Cumprido | E2E `a11y`: com "reduzir movimento", as animações ficam com duração e atraso zero |
| Telas sem rolagem lateral em 320 px (zoom de 400%) | Cumprido | E2E `a11y`: início, lobby, criar sala, vez, escolher suspeito, pista, caderno e acusação |
| Leitura fácil para 8 anos: frases de até 12 palavras (listas de nomes contam como uma) | Cumprido | Testes de unidade `reading.test.ts` em `packages/content` (pistas e tema) e em `apps/web` (interface), nos dois idiomas |
| Idioma da página (`lang`) e textos em PT-BR e inglês | Cumprido | E2E `home`; teste de unidade garante as mesmas chaves nos dois idiomas |
| Som com botão "Som" em todas as telas, lembrado no aparelho; nenhum som carrega informação que não esteja na tela | Cumprido | E2E `a11y` (liga, desliga e lembra depois de recarregar); revisão de código |
| Partida de treino ("Como jogar"): axe-core nos dois temas, alvos de 44 px, painel em `aria-live`, destaque com contorno (não só cor) e rolagem até o próximo botão destacado | Cumprido | E2E `tutorial` |
| Nova dinâmica: fichas com ícone **e** nome de cada característica, botão Riscar/Desfazer com nome do item e estado (`aria-pressed`), aviso do Investigador em `aria-live`, contador de erros na acusação; alvos de 44 px e axe-core nos dois temas | Cumprido | E2E `game`, `online`, `table`, `a11y` e `tutorial` |
| v1.1: tela da pergunta (as duas perguntas com a dica, "Já perguntado" com texto e botão desativado), pergunta junto da resposta na pista, no caderno e na mesa, nota "Combina com a pista N" em texto; alvos de 44 px, teclado, 320 px e axe-core nos dois temas | Cumprido | E2E `game`, `online`, `a11y` e `tutorial` |
| v1.2: enigma no mapa com ícone **e** texto ("caixa trancada", "bilhete rasgado") e legenda; confirmação avisa o enigma; telas do bilhete (pedaços com letra e texto, "Desfazer", bilhete montado) e do cadeado (cada roda é um grupo com nome, símbolo com nome e `aria-pressed`); erro, dica e "pular" em `aria-live`; painel do enigma na mesa; passo do bilhete no "Como jogar"; alvos de 44 px, teclado, 320 px e axe-core nos dois temas | Cumprido | E2E `enigma`, `table` e `tutorial` |
| v1.3: aba "Maleta" (abas com setas do teclado, evidência com ícone **e** nome **e** de onde veio, contagem em texto); "Provar o caso" com grupos com nome, opções com `aria-pressed` e "Acusar sem provar"; história com o texto inteiro para o leitor de tela, "Ver tudo" e tudo de uma vez com "reduzir movimento"; selo com ícone **e** texto; "Desafio do dia" com `aria-pressed`; passo da maleta no "Como jogar"; alvos de 44 px, teclado, 320 px e axe-core nos dois temas | Cumprido | E2E `v13`, `online`, `table` e `tutorial` |
| v1.4: escolha do caso como grupo de rádios com nome ("Caso"), cada cartão com título e frase, setas do teclado e contorno de foco; no online, quem não comanda vê a escolha desativada; telas do acampamento (briefing, vez, escolher suspeito, caderno, revelação) e características novas com desenho **e** nome; alvos de 44 px, teclado, 320 px e axe-core nos dois temas | Cumprido | E2E `v14`, `online` e `table`; `reading.test.ts` nos dois casos |
| v1.2.1: aviso de versão nova só na tela inicial, em `aria-live`, com botão de 44 px; axe-core nos dois temas | Cumprido | E2E `pwa` |
| Leitor de tela real (TalkBack no Android, VoiceOver no iPhone ou Mac) | Fora do projeto por decisão do dono (17/12/2026) | Coberto só pelos testes automáticos desta tabela |

## Desempenho

Medido em 27/11/2026 com `pnpm --filter @magnifier-cases/web perf` (Playwright e Chromium, celular Pixel 7 simulado, CPU 6 vezes mais lenta e rede 3G de 1,6 Mb/s com 150 ms de latência; mediana de 5 visitas). O tempo das telas inclui o clique do Playwright.

| Item | Meta | Medido (27/11/2026) | Medido na v1.1 (17/12/2026) | Medido na v1.2 (18/12/2026) | Medido na v1.3 (19/12/2026) | Medido na v1.4 (20/12/2026) |
| --- | --- | --- | --- | --- | --- | --- |
| JavaScript do jogo (comprimido com gzip) | até 150 KB | 83 KB | 99 KB | 107 KB | 115 KB | 125 KB |
| CSS (comprimido) | até 20 KB | 5 KB | 5 KB | 6 KB | 7 KB | 7 KB |
| Primeira pintura na primeira visita (3G + CPU 6×) | até 2,5 s | 1,03 s | 1,22 s | 1,30 s | 1,25 s | 1,40 s |
| Visita seguinte (service worker) | até 1 s | 0,19 s | 0,27 s | 0,26 s | 0,20 s | 0,27 s |
| Montar o mistério no Perito (CPU 6×) | até 0,5 s | 0,09 s | 0,15 s | 0,16 s | 0,12 s | 0,16 s |
| Começar a investigação (CPU 6×) | até 0,5 s | 0,11 s | 0,16 s | 0,17 s | 0,12 s | 0,16 s |
| Abrir a escolha de suspeito (CPU 6×) | até 0,4 s | 0,09 s | 0,13 s | 0,13 s | 0,10 s | 0,13 s |
| Confirmar e ver a pista (CPU 6×) | até 0,4 s | 0,20 s | 0,21 s | 0,20 s | 0,18 s | 0,22 s |
| Jogada do bot (Node, cerca de 16 mil jogadas por política, 4 níveis, 4 assentos) | até 50 ms | casual: mediana 0,01 ms, p99 0,05 ms, máximo 2,3 ms; ideal: mediana 0,01 ms, máximo 4,4 ms | não medido de novo; a simulação de 10.000 mistérios por nível segue rápida (`docs/simulation/2026-12-17-v1-1.md`) | não medido de novo; os bots resolvem o enigma pela tela (`solvePuzzle`) e a simulação segue rápida (`docs/simulation/2026-12-18-v1-2-enigmas.md`) | não medido de novo; a prova do caso só olha as cartas abertas e a simulação segue rápida (`docs/simulation/2026-12-19-v1-3-proof-daily.md`) | não medido de novo; os bots não mudaram e a simulação do acampamento segue rápida (`docs/simulation/2026-12-20-v1-4-camp.md`) |
| Gerar um mistério (Node, 2.000 mistérios, 4 níveis) | até 50 ms | mediana 0,03 ms, p99 0,4 ms, máximo 2 ms | até 0,14 ms por mistério em média (relatório da v1.1) | não medido de novo; `pnpm simulate:check` segue rápido com os enigmas ligados | desafio do dia: 365 datas × 4 níveis, no máximo 0,9 ms por mistério (mesmo relatório) | desafio do dia do acampamento: 365 datas × 4 níveis, no máximo 2,7 ms por mistério (`docs/simulation/2026-12-20-v1-4-camp.md`) |

Observações:

- Na v1.1, o JavaScript cresceu com o conteúdo e as telas das Etapas 7 e 9 (fichas, textos dos pares, tela da pergunta); tudo continua dentro das metas. O script de medição passou a escolher a pergunta antes de confirmar (a escolha não entra no tempo).
- Na v1.2, o JavaScript cresceu 8 KB com as telas do bilhete e do cadeado, os ícones e os textos novos; tudo continua dentro das metas.
- Na v1.3, o JavaScript cresceu 8 KB com a maleta, a prova, a história (frases nos dois idiomas), o desafio do dia e os ícones novos; tudo continua dentro das metas.
- Na v1.4, o JavaScript cresceu 10 KB com o caso do acampamento (fichas, pistas, história e textos nos dois idiomas), a escolha do caso e os desenhos novos. Ficou abaixo de 130 KB, o limite da proposta para carregar o caso só quando precisar, então os dois casos seguem no mesmo arquivo. A primeira pintura subiu de 1,25 s para 1,40 s, dentro da meta de 2,5 s.

- No modo de um aparelho, o bot e o gerador rodam na mesma linha do navegador; mesmo o pior caso com CPU 6× fica longe de travar a tela.
- No online e na mesa, o bot roda no servidor.
- O mapa é HTML/CSS, sem canvas nem WebGL. Os sons são sintetizados (Web Audio), sem arquivos para baixar.
- Teste em aparelho real (celular, tablet, notebook e Smart TV) feito pelo dono do projeto na Etapa 5. Repetir na Etapa 8, depois da publicação com HTTPS, para conferir também a instalação do app e ouvir os sons.
