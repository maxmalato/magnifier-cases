# Casos da Lupa: roadmap

Segue o formato do roadmap do Enchente na Vila: cada etapa termina com testes passando, commit e tag. Uma etapa só começa quando a anterior fechou. Atualize a tabela de situação sempre que uma etapa começar ou fechar.

## Ordem e motivo

A ordem é **motor, gerador, solucionador, bots e simulação antes de qualquer tela**. Os números abertos (níveis, mistura de pistas, metas de vitória, viabilidade de Perito e Lenda, se o jogo depende de decisão ou de sorte) são calibrados na Etapa 2, quando mudar custa quase nada. A interface só começa depois disso.

## Situação

| Etapa | Situação | Tag |
| --- | --- | --- |
| 0 – Fundação | Concluída | `v0.1-foundation` |
| 1 – Motor, gerador e solucionador | Concluída | `v0.2-engine` |
| 2 – Bots e simulação | Concluída | `v0.3-bots-sim` |
| 3 – Telas (um aparelho) | Concluída | `v0.4-local-ui` |
| 4 – Online | Concluída | `v0.5-online` |
| 5 – Mesa e PWA | Concluída | `v0.6-table-pwa` |
| 6 – Acabamento | Concluída | `v0.9-polish` |
| 7 – Nova dinâmica dos mistérios | Concluída | `v1.0` |
| 8 – Calibração com partidas reais | Concluída (só decisões; sem tag nova) | `v1.0` |
| 9 – v1.1: pistas que se combinam e escolha da pergunta | Concluída em 18/12/2026 | `v1.1` |
| 10 – v1.2: enigmas | Concluída em 18/12/2026 | `v1.2` |
| Correção v1.2.1: aviso de versão nova (PWA) | Concluída em 18/12/2026 | `v1.2.1` |
| 11 – v1.3: maleta de evidências, desafio do dia e revelação em história | Concluída em 19/12/2026 | `v1.3` |
| 12 – v1.4: caso novo "A lanterna do acampamento sumiu" | Concluída em 20/12/2026 | `v1.4` |

## Etapa 0 – Fundação

Deixa o projeto pronto para receber código.

- Confirmar a stack com o dono do projeto.
- `CLAUDE.md`, `README.md` (PT-BR) e `README.en.md` (inglês) revisados, `docs/` com regras, especificação técnica e este roadmap, `docs/mockups/` e `assets/logo/`.
- Monorepo pnpm com `packages/engine`, `content`, `protocol`, `kit`, `bots`, `sim` e `apps/web`, `apps/server`, ainda sem lógica de jogo.
- TypeScript estrito, ESLint, Prettier, Vitest, fast-check e Playwright configurados, com um teste mínimo em cada pacote.
- CI no GitHub Actions: instalação, lint, tipos, testes e build.
- A constante `appName` em i18n (o nome público ainda depende da consulta ao INPI).

**Pronto quando:** CI verde na `main`.

## Etapa 1 – Motor, gerador e solucionador

`packages/engine` e `packages/content`, sem I/O. Segue as seções 4 a 7 da especificação.

- Tipos, estado, eventos e `PublicView` com `viewFor`.
- Dados validados por schema: tema `party-cake` (10 suspeitos, 10 lugares), `DifficultyParams` dos 4 níveis e modelos de pista em PT-BR e EN, com formatadores de concordância.
- `candidates`, relógio derivado, `canShowTable` e `transition` com `move`, `investigate`, `interrogate` e `accuse` (acerto, erro, tempo esgotado, dupla repetida).
- Gerador determinístico por semente, com as regras de justiça, e solucionador (unicidade, custo mínimo, folga, `keyCardIds`).
- Dica e revelação derivadas do solucionador.
- Testes de unidade, propriedades e vazamento da seção 11 da especificação.

**Pronto quando:** testes de unidade, de propriedades e de vazamento passam; mesma semente e mesmas ações geram o mesmo resultado; todo mistério gerado é único e tem a folga do nível; nenhuma regra ou valor de nível fica fixo no código; o gerador produz um mistério por nível em menos de 50 ms (ou o limite fica registrado e justificado).

## Etapa 2 – Bots e simulação

`packages/bots` e `packages/sim`.

- Políticas `ideal`, `casual` e `aleatória`, só com `PublicView`. `suggest`.
- CLI de simulação em lote: 10.000 mistérios por nível × bot, com sementes fixas.
- Métricas: taxa de vitória, ações usadas, horário médio de resolução, causa do fim, taxa de rejeição do gerador, distribuição da folga, tempo de geração e diferença ideal − aleatório.
- Relatório em tabela e em JSON versionado. Primeira calibração, **só mexendo nos dados** (ações, ruído, custo da acusação, tamanho do mapa, mistura de pistas), nunca no código das regras.
- Uma versão reduzida da simulação roda na CI e quebra o build se um nível sair da meta.

