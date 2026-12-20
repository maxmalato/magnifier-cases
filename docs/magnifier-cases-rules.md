# Casos da Lupa (`magnifier-cases`): regras v1

Status: decisões aprovadas em conversa (25/11/2026). Valores marcados como **(inicial)** e regras marcadas como **(a testar)** são pontos de partida: serão calibrados por simulação de bots e por partidas reais e **podem mudar**. Identificadores de código em inglês (glossário no fim). Tudo (nome, arte, textos, sons) é original. O nome público "Casos da Lupa" foi escolhido pelo dono do projeto e ainda depende de consulta ao INPI; por isso ele vive em uma única constante de i18n (`appName`) e nunca fica espalhado pelo código.

## 1. Resumo

Um mistério leve acontece no bairro. No tema da v1, **o bolo da festa sumiu**. Um culpado e um esconderijo são sorteados e ficam em segredo. A equipe tem um relógio que termina às 18h e gasta 30 minutos a cada ação: investigar um lugar, interrogar um suspeito ou ir a outro lugar. Cada ação abre uma carta de pista, e todas as pistas são verdadeiras. Quando tiver certeza, a equipe acusa **um suspeito e um lugar**. Quem acerta vence junto. Quem estoura o relógio vê a solução, as pistas que levavam a ela e uma dica, sem punição. Duração prevista: 20 a 30 minutos. Para todas as idades (8+).

## 2. Decisões fechadas

| Tema | Decisão |
| --- | --- |
| Jogadores | 2 a 6 assentos (pessoa ou bot), com pelo menos 1 pessoa. |
| Modos | Um aparelho, mesa (tela grande + celulares) e online (sala por código). Seção 8. |
| Tela da mesa | Só em tela grande: menor lado da tela física ≥ 600 px CSS. Tablet conta. Celular nunca, nem deitado. |
| Informação escondida | Só a solução (culpado e esconderijo) e o conteúdo das cartas ainda fechadas. Todo o resto é público. No online, o servidor nunca envia esses segredos. |
| Pistas | Todas **verdadeiras**. Ninguém mente. Existem pistas de ruído (verdadeiras e sem efeito) e pistas de grupo (parciais). Seção 4. |
| Solvabilidade | Todo mistério é gerado e **provado resolvível** por um solucionador antes de entrar em jogo. Seção 4.6. |
| Movimento | Qualquer lugar, custo fixo de 30 minutos. Investigar exige estar no lugar. Interrogar de qualquer lugar. |
| Níveis | Aprendiz, Investigador, Perito e Lenda. O mapa e o relógio mudam com o nível. Seção 7. |
| Relógio | O fim é fixo (18:00). O início é derivado do nível: `18:00 − ações × 30 min`. |
| Acusação | Suspeito + lugar. Erro custa tempo, acerto encerra. Sem retorno parcial (não se diz qual metade errou). Erro que estoura o relógio vira tempo esgotado. |
| Tempo esgotado | Revela solução, pistas que levavam a ela e uma dica. Sem punição. |
| Conteúdo da v1 | **Um único tema** (o bolo da festa), com 10 suspeitos e 10 lugares. Outros temas só depois que a v1 estiver pronta. |
| Papéis (habilidades) | **Depois da v1.** A v1 não tem habilidades. Seção 10. |
| Bots | Entram na v1. Completam a equipe e substituem quem desconecta. Também são a régua das simulações. |
| Desconexão | Bot assume e todos são avisados. A pessoa volta a qualquer momento e retoma no início do próprio turno. |
| Opinar | Qualquer jogador pode marcar uma sugestão durante o turno de outro. Quem tem a vez decide. |
| Desfazer | Não existe: toda ação revela informação. Para evitar toque errado, toda ação que gasta tempo pede confirmação. |
| Dados pessoais | Sem conta e sem chat. O único texto digitado é o apelido (até 20 caracteres), como no Enchente na Vila. Nunca vai para log e some quando a sala expira. |
| Público | Todas as idades (8+), gratuito, sem compras, sem loot box, sem anúncios, sem rastreadores. Tom leve, sem terror. |

## 3. Tema, elenco e mapa da v1

Tema: **O bolo da festa sumiu**. A festa do bairro é às 18h e alguém levou o bolo de cenoura. Tudo (nomes, textos, arte, sons) é original e fictício.

Elenco completo (o jogo sorteia um subconjunto por nível):

| Suspeito (`id`) | Nome |
| --- | --- |
| `baker-ze` | Seu Zé, o padeiro |
| `miss-lucia` | Dona Lúcia |
| `dog-biscuit` | Biscoito, o cachorro |
| `mail-tiao` | Tião, o carteiro |
| `teacher-rita` | Profª Rita |
| `cat-cleo` | Cleo, a gata |
| `gardener-nando` | Vovô Nando, o jardineiro |
| `skater-bia` | Bia, a skatista |
| `vet-caio` | Dr. Caio, o veterinário |
| `parrot-pipa` | Pipa, o papagaio |

| Lugar (`id`) | Nome |
| --- | --- |
| `bakery` | Padaria |
| `school` | Escola |
| `market` | Mercado |
| `post-office` | Correio |
| `lucia-backyard` | Quintal da Lúcia |
| `bandstand` | Coreto |
| `library` | Biblioteca |
| `fountain` | Chafariz |
| `ball-field` | Campinho |
| `fair` | Feira |

- A **Praça** (`square`) é o ponto de partida da equipe. Ela não tem carta e não pode ser esconderijo.
- O mapa é só visual: uma grade com os lugares sorteados e a Praça. Não há vizinhança nem caminho. Ir de qualquer lugar a qualquer lugar custa o mesmo. Grades: 5 lugares + Praça em 3×2; 6 em 3×3 (com células vazias); 8 em 3×3; 10 em 4×3.
- Sorteio por nível: o jogo escolhe N suspeitos e M lugares do elenco, depois o culpado entre os N e o esconderijo entre os M.
- Os nomes acima são provisórios. A arte e os textos finais são originais, feitos para o jogo.

## 4. O mistério

### 4.1 O segredo

`solution = { culpritId, hideoutId }`. Fica só no estado do motor (no servidor, no online) e nunca vai para a visão pública antes do fim da partida.

### 4.2 Cartas de pista

Cada lugar tem **uma** carta e cada suspeito tem **duas**, uma por pergunta (v1.1), ou seja, 2N + M cartas por mistério. **Investigar** um lugar abre a carta do lugar. **Interrogar** um suspeito abre a resposta a uma pergunta, escolhida pela equipe: **"Viu alguém?"** (a resposta fala de suspeitos) ou **"Onde você esteve hoje?"** (fala de lugares). Cada resposta custa 1 ação; dá para voltar ao mesmo suspeito numa ação seguinte e fazer a outra pergunta. Cada carta abre uma vez só. A equipe não sabe, antes de abrir, o que a carta diz.

### 4.2.1 Fichas (nova dinâmica, Etapa 7)

Cada suspeito e cada lugar tem uma **ficha** com características visíveis desde o começo (ícone e texto, nunca só cor): 9 características de suspeitos (chapéu ou boné, óculos, é um bicho, anda sobre rodas, terra nas mãos, avental ou jaleco, bolsa ou mochila, laço ou lenço, alcança lugares altos) e 7 de lugares (tem telhado, cheiro de comida, livros e papéis, muito barulho, tem grama, tem água, bancos para sentar). Toda característica vale para pelo menos 2 e não para todos, e duas fichas nunca são iguais. As fichas ficam no tema (`packages/content`) e aparecem no caderno. Tabela completa em `docs/new-dynamics.md`, seção 3.

### 4.3 Efeitos

Cada carta tem exatamente um efeito lógico sobre o par (culpado, esconderijo). Desde a Etapa 7, a maior parte das cartas são **indícios por característica**: o efeito é o grupo do elenco que tem a característica (`only-*` para "tem", `exclude-*` para "não tem"), e o texto fala da característica, não dos nomes. A equipe cruza com as fichas. Os álibis por nome continuam, em menor quantidade (mistura nos dados do nível).

| Efeito (`kind`) | Significado | Exemplo de texto |
| --- | --- | --- |
| `exclude-suspects` | O culpado **não** está neste grupo. | "Dona Lúcia e a Profª Rita estavam comigo na padaria." |
| `exclude-places` | O esconderijo **não** está neste grupo. | "O Correio ficou fechado o dia todo." |
| `only-suspects` | O culpado **está** neste grupo (pista parcial). O grupo tem 2 ou mais. | "Vi um bicho de pelo rondando. Foi o Biscoito ou a Cleo." |
| `only-places` | O esconderijo **está** neste grupo (pista parcial). O grupo tem 2 ou mais. | "O rastro termina na Escola ou no Coreto." |
| `none` | Ruído: verdadeiro, mas sem efeito sobre a solução. | "A Padaria cheira a canela." |
| indício "tem" (`only-*` com característica) | O culpado (ou o esconderijo) tem a característica. | "Tinha terra no pano que cobria o bolo." |
| indício "não tem" (`exclude-*` com característica) | O culpado (ou o esconderijo) não tem a característica. | "A caixa do bolo está bem sequinha." |
| `lead` (pista-guia) | Não descarta nada; aponta onde há uma pista do caminho mais curto. | "Vi alguém mexendo em algo no Coreto. Vale a pena olhar lá." |
| `culprit-visited` (ligação, v1.1) | Sozinha, nada. Quem levou o bolo passou por este lugar hoje. | "Um bilhete aqui diz: quem levou o bolo passou pela Feira." |
| `visitors` (fato, v1.1) | Sozinho, nada. Quem passou por este lugar hoje (a lista completa). | "Um cartaz aqui mostra quem passou pela Feira hoje: só a Bia, o Tião e o Dr. Caio." |
| `hideout-on-route` (ligação, v1.1) | Sozinha, nada. O bolo está num lugar por onde esta pessoa passou hoje. | "Tenho certeza: o bolo está num lugar por onde a Bia passou hoje." |
| `route` (fato, v1.1) | Sozinho, nada. Por onde esta pessoa passou hoje (a lista completa). | "Hoje passei pela Padaria, pela Escola e pelo Coreto. Não passei por nenhum outro lugar." |

