# Casos da Lupa

[English version](README.en.md)

Jogo cooperativo de dedução para o navegador, para 2 a 6 jogadores (pessoas ou bots), de 20 a 30 minutos, para todas as idades (8+). No primeiro caso, o bolo da festa sumiu: a equipe investiga lugares, interroga suspeitos e acusa quem levou o bolo e onde ele está, antes das 18h. Todas as pistas são verdadeiras. Cada suspeito e cada lugar tem uma ficha com características (chapéu, óculos, grama, telhado…): as pistas falam dessas características, e a equipe cruza com as fichas e risca no caderno quem não pode ser. Ao interrogar, a equipe escolhe a pergunta ("Viu alguém?" ou "Onde você esteve hoje?"), e algumas pistas só descartam quando ligadas a outra. Alguns lugares guardam a pista num bilhete rasgado ou numa caixa com cadeado de símbolos: a equipe monta ou abre para ler, ou pula gastando tempo. As pistas que apontam o culpado ou o esconderijo viram evidências na maleta, e a equipe pode usá-las para provar o caso. No fim, a revelação conta a história do caso. Todo dia há um desafio do dia: o mesmo caso para todos, em cada nível.

## Casos

No lobby, a equipe escolhe o caso. As regras, os níveis e o relógio são os mesmos nos dois; mudam os suspeitos, os lugares, as características, as pistas e a história. O aparelho lembra o último caso escolhido.

- **O bolo da festa sumiu!** Uma festa no bairro, com padaria, escola e feira.
- **A lanterna do acampamento sumiu!** Um acampamento com lago, trilhas e fogueira. A equipe começa na Clareira e precisa achar a lanterna antes da caminhada das 18h.

Roda em celular, tablet, desktop e Smart TV com navegador, como PWA. Quando sai uma versão nova, a tela inicial mostra o botão "Atualizar agora".

## Modos

- **Um aparelho:** todos em volta de um tablet ou notebook.
- **Mesa:** uma tela grande mostra o caderno e os celulares são o controle. Só em telas grandes (tablet, notebook, TV).
- **Online:** sala com código, cada pessoa no seu aparelho.

**Desafio do dia:** o botão na tela inicial (e no lobby, na sala online e na mesa) monta o mistério da data, igual para todos em cada nível e em cada caso. Sem conta, ranking nem sequência de dias: o aparelho lembra só que vocês jogaram e o horário da vitória.

Primeira vez? O botão **Como jogar** (ao lado do Som) abre uma partida de treino guiada, passo a passo.

## Níveis

Aprendiz, Investigador, Perito e Lenda. O mapa, o relógio e as pistas mudam com o nível:

- **Aprendiz:** a pista diz a característica e o caderno risca sozinho.
- **Investigador:** a pista mostra só o achado; a equipe risca, e o jogo avisa se riscar algo que ainda pode ser.
- **Perito e Lenda:** pistas mais sutis, a equipe risca sem conferência e há limite de acusações erradas (2 e 1).

## Acessibilidade

- Alvos de toque grandes (pelo menos 44 px), contraste mínimo de 4,5:1 e jogo inteiro pelo teclado.
- O estado de cada suspeito e lugar não depende só de cor: riscado com a tarja "descartado" ou "um dos 2".
- Pistas e relógio anunciados para leitores de tela. Frases curtas, para quem tem 8 anos.
- Sons curtos com botão "Som" em todas as telas; nenhum som traz informação que não esteja na tela.
- Animações curtas, desligadas quando o aparelho pede para reduzir movimento.

Detalhes e medições em [`docs/quality-checklist.md`](docs/quality-checklist.md).

## Situação