**Pronto quando:** o relatório existe e foi apresentado ao dono do projeto, com recomendação para cada ponto aberto das regras (seção 11): decisão ou sorte (itens 1 e 3), acusação final com o relógio zerado (item 4) e dica de jogada (item 5). As taxas de vitória por nível ficam dentro das metas da seção 9 das regras ou a diferença está explicada. **Portão:** a Etapa 3 só começa depois da aprovação do dono.

## Etapa 3 – Telas (um aparelho)

`apps/web`, modo local, com bots completando a equipe.

- Telas fiéis aos mockups em `docs/mockups/`: novo mistério, vez de alguém, nova pista, interrogatório, caderno, acusação e revelação. Início e lobby (apelidos digitados, bots, nível).
- Relógio e barra de ações vindos dos dados do nível. Confirmação antes de cada ação. Itens bloqueados com motivo.
- i18n PT-BR e EN. Acessibilidade (`aria-live`, `prefers-reduced-motion`, estado sem depender de cor).

**Pronto quando:** uma partida completa no celular e no desktop, de ponta a ponta, sem erro; axe-core sem violações graves; testes E2E do fluxo básico (vitória, erro de acusação e tempo esgotado).

## Etapa 4 – Online

`packages/kit`, `apps/server`, `packages/protocol`.

- Salas com código, assentos, token do assento (a "senha") guardado como hash, limites e expiração.
- O servidor guarda a solução e envia só `PublicView`. Teste de vazamento nas mensagens.
- Desconexão: bot assume, aviso à equipe, volta do jogador no início do próprio turno.
- Opinar (sugestão única por jogador). `resync` na reconexão. O servidor valida toda ação.

**Pronto quando:** E2E com dois ou mais navegadores cobrindo criar sala, entrar, jogar até o fim, opinar, desconexão com bot assumindo e volta do jogador; teste de que ação de quem não é da vez é recusada; teste de que nenhuma mensagem contém a solução, a semente ou carta fechada.

## Etapa 5 – Mesa e PWA

- Modo mesa: mapa grande, pista mais recente, contagens e vez dos jogadores. Celulares como controle.
- `canShowTable(window.screen)`: a opção aparece só em tela grande; em celular, redireciona com aviso.
- Decidir como abrir o caderno completo na TV sem toque (regras, seção 11, item 9).
- PWA: instalável, funciona offline no modo local. Ícones a partir de `assets/logo/`.
- Teste em tablet, notebook, celular (inclusive com "site para computador") e no navegador de uma Smart TV real.

**Pronto quando:** partida completa em modo mesa (tela grande + celulares) e o modo local funcionando sem internet depois do primeiro acesso.

## Etapa 6 – Acabamento

- Revisão de acessibilidade, sons (originais), animações com `prefers-reduced-motion`, desempenho em aparelhos modestos, leitura fácil para 8 anos.
- `README.md` e `README.en.md` finais, com os dois idiomas equivalentes.

**Pronto quando:** checklist de acessibilidade e de desempenho cumprido; READMEs revisados.

**Feito (27/11/2026):**

- Sons sintetizados (Web Audio), ligados por padrão, com o botão "Som" em todas as telas, inclusive na mesa.
- Animações curtas em CSS, desligadas com `prefers-reduced-motion`.
- Revisão de acessibilidade com testes novos (`e2e/a11y.e2e.ts`): alvos de toque de 44 px em todas as telas (local, online e mesa), jogada inteira pelo teclado, reduzir movimento, telas em 320 px sem rolagem lateral e botão Som lembrado no aparelho. O axe-core agora espera as animações terminarem.
- Leitura fácil: pistas divididas em frases curtas e testes que limitam as frases (pistas, tema e interface, nos dois idiomas).
- Medições de desempenho com CPU 6× mais lenta e rede 3G, todas dentro das metas (`pnpm --filter @magnifier-cases/web perf`).
- Botão "Encerrar partida" em todos os modos (pedido do dono em 27/11/2026): com confirmação, revela a resposta; no online e na mesa, só quem comanda a sala encerra.
- Checklist em `docs/quality-checklist.md`.
- `README.md` e `README.en.md` finais.

**Ficou para a Etapa 8:** teste com leitor de tela real (TalkBack ou VoiceOver) e novo teste em aparelhos reais depois da publicação com HTTPS (instalação do app e sons).

## Etapa 7 – Nova dinâmica dos mistérios

Pedido do dono depois das primeiras partidas (07/12/2026): vencer era só ler listas de descartados. Proposta completa em `docs/new-dynamics.md`.

- Fichas de suspeitos e lugares com características; pistas por característica que a equipe cruza com as fichas.
- Caderno que a equipe preenche a partir do Investigador (com conferência no Investigador, sem conferência no Perito e na Lenda).
- Pistas-guia, que apontam onde há uma pista importante.
- Limite de acusações erradas no Perito (2) e na Lenda (1), nos dados.
- Nova calibração na simulação e "Como jogar" refeito.