**Pistas que se combinam (v1.1, a partir do Investigador):** um mapa de visitas escondido (por onde cada suspeito passou hoje) alimenta pares de uma ligação e um fato. Juntas, as duas fecham um grupo: o culpado é um dos que passaram pelo lugar, ou o bolo está num dos lugares da rota. Uma ligação com o fato de outro par também pode descartar alguém: se quem levou o bolo passou pela Feira e a rota do Tião não tem a Feira, o Tião não foi. O caderno e o solucionador contam todas essas deduções.
**Estilo dos indícios por nível:** Aprendiz com o achado e a frase que diz a característica; Investigador só com o achado, claro; Perito e Lenda só com o achado, mais sutil (`clueStyle` nos dados).

### 4.4 Regras de verdade e de justiça

1. Toda carta é verdadeira para a solução. O culpado também diz a verdade.
2. O texto diz exatamente o efeito, sem revelar mais. Carta de ruído tem texto de ambiente sem efeito.
3. Pista de grupo (`only-*`) nunca tem grupo de tamanho 1: nenhuma carta entrega a resposta sozinha.
4. **Sem denúncia por padrão:** uma carta nunca elimina a própria origem (o suspeito não se dá álibi, o lugar não diz "não está aqui"). Se pudesse, o culpado e o esconderijo seriam os únicos sem "autoálibi". Álibis vêm de outros suspeitos ou de outros lugares. **Decidido (17/12/2026), depois das partidas reais:** não haverá acusação extra; a última ação continua podendo ser uma acusação.
5. Quem joga não deve conseguir deduzir a solução só pelo formato das cartas (tipo de efeito, tamanho do texto). O gerador embaralha as formas. **Decidido (17/12/2026):** mantida só no Aprendiz.
6. **Indícios:** o grupo é exatamente quem tem a característica no elenco sorteado; "tem" nunca aponta uma só pessoa nem vale para todos; "não tem" sempre deixa pelo menos 2. A origem nunca se descarta (quem dá um "tem" tem a característica; quem dá um "não tem", não tem). **Decidido (17/12/2026):** as partidas reais correram bem, sem queixa de dificuldade; os valores dos níveis e do bot casual ficam como estão, e a faixa do bot casual continua como aviso na CI até haver números de partidas reais.
7. **Pista-guia:** sempre verdadeira: o lugar ou suspeito apontado tem mesmo uma pista do caminho mais curto do solucionador, e nunca aponta para si mesma (nem para a outra pergunta do mesmo suspeito). **Decidido (17/12/2026):** mantidas as duas (sugestão única no online e confirmação antes de cada ação).
8. **Pistas que se combinam (v1.1):** a ligação e o fato são verdadeiros pelo mapa de visitas, e o fato é a lista completa. Sozinhas não descartam nada; juntas formam um grupo de 2 ou mais, nunca o elenco todo. Toda ligação tem o seu fato no mistério, e cada carta entra em um par só. Nem o par nem uma dedução cruzada descartam a origem de qualquer das duas cartas (quem diz "Eu estava na Feira e vi quem levou o bolo passar por lá" passou pela Feira e não é o culpado; um lugar que guarda a ligação ou a rota de alguém está nessa rota). Nenhum outro dado do mapa aparece.
9. **Coerência do mapa de visitas (a testar):** quem levou o bolo passou pelo esconderijo; "passei a tarde na Padaria" põe a Padaria na rota de quem diz; "ninguém entrou na Padaria" tira a Padaria de todas as rotas; uma pista-guia para um lugar só aponta um lugar por onde alguém passou. O solucionador não conta a dedução "o bolo está por onde o culpado passou": ela só ajuda quem perceber.

### 4.5 Caderno

Todos veem o mesmo caderno. Ele mostra suspeitos e lugares com as fichas e as pistas abertas (da mais nova para a mais antiga). Os itens ainda possíveis vêm primeiro e os riscados depois. Desde a Etapa 7, o caderno depende do nível (`notebookMode` nos dados):

| Nível | Quem risca | O jogo confere? |
| --- | --- | --- |
| Aprendiz | O próprio caderno: é **derivado** das cartas abertas (`eliminated`, `open` e a marca "um dos N" das pistas `only-*`). | — |
| Investigador | A equipe, com o botão Riscar/Desfazer. | Sim: riscar algo que as pistas ainda não descartam é recusado com um aviso. |
| Perito e Lenda | A equipe. | Não. |

- Fora do Aprendiz, a tela da pista não diz o que ela descarta ("O que ela mostra" fica só no Aprendiz) e o mapa, a lista de suspeitos e a acusação mostram as marcas da equipe, nunca a dedução do motor.
- **Pistas que se combinam (v1.1):** cada resposta de interrogatório aparece com a pergunta feita ("Bia, onde você esteve hoje?"). No Aprendiz e no Investigador, quando as duas pistas de um par estão abertas, cada uma mostra "Combina com a pista N" (`pairHints` nos dados, **a testar**). No Perito e na Lenda, a equipe percebe sozinha.
- No online e na mesa, o caderno da equipe é **compartilhado**: qualquer pessoa risca, todos veem, a TV mostra. Fica fora do estado do jogo, como as sugestões, e é apagado a cada partida nova. No modo de um aparelho, fica no próprio aparelho.

### 4.6 Provado resolvível (solucionador)

Antes de entrar em jogo, o mistério passa por um solucionador. Ele prova duas coisas:

1. **Unicidade:** com todas as 2N + M cartas (e o que os pares dizem juntos), só o par (culpado, esconderijo) verdadeiro permanece possível.
2. **Alcance com folga:** existe um conjunto de cartas, de custo mínimo `minCost`, que determina a solução, com `ações do nível − minCost ≥ folga mínima do nível`.

Custo das cartas: **cada pergunta a um suspeito = 1 ação**. Um par que se combina custa as duas cartas. **Investigar um lugar = 2 ações** (ir até lá e investigar; o deslocamento já está contado). **Enigmas (v1.2):** uma carta com enigma custa também o custo de pular (`enigmaSkipCost`), o pior caso. Assim todo mistério é resolvível mesmo para uma equipe que pule todos os enigmas, e quem resolve ganha folga. O solucionador conhece a resposta (é um oráculo), então o resultado diz que **é possível**, e não que uma equipe consegue achar o caminho sem conhecê-lo. Quem mede a dificuldade real é o bot ideal (seção 9).

### 4.7 Exemplo

Nível Aprendiz (5 × 5), solução: culpado Biscoito, esconderijo Quintal da Lúcia.

| Ação | Carta | Efeito | Possíveis depois |
| --- | --- | --- | --- |
| Interrogar Tião | "O Correio ficou fechado o dia todo." | `exclude-places` [Correio] | lugares: Padaria, Escola, Mercado, Quintal |
| Interrogar Seu Zé | "Dona Lúcia e a Profª Rita estavam comigo na padaria." | `exclude-suspects` [Lúcia, Rita] | suspeitos: Zé, Biscoito, Tião |
| Ir à Padaria e investigar | "O rastro de migalhas não passa pelo Mercado nem pela Escola." | `exclude-places` [Mercado, Escola] | lugares: Padaria, Quintal |
| Interrogar Dona Lúcia | "Vi o Seu Zé e o Tião entregando pão o dia todo." | `exclude-suspects` [Zé, Tião] | suspeito: Biscoito |
| Ir à Escola e investigar | "A porta da Padaria ficou aberta o dia todo, ninguém escondeu nada lá." | `exclude-places` [Padaria] | lugar: Quintal |

Custo: 1 + 1 + 2 + 1 + 2 = 7 ações, folga de 4 em 11 (valores da primeira calibração; eram 3 em 10). A equipe acusa Biscoito no Quintal da Lúcia e vence. Este é um caminho possível, não o único.

## 5. Relógio, ações e turno

- **Relógio:** o fim é `deadline` (18:00). Cada ação gasta `actionMinutes` (30 min). O início é derivado: `início = deadline − ações do nível × actionMinutes`. O jogo guarda `actionsLeft` e calcula o horário.
- **Turno:** uma ação por vez. Depois de cada ação a vez passa ao próximo assento, em ordem fixa. Quem tem a vez escolhe a ação; os outros opinam (seção 8).
- **Posição:** a equipe é uma só e começa na Praça. Ela se desloca junta.

| Ação (`action`) | Regra | Custo |
| --- | --- | --- |
| `move` | Vai a qualquer lugar diferente do atual. Não revela nada. | 1 |
| `investigate` | Abre a carta do lugar atual. Exige que a equipe esteja no lugar e que ele ainda não tenha sido investigado. | 1 |
| `interrogate` | Abre a resposta de um suspeito a uma pergunta ainda não feita a ele, de qualquer lugar. A equipe escolhe o suspeito e depois a pergunta; a já feita aparece com "Já perguntado". | 1 |
| `accuse` | Acusa um suspeito e um lugar (seção 6). | 0 se acertar; `wrongAccusationCost` se errar |
| `solve` | v1.2: responde o enigma pendente (seção 5.1). Só quem recebeu o enigma. | 0 (certo ou errado) |
| `skip-enigma` | v1.2: pula o enigma pendente e mostra a pista (seção 5.1). | `enigmaSkipCost` (inicial: 1) |