Versão 1.4 (Etapa 12): caso novo, "A lanterna do acampamento sumiu!", com 10 suspeitos, 10 lugares, características, pistas, história e símbolos do cadeado próprios. A equipe escolhe o caso no lobby, na criação da sala online e no lobby online (só quem comanda a sala muda); na mesa, o celular que comanda escolhe e a tela grande mostra o título. Cada caso tem o seu desafio do dia. O "Como jogar" continua com o bolo, porque as regras são as mesmas. Ela segue a versão 1.3 (Etapa 11): maleta de evidências, desafio do dia e revelação em história. As pistas que apontam o culpado ou o esconderijo viram evidências na aba "Maleta", ao lado do caderno; na acusação, a equipe pode escolher uma evidência do suspeito e uma do lugar para ganhar o selo "Caso provado!" (provar nunca muda quem vence nem o tempo). A revelação conta o caso em frases curtas, uma por vez, com "Ver tudo". O "Como jogar" mostra a maleta. Ela segue a versão 1.2 (Etapa 10): enigmas. Alguns lugares guardam a pista num bilhete rasgado (montar os pedaços pela borda) ou numa caixa com cadeado de símbolos (completar as sequências). O mapa mostra onde há enigma; errar não gasta tempo, e "Pular enigma" gasta 30 minutos. Quem achou resolve; no online, os outros sugerem uma resposta, e na mesa a TV mostra o enigma. O "Como jogar" ensina a montar um bilhete. Ela segue a versão 1.1 (Etapa 9): ao interrogar, a equipe escolhe a pergunta ("Viu alguém?" ou "Onde você esteve hoje?"), e a partir do Investigador há pistas que só descartam quando ligadas a outra. E a versão 1.0, com a nova dinâmica dos mistérios (Etapa 7): fichas de características, pistas que falam dessas características, pistas-guia, caderno preenchido pela equipe (compartilhado no online e na mesa), limite de acusações no Perito e na Lenda e o "Como jogar" refeito. Os três modos funcionam (um aparelho, online e mesa, com a tela grande mostrando o jogo e os celulares como controle, que entram pelo código ou pelo QR code), e o jogo pode ser instalado e jogado sem internet no modo de um aparelho. O jogo está publicado e a Etapa 8 (partidas reais) foi concluída. Próximas versões no `docs/ROADMAP.md`.

## Como rodar

Pré-requisitos: Node 24 (veja `.nvmrc`) e pnpm 12.

```bash
pnpm install
pnpm test        # testes de unidade e de propriedades (Vitest + fast-check)
pnpm lint        # ESLint (com as regras de arquitetura) e Prettier
pnpm typecheck   # TypeScript estrito em todos os pacotes
pnpm build       # site (Vite) e Worker (wrangler, sem publicar)
pnpm e2e         # testes de ponta a ponta (Playwright + axe-core)
pnpm simulate    # simulação com bots: 10.000 mistérios por nível e bot (fora do pnpm test)
pnpm simulate --theme camp-lantern  # a mesma simulação no caso do acampamento (v1.4)
pnpm simulate:check  # simulação reduzida da CI, nos dois casos: quebra se um nível sair da meta ou um desafio do dia falhar
pnpm --filter @magnifier-cases/web dev      # site em desenvolvimento
pnpm dev:online # compila o site e sobe o servidor local da Cloudflare: abra http://localhost:8787 (online e um aparelho)
pnpm --filter @magnifier-cases/web perf     # medições de desempenho (CPU 6× e 3G; rode o build antes)
pnpm cf:deploy   # publica na Cloudflare à mão (veja docs/deploy.md)
```

## Estrutura

| Pasta               | Conteúdo                                                               |
| ------------------- | ---------------------------------------------------------------------- |
| `packages/engine`   | Motor de regras, gerador e solucionador (puro, sem I/O)                |
| `packages/content`  | Tema, modelos de pista, textos PT-BR e EN e o nome público (`appName`) |
| `packages/protocol` | Mensagens entre o aparelho e o servidor                                |
| `packages/kit`      | Salas, assentos, reconexão, limites e modo mesa (agnóstico de jogo)    |
| `packages/bots`     | Bots ideal, casual e aleatório (só com a visão pública)                |
| `packages/sim`      | Simulação em lote                                                      |
| `apps/web`          | Interface (Svelte 5 + Vite)                                            |
| `apps/server`       | Cloudflare Worker + Durable Object por sala                            |

As dependências apontam para dentro: a interface e o servidor dependem do motor, e o motor não depende de ninguém. O ESLint garante isso.

## Documentação

- [Regras](docs/magnifier-cases-rules.md)
- [Especificação técnica](docs/magnifier-cases-tech-spec.md)
- [Roadmap](docs/ROADMAP.md)
- [Checklist de acessibilidade e desempenho](docs/quality-checklist.md)
- [Teste em aparelho real](docs/device-test.md)
- [Relatórios da simulação](docs/simulation/README.md)
- [Publicação na Cloudflare](docs/deploy.md)
- [Partidas de teste com pessoas](docs/playtests/README.md)
- [Nova dinâmica dos mistérios (proposta)](docs/new-dynamics.md)
- [Instruções para o Claude Code](CLAUDE.md)

## Privacidade

Sem conta, sem chat, sem anúncios e sem rastreadores. O único texto digitado é o apelido (até 20 caracteres), que nunca vai para registros e some quando a sala expira.

## Licença

A definir pelo dono do projeto.
