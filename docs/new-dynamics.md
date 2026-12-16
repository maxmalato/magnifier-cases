# Nova dinâmica dos mistérios (proposta)

Status: **aprovada pelo dono em 14/12/2026**, inclusive o caderno compartilhado (seção 5). É a Etapa 7 do roadmap; as regras (`magnifier-cases-rules.md`) são atualizadas junto com o código. Todos os números marcados **(inicial)** ou **(a testar)** ficam em dados e são calibrados pela simulação e pelas partidas reais.

## 1. Por que mudar

Nas partidas reais, o dono notou que vencer é só ler listas: toda pista diz "Fulano e Beltrano não levaram o bolo" ou "o bolo não está aqui nem ali", e o caderno risca sozinho. Três causas:

1. **O jogo faz a dedução pela equipe.** A pista já vem com os nomes, e o caderno risca automaticamente.
2. **Abrir pistas é sorte.** Nada indica onde vale procurar (regras, seção 11, item 1).
3. **Acusar "dupla por dupla" compensa** mais do que deduzir (regras, seção 11, item 12).

## 2. O que muda (aprovado pelo dono em 07/12/2026)

| Ideia | O que é | Níveis |
| --- | --- | --- |
| **A. Pistas por característica** | Suspeitos e lugares ganham fichas com características visíveis desde o começo. As pistas passam a falar de características ("tinha terra no pano do bolo"), e a equipe cruza com as fichas. | Todos |
| **B. Caderno que a equipe preenche** | O caderno deixa de riscar sozinho a partir do Investigador. | Investigador, Perito e Lenda |
| **C. Pistas que apontam onde procurar** | Algumas pistas não descartam nada, mas indicam onde há uma pista importante. | Todos |
| **F. Acusação com peso** | Limite de acusações erradas nos níveis altos. | Perito e Lenda |

Continua valendo: **todas as pistas são verdadeiras**, inclusive as do culpado.

## 3. Fichas (proposta para o dono revisar)

Regras das fichas:

- Toda característica vale para **pelo menos 2** personagens (ou lugares): nenhuma característica aponta uma só pessoa.
- Duas fichas nunca são iguais (senão a equipe não teria como separar os dois).
- Características visíveis e concretas, fáceis para 8 anos, sempre com ícone **e** texto (nunca só cor).
- No sorteio de cada partida, só entram pistas cuja característica, **dentro do elenco sorteado**, vale para pelo menos 2 e não para todos (o gerador confere).

### Suspeitos

| Suspeito | Características |
| --- | --- |
| Seu Zé, o padeiro | óculos, avental ou jaleco |
| Dona Lúcia | chapéu ou boné, terra nas mãos, laço ou lenço |
| Biscoito, o cachorro | é um bicho, terra nas mãos (patas) |
| Tião, o carteiro | chapéu ou boné, anda sobre rodas, bolsa ou mochila |
| Profª Rita | óculos, avental ou jaleco, bolsa ou mochila |
| Cleo, a gata | é um bicho, laço ou lenço, alcança lugares altos |
| Vovô Nando, o jardineiro | chapéu ou boné, óculos, terra nas mãos, alcança lugares altos |
| Bia, a skatista | anda sobre rodas, bolsa ou mochila, laço ou lenço |
| Dr. Caio, o veterinário | óculos, anda sobre rodas, avental ou jaleco |
| Pipa, o papagaio | é um bicho, alcança lugares altos |

Quantos têm cada característica (entre os 10): chapéu ou boné 3, óculos 4, é um bicho 3, anda sobre rodas 3, terra nas mãos 3, avental ou jaleco 3, bolsa ou mochila 3, laço ou lenço 3, alcança lugares altos 3.

### Lugares

| Lugar | Características |
| --- | --- |
| Padaria | tem telhado, cheiro de comida |
| Escola | tem telhado, livros e papéis, muito barulho |
| Mercado | tem telhado, cheiro de comida, tem água |
| Correio | tem telhado, livros e papéis |
| Quintal da Lúcia | tem grama, tem água |
| Coreto | tem grama, bancos para sentar |
| Biblioteca | tem telhado, livros e papéis, bancos para sentar |
| Chafariz | tem água, bancos para sentar |
| Campinho | tem grama, muito barulho |
| Feira | cheiro de comida, muito barulho |