- Toda ação que gasta tempo pede confirmação antes de valer. Não existe desfazer.
- Tela de resultado: depois da ação, todos leem a carta. O botão "OK" apenas fecha a tela **neste aparelho**. O estado do jogo já mudou, e a pista continua no caderno. Não há "esperar todos".
- Itens bloqueados mostram o motivo ("já investigada", "já falou" quando as duas perguntas foram feitas, "Já perguntado", "já acusaram essa dupla").

### 5.1 Enigmas (v1.2)

Proposta aprovada em 18/12/2026 (`docs/v1.2-proposal.md`). Alguns lugares guardam a pista atrás de um enigma: um **bilhete rasgado** ou uma **caixa com cadeado de símbolos**. O enigma nunca muda o que a pista diz; ele só decide quanto tempo a equipe gasta para ler.

- **Enigma visível (decisão de 18/12/2026):** desde o começo, o mapa mostra que lugares têm um enigma e de que tipo ("na Padaria há uma caixa trancada"). A pista atrás de um enigma é sempre útil: descarta algo sozinha (nunca ruído, pista-guia ou metade de um par) e, quando dá, é uma das pistas que bastam. O enigma em si só aparece ao investigar.
- **Onde e quantos (inicial):** só em lugares. Aprendiz 1, Investigador 1, Perito 1 a 2, Lenda 2 (`enigmaCount`); o tipo de cada um é sorteado pelos pesos `enigmaKinds`. Os valores estão ligados nos dados desde o passo 4 da Etapa 10.
- **Bilhete rasgado:** a pista vem em `noteParts` pedaços embaralhados (inicial: 3 no Aprendiz e no Investigador, 4 no Perito e na Lenda). Cada rasgo tem um formato diferente (zigue-zague, ondas, dentes); o primeiro pedaço tem a borda de cima reta e o último, a de baixo. Só uma ordem encaixa as bordas, e o bilhete nunca chega já na ordem certa. Os pedaços mostram o texto antes de montar (exceção aprovada); o efeito só vale no caderno depois de montar ou pular.
- **Cadeado de símbolos:** `lockWheels` rodas (inicial: 3 e 4). Cada roda mostra um padrão de `lockPatterns` (inicial: AB e ABC; no Perito e na Lenda também AAB e ABB) pelo menos duas vezes inteiras, mais um pedaço; a resposta é o símbolo que continua, entre 4 opções que trazem todos os símbolos da sequência. Nada da pista sai antes de abrir.
- **Investigar:** custa 1 ação como sempre. A carta fica fechada e **a vez fica com quem recebeu** até resolver ou pular. Nesse meio-tempo, nenhuma outra ação vale. Se a ação de investigar foi a última, o tempo acaba como hoje e a carta fica fechada.
- **Errar não gasta tempo** e pode ser tentado quantas vezes quiserem. **Ajuda (a testar):** a cada `enigmaHintAfter` erros (inicial: 3), o jogo coloca mais um pedaço no lugar (na ordem de leitura) ou acerta mais uma roda (da primeira em diante), mas nunca o enigma inteiro.
- **Resolver** abre a pista sem gastar tempo, e a vez passa. **Pular** gasta `enigmaSkipCost` ações (inicial: 1), abre a pista e passa a vez; só vale se sobrar pelo menos esse tempo. Sem tempo para pular, a equipe ainda pode resolver.
- **Quem vê e quem resolve:** só quem recebeu monta o bilhete ou gira o cadeado. No online, os outros veem o mesmo enigma e podem sugerir uma resposta ("Bruno sugere: B, A, C"); na mesa, a TV mostra o enigma sem toque. A sugestão nunca resolve sozinha.

## 6. Acusação e fim

- Só dá para acusar quando `actionsLeft ≥ 1`. No Aprendiz, a equipe escolhe entre os possíveis (itens eliminados ficam bloqueados). Nos outros níveis, qualquer dupla pode ser acusada: bloquear entregaria a dedução; os itens riscados pela equipe aparecem só como lembrete.
- **Limite de acusações erradas (`maxWrongAccusations`, a testar):** Perito, 2; Lenda, 1; Aprendiz e Investigador, sem limite. A tela mostra quantos erros ainda restam. Passar do limite encerra a partida ("Acabaram as acusações") e revela a resposta.
- **Acerto:** vitória imediata, sem custo de tempo. A tela mostra o horário em que foi resolvido, quantas ações sobraram e as pistas que bastavam.
- **Erro:** o relógio avança `wrongAccusationCost` ações. O jogo diz apenas que a dupla está errada, **sem** dizer qual metade. A mesma dupla não pode ser acusada de novo. Se `actionsLeft` chegar a 0 ou menos, vira tempo esgotado.
- **Tempo esgotado** (por ações ou por erro de acusação): revela o culpado e o esconderijo, mostra as pistas que levavam à resposta (o conjunto de custo mínimo do solucionador) e uma dica gerada dele ("as pistas 2 e 5, juntas, já deixavam um único lugar"). Sem punição e sem placar negativo.
- Não há acusação final com o relógio zerado na v1 (ponto em aberto, seção 11).
- **Encerrar a partida:** a qualquer momento, o botão "Encerrar partida" (com confirmação) termina o mistério sem gastar tempo e revela a resposta, como no tempo esgotado, com o título "Partida encerrada". No modo de um aparelho, qualquer pessoa pode encerrar; no online e na mesa, só quem comanda a sala (se essa pessoa cair, outra pessoa conectada assume). A mesa nunca encerra. Depois, quem comanda pode pedir um novo mistério.

### 6.1 Maleta, prova do caso e história (v1.3)

Proposta aprovada em 18/12/2026 (`docs/v1.3-proposal.md`).

- **Evidência:** toda pista aberta de característica com "tem" (de lugar ou de suspeito) vira uma evidência na maleta, com o desenho e o nome da característica ("Grama na caixa", "Alguém de chapéu"). A evidência é a própria carta aberta: nada novo sai do motor. Pistas "não tem", álibis, rotas, pistas-guia e ruído ficam só no caderno.
- **Provar o caso (a testar):** na acusação, a equipe pode escolher uma evidência de suspeito e uma de lugar, ou seguir sem provar. A prova só é aceita com duas evidências já abertas, uma de cada tipo (senão, a acusação é recusada com `invalid-proof`, sem gastar tempo). Isso só usa o que a equipe já vê. Se a acusação estiver certa e as duas evidências incluírem o culpado e o esconderijo, a revelação ganha o selo **"Caso provado"**. Provar **nunca** muda quem vence nem o tempo; numa acusação errada, a prova é ignorada. Na tela, o passo só aparece quando há evidência dos dois tipos; aí o botão de acusar espera as duas escolhas, e "Acusar sem provar" segue sem prova. O treino ("Como jogar") mostra a aba da maleta logo depois da primeira evidência, mas não mostra a prova.
- **História:** no fim (vitória, tempo esgotado, acusações esgotadas ou partida encerrada), a revelação conta o caso em 3 a 5 frases curtas, nesta ordem: o motivo gentil do culpado; os lugares por onde ele passou antes de esconder o bolo (do mapa de visitas, se houver); o esconderijo com uma característica dele; no máximo duas evidências achadas, a primeira que apontava o culpado e a primeira que apontava o esconderijo (sem elas, a primeira pista que bastava e ficou fechada); e o fim. Tudo sai da solução e do mapa de visitas: nada é inventado. Nada disso aparece antes do fim.

## 7. Níveis

Quatro níveis com nomes do mundo dos mistérios. Todos os valores são **(inicial)** e vêm de dados (`DifficultyParams`). A calibração é feita por simulação (seção 9). A tabela mostra os valores da **primeira calibração** (Etapa 2, 25/11/2026); os que mudaram trazem o valor anterior entre parênteses. Relatório: `docs/simulation/`.

| Nível (`id`) | Suspeitos × lugares | Ações | Início | Acusação errada custa | Ruído | Exclusão em grupo | Parcial (`only-*`) | Folga mínima |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Aprendiz (`apprentice`) | 5 × 5 | 11 (10) | 12:30 (13:00) | 1 ação (30 min) | 0% | 1 a 2 | 0% | ≥ 3 |
| Investigador (`investigator`) | 6 × 6 | 10 (8) | 13:00 (14:00) | 1 ação, 30 min (2 ações) | 5% (10%) | 1 a 3 | 15% | ≥ 2 |
| Perito (`expert`) | 8 × 8 | 13 (12) | 11:30 (12:00) | 2 ações (1 h) | 10% (20%) | 2 a 4 | 25% | ≥ 1 |
| Lenda (`legend`) | 10 × 10 | 11 (10) | 12:30 (13:00) | 3 ações (1 h 30) | 15% (10%; 30% antes da Etapa 2) | 2 a 5 | 35% | ≥ 0 |

- "Ruído" é a taxa de cartas sem efeito. "Exclusão em grupo" é o tamanho do grupo nas cartas `exclude-*`. "Parcial" é a taxa de cartas `only-*`.
- Dica de jogada (`suggest`): ligada só no Aprendiz, desligada nos outros níveis (decisão de 25/11/2026; o valor fica nos dados, em `suggestEnabled`).
- Nos níveis altos, as cartas precisam eliminar vários itens de uma vez (grupos grandes e pistas parciais). Esse é um requisito do gerador, não da interface.
- O texto de regra e a barra do relógio mostram os valores do nível, vindos dos dados: "Se errarem, o relógio avança 1 hora (2 ações)" é calculado, não escrito.