**Pronto quando:** metas da simulação cumpridas com a dinâmica nova, "dupla por dupla" medido de novo, testes (unidade, propriedades, ponta a ponta e acessibilidade) passando e revisão do dono.

**Feito (16/12/2026):**

- **Dados:** fichas de 10 suspeitos e 10 lugares (9 e 7 características), validadas pelo schema; indícios "tem" e "não tem" de cada característica em três estilos (Aprendiz com a frase final, Investigador com o achado claro, Perito e Lenda com o achado sutil); pistas-guia; tudo em PT e EN.
- **Motor e gerador:** indícios por característica, pistas-guia que apontam uma pista-chave, modo do caderno e limite de acusações nos dados do nível, fase "acusações esgotadas". Testes de propriedade novos (grupo do indício igual a quem tem a característica, pista-guia sempre verdadeira).
- **Bots e simulação:** bot ideal com o limite de acusações e as pistas novas; bot casual de jovens e adultos. Perito com 13 ações e Lenda com 11. Bot ideal 99%, 94%, 85% e 59% (metas cumpridas); o "dupla por dupla" acabou no Perito e na Lenda (`docs/simulation/2026-12-14-new-dynamics`).
- **Interface:** fichas no caderno, botão Riscar/Desfazer (Investigador conferido; Perito e Lenda livres), caderno compartilhado no online e na mesa, "O que ela mostra" só no Aprendiz, caderno com os possíveis primeiro e as pistas da mais nova para a mais antiga, acusação sem bloqueio fora do Aprendiz e contador de erros que restam.
- **"Como jogar" refeito:** 17 passos com um mistério fixo (semente 217) em que as 4 pistas são indícios; ensina a ler a pista, abrir o caderno, conferir as fichas e riscar.
- Testes: 185 de unidade e de propriedades e 91 de ponta a ponta, com axe-core nos dois temas.

## Etapa 8 – Calibração com partidas reais

Era a Etapa 7 até 07/12/2026. A publicação já foi feita. Em 16/12/2026 o dono decidiu lançar a `v1.0` junto com a Etapa 7, porque já está jogando com outras pessoas.

**Concluída (17/12/2026):** as partidas reais correram bem, sem problemas nem queixas. Os pontos "a testar" foram decididos com as recomendações, sem mudança de código nem de dados (regras, seção 11). O teste com leitor de tela e a revisão jurídica ficaram fora do projeto por decisão do dono, com os riscos registrados nas regras. A consulta ao INPI continua com o dono.


- Partidas com pessoas (família e amigos) em cada nível e tamanho de equipe. Ajuste do bot casual e dos valores **nos dados**.
- Revisão jurídica (LGPD, ECA Digital) e consulta ao INPI pelo dono do projeto.
- Publicação na Cloudflare e tag `v1.0`.

**Pronto quando:** taxas de vitória reais próximas das faixas alvo e nenhum ponto "a testar" sem decisão registrada.

**Feito até agora (27/11/2026):**

- Preparação para publicar: comando `pnpm cf:deploy`, passo a passo em `docs/deploy.md` e teste de ponta a ponta do site servido pelo Worker (`e2e/security.e2e.ts`): cabeçalhos de segurança e de cache, e o jogo inteiro (um aparelho, sala online, QR code e service worker) sem nenhuma violação da CSP.
- Publicação automática: o workflow `Deploy` publica na Cloudflare depois de cada CI verde na `main`, só quando os segredos do environment `production` do GitHub estiverem configurados (até lá, a publicação é pulada com um aviso).
- Limites por endereço (10 salas criadas e 60 consultas por minuto) agora vêm das vars do Worker, com os mesmos valores; só o servidor dos testes de ponta a ponta usa valores maiores, porque ali todos os aparelhos simulados saem do mesmo endereço.
- Roteiro e modelo de anotação das partidas de teste em `docs/playtests/README.md`.
- Publicado em 27/11/2026, com publicação automática a cada CI verde na `main`. Endereço atual: `https://casosdalupa.codemalato.workers.dev` (trocado em 07/12/2026; o antigo, `casos-da-lupa`, é apagado pelo dono no painel da Cloudflare).
- "Como jogar": partida guiada com mistério fixo, botão ao lado do Som em todas as telas (pedido do dono em 27/11/2026).

**Falta (com o dono do projeto):** configurar a publicação na conta da Cloudflare, partidas com pessoas e ajustes nos dados, teste com leitor de tela, novo teste em aparelhos com HTTPS, revisão jurídica (LGPD e ECA Digital) e consulta ao INPI.

## Etapa 9 – v1.1: pistas que se combinam e escolha da pergunta

Proposta em `docs/v1.1-proposal.md`, aprovada pelo dono em 17/12/2026 (cinco pontos com as recomendações). Concluída em 18/12/2026, com a revisão do dono e o merge na `main`.