A Praça é só o ponto de partida e não tem ficha.

## 4. Tipos de pista

| Tipo | Exemplo (PT) | Efeito |
| --- | --- | --- |
| **Indício do culpado** (positivo) | "Tinha terra no pano que cobria o bolo." | Só quem tem a característica pode ser o culpado. |
| **Indício do culpado** (negativo) | "Quem levou o bolo carregou com as duas mãos: não tinha bolsa nem mochila." | Quem tem a característica sai da lista. |
| **Indício do esconderijo** | "Achei grama grudada na caixa do bolo." / "O bolo foi para um lugar sem telhado: choveu nele." | Igual, para os lugares. |
| **Álibi** (como hoje, mais raro) | "O Tião passou a tarde comigo." | Descarta nomes. Fica para dar ritmo e variar a forma. |
| **Pista-guia** (nova) | "Vi alguém mexendo em algo no Coreto. Vale a pena olhar lá." | Não descarta nada. Aponta um lugar ou suspeito com uma pista que ajuda (do caminho mais curto do solucionador). |
| **Ruído** (como hoje, mais raro) | "Hoje o dia está lindo para uma festa." | Nenhum. |

Regras de justiça que continuam (regras, seção 4.4) e as novas:

- Nenhuma pista elimina a própria origem (sem "autoálibi"): o suspeito que dá o indício tem a característica que a pista pede, ou não é afetado por ela.
- Nenhuma pista sozinha deixa um só suspeito ou um só lugar.
- A pista-guia sempre diz a verdade: o lugar ou suspeito apontado tem mesmo uma pista que ajuda.
- O formato das cartas não pode revelar a resposta (o gerador embaralha os tipos).

**Estilo das pistas por nível (aprovado pelo dono em 14/12/2026; Investigador ajustado em 16/12/2026):** três degraus. **Aprendiz:** o achado e a frase que diz a característica ("Tinha terra no pano que cobria o bolo. Quem levou o bolo estava com terra nas mãos."). **Investigador:** só o achado, claro ("Tinha terra no pano que cobria o bolo."). **Perito e Lenda:** só o achado, mais sutil ("O pano do bolo ficou com cheiro de terra molhada."). O estilo fica nos dados do nível (`clueStyle`: `explicit`, `clear` ou `mysterious`).

Mistura de tipos por nível **(inicial, nos dados)**: mais indícios e pistas-guia no Aprendiz; mais indícios negativos e cruzados nos níveis altos; álibis e ruído em menor quantidade.

### Exemplo de partida (Aprendiz)

Elenco: Seu Zé, Dona Lúcia, Biscoito, Vovô Nando e Pipa; Quintal da Lúcia, Campinho, Padaria, Biblioteca e Coreto.

1. "Tinha terra no pano que cobria o bolo." → sobram Dona Lúcia, Biscoito e Vovô Nando.
2. "Quem levou o bolo andava em duas pernas: não era bicho." → sai o Biscoito.
3. "O Vovô Nando passou a tarde podando o Campinho comigo." → foi a Dona Lúcia.
4. "O bolo foi para um lugar com telhado: não pegou sol." → sobram Padaria e Biblioteca.
5. "Não tinha cheiro de comida no bolo, só de livro." → está na Biblioteca.

## 5. Caderno por nível

| Nível | Quem risca | O jogo confere? |
| --- | --- | --- |
| Aprendiz | O próprio caderno, sozinho (como hoje) | — |
| Investigador | A equipe | Sim: avisa se alguém riscar um item que as pistas ainda não descartam ("Cuidado: as pistas ainda não descartam o Tião.") |
| Perito | A equipe | Não |
| Lenda | A equipe | Não |

Consequências:

- Nos níveis com caderno manual, a tela de acusação mostra todos os suspeitos e lugares, sem bloquear os descartados (bloquear entregaria a dedução). Os riscos da equipe aparecem lá, só como lembrete.
- **Aprovado pelo dono (14/12/2026):** no online e na mesa, o caderno da equipe é **compartilhado** (qualquer pessoa risca, todos veem, a TV mostra), porque o jogo é cooperativo. Fica fora do estado do motor, como as sugestões.
- A dica de jogada (só no Aprendiz) continua igual.

## 6. Acusação com peso

| Nível | Acusações erradas | O que acontece |
| --- | --- | --- |
| Aprendiz e Investigador | Sem limite (como hoje) | Cada erro custa tempo. |
| Perito | Até 2 **(a testar)** | A 3ª acusação errada encerra a partida e revela a resposta. |
| Lenda | Até 1 **(a testar)** | A 2ª acusação errada encerra a partida e revela a resposta. |

A tela de acusação mostra quantas acusações erradas ainda restam. O limite fica nos dados (`maxWrongAccusations`), e a simulação mede de novo o "dupla por dupla".

## 7. Impacto no projeto

| Parte | O que muda |
| --- | --- |
| Conteúdo (`packages/content`) | Fichas dos suspeitos e lugares, características com ícone, novos modelos de pista (indícios, pista-guia) em PT e EN, validados por schema. |
| Motor (`packages/engine`) | Efeitos por característica viram conjuntos (o solucionador continua igual), pista-guia, modo do caderno e limite de acusações nos dados do nível, fim de partida por acusações esgotadas. Testes de propriedade novos (fichas distintas, nenhuma característica de 1 só no elenco, pista-guia verdadeira). |
| Bots e simulação | O bot casual ganha o "esquece de riscar" e o "risca errado" (nos dados), para representar crianças. Nova calibração completa dos 4 níveis; relatório novo em `docs/simulation/`. |
| Interface | Tela de fichas (sempre à mão), caderno que a equipe marca, acusação sem bloqueio nos níveis manuais, contador de acusações. Na mesa, fichas e caderno da equipe visíveis na TV. |
| Online | Caderno compartilhado (se confirmado), validado pelo servidor como as sugestões. |
| "Como jogar" | Refeito: ensina a ler uma ficha, cruzar uma pista e riscar o caderno. |
| Partidas de teste | As anotações já feitas valem como base, mas as taxas de vitória precisam ser medidas de novo com a dinâmica nova. |

## 8. Plano (Etapa 7 do roadmap)

1. Fichas, características e textos (PT e EN) nos dados, com schema. Revisão do dono.
2. Motor e gerador: novos efeitos, pista-guia, modo do caderno e limite de acusações, com testes.
3. Bots e simulação: nova calibração e relatório.
4. Interface: fichas, caderno, acusação, mesa e online.
5. "Como jogar" refeito, testes de ponta a ponta e de acessibilidade, revisão do dono.

Tag sugerida ao fechar: `v0.10-new-dynamics`. Depois vem a Etapa 8 (partidas reais e publicação, `v1.0`).

## 9. Depois da v1.0 (aprovado pelo dono em 07/12/2026)

- **v1.1:** pistas que se combinam ("quem levou o bolo passou pela Feira" + "na Feira só estiveram…"; "o bolo está onde o culpado passou a tarde") e escolha da pergunta no interrogatório.
- **v1.2:** enigmas, começando pelo **bilhete rasgado** e pelo **cadeado de símbolos**, ambos gerados pela semente, em alguns lugares por partida, sempre com **"Pular enigma"** (custo de tempo nos dados). Os outros jogadores veem o enigma e podem sugerir, mas **quem resolve é quem recebeu o enigma**. A ordem entre v1.1 e v1.2 pode trocar depois das partidas reais.
- **v1.3:** evidências na maleta, desafio do dia (mesmo mistério para todos na data, sem conta nem dado pessoal) e revelação contada como história.

Os enigmas e as demais ideias são originais e do tema do bolo: séries e jogos de mistério servem só como inspiração geral de mecânica, nunca como cópia de formato, cena, nome ou desafio.