## 8. Modos de jogo

- **Um aparelho:** todos em volta de um tablet ou notebook. O segredo só existe no próprio aparelho (a equipe coopera, então não há "passe o aparelho").
- **Mesa:** uma tela grande mostra o mapa, a pista mais recente, as contagens ("4 de 6 lugares ainda possíveis") e a vez de cada jogador. Os celulares são o controle. Funciona como o modo online mais uma tela espelhada (assento de mesa). **A tela da mesa só é oferecida quando `Math.min(screen.width, screen.height) ≥ 600`** (tela física, não janela nem orientação). Em celular a opção não aparece, e abrir o endereço da mesa leva à tela do jogador com um aviso curto. É uma barreira de interface, não de segurança.
- **Online:** sala com código de 6 caracteres, do `packages/kit`. O aparelho guarda o token do assento (a "senha" do assento), que permite voltar ao mesmo lugar. Cada pessoa vê o caderno, a pista mais recente e os botões. Só quem tem a vez age.
- **Opinar:** fora da sua vez, o jogador marca uma sugestão (uma opção do menu de ações, um lugar, um suspeito com a pergunta, desde a v1.1, uma dupla de acusação ou, desde a v1.2, uma resposta do enigma). Todos veem "Bruno sugere: perguntar à Bia “Onde você esteve hoje?”". Cada jogador tem **uma** sugestão ativa por vez, que some quando a ação é resolvida. As sugestões ficam fora do estado do jogo, com limite de frequência. **(a testar)**
- **Como jogar (partida de treino):** o botão "Como jogar", ao lado do Som no topo das telas ("?" no celular, o nome por extenso a partir do tablet), abre uma partida guiada no Aprendiz, com um mistério sempre igual (semente fixa nos dados). Um painel embaixo diz o que fazer em cada passo, e o botão certo fica destacado: conhecer as duas perguntas do interrogatório, interrogar 2 suspeitos e voltar a um deles com a outra pergunta, riscar no caderno, ir a um lugar, investigar, montar um bilhete rasgado de 3 pedaços (desde a v1.2) e acusar a única dupla que sobrou. Ações fora do roteiro não valem e não gastam tempo; o painel avisa. Sair do treino volta para onde a pessoa estava, sem perder a partida em andamento. Não aparece na tela da mesa (TV).
- **Desafio do dia (v1.3):** o mesmo mistério para todos na mesma data, um por nível por dia. A semente sai da data (`AAAA-MM-DD`) e do nível, então o caso é igual com 2 ou 6 assentos, pessoas ou bots. Vale nos três modos. A data é a do aparelho; no online, a de quem cria a sala, aceita só se for ontem, hoje ou amanhã em UTC. A semente do desafio é pública (exceção aprovada em 18/12/2026); a do jogo normal continua secreta. O aparelho lembra só "jogado" e o horário da vitória, sem nome. Sem sequência de dias, notificações, ranking nem compartilhamento.
- **Conversa:** por voz, fora do app. Não há chat; o único texto digitado é o apelido.
- **Desconexão:**
  1. A equipe é avisada ("Raposa Curiosa desconectou, o bot assumiu").
  2. O bot entra após cerca de 20 s na vez da pessoa, ou no início do próximo turno dela.
  3. A pessoa volta pelo token do assento (guardado no aparelho) e retoma no início do próprio turno seguinte, nunca no meio do turno de um bot.
  4. O assento não é removido por inatividade.
- **Bots:** completam a equipe e substituem quem desconecta. Usam só a informação pública (`PublicView`) e nunca a solução. O bot de partida usa a política "casual" por padrão. O bot "ideal" é usado nas simulações e na dica de jogada. **(a testar)**
- **Apelidos:** digitados por cada pessoa, até 20 caracteres, diferentes dentro da sala (mesma dinâmica do Enchente na Vila). Bots recebem nomes neutros ("Bot 1", "Bot 2"). Nunca vão para log e somem quando a sala expira. Riscos em aberto (seção 11, item 8).

## 9. Metas de dificuldade e simulação

As taxas abaixo são **metas** a validar. Ainda não houve simulação: ela depende do gerador e dos bots (Etapa 2 do roadmap).

| Nível | Bot ideal (mínimo) | Bot casual (proxy de equipe real) | Mistérios resolvíveis | Folga mínima do caminho mais curto |
| --- | --- | --- | --- | --- |
| Aprendiz | 98% | 80–90% (85–95%) | 100% | ≥ 3 ações |
| Investigador | 90% | 60–75% (65–80%) | 100% | ≥ 2 ações |
| Perito | 75% | 40–55% (45–60%) | 100% | ≥ 1 ação |
| Lenda | 55% | 20–35% (25–40%) | 100% | ≥ 0 ação |

- **Resolvível** (oráculo): existe um caminho de custo ≤ ações do nível que determina a solução (seção 4.6).
- **Bot ideal:** joga bem sem conhecer a resposta. Por isso a taxa dele fica abaixo de 100% mesmo com todos os mistérios resolvíveis.
- **Bot casual:** representa uma equipe real. Escolhe com ruído, ignora pistas parciais com certa probabilidade e acusa cedo com certa probabilidade. Os parâmetros são calibrados com partidas reais.
- **Bot aleatório:** linha de base. A diferença entre ideal e aleatório mede se há **decisão que vale a pena**: meta de pelo menos 25 pontos em cada nível. **(a testar)** Se a diferença for pequena, o jogo vira sorte, e o gerador deve ganhar pistas que apontam onde procurar (seção 11, item 1).
- **Protocolo:** 10.000 mistérios por nível e por bot, com sementes fixas. Com esse volume o intervalo de confiança de 95% fica em cerca de ±1 ponto percentual. Se um nível sair da meta, ajustar nesta ordem: ações, ruído, custo da acusação errada, tamanho do mapa, mistura de pistas. Simular de novo. O relatório é versionado e a simulação entra na CI: nível fora da meta quebra o build.
- **Partidas reais** (família e amigos, algumas por nível) calibram o bot casual. Amostra pequena não prova percentual.
- **Bot casual na CI:** até ser calibrado com partidas reais (Etapa 8), a faixa do casual aparece como aviso e não quebra o build (`casualEnforced` nos dados das metas). Bot ideal, diferença ideal − aleatório e mistérios resolvíveis quebram o build.
- **Primeira calibração (25/11/2026):** com os valores iniciais, o bot ideal ficou em 97%, 56%, 48% e 30% (metas: 98%, 90%, 75% e 55%) e a Lenda teve diferença ideal − aleatório de 16 pontos. Mudando só ações e custo da acusação errada (seção 7), o ideal ficou em 99%, 92%, 80% e 62%, com diferença de 30 a 48 pontos em todos os níveis. O casual ficou acima da faixa no Investigador (82%), no Perito (75%) e na Lenda (52%). Detalhes em `docs/simulation/`.
- **Também medir:** taxa de rejeição do gerador (quantas tentativas por mistério válido), distribuição da folga, tempo para gerar um mistério e horário médio de resolução.
- **v1.3:** a simulação mede, entre as vitórias, com que frequência a equipe tinha evidência para provar o caso e quantas vezes ganhou o selo (o bot ideal prova sempre que pode; o casual, às vezes; o aleatório, nunca). Ela também confere os desafios do dia dos próximos 365 dias nos 4 níveis: toda data gera um mistério com solução única e a folga do nível (na CI, quebra o build se falhar).

## 10. Papéis e habilidades (depois da v1)

Ideia aprovada: os personagens escolhidos pelos jogadores podem ter uma habilidade. **Decisão: depois da v1.** Motivos: habilidade grátis facilita o jogo e multiplica a calibração (cada habilidade × nível × tamanho de equipe).

Quando entrar, será uma opção ligável no lobby ("Modo Equipe"), com metas próprias:

- Cada habilidade é limitada (uma vez por partida, por exemplo).
- Nenhuma composição de equipe pode ter mais de 10 pontos de diferença na taxa de vitória em relação à média do nível.
- Exemplos a testar: investigar revela uma segunda pista do mesmo lugar; interrogar revela depoimento e álibi; uma ação custa 0 minuto; a acusação errada custa uma ação a menos.

Na v1, o código **não** implementa papéis. O ponto de extensão está descrito na especificação técnica (seção 12).

## 11. Pontos em aberto e hipóteses a validar