- Pistas que se combinam: um mapa de visitas escondido alimenta pares "ligação + fato" (quem passou pela Feira; por onde a Bia passou), que só descartam juntos.
- Escolha da pergunta no interrogatório: "Viu alguém?" (suspeitos) ou "Onde você esteve?" (lugares); cada suspeito com duas cartas.
- Nova calibração, interface, "Como jogar" e testes.

Andamento:

- **Passo 1 (textos):** feito e aprovado em 17/12/2026.
- **Passo 2 (motor e gerador):** feito. Cada suspeito tem uma carta por pergunta (`interrogate` leva `question`); mapa de visitas secreto e coerente com as outras pistas; pares que se combinam (`pairCount`, `routeSize` nos dados), com as deduções cruzadas no caderno e no solucionador; testes de propriedade (pares completos e justos, mapa coerente, solucionador igual à força bruta com pares). "Como jogar" com a semente 510 (volta à Dona Lúcia para a outra pergunta). Gerador abaixo de 0,2 ms por mistério.
- **Passo 3 (bots e calibração):** feito. Os bots escolhem a pergunta, ligam os pares e procuram a outra metade de um par começado; o casual às vezes não liga as pistas. Critério: ficar perto da v1.0. Só o ruído da Lenda mudou (10% → 15%). Taxa de vitória com 10.000 mistérios (ideal / casual): Aprendiz 99,3% / 97,5%, Investigador 91,4% / 86,7%, Perito 87,5% / 81,1%, Lenda 61,0% / 48,9%. Relatório: `docs/simulation/2026-12-17-v1-1.md`.
- **Passo 4 (interface):** feito. Tela da pergunta depois do suspeito (as duas perguntas com a dica de cada uma; a feita fica com "Já perguntado"); confirmação, dica de jogada e "Como jogar" com a pergunta; sugestão do online com a pergunta ("Bruno sugere: perguntar à Bia “Onde você esteve hoje?”"; o protocolo aceita `question` na sugestão de suspeito); a pista, o caderno e a mesa mostram a pergunta ("Bia, onde você esteve hoje?"); "Combina com a pista N" no caderno do Aprendiz e do Investigador (`pairHints` nos dados). E2E e axe-core cobrem a tela nova nos temas claro e escuro.
- **Passo 5 (Como jogar e fechamento):** feito. O treino ganhou dois passos (18 no total): um explica as duas perguntas antes do primeiro interrogatório, e outro volta à Dona Lúcia para a outra pergunta, mostrando "Já perguntado". E2E, acessibilidade (axe-core, 44 px, teclado, 320 px) e medições de desempenho refeitos, todos dentro das metas (`docs/quality-checklist.md`). Simulação reduzida da CI dentro das metas do bot ideal (o casual segue só como aviso).

**Pronto quando:** metas da simulação cumpridas, gerador abaixo de 50 ms por mistério, testes (unidade, propriedades, ponta a ponta e acessibilidade) passando e revisão do dono.

## Etapa 10 – v1.2: enigmas

Proposta em `docs/v1.2-proposal.md`, aprovada pelo dono em 18/12/2026 (seis pontos com as recomendações). Concluída em 18/12/2026, com a revisão do dono e o merge na `main`.

- Bilhete rasgado (montar os pedaços pela borda e pelas palavras) e cadeado de símbolos (completar sequências), gerados pela semente, só em lugares.
- Errar não gasta tempo; "Pular enigma" gasta 1 ação (inicial) e mostra a pista. Quem recebeu resolve; os outros sugerem.
- Solucionador com o pior caso (pular), nova calibração, interface, "Como jogar" e testes.

Andamento:

- **Passo 1 (textos e desenhos):** aprovado pelo dono em 18/12/2026. Textos das telas de enigma e nomes dos 6 símbolos em PT e EN (`packages/content`), corte do texto da pista em pedaços (`splitNote`, com testes de propriedade), desenhos dos símbolos (`Icon.svelte`) e textos da interface listados na proposta (seção 8) para o passo 4.
- **Passo 2 (motor e gerador):** aprovado pelo dono em 18/12/2026, com a ajuda repetida a cada 3 erros. Dados novos do nível (`enigmaCount`, `enigmaKinds`, `noteParts`, `lockWheels`, `lockPatterns`, `enigmaSkipCost`, `enigmaHintAfter`) e símbolos no tema (`ThemePack.symbols`), validados pelo schema. Enigma nas cartas de lugar (bilhete com rasgos de formatos diferentes, nunca já na ordem; cadeado com padrões repetidos duas vezes e 4 opções), estado `pendingEnigma`, ações `solve` (de graça, com ajuda a cada 3 erros) e `skip-enigma` (custa 1 ação, inicial), a vez fica com quem recebeu, `viewFor` com o enigma sem a resposta (bilhete com o texto, cadeado sem nada da pista) e solucionador com o pior caso. Testes de propriedade (ordem única das bordas, resposta única por roda, resolver ou pular abre a carta certa, errar nunca gasta tempo, resolvível no pior caso) e de vazamento. A contagem de enigmas ficou em 0 nos dados até a interface (passo 4), quando foi ligada. Geração com enigmas: cerca de 0,1 ms por mistério, sem falhas.
- **Passo 3 (bots e simulação):** aprovado pelo dono em 18/12/2026. Os bots resolvem pela tela (`solvePuzzle`): o ideal resolve sempre; o casual resolve o bilhete em 80% e o cadeado em 70% (inicial, `bot-params.json`) e, se não, erra 2 vezes e pula; o aleatório pula. A simulação conta os enigmas resolvidos, pulados e as tentativas erradas, e, até o passo 4, `pnpm simulate --enigmas` ligava a contagem inicial. Com 10.000 mistérios por nível (ideal / casual / aleatório): Aprendiz 99,4% / 97,7% / 64,1%, Investigador 91,2% / 86,1% / 39,6%, Perito 87,4% / 81,2% / 43,4%, Lenda 61,8% / 48,9% / 20,5%. Metas cumpridas sem mudar nenhum nível; o aleatório perde de 2 a 4 pontos por pular. **Achado:** o ideal e o casual quase nunca vão aos lugares (perguntar custa 1 ação; um lugar, 2), então encontravam um enigma em menos de 1% das partidas (regras, seção 11, item 14). **Mudança aprovada pelo dono (18/12/2026):** o enigma fica visível no mapa (`unopened[].enigma`) e a pista atrás dele é sempre útil e, quando dá, uma das que bastam; os bots dão peso extra ao lugar com enigma (`enigmaBonus`, inicial 1,5). Resultado com 10.000 mistérios (ideal / casual / aleatório): Aprendiz 99,5% / 97,5% / 63,5%, Investigador 92,0% / 87,4% / 38,7%, Perito 88,1% / 81,2% / 43,3%, Lenda 62,0% / 49,5% / 20,5%; o ideal encontra um enigma em 4% a 7% das partidas e o casual em 6% a 10%. Metas cumpridas sem mudar nenhum nível. Relatório (com a varredura do peso): `docs/simulation/2026-12-18-v1-2-enigmas.md`.
- **Passo 4 (interface):** aprovado pelo dono em 18/12/2026, com os quatro textos novos. Os enigmas estão ligados nos níveis (`enigmaCount` inicial: Aprendiz 1, Investigador 1, Perito 1 a 2, Lenda 2); o ensaio da simulação (`--enigmas`, `enigma-trial.json`) saiu. Mapa com o ícone e o nome do enigma no lugar ("caixa trancada", "bilhete rasgado") e a legenda; a confirmação de investigar avisa o enigma. Tela do enigma: bilhete (pedaços A, B, C, D com as bordas rasgadas desenhadas, bilhete montado, Desfazer e Conferir) e cadeado (rodas com a sequência e 4 símbolos, Abrir); "Ainda não. Tentem de novo." ao errar, ajudas do jogo já colocadas, "Pular enigma" com confirmação ou o aviso de que não dá tempo. Os outros veem o mesmo enigma: no online, tocam para sugerir uma resposta (sugestão `answer`, validada pelo formato do enigma, sem dizer se está certa); com bot na vez, só acompanham. A tela da pista diz quem resolveu ou pulou. A mesa mostra o enigma grande, só para ver, e as sugestões com os nomes dos símbolos ou as letras dos pedaços. Sons: achar o enigma toca como pista; errar, o som de erro. "Como jogar" segue sem enigma até o passo 5. Testes: protocolo, textos, controlador local, vazamento no servidor (a resposta nunca sai; as cartas fechadas só com a origem e o tipo do enigma) e ponta a ponta (bilhete, cadeado, pular, axe nos temas claro e escuro, alvos de 44 px, sem rolar para o lado; mesa e dois celulares com a sugestão de resposta). Textos novos além da proposta (seção 8): "Pedaços embaralhados", "Bilhete montado", "Sugerir esta resposta" e "{nome} está resolvendo um enigma." (com bot na vez), nos dois idiomas.
- **Passo 5 (Como jogar e fechamento):** aprovado pelo dono em 18/12/2026, com o texto do treino. O treino ganhou um passo (19 no total): o lugar da pista-chave traz um bilhete rasgado de 3 pedaços, e o painel ensina a tocar nos pedaços na ordem e em Conferir (os pedaços certos ficam destacados; a ordem errada vira aviso, sem contar erro). O bilhete fica nos dados (`tutorial.note`) e entra depois de gerar o mistério, para a semente 510 manter o mesmo caminho. E2E novos: bilhete só com o teclado e telas do enigma em 320 px. E2E, acessibilidade (axe-core, 44 px, teclado, 320 px) e medições de desempenho refeitos, todos dentro das metas (JavaScript 107 KB, meta de 150 KB; `docs/quality-checklist.md`). Simulação reduzida da CI dentro das metas do bot ideal (o casual segue só como aviso). Texto novo, aprovado: o painel do treino no bilhete (`tutorial.enigma`), nos dois idiomas.