1. **Decisão ou sorte?** As cartas são abertas sem saber o que dizem. Se o bot ideal não superar o aleatório por pelo menos 25 pontos, adicionar pistas que apontam onde procurar (`lead`, por exemplo "ouvi barulho na Escola") ou tornar o custo visível. **Medido na Etapa 2:** depois da primeira calibração, a diferença fica entre 30 e 48 pontos em todos os níveis. Por ora não precisa de `lead`. **Atualização (07/12/2026):** as partidas reais mostraram que, mesmo com a diferença medida, a escolha parece sorte para quem joga; as pistas-guia entram na Etapa 7 (`docs/new-dynamics.md`).
2. Valores dos níveis, mistura de pistas e metas: tudo **(inicial)**, calibrar por simulação.
3. A viabilidade dos níveis altos (Perito e Lenda) com custo 1 por suspeito e 2 por lugar: o gerador pode precisar de mais pistas de grupo ou de folga menor. **Medido na Etapa 2:** o gerador nunca falha, mas com 8 e 7 ações uma equipe que joga bem vence pouco (48% e 30%). Com 12 e 10 ações as metas são cumpridas. A folga mínima nunca é o problema: o caminho do oráculo é curto; difícil é achá-lo sem saber as cartas.
4. Acusação final quando o relógio zera (hoje não existe). Avaliar se frustra. **Medido na Etapa 2:** os bots usam a última ação para acusar, então a regra já permite um "chute final". Recomendação: não criar acusação extra; a interface avisa "última ação: dá para acusar". Validar com crianças.
5. Dica de jogada: decidido em 25/11/2026, só no Aprendiz. Validar com crianças se ajuda ou atrapalha.
6. Política do bot casual em partida (dica x jogada) e calibração com partidas reais. **Medido na Etapa 2:** com os defeitos iniciais, o casual fica só 5 a 12 pontos abaixo do ideal; as metas pedem 15 a 25. Ou as partidas reais mostram que o casual está certo (e a faixa muda), ou os defeitos aumentam.
7. Sugestão única por jogador e a confirmação antes de cada ação: validar com crianças e adultos.
8. Apelidos digitados (até 20 caracteres): uma criança pode digitar o nome real (dado pessoal, LGPD art. 14) ou uma palavra imprópria, que os outros jogadores veem. Avaliar com o advogado medidas como um aviso na tela ("não use seu nome completo") e um filtro de palavras. **Decidido (17/12/2026):** fica o aviso já mostrado abaixo do campo, no online e no lobby local ("Até 20 letras. Não use seu nome completo."); sem filtro de palavras.
9. Mesa na TV sem toque: como abrir o caderno completo (controle remoto, teclado ou celular de quem controla). **Decidido (26/11/2026):** o caderno compacto fica sempre visível na tela da mesa. Falta confirmar a leitura numa Smart TV real.
10. Textos das cartas gerados por modelos em PT-BR e EN: concordância (o/a, do/da, no/na) e listas ("A, B e C") precisam de formatadores. Validar a legibilidade para 8 anos. **Decidido (17/12/2026):** textos aprovados nas partidas reais.
11. Nome público "Casos da Lupa": consulta ao INPI e parecer jurídico pelo dono do projeto.
12. **Acusar dupla por dupla (Etapa 2).** Como a acusação errada só custa tempo e não dá pista, a melhor estratégia é reduzir as duplas até que acusar todas, uma por vez, caiba no relógio. O bot ideal vence assim em 98% das partidas do Aprendiz, 85% do Investigador e 68% do Perito; deduzir o par único é raro (Lenda: 18% das partidas). Decidir se isso é parte do jogo (gestão de risco) ou se a acusação deve pesar mais. Opções: custo maior por erro, limite de acusações erradas (por exemplo, 2) ou a acusação errada encerrar a partida. Qualquer opção exige nova calibração. **Medido (25/11/2026): custo maior por erro não resolve.** No Aprendiz e no Investigador, erro de 2 ações derruba o ideal (84% e 85%); dar mais ações para compensar traz o "dupla por dupla" de volta (74% a 98% das vitórias), e a diferença ideal − aleatório cai abaixo de 25 pontos (o jogo fica mais sorte). Pistas maiores não ajudam: a dedução continua abaixo de 5% das vitórias. Mudar a estrutura (limite de acusações ou erro que encerra) exige mudar o motor. **Decisão (25/11/2026):** manter na v1 e rever na Etapa 7, com partidas reais. **Decidido (07/12/2026):** limite de acusações erradas no Perito (2) e na Lenda (1), nos dados e a testar, dentro da nova dinâmica (`docs/new-dynamics.md`, seção 6); a simulação mede de novo.
13. **Ajuda do enigma repetida (v1.2, a testar).** A proposta diz "depois de 3 tentativas erradas, o jogo coloca um pedaço no lugar certo ou acerta uma roda", sem dizer se a ajuda se repete. O motor dá uma ajuda a cada `enigmaHintAfter` erros, até sobrar só um pedaço ou uma roda (nunca o enigma inteiro), para ninguém ficar preso. **Decidido (18/12/2026):** o dono confirmou a ajuda repetida; falta validar com crianças.
14. **Quem encontra os enigmas (v1.2, medido no passo 3).** Perguntar a um suspeito custa 1 ação e investigar um lugar custa 2, então quem joga bem quase não vai aos lugares: só 0,2% a 5% das partidas dos bots ideal e casual investigam algum lugar (o aleatório, 94% a 98%). Com enigmas só em lugares, quase nenhuma equipe eficiente encontra um enigma (relatório `docs/simulation/2026-12-18-v1-2-enigmas.md`). **Decidido (18/12/2026):** o enigma fica visível no mapa e a pista atrás dele é forte (seção 5.1). Com isso o ideal encontra um enigma em 4% a 7% das partidas e o casual em 6% a 10%; para quem joga bem, abrir o enigma vale um pouco do Aprendiz ao Perito e custa caro na Lenda. Validar com partidas reais.

## 12. Acessibilidade

- O estado de cada item não depende só de cor: eliminado = texto riscado + tarja "descartado"; grupo = tarja pontilhada com texto ("um dos 2"); álibi = texto.
- Alvos de toque de pelo menos 44 px (botões principais de 56 px), contraste mínimo 4,5:1, foco visível por teclado, rótulos de acessibilidade por lugar e por suspeito, anúncio das pistas e do relógio em `aria-live`.
- Respeitar `prefers-reduced-motion`. Textos em PT-BR e EN. Leitura fácil para 8 anos (frases curtas, sem jargão).
- Sem informação passada só por som.

## 13. Público, privacidade e conformidade

- Todas as idades (8+), gratuito. Sem conta, sem chat, sem compras, sem loot box, sem anúncios, sem rastreadores. O único texto digitado é o apelido (até 20 caracteres), que nunca vai para log e some quando a sala expira (riscos na seção 11, item 8). Nada de dado pessoal em logs.
- Como o jogo pode ser acessado por crianças, a LGPD (art. 14, tratamento de dados de crianças e adolescentes) e o ECA Digital (Lei 15.211/2025) devem ser revisados pelo dono do projeto com um advogado antes da publicação. Este documento não é parecer jurídico.
- Tom leve: mistério de bairro, sem terror, sem violência, sem sobrenatural pesado.
- Inspirações gerais (séries e filmes de mistério em equipe) servem só como ideias de mecânica e de clima. Nada de nomes, personagens, cenas ou formatos de obras existentes.

## 14. Glossário PT para EN (nomes no código)

| PT | EN |
| --- | --- |
| Casos da Lupa | `magnifier-cases` |
| Mistério | `mystery` |
| Suspeito | `suspect` |
| Lugar | `place` |
| Praça (início) | `square` |
| Culpado | `culprit` |
| Esconderijo | `hideout` |
| Solução | `solution` |
| Carta de pista | `clueCard` |
| Efeito da pista | `clueEffect` (`exclude-suspects`, `exclude-places`, `only-suspects`, `only-places`, `none`) |
| Pista de ruído | `noise` |
| Caderno | `notebook` |
| Descartado, possível | `eliminated`, `open` |
| Investigar, interrogar, ir, acusar | `investigate`, `interrogate`, `move`, `accuse` |
| Relógio, fim, minutos por ação | `clock`, `deadline`, `actionMinutes` |
| Ações restantes | `actionsLeft` |
| Acusação errada custa | `wrongAccusationCost` |
| Nível: Aprendiz, Investigador, Perito, Lenda | `apprentice`, `investigator`, `expert`, `legend` |
| Folga | `slack` |
| Solucionador, oráculo | `solver`, `oracle` |
| Visão pública | `PublicView` |
| Tema | `themePack` |
| Opinar (sugestão) | `suggestion` |
| Mesa | `table` |

## 15. Registro de decisões

Decisão nova entra no topo, com data e motivo.

- **19/12/2026 — Passo 1 da v1.4 aprovado; a coruja se chama Pipoca.** O dono aprovou o conteúdo do acampamento. A coruja se chamava "Lua", o mesmo nome do símbolo Lua do cadeado, o que podia confundir uma criança. O dono escolheu "Pipoca" (id `owl-pipoca`).
- **19/12/2026 — Proposta da v1.4 aprovada (Etapa 12): caso novo do acampamento.** O dono escolheu começar "outros temas" (entre papéis e habilidades, outros temas e casos em capítulos), com um tema novo por vez, e escolheu o acampamento entre três ideias (acampamento, museu e circo). Aprovou `docs/v1.4-proposal.md` com as sete recomendações: (1) elenco, lugares e características da seção 2; (2) escolha do caso no lobby, com o aparelho lembrando a última; (3) desafio do dia por caso e por nível, sem mudar a semente do bolo; (4) "Como jogar" só com o bolo; (5) símbolos do cadeado próprios do tema; (6) mesmo relógio e mesmos níveis nos dois casos, com ajuste nas fichas do tema se a simulação pedir; (7) nome interno `camp-lantern`. Motivo: mais variedade pelo menor risco (o motor não muda), e depois desta etapa um caso novo é quase só conteúdo. Público: família, a partir de 8 anos.
- **19/12/2026 — História com no máximo duas evidências (Etapa 11, passo 2 aprovado).** O dono aprovou o passo 2 e escolheu limitar a frase "Vocês juntaram as provas" à primeira evidência aberta que apontava o culpado e à primeira que apontava o esconderijo. Antes, a frase listava todas, uma por característica, e passava de 12 palavras com três. Todas continuam na maleta. Motivo: frase curta para crianças de 8 anos e para a TV, no mesmo formato da prova do caso.

- **18/12/2026 — Motor da v1.3 (Etapa 11, passo 2).** (1) A prova é conferida em duas partes: na acusação, só se as duas cartas estão abertas e são evidências de suspeito e de lugar (o que a equipe já vê; senão, `invalid-proof`, sem gastar tempo); o selo, só na revelação, com a solução. (2) A história usa as evidências abertas que incluem o culpado ou o esconderijo, na ordem em que abriram (limitadas a duas em 19/12/2026); sem nenhuma, a origem da primeira pista que bastava e ficou fechada. (3) A rota e a característica do esconderijo ficam no `oracle` (secreto) e são escolhidas sem sortear nada, então as sementes de antes geram os mesmos mistérios. Salas criadas antes da v1.3 contam a história sem a rota. Motivo: a prova não pode depender da solução enquanto a partida corre, e nenhuma partida em andamento pode mudar.

- **18/12/2026 — Proposta da v1.3 aprovada (Etapa 11).** O dono aprovou `docs/v1.3-proposal.md` com as sete recomendações: (1) maleta que mostra as evidências e permite provar o caso na acusação; (2) provar dá só o selo "Caso provado", sem mudar vitória nem tempo e sem aviso negativo (a testar); (3) desafio do dia, um por nível; (4) data do aparelho e, no online, a de quem cria a sala; (5) a semente do desafio sai da data, que é pública, como exceção registrada à regra do segredo (o mesmo caso do modo de um aparelho; sem ranking, não há vantagem); (6) o aparelho lembra só "jogado" e o horário, sem sequência de dias, notificação, ranking nem compartilhar (LGPD e ECA Digital); (7) história com motivo gentil por suspeito, frase a frase, com "Ver tudo". Motivo: dar papel à maleta sem mexer no tempo, um motivo para voltar sem conta nem dado pessoal e um final que liga pistas e conclusão.

- **18/12/2026 — Aviso de versão nova no app instalado (correção v1.2.1).** O app instalado do dono seguia na v1.0 depois de duas publicações. Aprovado: o service worker novo espera, e a tela inicial mostra "Tem uma versão nova do jogo." com o botão "Atualizar agora" (textos aprovados, com "Versão {versão}" no rodapé). O aviso só aparece na tela inicial, porque uma partida deste aparelho não fica salva e recarregar a perderia. O jogo confere ao abrir e quando volta do segundo plano; o dono dispensou a conferência a cada hora, que ajudaria pouco. Motivo: a versão nova chegava só depois de fechar o app de verdade duas vezes, e no celular o app quase nunca fecha.

- **18/12/2026 — Interface dos enigmas e "Como jogar" da v1.2 (Etapa 10, passos 4 e 5).** (1) O mapa mostra o enigma com ícone e texto, com legenda; a confirmação de investigar avisa o que há lá. (2) Telas próprias para o bilhete (tocar nos pedaços na ordem, "Desfazer", "Conferir") e para o cadeado (uma escolha por roda, "Abrir"), com "Pular enigma" que pede confirmação. (3) No online, os outros sugerem uma resposta do enigma; o servidor confere o formato da resposta, nunca se está certa. Na mesa, a TV mostra o enigma. (4) O dono aprovou os quatro textos novos: "Pedaços embaralhados", "Bilhete montado", "Sugerir esta resposta" e "{nome} está resolvendo um enigma." (5) `enigmaCount` ligado nos dados com os valores iniciais; o ensaio separado da simulação saiu. (6) O "Como jogar" passou a 19 passos: o lugar da pista-chave traz um bilhete de 3 pedaços, fixo nos dados (`tutorial.note`) e colocado depois de gerar o mistério, para o caminho do treino não mudar. Motivo: implementar a proposta aprovada da v1.2 e ensinar o enigma no treino.

- **18/12/2026 — Enigma visível no mapa e pista forte (Etapa 10, passo 3).** O dono aprovou, entre três opções, mostrar desde o começo onde há enigma (e de que tipo) e pôr atrás dele uma pista sempre útil (e, quando dá, uma das que bastam). Motivo: a simulação mostrou que quem joga bem quase nunca vai aos lugares e, assim, quase nunca encontrava um enigma; agora a caixa no mapa vira uma decisão (gastar tempo por uma pista forte).

- **18/12/2026 — Ajuda do enigma repetida (Etapa 10, passo 2).** O dono confirmou: uma ajuda a cada `enigmaHintAfter` erros (inicial: 3), até sobrar um pedaço ou uma roda; nunca o enigma inteiro. Motivo: ninguém fica preso, e a equipe ainda termina o enigma.

- **18/12/2026 — Proposta da v1.2 aprovada (Etapa 10).** O dono aprovou `docs/v1.2-proposal.md` com as seis recomendações: enigmas só em lugares (Aprendiz 1, Investigador 1, Perito 1 a 2, Lenda 2, inicial), errar não custa tempo e pular custa 1 ação (inicial), o solucionador conta o pior caso (pular), o bilhete rasgado mostra o texto em pedaços antes de montar (o efeito só vale depois de montar ou pular; o cadeado não mostra nada antes de abrir), a vez fica com quem recebeu o enigma até resolver ou pular, e dica depois de 3 erros (a testar). Motivo: um momento novo de leitura e de lógica, sem travar a equipe nem punir o erro das crianças. As regras desta página mudam junto com o código da Etapa 10.

- **17/12/2026 — Interface e "Como jogar" da v1.1 (Etapa 9, passos 4 e 5).** (1) Ao interrogar, a equipe escolhe o suspeito e depois a pergunta, numa tela própria com a dica de cada pergunta; a já feita fica desativada com "Já perguntado". (2) A ajuda "Combina com a pista N" ficou em dados por nível (`pairHints`: Aprendiz e Investigador), por ser regra **a testar**. (3) Todas as sugestões do online passam a dizer "Bruno sugere: …", para seguir o texto aprovado da sugestão com pergunta. (4) O "Como jogar" passou a 18 passos: explica as duas perguntas e volta a um suspeito para fazer a outra. Motivo: implementar a proposta aprovada sem valores fixos no código e ensinar a decisão nova no treino.

- **17/12/2026 — Calibração da v1.1 (Etapa 9, passo 3).** Critério: ficar perto da v1.0 nos bots ideal e casual, porque as partidas reais da v1.0 correram bem; as metas do bot ideal e da diferença ideal − aleatório continuam valendo. Única mudança nos dados: ruído da Lenda de 10% para 15% (ideal 61,0%, casual 48,9%; na v1.0, 59,2% e 50,4%). Tirar uma ação da Lenda a deixaria mais difícil que a v1.0 (casual 45,6%) e mudaria o horário de início. Bots: escolhem a pergunta, ligam os pares e procuram a outra metade de um par começado; o casual às vezes não liga as pistas (`missPairRate` 25%, inicial). Relatório: `docs/simulation/2026-12-17-v1-1.md`.

- **17/12/2026 — Proposta da v1.1 aprovada (Etapa 9).** O dono aprovou `docs/v1.1-proposal.md` com as cinco recomendações: duas perguntas por suspeito ("Viu alguém?" e "Onde você esteve hoje?"), perguntar de novo pagando mais 1 ação, pistas que se combinam a partir do Investigador (nenhuma no Aprendiz), aviso "Combina com a pista N" só no Aprendiz e no Investigador, e a pista que liga culpado e esconderijo fica para depois. Motivo: mais decisão por ação e o momento de ligar pistas, sem pesar para quem está começando. As regras desta página mudam junto com o código da Etapa 9.

- **17/12/2026 — Etapa 8 concluída.** As partidas reais com outras pessoas correram bem, sem problemas nem queixas; os pontos "a testar" da seção 11 foram decididos com as recomendações (itens 4 a 8 e 10), sem mudança de código nem de dados. **Fora do projeto por decisão do dono:** o teste com leitor de tela real e a revisão jurídica (LGPD e ECA Digital). **Riscos registrados:** (1) enquanto crianças puderem abrir o jogo, a LGPD (art. 14) e o ECA Digital continuam valendo, e não há parecer de conformidade; o risco prático é baixo porque o jogo não tem conta, chat, rastreadores nem dado pessoal guardado (o apelido some com a sala, e há o aviso para não usar o nome completo); (2) a acessibilidade segue coberta pelos testes automáticos (axe-core, teclado, alvos de toque, reduzir movimento), sem confirmação com TalkBack ou VoiceOver. A consulta ao INPI sobre o nome continua com o dono (item 11).

- **16/12/2026 — Versão 1.0 com a nova dinâmica.** O dono decidiu publicar a Etapa 7 como `v1.0`, porque já está jogando com outras pessoas. A Etapa 8 continua: partidas reais e calibração nos dados (versões `v1.x`), teste com leitor de tela, teste em aparelhos com HTTPS, revisão jurídica (LGPD e ECA Digital) e consulta ao INPI. Os pontos "a testar" que ainda não têm decisão seguem abertos na seção 11.

- **16/12/2026 — Ajustes depois das partidas com a dinâmica nova (pedido do dono).** (1) "O que ela mostra" só no Aprendiz: nos outros níveis a pista não diz o que descarta, nem nos álibis, e a equipe conclui e risca. (2) No caderno, os itens ainda possíveis vêm primeiro e os riscados depois, em todos os níveis (na TV também). (3) "Pistas até agora" da mais nova para a mais antiga, mantendo o número de cada pista. (4) Estilo das pistas em três degraus: Aprendiz com a frase final que diz a característica, Investigador só com o achado claro (textos novos `.clear`, em PT e EN), Perito e Lenda com o achado sutil. Escolha do dono entre três opções; o estilo só muda o texto, não o efeito, então a calibração não muda.