**Pronto quando:** metas da simulação cumpridas, gerador abaixo de 50 ms por mistério, testes (unidade, propriedades, ponta a ponta e acessibilidade) passando e revisão do dono.

## Correção v1.2.1 – aviso de versão nova (PWA)

Concluída em 18/12/2026, com a revisão do dono e o merge na `main`. Pedido do dono em 18/12/2026: o app instalado continuava na v1.0 depois de duas publicações. O navegador só confere a versão nova quando o app abre do zero, e o app instalado no celular quase sempre volta do segundo plano; mesmo quando a versão nova chegava, a tela aberta seguia com o código antigo até a próxima abertura.

- O service worker novo espera (`registerType: 'prompt'`, sem `skipWaiting`). A tela inicial mostra "Tem uma versão nova do jogo." e "Atualizar agora", que faz a versão nova assumir e recarrega a página. Só a tela inicial mostra o aviso: uma partida deste aparelho não fica salva.
- Confere ao abrir e quando o app volta do segundo plano; sem conferência periódica (decisão do dono).
- Registro próprio em `apps/web/src/lib/pwa` (sem `workbox-window`, sem dependência nova). Número da versão no rodapé da tela inicial, lido do campo `version` de `apps/web/package.json`.
- Testes: unidade com um service worker de mentira e ponta a ponta com uma cópia do site num servidor próprio, trocando o `sw.js` como faria uma publicação (aviso, axe nos dois temas, 44 px e recarga com a versão nova).
- Quem já tem o app instalado recebe esta versão do jeito antigo, uma última vez (fechar o app de verdade e abrir de novo, duas vezes).
- **Tag:** a release `v1.2.1` ficou com a tag em `f956fc5` (o mesmo commit da `v1.2`), porque foi criada antes do merge; o dono decidiu deixar assim. O código da correção está na `main` a partir de `1e4d647` (merge), e o roadmap fechou em `b0ece2c`.

## Etapa 11 – v1.3: maleta de evidências, desafio do dia e revelação em história

Proposta em `docs/v1.3-proposal.md`, aprovada pelo dono em 18/12/2026 (sete pontos com as recomendações). Concluída em 19/12/2026, com a revisão do dono, o merge na `main` (`17d3b43`) e a release `v1.3` (tag no mesmo commit).

- Maleta de evidências: cada pista positiva de característica vira um objeto ou relato com desenho e nome; na acusação, a equipe pode provar o caso (selo "Caso provado", sem mudar a vitória).
- Desafio do dia: semente pela data e pelo nível, igual para todos, sem conta, ranking, sequência de dias ou notificação.
- Revelação contada como história: motivo gentil, por onde o culpado passou, onde escondeu, como a equipe descobriu e o fim.

Andamento:

- **Passo 1 (textos e desenhos):** aprovado pelo dono em 18/12/2026. Evidência de cada característica, motivos dos 10 suspeitos e frases da história em PT e EN (`packages/content`, com testes de marcadores e de leitura), textos da interface listados na proposta (seção 8) para o passo 4, e ícones novos (maleta, selo e calendário). A evidência usa o ícone da característica numa etiqueta.
- **Passo 2 (motor e gerador):** aprovado pelo dono em 19/12/2026, com a história limitada a duas evidências (a primeira do culpado e a primeira do esconderijo). Desafio do dia: `isDailyDate` e `dailySeed(date, level)` (o mesmo mistério com 2 ou 6 assentos; um ano de datas × 4 níveis sem semente repetida). Evidências (`evidenceDomain`, `evidenceOf`) e prova opcional na acusação (`accuse { proof? }`): `proofFits` na hora, sem olhar a solução (`invalid-proof` se não encaixa), e `proofHolds` só na revelação, para o selo (`Reveal.proved`). Fatos da história no `oracle` (rota do culpado e característica do esconderijo, escolhidas sem sortear, então as sementes antigas geram os mesmos mistérios) e na `Reveal.story` (rota sem o esconderijo, até duas evidências que apontavam, pista que faltou). Frases montadas no conteúdo (`storyLines`). Testes de propriedade (a prova nunca muda fase, tempo nem acusação errada; a história só cita o culpado, o esconderijo e a rota) e de vazamento no motor e no servidor (história, prova e selo só depois do fim). Decisão registrada nas regras (seção 15).
- **Passo 3 (bots e simulação):** aprovado pelo dono em 19/12/2026. Os bots provam o caso só com as cartas abertas (`proofFor`): o ideal sempre que a maleta tem uma evidência do suspeito e uma do lugar acusados; o casual com a chance `proveRate` (inicial 0,5, `bot-params.json`), numa sequência de sorteio própria; o aleatório nunca. A prova nunca muda a jogada: com 10.000 mistérios por nível, a vitória ficou igual à da v1.2 (ideal / casual / aleatório: Aprendiz 99,5% / 97,5% / 63,5%, Investigador 92,0% / 87,4% / 38,7%, Perito 88,1% / 81,2% / 43,3%, Lenda 62,0% / 49,5% / 20,5%). Selo entre as vitórias do ideal: 9,8% no Aprendiz, 23,4% no Investigador, 42,4% no Perito e 49,1% na Lenda (o ideal prova toda vez que dá). **Achado:** nos níveis fáceis, o caminho mais curto quase só interroga (perguntar custa 1 ação; um lugar, 2), então raramente sobra uma evidência de lugar. A proposta já previa isso (o selo é um bônus, sem aviso negativo); nenhum valor mudou. Desafio do dia: `pnpm simulate --daily` conferiu 365 datas (19/12/2026 a 18/12/2027) nos 4 níveis: todas geraram mistério com solução única e a folga do nível, sem repetição, com geração de no máximo 0,9 ms (meta: 50 ms). A conferência entrou no `pnpm simulate:check` da CI. Relatório: `docs/simulation/2026-12-19-v1-3-proof-daily.md`.
- **Passo 4 (interface):** aprovado pelo dono em 19/12/2026. Aba "Maleta" ao lado do caderno (abas com as setas do teclado), com cada evidência numa etiqueta: o ícone da característica, o nome e de onde veio ("Achado na Feira", "Contado pelo Tião"). Acusação com o passo opcional "Provar o caso" quando há evidência de suspeito e de lugar: com ele à mostra, o botão de acusar espera as duas escolhas, e "Acusar sem provar" segue sem prova; o treino não mostra a prova (o passo 5 decide como ensinar). Revelação com "A história do caso", uma frase por vez, "Ver tudo" (com "reduzir movimento", tudo de uma vez), o texto inteiro para o leitor de tela e o selo "Caso provado!". Botão "Desafio do dia" na tela inicial, no lobby e na criação da sala online; na mesa, o celular que comanda liga e a tela grande mostra "Desafio de 19 de dezembro". O aparelho guarda só data, nível e horário da vitória (últimos 7 dias) e avisa "Vocês já jogaram este desafio.". Protocolo com `daily` na configuração da sala, aceito só para ontem, hoje ou amanhã em UTC (servidor gera com `dailySeed`). Testes: protocolo, servidor (desafio igual ao do motor, data fora da janela recusada, vazamento), `daily.ts` e ponta a ponta (maleta, prova e selo, história, reduzir movimento, desafio local, online e na mesa, axe nos temas claro e escuro, alvos de 44 px). Ajuste de texto: "Contado por {suspeito}" virou "Contado {suspeito|by}", para sair "Contado pelo Tião" (EN: "Told by Tião").
- **Passo 5 (Como jogar e fechamento):** aprovado pelo dono em 19/12/2026. O treino ganhou um passo (20 no total): logo depois de riscar a primeira evidência (os óculos, da pergunta ao Vovô Nando), o painel diz "Essa pista virou uma evidência!" e destaca a aba "Maleta"; abrir a aba avança o passo. A acusação do treino continua sem a prova, para ensinar primeiro a acusação básica. E2E novos: prova e história só com o teclado, e maleta, prova, história e desafio em 320 px. E2E, acessibilidade (axe-core, 44 px, teclado, 320 px) e medições de desempenho refeitos, todos dentro das metas (JavaScript 115 KB, meta de 150 KB; `docs/quality-checklist.md`). READMEs em PT e EN com a v1.3. Texto novo, para revisão: o painel do treino na maleta (`tutorial.case`), nos dois idiomas.

**Pronto quando:** desafios dos próximos 365 dias conferidos na simulação, gerador abaixo de 50 ms por mistério, testes (unidade, propriedades, ponta a ponta e acessibilidade) passando e revisão do dono.

## Etapa 12 – v1.4: caso novo "A lanterna do acampamento sumiu"

Proposta em `docs/v1.4-proposal.md`, aprovada pelo dono em 19/12/2026 (sete pontos com as recomendações). Concluída em 20/12/2026, com a revisão do dono, o merge na `main` e a release `v1.4` (tag no commit do merge). Em 19/12/2026, o dono escolheu começar "outros temas" com um tema novo, o acampamento (entre acampamento, museu e circo).

- Caso novo com outro elenco, lugares, características, pistas e história; mesmas regras, níveis e relógio.
- Escolha do caso no lobby, na sala online e na mesa; desafio do dia por caso.
- O tema deixa de estar fixo no código (interface, servidor, formatadores, simulação).

**Passo 1 (conteúdo), aprovado em 19/12/2026:** fichas dos 10 suspeitos e 10 lugares, 16 características (9 novas), 20 modelos de pista, evidências, motivos, história e símbolos do cadeado, em PT e EN (`packages/content/src/camp-lantern/`). Testes de leitura e de consistência para os dois casos. Desenhos novos das características e dos símbolos. A coruja passou a se chamar Pipoca, para não repetir o símbolo Lua do cadeado. O conteúdo ainda não está ligado ao jogo; isso é o passo 2.