- **14/12/2026 — Calibração da nova dinâmica (Etapa 7, passos 2 e 3).** Valores (inicial) nos dados: pistas-guia 15% no Aprendiz e no Investigador e 10% no Perito e na Lenda; indícios por característica em 70% a 80% das pistas com efeito (o resto são álibis por nome), com 30% a 50% de indícios "não tem"; ruído menor (0%, 5%, 10% e 10%); caderno automático no Aprendiz, conferido no Investigador e livre no Perito e na Lenda (onde qualquer dupla pode ser acusada); limite de erros 2 no Perito e 1 na Lenda. Para cumprir as metas, o Perito passou de 12 para 13 ações e a Lenda de 10 para 11 (seção 7). Faixas do bot casual 5 pontos mais exigentes (seção 9), como aprovado para o público jovem e adulto. O bot casual passou a representar jovens e adultos (acusa cedo mais vezes, esquece menos pistas, às vezes não entende uma pista misteriosa), e o bot ideal só chuta "dupla por dupla" quando os erros que ainda restam cobrem todas as duplas. **Resultado (`docs/simulation/2026-12-14-new-dynamics`):** bot ideal 99%, 94%, 85% e 59% (metas 98%, 90%, 75% e 55%), diferença ideal − aleatório de 26 a 44 pontos; no Perito e na Lenda o bot ideal erra em média 0,7 e 0,5 acusações por partida (o "dupla por dupla" acabou ali), enquanto no Aprendiz e no Investigador ainda erra 3,3 e 2,1 (sem limite, por decisão). O bot casual ficou acima da faixa em todos os níveis (97%, 88%, 80% e 50%): ele lê os conjuntos das pistas direto e não sofre com o caderno manual nem com as fichas, então só as partidas reais (Etapa 8) dizem quanto a dinâmica nova pesa para pessoas.

- **14/12/2026 — Pistas misteriosas nos níveis altos; público principal jovem e adulto.** (1) No Perito e na Lenda, os indícios mostram só o achado, sem a frase final que diz a característica; no Aprendiz e no Investigador, a frase final continua (`docs/new-dynamics.md`, seção 4). (2) O dono informou que o público principal será de jovens e adultos, com poucas crianças. **Decidido pelo dono (14/12/2026):** (a) o conteúdo continua livre (tom leve, sem dados pessoais, sem chat) e os cuidados da LGPD e do ECA Digital seguem na revisão jurídica, porque crianças ainda podem jogar; (b) frases curtas na interface (até 12 palavras), e pistas do Perito e da Lenda com até 16 palavras por frase; (c) metas de vitória recalibradas no passo 3 da Etapa 7, um pouco mais exigentes para jovens e adultos, principalmente no Perito e na Lenda; (d) o bot casual passa a representar uma equipe casual de jovens e adultos (menos "esquecer de riscar", mais "acusar cedo demais").

- **14/12/2026 — Proposta da nova dinâmica aprovada.** O dono aprovou `docs/new-dynamics.md` inteira: fichas propostas, tipos de pista, caderno por nível, limite de acusações e o caderno **compartilhado** no online e na mesa (fora do estado do motor, como as sugestões). Começa a Etapa 7.
- **07/12/2026 — Nova dinâmica dos mistérios (direção aprovada).** Depois das primeiras partidas, o dono notou que vencer era só ler listas de descartados. Aprovado: (A) fichas com características e pistas por característica, que a equipe cruza com as fichas; (B) caderno que a equipe preenche a partir do Investigador (Investigador com conferência, Perito e Lenda sem); (C) pistas-guia, que apontam onde procurar; (F) limite de acusações erradas no Perito (2) e na Lenda (1), em dados e a testar; "todas as pistas são verdadeiras" continua; o Claude propõe as fichas e o dono revisa. Vira a Etapa 7 (a de partidas reais e publicação passa a ser a 8). Depois da v1.0: v1.1 pistas que se combinam e escolha da pergunta; v1.2 enigmas (bilhete rasgado e cadeado de símbolos, gerados pela semente, com "Pular enigma"; os outros veem e sugerem, quem recebeu resolve); v1.3 evidências na maleta, desafio do dia e revelação contada como história. Proposta completa em `docs/new-dynamics.md`. **Motivo:** o jogo fazia a dedução pela equipe (pistas com nomes e caderno automático), abrir pistas era sorte e acusar "dupla por dupla" compensava.

- **07/12/2026 — Endereço público passa a ser `casosdalupa.codemalato.workers.dev`.** Pedido do dono, depois das primeiras partidas: o Worker passa a se chamar `casosdalupa` (sem hífens). A Cloudflare cria um Worker novo; o antigo (`casos-da-lupa`) é apagado pelo dono no painel depois de conferir o novo. Links, QR codes e apps instalados com o endereço antigo deixam de funcionar (as salas expiram em 12 h, então nenhuma partida se perde). Substitui a decisão de 27/11/2026 sobre o endereço; o risco do INPI continua o mesmo.

- **27/11/2026 — "Como jogar" como partida guiada.** Pedido do dono, que escolheu a partida guiada entre três formatos (janela com as regras, tutorial em telas e partida guiada). Botão ao lado do Som em todas as telas ("?" no celular, "Como jogar" a partir de 768 px). O mistério do treino vem do próprio motor, com semente fixa (`packages/content`, `tutorial`: Aprendiz, semente 49), escolhida porque o caminho mais curto do solucionador é didático: 3 interrogatórios e 1 lugar (5 ações), sem interrogar o culpado. O roteiro é montado a partir desse caminho, não escrito à mão; um teste confere o formato e avisa se uma mudança no gerador estragar o treino. A dica de jogada fica desligada no treino (o painel já diz o que fazer). O treino é desenhado por cima da tela atual e não desfaz a partida em andamento (deste aparelho ou online).

- **27/11/2026 — Endereço público `casos-da-lupa.codemalato.workers.dev`.** Pedido do dono: o Worker passa a se chamar `casos-da-lupa` (o subdomínio `codemalato` é da conta). O nome de código continua `magnifier-cases`. O nome no endereço só aparece em `apps/server/wrangler.jsonc`, garantido por teste, ao lado do `appName`. **Risco registrado:** o nome público ainda depende da consulta ao INPI (seção 11, item 11); se mudar, o endereço muda e links, QR codes e apps instalados com o endereço antigo deixam de funcionar (passo a passo em `docs/deploy.md`).

- **27/11/2026 — Preparação para publicar (Etapa 7).** Mesmo padrão aprovado pelo dono no Enchente na Vila: (1) publicação automática na Cloudflare pelo workflow `Deploy`, só depois de um CI verde na `main` e só com os segredos do environment `production` do GitHub (token "Edit Cloudflare Workers" restrito à conta e o ID da conta), que o dono configura; sem os segredos, nada é publicado; (2) publicação à mão com `pnpm cf:deploy` para a primeira vez ou emergência, e `wrangler rollback` para voltar; (3) os limites por endereço (10 salas criadas e 60 consultas por minuto) passam a vir das vars do Worker, com os mesmos valores; só os testes de ponta a ponta usam valores maiores. **Motivo do item 3:** nos testes, todos os aparelhos simulados saem do mesmo endereço, e o novo teste de segurança levaria o projeto online a 9 salas por minuto, perto do limite; uma repetição no CI passaria dele e falharia por um motivo que não é defeito do jogo.

- **27/11/2026 — Botão "Encerrar partida" em todos os modos.** Pedido do dono: antes, a partida só terminava ao acertar ou com o tempo esgotado. Decisões do dono: (1) ao encerrar, o jogo **mostra a resposta** (culpado, esconderijo e pistas-chave), com o título "Partida encerrada", para a criança não ficar sem o final; (2) no online e na mesa, **só quem comanda a sala** encerra, a qualquer momento (não precisa ser a vez dela), para ninguém encerrar o jogo de todos sem querer; se quem comanda cair, outra pessoa conectada assume, como em "Jogar de novo". A mesa nunca encerra. No motor, encerrar é a função pura `endGame` (fase `ended`, evento `ended` e `revealed`), não uma jogada: não gasta tempo nem passa a vez. Sempre pede confirmação.
- **27/11/2026 — Acabamento (Etapa 6): sons, animações e leitura fácil.** Segue o padrão aprovado pelo dono no Enchente na Vila. (1) **Sons** curtos sintetizados no navegador (Web Audio), sem arquivos nem dependência nova, **ligados por padrão**, com o botão "Som" no topo de todas as telas e a escolha lembrada no aparelho. Cada jogada toca só o som mais importante (vitória, tempo esgotado, acusação errada, pista, passo). No online, "sua vez" toca só no aparelho de quem vai jogar; com a mesa na sala, a tela grande toca os sons e os celulares só avisam "sua vez". Nenhum som carrega informação que não esteja na tela. (2) **Animações** curtas em CSS (cartão da pista entrando, tarja "descartado" carimbada, relógio avançando, anel em quem joga na mesa, avisos chegando), todas desligadas com "reduzir movimento". (3) **Leitura fácil:** cada pista virou duas frases curtas ("… a tarde toda comigo. Então não levaram o bolo."), sem mudar o que ela mostra; frases de até 12 palavras, com as listas de nomes contando como uma, garantidas por teste nos dois idiomas. **Motivo:** sintetizar garante a originalidade e não pesa no download; um som por jogada evita barulho com bots jogando seguido; antes da revisão, 40% das frases das pistas passavam de 16 palavras (até 32).

- **26/11/2026 — QR code na mesa com a biblioteca `uqr`.** Aprovada pelo dono como dependência de produção (MIT, sem dependências). O QR é gerado no próprio aparelho, com o link da sala; nada passa por serviço externo.
- **26/11/2026 — Mesa e PWA (Etapa 5); caderno na TV aprovado pelo dono.** (1) Caderno na TV sem toque (seção 11, item 9): a tela da mesa mostra o caderno compacto **sempre visível**, ao lado do mapa, da pista mais recente e das contagens; ninguém precisa abrir nada com o controle remoto, e o caderno completo continua no celular de cada um. (2) A mesa abre a sala com o nível Aprendiz; quem entra primeiro pelo celular comanda a sala, escolhe o nível e começa. (3) A mesa mostra o código grande e um QR code com o link da sala (ver a decisão acima). (4) PWA: o modo de um aparelho funciona sem internet depois do primeiro acesso; online e mesa precisam de conexão. A versão nova do jogo assume sozinha ao abrir de novo (nenhuma partida fica guardada no cache).
- **26/11/2026 — Limite de 5 sugestões por jogada mantido.** Depois do teste com dois navegadores, o dono decidiu manter 5 trocas de sugestão por jogada (dados em `packages/protocol/data/room-params.json`), agora com a contagem visível e os botões bloqueados com o motivo ao esgotar.
- **26/11/2026 — Detalhes do online (Etapa 4).** (1) Opinar: cada jogador tem uma sugestão ativa (opção do menu, lugar, suspeito ou dupla); a nova troca a anterior e todas somem quando a vez muda. O limite de trocas por turno é (a testar) e fica em dados (`packages/protocol/data/room-params.json`, inicial: 5). A tela mostra quantas trocas ainda restam e, ao esgotar, bloqueia os botões com o motivo (pedido do dono em 26/11/2026: o limite não pode parecer defeito). Tirar a própria sugestão não conta. (2) Os avisos de conexão (desconectou, o bot assumiu, voltou) ficam numa faixa fixa, visível em qualquer tela da partida; sem isso, a tela da pista do bot escondia o aviso. (3) No online a partida começa direto na vez do primeiro jogador; a tela "novo mistério" fica só no modo de um aparelho. (4) Mantidos do Enchente: limite de 10 salas criadas e 60 consultas por minuto por endereço (só em memória, nunca gravado), 40 mensagens por 10 s por conexão, token de assento guardado como hash e sala apagada depois de 12 h sem atividade. O aparelho guarda só o código da sala e o token, para voltar ao mesmo lugar.
- **25/11/2026 — Detalhes das telas (Etapa 3).** (1) A revelação traz o texto das cartas-chave, mesmo as que ficaram fechadas (o motor só inclui isso depois do fim). (2) No mapa, cada lugar mostra "tem pista" ou "pista aberta" no lugar do "livre" do mockup, que não diz nada para quem joga; descartado continua riscado com tarja. (3) Fontes Fredoka e Nunito servidas pelo próprio site (licença OFL), sem Google Fonts, para não ter rastreador. (4) No modo de um aparelho, a URL aceita `?seed=` e `?botDelay=` para os testes de ponta a ponta; o segredo já vive no aparelho (jogo cooperativo) e no online a semente vem do servidor. (5) A dica de jogada mostra a jogada do bot ideal, como na spec; as ideias de celebrar a dedução na revelação e de a dica não sugerir "acusar dupla por dupla" seguem para decisão do dono.
- **25/11/2026 — "Dupla por dupla" fica na v1; revisar na Etapa 7.** A acusação continua como está (erro só custa tempo). Motivo: a medição foi feita com o bot ideal, que calcula tudo; só partidas reais mostram se crianças jogam assim e se isso tira a graça. Mudar depois é barato (dados e uma regra pequena no motor, mais recalibração). Ver seção 11, item 12.
- **25/11/2026 — Bot casual como aviso na CI.** Até a calibração com partidas reais (Etapa 7), a faixa do bot casual aparece no relatório como aviso e não quebra o build (`casualEnforced: false` em `packages/sim/data/targets.json`). Bot ideal, diferença ideal − aleatório e mistérios resolvíveis continuam quebrando. Motivo: os defeitos do casual são palpites até haver partidas reais.
- **25/11/2026 — Primeira calibração (Etapa 2), aprovada pelo dono.** Só nos dados: Aprendiz 11 ações (era 10); Investigador 10 ações e erro de 1 ação (eram 8 e 2); Perito 12 ações (era 8); Lenda 10 ações (era 7). Motivo: com os valores iniciais, o bot ideal ficava muito abaixo das metas a partir do Investigador. Escolha: o menor número de valores mudados, na ordem da seção 9 (ações primeiro). O bot casual segue fora da faixa e vira aviso na CI até a calibração com partidas reais.
- **25/11/2026 — Política do bot ideal (Etapa 2).** Acusa quando resta uma dupla, quando acusar todas cabe no relógio ou na última ação; senão abre a carta com maior ganho esperado por ação (log2 das duplas, pela mistura de pistas do nível). Um planejamento de vários passos foi testado e jogou pior (chutava cedo demais). Detalhes em `packages/bots/src/policies.ts`.
- **25/11/2026 — Detalhes do motor (Etapa 1).** (1) `move` não vai para a Praça: ela não tem carta. (2) Dois campos novos em `DifficultyParams`, por serem valores (inicial) que antes ficariam no código: `placeTargetRate` (parte das cartas com efeito que fala de lugares; 0,5) e `maxAttempts` (tentativas do gerador; 500). (3) Consequência da regra 4.4.4: uma pista de grupo (`only-*`) que fala do mesmo tipo da origem inclui a própria origem (senão a descartaria). (4) Se o grupo sorteado não cabe no tipo escolhido, o gerador tenta o outro tipo; se não couber em nenhum, a carta vira ruído. (5) O id da carta vem da origem (`suspect:baker-ze`), que é pública.
- **25/11/2026 — Dica de jogada só no Aprendiz.** `suggestEnabled` ligado só no Aprendiz (antes: Aprendiz e Investigador). Os bots seguem como na seção 8: completam a equipe, substituem quem desconecta e são a régua da simulação.
- **25/11/2026 — Apelido digitado, até 20 caracteres.** Mesma dinâmica do Enchente na Vila; substitui os apelidos por listas. O apelido é o único texto digitado, nunca vai para log e some quando a sala expira. Riscos para a revisão jurídica na seção 11, item 8.
- **25/11/2026 — Stack da v1 confirmada.** Node 24 LTS, pnpm 12, TypeScript ~6.0 estrito (o TS 7 ainda não é aceito pelo `typescript-eslint` nem pelo `svelte-check`), ESLint com regras de arquitetura, Prettier sem ponto e vírgula, Vitest, fast-check, Playwright com axe-core, Svelte 5 + Vite, Cloudflare Workers + Durable Objects (SQLite). Segue o padrão do Enchente na Vila, o projeto mais recente.
- **25/11/2026 — Zod 4 como validador de schema.** Aprovado como dependência de produção do motor, a partir da Etapa 1. Mesmo validador do Enchente; os tipos saem do schema.
- **25/11/2026 — "Senha" da sala é o token do assento.** Não existe senha de sala. Entra-se pelo código; o aparelho guarda o token do assento (só o hash fica no servidor) e volta ao mesmo lugar com ele.
- **25/11/2026 — Visão pública com todos os parâmetros do nível.** `PublicDifficultyParams` traz todos os campos de `DifficultyParams`: nenhum deles revela o mistério, e o bot ideal usa a mistura de pistas como informação a priori (spec, seção 9).
- **25/11/2026 — Assinaturas da `GameDefinition`.** `newGame(config, seats, seed)` recebe os assentos; `botMove(view, seat)` recebe só a visão, e a política (`skill`) fica em `packages/bots`, com a casual como padrão de partida.
- **25/11/2026 — Origem do `packages/kit`.** O `senhorio-web` não tem `packages/kit`; o `village-flood` já tem, extraído e generalizado do Senhorio. O kit é copiado do `village-flood` (com a origem citada nos arquivos) e adaptado à informação escondida: `viewFor` por destinatário, bot só com a visão e sugestão única por jogador. A Etapa 0 traz só a interface e as constantes; a sala completa entra na Etapa 4.
- **25/11/2026 — Papéis depois da v1.** Habilidade grátis facilita o jogo e dobra a calibração. A v1 calibra a linha de base primeiro.
- **25/11/2026 — Nome público "Casos da Lupa" (`magnifier-cases`).** Usa as palavras preferidas do dono do projeto (lupa, caso). Pendente de consulta ao INPI.
- **25/11/2026 — Níveis e relógio derivado.** Quatro níveis aprovados. O fim é fixo (18:00) e o início depende das ações do nível. Metas por bot (seção 9) e simulação com testes reais do bot.
- **25/11/2026 — Tablet conta como tela da mesa.** Regra do menor lado da tela física ≥ 600 px.
- **25/11/2026 — Modelo de cartas.** Uma carta por lugar e por suspeito, com efeito lógico explícito. Texto = efeito. Sem carta que elimina a própria origem (evita denunciar a solução). Custo: suspeito 1, lugar 2.
- **25/11/2026 — Pistas verdadeiras, solvabilidade provada, movimento livre, um único tema na v1, casos de borda.** Aprovados (conversa de 25/11/2026).