**Passo 2 (tema como dado), aprovado em 20/12/2026:** registro dos casos em `packages/content` (`themes`, `themeKit`); `themeId` no estado e na `PublicView`; formatadores, história e símbolos por caso; `dailySeed` com o caso (o bolo com a semente de antes); `RoomConfig.theme` no protocolo e no servidor (caso desconhecido é recusado); `--theme` na simulação; a interface recebe o caso pelo contexto do Svelte. Os textos da interface que falavam da festa e do bolo (título do relógio, "restam N ações até…" e a pergunta da prova) passaram para os dados de cada caso. Testes: registro, desafio do dia por caso, história e pistas nos dois casos, salas e vazamento nos dois casos, e uma partida online do acampamento de ponta a ponta. Nada muda no que se vê no caso do bolo.

**Passo 3 (simulação), aprovado em 20/12/2026:** 10.000 mistérios por nível e por bot no acampamento (`docs/simulation/2026-12-20-v1-4-camp`). O acampamento cumpre as metas do bot ideal e da diferença ideal − aleatório e fica a cerca de 1 ponto do bolo em todos os níveis; nenhum valor mudou. Os desafios do dia dos dois casos foram conferidos (365 datas × 4 níveis × 2 casos), sem falha. A CI (`pnpm simulate:check`) passou a conferir os dois casos.

**Passo 4 (interface), aprovado em 20/12/2026, com os textos novos:** escolha do caso em cartões ("Caso", com o título e uma frase de cada caso) no lobby de um aparelho, na criação da sala online e no lobby online (só quem comanda muda; os outros veem a escolha). Na mesa, o celular que comanda escolhe, e a tela grande mostra o título do caso. O aparelho lembra o último caso (`localStorage`, `magnifier-cases:case`, só o id). O briefing, o relógio, a mesa e a revelação usam o título e os textos do caso; a revelação mostra o título do caso. Desafio do dia por caso: cada caso tem o seu mistério e o seu "Vocês já jogaram este desafio." (a chave guardada ganha o caso; a do bolo segue igual à da v1.3, para não perder o que já foi jogado). Frase de cada caso (`theme.pitch`) nos dados, em PT e EN. Testes: `case-choice.ts`, `daily.ts` com o caso, e ponta a ponta (escolher o acampamento e jogar com os nomes dele, a escolha lembrada depois de recarregar, desafio do dia por caso, lobby online com quem comanda e quem entrou, sala criada já com o caso, mesa com o título; axe nos temas claro e escuro e alvos de 44 px).

**Passo 5 (fechamento), aprovado em 20/12/2026:** E2E novos: escolher o caso só com o teclado (setas no grupo de rádios, contorno de foco) e telas do acampamento em 320 px (lobby com a escolha, briefing, vez, escolher suspeito, caderno e revelação). E2E, acessibilidade (axe-core, 44 px, teclado, 320 px) e medições de desempenho refeitos, todos dentro das metas (JavaScript 125 KB, meta de 150 KB; abaixo dos 130 KB que pediriam carregar o caso só quando precisar; `docs/quality-checklist.md`). READMEs em PT e EN com a seção "Casos" e a v1.4. A versão mostrada na tela inicial passou para 1.4.0 (estava em 1.2.1 desde a v1.2.1).

**Pronto quando:** o acampamento cumprir as metas de vitória na simulação, os desafios do dia dos dois casos estiverem conferidos, os testes (unidade, propriedades, ponta a ponta e acessibilidade) passarem e o dono revisar.

## Depois da v1

Aprovado pelo dono em 07/12/2026 (detalhes em `docs/new-dynamics.md`, seção 9):

- **v1.1:** pistas que se combinam e escolha da pergunta no interrogatório.
- **v1.2:** enigmas (bilhete rasgado e cadeado de símbolos, gerados pela semente, com "Pular enigma"; os outros veem e sugerem, quem recebeu resolve). A ordem entre v1.1 e v1.2 pode trocar depois das partidas reais.
- **v1.3:** evidências na maleta, desafio do dia e revelação contada como história (proposta em `docs/v1.3-proposal.md`, Etapa 11).

Depois: papéis e habilidades ("Modo Equipe", regras seção 10), outros temas e casos em capítulos.

## Prompt sugerido para a primeira sessão

> Leia `CLAUDE.md`, `docs/magnifier-cases-rules.md`, `docs/magnifier-cases-tech-spec.md` e `docs/ROADMAP.md`. Faça a **Etapa 0 – Fundação**. Antes de criar qualquer arquivo, confirme comigo a stack proposta e liste dúvidas ou contradições que encontrar nos documentos. Trabalhe numa branch `develop/foundation`. Não comece a Etapa 1 sem eu aprovar.
