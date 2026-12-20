# Casos da Lupa (`magnifier-cases`): especificação técnica para o Claude Code

Pré-requisito: ler `docs/magnifier-cases-rules.md`. Este documento é a base para implementar a v1. Nomes de código em inglês. A stack é uma proposta que reaproveita a do Enchente na Vila e a do Senhorio Web; confirmar antes de iniciar. Siga as documentações oficiais de cada tecnologia, arquitetura limpa e segurança por padrão.

Valores marcados **(inicial)** e regras marcadas **(a testar)** no documento de regras são hipóteses. Seus parâmetros ficam em dados de configuração (seção 6), nunca fixos no código.

## 1. Objetivos e fora de escopo (v1)

Objetivos: jogo cooperativo de dedução para 2 a 6 assentos (pessoas ou bots), nos modos um aparelho, mesa e online, como PWA para celular, tablet, desktop e navegador de Smart TV. Um tema (o bolo da festa), 10 suspeitos, 10 lugares, 4 níveis, gerador de mistérios com solucionador, bots (ideal, casual, aleatório) e simulação em lote.

Fora de escopo da v1: contas, ranking, chat, texto livre (exceto o apelido, até 20 caracteres), papéis e habilidades (seção 12), outros temas, casos em capítulos, enigmas de código, pistas binárias (que relacionam culpado e lugar), cartas com mais de um efeito.

## 2. Stack proposta

TypeScript, Svelte 5, Vite, `vite-plugin-pwa` (Workbox), pnpm monorepo, Vitest, fast-check, Playwright, axe-core, Cloudflare Workers com um Durable Object por sala (armazenamento SQLite, WebSocket). Validador de schema para os dados (por exemplo Zod; confirmar). Sem engine 3D: o mapa é HTML/SVG.

## 3. Estrutura sugerida

```
apps/web            Svelte 5 PWA (UI, modos local, mesa e online)
apps/server         Worker + Durable Object (sala)
packages/engine     regras puras, gerador e solucionador (sem I/O)
packages/content    casos (temas) "party-cake" e "camp-lantern" (v1.4): elenco, modelos de pista, textos PT-BR e EN, formatadores
packages/protocol   tipos de mensagem cliente/servidor
packages/kit        salas, assentos, reconexão, limites, modo mesa (agnóstico de jogo)
packages/bots       botMove, suggest e as políticas ideal, casual e aleatória
packages/sim        CLI de simulação em lote e relatórios
```

`packages/kit` vem do `senhorio-web` e do `village-flood` (ciclo de vida da sala, token de assento com hash, limite de mensagens, expiração, modo mesa, máquina de desconexão). Ele conhece o jogo só por uma interface:

```ts
interface GameDefinition<State, Action, Event, Config, View> {
  id: string
  newGame(config: Config, seats: SeatId[], seed: number): State
  transition(state: State, action: Action, ctx: Ctx): Result<State, Event>
  actorsOf(state: State): SeatId[]
  viewFor(state: State, seat: SeatId | 'table'): View   // NÃO é identidade neste jogo
  botMove(view: View, seat: SeatId): Action             // só a visão pública
}
```

Diferença importante em relação ao `village-flood`: aqui existe informação escondida. `viewFor` remove a solução, a semente e o conteúdo das cartas fechadas. O servidor só envia o resultado de `viewFor`. O bot recebe a visão pública, nunca o estado completo.

## 4. Domínio (`packages/engine`)

```ts
type LevelId = 'apprentice' | 'investigator' | 'expert' | 'legend'
type SuspectId = string
type PlaceId = string
type CardId = string

type ClueEffect =
  | { kind: 'exclude-suspects'; ids: SuspectId[] }
  | { kind: 'exclude-places'; ids: PlaceId[] }
  | { kind: 'only-suspects'; ids: SuspectId[] }   // grupo com 2 ou mais
  | { kind: 'only-places'; ids: PlaceId[] }       // grupo com 2 ou mais
  | { kind: 'none' }                              // ruído
  | { kind: 'lead'; target: CardSource }          // pista-guia (nova dinâmica): não descarta nada
  // v1.1: pistas que se combinam (sozinhas não descartam nada; o par vem de derivedEffects)
  | { kind: 'culprit-visited'; placeId: PlaceId }               // ligação
  | { kind: 'hideout-on-route'; suspectId: SuspectId }          // ligação
  | { kind: 'visitors'; placeId: PlaceId; ids: SuspectId[] }    // fato (lista completa)
  | { kind: 'route'; suspectId: SuspectId; ids: PlaceId[] }     // fato (lista completa)

// Indício por característica (nova dinâmica, Etapa 7): o efeito é o grupo do elenco com a
// característica ('has' → only-*, 'lacks' → exclude-*). Texto: clue.trait.ID.POLARIDADE com
// o sufixo do estilo do nível ('', '.clear' ou '.mystery').
interface TraitClue { id: string; polarity: 'has' | 'lacks' }

type Question = 'who' | 'where'   // v1.1: "Viu alguém?" (suspeitos) e "Onde você esteve hoje?" (lugares)
type CardSource =
  | { type: 'place'; id: PlaceId }                                // id da carta: place:ID
  | { type: 'suspect'; id: SuspectId; question: Question }       // id da carta: suspect:ID:PERGUNTA

interface ClueCard {
  id: CardId
  source: CardSource
  effect: ClueEffect
  textKey: string                    // chave i18n do modelo
  slots: Record<string, string[]>    // ids que preenchem o modelo
  trait?: TraitClue                  // só nos indícios
  opened: boolean
  openedAtAction?: number
  openedBySeat?: SeatId
}

interface Solution { culpritId: SuspectId; hideoutId: PlaceId }   // SECRETO

interface GameState {
  level: LevelId
  params: DifficultyParams            // cópia dos dados do nível no início da partida
  seed: number                        // SECRETO (a semente revela a solução)
  cast: { suspects: SuspectId[]; places: PlaceId[] }
  solution: Solution                  // SECRETO
  cards: ClueCard[]                   // texto e efeito SECRETOS enquanto !opened
  oracle: { minCost: number; keyCardIds: CardId[]; slack: number }   // SECRETO
  teamAt: PlaceId | 'square'
  actionsLeft: number
  seats: SeatId[]; activeSeat: SeatId; turn: number
  wrongAccusations: { suspectId: SuspectId; placeId: PlaceId; atAction: number; seat: SeatId }[]
  phase: 'playing' | 'won' | 'timeout' | 'ended'
}
```

Ações (união discriminada): `move { placeId }`, `investigate`, `interrogate { suspectId, question }`, `accuse { suspectId, placeId, proof? }`; v1.2: `solve { answer: number[] }` e `skip-enigma`.

v1.3 (`docs/v1.3-proposal.md`):

- **Evidência:** `evidenceDomain(card)` dá `'suspect'`, `'place'` ou `null` (carta com `trait.polarity === 'has'` e efeito `only-suspects`/`only-places`). `evidenceOf(opened)` lista as evidências na ordem em que abriram.
- **Prova:** `proof: { suspectCardId, placeCardId }`. `proofFits(state, proof)` não olha a solução (as duas cartas abertas, evidências do tipo certo); a acusação com prova que não encaixa é recusada (`invalid-proof`). Na vitória, o estado guarda `proof`. `proofHolds(state, proof)` confere, com a solução, se os efeitos incluem o culpado e o esconderijo; só roda em `revealOf`. A prova nunca muda fase, tempo nem acusação errada.
- **História:** `oracle.story = { culpritRoute, hideoutTrait }` (SECRETO, opcional para salas antigas), escolhido pelo gerador sem usar o PRNG. `Reveal` ganha `story: { culpritRoute (sem o esconderijo), hideoutTrait, evidence: { cardId, trait, domain, source }[] (no máximo a primeira do culpado e a primeira do esconderijo), missedSource }` e `proved`. O conteúdo monta as frases com `storyLines(reveal, phase, locale, time)`.
- **Desafio do dia:** `isDailyDate(date)` valida `AAAA-MM-DD` (anos 2000 a 2999, calendário real, sem `Date`); `dailySeed(date, level)` faz FNV-1a de `daily|data|nível` com o finalizador do murmur3 e lança `RangeError` com data inválida. A interface lê o calendário e passa a data.

v1.4 (`docs/v1.4-proposal.md`):

- **Caso da partida:** o estado e a `PublicView` ganham `themeId` (o `id` do `ThemePack`, público: não revela a solução). Nada muda nas regras.
- **Desafio do dia por caso:** `dailySeed(date, level, themeId?)`. Sem `themeId`, a conta é a da v1.3 (`daily|data|nível`); com ele, `daily|data|nível|caso`. O conteúdo (`themeDailySeed`) manda o caso original (o bolo) sem id, para o desafio do bolo não mudar.

Enigmas (v1.2, `docs/v1.2-proposal.md`): uma carta de lugar pode ter `enigma: { puzzle, answer }` (SECRETO até investigar). `puzzle` é o desenho do enigma: no bilhete, `pieces: { part, top, bottom }[]` na ordem embaralhada (bordas `straight` ou um formato de `tearShapes`); no cadeado, `wheels: { sequence, options }[]` com ids dos símbolos do tema (`ThemePack.symbols`). `answer`: no bilhete, os índices dos pedaços na ordem de leitura; no cadeado, a opção certa de cada roda. A resposta sempre sai da tela: `solvePuzzle(puzzle)` resolve só com a parte pública (`noteOrders` e `lockAnswers`). Ao investigar um lugar com enigma, a carta continua fechada e o estado ganha `pendingEnigma { cardId, seat, atAction, wrongTries }`; a vez fica com quem recebeu. `solve` é de graça: errada, conta a tentativa (e a cada `enigmaHintAfter` erros uma ajuda, nunca a resposta inteira, `hintsOf`); certa, abre a carta (`enigmaResult: 'solved'`) e passa a vez. `skip-enigma` exige `actionsLeft ≥ enigmaSkipCost`, abre a carta (`'skipped'`) e gasta esse custo. Com um enigma pendente, as outras ações são recusadas (`enigma-pending`); sem enigma, `solve` e `skip-enigma` são recusadas (`no-enigma`); resposta sem o formato do enigma, `invalid-answer`.

Pistas que se combinam (v1.1): `combinedEffect(link, fact)` diz o que uma ligação e um fato dizem juntos (par feito: `only-*`; cruzado: `exclude-*` de quem não passou ou do lugar por onde a pessoa não passou). `derivedEffects(cards)` junta todos; `candidatesOf`, o caderno (`byCardIds` e `inGroupOf` com as duas cartas) e o solucionador usam os dois. `matchingPairs(cards)` dá os pares feitos um para o outro (aviso "Combina com a pista N").

Eventos (UI, som e log): `moved`, `clue-found`, `testimony-given`, `candidates-changed`, `accused-wrong`, `clock-advanced`, `turn-started`, `bot-took-over`, `player-returned`, `won`, `timed-out`, `ended`, `revealed`; v1.2: `enigma-found`, `enigma-wrong`, `enigma-hint`, `enigma-solved`, `enigma-skipped`.

Contrato: `transition(state, action, ctx)` é pura e devolve `{ ok, state, events, reason }`. Nunca muta a entrada. `ctx` traz o assento que age. Toda validação acontece aqui e no servidor.

Visão pública:

```ts
interface PublicView {
  level: LevelId
  params: PublicDifficultyParams       // todos os campos de DifficultyParams (decisão de 25/11/2026)
  cast: { suspects: SuspectId[]; places: PlaceId[] }
  teamAt: PlaceId | 'square'
  actionsLeft: number; clock: string   // "15:30", derivado
  seats: SeatId[]; activeSeat: SeatId
  opened: { id: CardId; source: CardSource; effect: ClueEffect; textKey: string; slots: Record<string, string[]> }[]
  unopened: { source: CardSource; enigma?: 'note' | 'lock' }[]   // só as origens; v1.2: o tipo do enigma é público
  candidates: { suspects: SuspectId[]; places: PlaceId[] }
  notebook: { suspects: NotebookEntry[]; places: NotebookEntry[] }
  wrongAccusations: { suspectId: SuspectId; placeId: PlaceId }[]
  phase: 'playing' | 'won' | 'timeout' | 'ended'
  enigma?: PublicEnigma                // v1.2: só enquanto há enigma pendente
  reveal?: { solution: Solution; keyCardIds: CardId[]; keyCards: RevealedCard[]; hint: HintData; story: StoryFacts; proved: boolean }   // só quando phase !== 'playing'
}
// v1.2: sem a resposta pronta e sem o efeito. `note` só no bilhete (exceção aprovada em
// 18/12/2026); no cadeado nada da pista sai. `hinted` é o começo da resposta dado pelas ajudas.
interface PublicEnigma {
  source: CardSource; seat: SeatId; puzzle: EnigmaPuzzle; wrongTries: number
  hinted: number[]; canSkip: boolean; note?: { textKey: string; slots: Slots }
}
interface NotebookEntry { id: string; status: 'open' | 'eliminated'; byCardIds: CardId[]; inGroupOf: CardId[] }
```

## 5. Regras como funções

- `candidates(state): { suspects: Set; places: Set }`: parte de todos os suspeitos e lugares do elenco e aplica os efeitos das cartas **abertas**. `exclude-*` remove o grupo; `only-*` mantém só o grupo; `none` não faz nada. É a fonte do caderno (derivado, nunca guardado).
- `cardCost(card, enigmaSkipCost = 0)`: 1 para carta de suspeito (interrogar); 2 para carta de lugar (ir + investigar); v1.2: carta com enigma soma `enigmaSkipCost` (o pior caso, pular). Usado só pelo solucionador e pelas métricas. No jogo, `move` e `investigate` cobram 1 cada.
- `clock(level params, actionsLeft)`: `início = deadline − actionsTotal × actionMinutes`; horário atual = `deadline − actionsLeft × actionMinutes`. Em dados ficam `deadline` (`18:00`), `actionMinutes` (30) e `actionsTotal`.
- `canShowTable(screen: { width: number; height: number }): boolean`: `Math.min(width, height) >= 600`. A UI usa `window.screen`, não a janela. Função pura, com tabela de testes.
- `transition`:
  - `move`: lugar válido e diferente do atual; `actionsLeft −= 1`; `teamAt = placeId`.
  - `investigate`: exige `teamAt !== 'square'` e carta do lugar fechada; abre a carta; `actionsLeft −= 1`.
  - `interrogate`: carta do suspeito fechada; abre; `actionsLeft −= 1`.
  - `accuse`: só se `actionsLeft ≥ 1` e a dupla estiver entre os candidatos e ainda não acusada. Acerto: `phase = 'won'`, sem custo. Erro: registra a acusação, `actionsLeft −= wrongAccusationCost`. v1.3: com `proof`, exige `proofFits` (`invalid-proof`); a prova só vale para o selo.
  - Depois de qualquer ação: se `actionsLeft ≤ 0` e `phase === 'playing'`, `phase = 'timeout'`. Se a fase mudou para `won` ou `timeout`, emitir `revealed`.
  - Passa a vez ao próximo assento (ordem fixa) quando a fase continua `playing`, salvo se a ação achou um enigma (a vez fica com quem recebeu até `solve` certo ou `skip-enigma`).
  - v1.2: `solve` não gasta tempo; `skip-enigma` gasta `enigmaSkipCost`. Se a ação de investigar que achou o enigma foi a última, o tempo acaba e a carta fica fechada.
- `legalActions(view)`: com enigma pendente, só `skip-enigma` (quando dá tempo). As respostas de `solve` não são listadas: qualquer resposta com o formato do enigma é aceita.
- `endGame(state)`: encerra a partida a pedido da equipe (botão "Encerrar partida"). Não é uma jogada: não depende de quem tem a vez e não gasta tempo. `phase = 'ended'`; emite `ended` e `revealed`. Recusa (`game-over`) se a partida já acabou. No online, o kit só aceita a mensagem `end` de quem comanda a sala; a mesa não pode enviá-la.
- `hint(state): HintData`: calculada a partir de `oracle.keyCardIds` ("as pistas N e M juntas já deixavam um único resultado"). Nunca uma dica genérica.

## 6. Gerador e solucionador de mistérios

Fica em `packages/engine` (`generateMystery`, `solve`). Determinístico a partir da semente (PRNG serializável, por exemplo mulberry32). Nunca usar `Math.random` no motor.

```ts
generateMystery(params: DifficultyParams, theme: ThemePack, seed: number): Mystery
// Mystery = { cast, solution, cards, oracle }
```

Passos:

1. Sortear N suspeitos e M lugares do elenco; sortear culpado e esconderijo.
2. Para cada carta (um lugar ou um suspeito), sortear o tipo de efeito conforme a mistura do nível (`noiseRate`, `includeRate`, tamanho do grupo de exclusão) e escolher um modelo de texto compatível.
3. Preencher o efeito **verdadeiro** para a solução: `exclude-*` com itens que não são a solução, `only-*` com grupos que contêm a solução, tamanho ≥ 2.
4. Aplicar as regras de justiça: sem carta que elimina a própria origem; sem pista de tamanho 1; sem padrão de formato que revele a solução.
   - v1.1: cada suspeito tem uma carta por pergunta, e a resposta fala do domínio da pergunta. Depois das cartas, o gerador monta o mapa de visitas (secreto, nunca sai do gerador) coerente com elas (modelos com `visits` no tema) e troca algumas cartas por pares (`pairCount`); um par ou uma dedução cruzada que descarte a solução ou a própria origem faz a tentativa recomeçar.
   - v1.2: com `enigmaCount.max > 0`, sorteia quantos lugares têm enigma (`enigmaCount`), o tipo de cada um (`enigmaKinds`) e monta o bilhete (`noteParts` pedaços, rasgos com formatos diferentes, nunca já na ordem certa) ou o cadeado (`lockWheels` rodas; padrão de `lockPatterns` repetido pelo menos duas vezes, mais um pedaço sorteado; 4 opções com todos os símbolos da sequência). Os enigmas entram depois da primeira prova (sem enigmas) e só em lugares cuja carta descarta algo sozinha, preferindo as do conjunto de custo mínimo (decisão de 18/12/2026: enigma visível e pista forte); depois o mistério é provado de novo com o custo de pular. Com `enigmaCount.max = 0` o sorteador não é chamado (as sementes antigas geram o mesmo mistério).
5. Rodar o solucionador (abaixo). Aceitar se a solução é única e `actionsTotal − minCost ≥ minSlack`. Caso contrário, tentar de novo com o próximo estado do PRNG, até `maxAttempts` (inicial: 500). Se esgotar, lançar erro tipado (`MysteryGenerationError`) que os testes e a simulação contam.

Solucionador (`solve(cards, cast)`):

- Cada carta vira duas máscaras de bits (suspeitos e lugares) do que ela **mantém**. `none` mantém tudo.
- Unicidade: o AND de todas as máscaras deixa 1 suspeito e 1 lugar, que são os da solução.
- Custo mínimo: percorrer subconjuntos de cartas com custo ≤ `actionsTotal`, por busca em profundidade com poda por custo, e guardar o menor custo cujo AND deixa só a solução. Com N + M ≤ 20 a enumeração completa (2^20) também cabe, em milissegundos. Medir os dois e escolher o mais simples que atenda a 50 ms por mistério.
- v1.1: cada par com efeito vira uma opção de duas cartas na busca (custo das que ainda não foram escolhidas); o que está descartado sai de todas as cartas escolhidas e de todos os pares completos entre elas, então a busca continua exata quando uma carta forma pares com várias outras.
- v1.2: `solve(cards, cast, maxCost, enigmaSkipCost)` soma o custo de pular às cartas com enigma (pior caso): o mistério é resolvível mesmo para quem pula todos.
- Saída: `{ unique, minCost, keyCardIds, slack }`. Os `keyCardIds` alimentam a revelação e a dica.

Verificação: um teste compara o solucionador com a enumeração bruta em mistérios pequenos.

## 7. Dados de configuração

Tudo em dados validados por schema (JSON ou TS tipado com schema), não no código:

```ts
interface DifficultyParams {
  id: LevelId
  suspectCount: number; placeCount: number
  actionsTotal: number; actionMinutes: number; deadline: string   // '18:00'
  wrongAccusationCost: number
  noiseRate: number                                  // 0..1
  excludeGroupSize: { min: number; max: number }
  includeRate: number                                // taxa de cartas only-*
  includeGroupSize: { min: number; max: number }     // inicial: 2..3
  placeTargetRate: number                            // 0..1, cartas que falam de lugares (inicial: 0,5)
  minSlack: number
  suggestEnabled: boolean
  maxAttempts: number                                // tentativas do gerador (inicial: 500)
  // nova dinâmica (Etapa 7): leadRate, traitRate, traitLacksRate, clueStyle, notebookMode,
  // maxWrongAccusations (docs/new-dynamics.md)
  pairCount: { min: number; max: number }            // v1.1: pares que se combinam por mistério
  routeSize: { min: number; max: number }            // v1.1: lugares de cada rota no mapa de visitas
  pairHints: boolean                                 // v1.1: caderno mostra "Combina com a pista N"
  enigmaCount: { min: number; max: number }          // v1.2: lugares com enigma por mistério
  enigmaKinds: { note: number; lock: number }        // v1.2: pesos do tipo de enigma
  noteParts: number                                  // v1.2: pedaços do bilhete (2 a 4)
  lockWheels: number                                 // v1.2: rodas do cadeado
  lockPatterns: string[]                             // v1.2: padrões das rodas ("AB", "AAB"…)
  enigmaSkipCost: number                             // v1.2: ações para pular um enigma
  enigmaHintAfter: number                            // v1.2: erros antes de cada ajuda
}

interface ThemePack {
  id: 'party-cake'
  startPlaceId: 'square'
  suspects: { id: SuspectId; nameKey: string; gender: 'm' | 'f' }[]
  places: { id: PlaceId; nameKey: string; gender: 'm' | 'f' }[]
  templates: ClueTemplate[]
  symbols: string[]          // v1.2: símbolos do cadeado (pelo menos 4; nomes e desenhos fora do motor)
}
interface ClueTemplate {
  id: string
  effectKind: ClueEffect['kind']
  sourceType: 'place' | 'suspect' | 'both'
  textKey: string            // chave i18n, com marcadores {suspects}, {places}
  weight: number
  visits?: 'source-was-there' | 'nobody-there'   // v1.1: o que o texto diz sobre o mapa de visitas
}
```

Os valores iniciais da tabela da seção 7 do documento de regras entram em `DifficultyParams`. O tema tem dezenas de modelos de texto por tipo de efeito (PT-BR e EN), em `packages/content`.

**Casos (v1.4):** `packages/content` tem um registro (`themes`, `themeIds`, `defaultThemeId = 'party-cake'`) com a ficha do motor e os textos de cada caso. `themeKit(themeId)` devolve os formatadores e os textos já ligados ao caso (`formatItem`, `formatList`, `nameOf`, `titleOf`, `renderClue`, `themeText`, `storyLines`, `symbolName`); id ausente ou desconhecido vira o caso original. `themeText` aceita valores que não são do elenco (`{deadline}`, `{n}`), preenchidos antes dos formatadores. Na interface, o App diz o caso da partida uma vez, pelo contexto do Svelte (`provideTheme`), e cada tela usa `useTheme()`. O treino ("Como jogar") é sempre no bolo.

**Formatadores de texto:** a concordância não pode ficar nas frases. O pacote `content` oferece formatadores para cada item (`def` = "a Padaria", `of` = "da Padaria", `in` = "na Padaria", `to` = "à Padaria") e para listas ("A, B e C" / "A, B and C"), a partir de `gender` e dos dados. Teste com todos os itens do elenco nos dois idiomas.

`CharacterParams` (papéis) **não** existe na v1 (seção 12).

## 8. Protocolo e salas

- Reaproveitar o protocolo do `kit`: código de sala de 6 caracteres, token de assento (a "senha" do assento) guardado como hash SHA-256, limite de 40 mensagens por 10 s, expiração de 12 h, assento de mesa.
- Mensagens: `action`, `state` (sempre o resultado de `viewFor`), `resync` (visão completa na reconexão), `suggest` (opinar: opção do menu, lugar, suspeito com a pergunta opcional desde a v1.1, dupla ou, na v1.2, resposta do enigma pendente (`answer`, os mesmos números da ação `solve`, aceita só no formato do enigma e sem dizer se está certa); efêmera, fora do estado, uma por jogador, limpa quando a ação é resolvida, com limite de frequência), `mark` (caderno compartilhado da equipe: qualquer jogador risca ou desfaz, a mesa não; validada pelo jogo; apagada a cada partida nova), `end` (encerrar, só quem comanda) e eventos de desconexão.
- O servidor guarda o estado completo (com a solução) e **só envia `PublicView`**. Nenhuma mensagem, log ou erro pode conter a solução, a semente, o `oracle` ou o conteúdo de cartas fechadas.
- A semente é gerada no servidor (fonte de aleatoriedade do ambiente). No modo local, no aparelho.
- Desafio do dia (v1.3): `RoomConfig` ganha `daily?` (`AAAA-MM-DD`, validada por `isDailyDate`). Quem cria a sala manda a data do aparelho, na criação ou na mensagem `config`; o servidor só aceita ontem, hoje ou amanhã em UTC (`roomConfigAllowed`, senão `invalidConfig`) e usa `dailySeed(data, nível)` no lugar da semente sorteada.
- Caso da sala (v1.4): `RoomConfig` ganha `theme?` (id do caso). O protocolo só confere o formato; o servidor recusa caso desconhecido (`invalidConfig`, na criação e na mensagem `config`) e gera o mistério com o caso da sala. Sem `theme`, o caso original, para salas e aparelhos de antes da v1.4. No desafio do dia, a semente é `themeDailySeed(data, nível, caso)`. O teste de vazamento roda nos dois casos.
- Sem contas. Apelido digitado, até 20 caracteres e único na sala (como no Enchente na Vila); nunca em log, apagado com a sala. Nada de dado pessoal em logs.

## 9. Desconexão e bots

Máquina de estados por assento humano, do `kit`: `connected` → `away` → `bot-controlled` (após cerca de 20 s na vez dele, ou ao chegar o turno dele) → `returning` → `connected` (no início do turno dele). Eventos `bot-took-over` e `player-returned` alimentam o aviso.

`packages/bots`, funções puras sobre `PublicView`:

- `botMove(view, seat, skill)`: `skill` é `'ideal' | 'casual' | 'random'`. Determinística para o mesmo estado e semente de decisão.
- **Ideal:** mantém o conjunto de candidatos. Escolhe a carta com maior ganho esperado de eliminação por ação gasta (suspeito custa 1, lugar custa 2, ou 1 se a equipe já está lá), usando as médias da mistura do nível (`DifficultyParams`) como informação a priori, nunca o conteúdo de cartas fechadas. Acusa quando resta uma dupla, quando acusar todas as duplas cabe no relógio, ou na última ação. Política documentada em `packages/bots/src/policies.ts` (Etapa 2). v1.1: cada pergunta a um suspeito é uma carta, e a estimativa só mexe no domínio da pergunta; os candidatos incluem o que os pares dizem juntos; a carta que provavelmente completa um par começado ganha peso (`pairBonus`).
- **Casual:** o ideal com defeitos configuráveis (`mistakeRate`, `ignorePartialRate`, `earlyAccuseRate`, `earlyAccuseMaxPairs`, `misreadMysteryRate` e, na v1.1, `missPairRate`), em `packages/bots/data/bot-params.json`, calibrados com partidas reais.
- **Aleatório:** linha de base. Abre cartas ao acaso e acusa quando restam poucos candidatos.
- **Prova do caso (v1.3):** `proofFor(view, suspectId, placeId)` escolhe, só entre as cartas abertas, a primeira evidência que inclui o suspeito e a primeira que inclui o lugar acusados. O ideal prova sempre que tem as duas; o casual, com a chance `proveRate` (inicial 0,5), numa sequência de sorteio própria, para as jogadas não mudarem; o aleatório nunca prova. A prova nunca muda a jogada.
- `suggest(view, seat)`: usa a política ideal, exibida como dica quando `suggestEnabled`.
- O bot roda no servidor (online) ou no cliente (local), sempre a mesma função pura.

## 10. UI (Svelte 5)

Telas (alinhadas aos mockups em `docs/mockups/`): início (criar sala, entrar, jogar local), lobby (apelidos, bots, nível), novo mistério (briefing), vez de alguém (escolher ação), nova pista, interrogatório, caderno, acusação, revelação, mesa (TV ou tablet), partida de treino ("Como jogar": `apps/web/src/lib/tutorial`, um `GameController` que envolve a partida local e só aceita a ação do passo atual; os componentes destacam o alvo do passo pela propriedade `guide`; desde a v1.2, o treino começa de um estado pronto, `tutorialState()`, que põe o bilhete fixo `tutorial.note` na carta do lugar da pista-chave, e o `LocalGame` aceita esse estado na opção `state`; na v1.3, o passo `tab` (`case`) vem logo depois de riscar a primeira evidência e avança quando o `Notebook` chama `openCase()` ao abrir a aba da maleta), enigma (v1.2: `EnigmaScreen` com `EnigmaBoard`, bilhete ou cadeado; quem recebeu responde, os outros sugerem; a mesa mostra o mesmo quadro sem toque).

- Componentes: `ClockPill`, `ActionSegments` (barra com `actionsTotal` segmentos, não 8 fixos), `PlaceGrid` (grade do mapa, 3×2, 3×3 ou 4×3), `Notebook`, `ClueCard`, `SuggestionMarker`, `OptionList`.
- O texto da regra e os números do relógio vêm de `DifficultyParams`. Nenhum valor de nível fica escrito na tela.
- Alvos de toque de pelo menos 44 px; botões principais de 56 px. Itens bloqueados mostram o motivo.
- Toda ação que gasta tempo pede confirmação.
- A tela de resultado é local: "OK" só fecha a sobreposição neste aparelho. O caderno sempre tem a pista.
- Mesa: `canShowTable(window.screen)` decide se a opção aparece. Em celular, a rota da mesa redireciona para a tela do jogador com um aviso curto. É uma barreira de interface.
- Anúncio de pistas e relógio em `aria-live`. `prefers-reduced-motion` respeitado. PT-BR e EN.
- v1.3: aba "Maleta" ao lado do caderno (`Notebook`, abas com setas; `EvidenceTag` com o ícone da característica, o nome e "Achado na…"/"Contado pelo…"); passo "Provar o caso" na acusação, só ao acusar de verdade, com evidência dos dois tipos e fora do treino (com a prova à mostra, o botão principal espera as duas escolhas, e "Acusar sem provar" segue sem prova); revelação com `storyLines`, uma frase a cada 1,4 s (todas de uma vez com `prefers-reduced-motion`), "Ver tudo", o texto inteiro para o leitor de tela e o selo; botão "Desafio do dia" (início, lobby, criação da sala online; na mesa, o celular que comanda liga e a mesa mostra). `src/lib/daily.ts` lê a data do aparelho (`?today=` só para testes) e guarda em `localStorage` (`magnifier-cases:daily`) só data, nível e horário da vitória dos últimos 7 dias.
- v1.4: escolha do caso (`CaseChoice`, um cartão de rádio por caso com `theme.title` e `theme.pitch`) no lobby, na criação da sala online e no lobby online (só quem comanda muda; a configuração da sala leva `theme`). Na mesa, o celular que comanda escolhe, e a mesa mostra o título do caso. `src/lib/case-choice.ts` guarda em `localStorage` (`magnifier-cases:case`) só o id do último caso; id desconhecido ou armazenamento bloqueado volta ao caso original. O registro do desafio do dia ganha o caso na chave (`data|nível|caso`); o bolo mantém a chave da v1.3 (`data|nível`).
- Versão nova (v1.2.1): o service worker novo espera (`registerType: 'prompt'`); `src/lib/pwa/update.svelte.ts` registra o `sw.js`, confere ao abrir e quando o app volta do segundo plano (`visibilitychange`) e, ao tocar em "Atualizar agora" (só na tela inicial), manda `SKIP_WAITING` e recarrega em `controllerchange`. A tela inicial mostra a versão (`version` de `apps/web/package.json`, injetada como `__APP_VERSION__`).

**Mockups:** telas de referência em `docs/mockups/` e o código-fonte em `docs/mockups/source/`. Paleta: fundo `#2B2230`, painéis `#3A2E42`, creme `#F6EFE0`, âmbar `#F2B84B`, tinta `#2B2230`, texto secundário `#CDBFD2` e `#E7DDEA`, contorno `#8A7790`, verde de apoio `#8BD3A0`; fontes Fredoka (títulos) e Nunito (texto). Os mockups usam um caso ilustrativo que **não** segue todas as regras de justiça; veja `docs/mockups/LEIA-ME.md` para as diferenças.

## 11. Testes

- **Unidade:** `candidates` para cada tipo de efeito (inclusive grupos que se cruzam); `cardCost`; derivação do relógio por nível (13:00, 14:00, 14:00, 14:30); custos e bloqueios de cada ação; acusação (acerto sem custo, erro com custo, erro que estoura o relógio vira `timeout`, dupla repetida bloqueada, item eliminado bloqueado); `canShowTable` (tabela: 390×844 celular em pé e deitado = não; 768×1024 tablet = sim; 1280×720 notebook = sim; dobrável aberto); formatadores de texto nos dois idiomas; solucionador contra enumeração bruta.
- **Propriedades (fast-check):** a solução **sempre** pertence aos candidatos (toda pista é verdadeira); candidatos nunca aumentam; `transition` nunca muta a entrada; mesma semente e mesmas ações geram o mesmo resultado; nenhuma carta elimina a própria origem; nenhum `only-*` com grupo de tamanho 1; todo mistério gerado é único e tem `slack ≥ minSlack`; `viewFor` nunca vaza (ver abaixo); v1.3: a mesma data e o mesmo nível geram o mesmo mistério com qualquer número de assentos; a prova nunca muda fase, tempo nem acusação errada; os fatos da história batem com a solução; as frases da história só citam o culpado, o esconderijo e os lugares da rota.
- **Vazamento:** construir um estado com marcadores únicos (strings sentinela) no texto de cartas fechadas, na solução, na semente e no `oracle` (inclusive `oracle.story`, v1.3), serializar `viewFor` para cada assento e para a mesa, e garantir que nenhum marcador aparece. O mesmo teste roda no servidor sobre as mensagens enviadas.
- **Simulação (`packages/sim`, fora do `pnpm test`):** 10.000 mistérios por nível × bot (ideal, casual, aleatório). Métricas: taxa de vitória, ações usadas, horário médio de resolução, causa do fim, taxa de rejeição do gerador, distribuição da folga, tempo de geração, e diferença ideal − aleatório (meta ≥ 25 pontos). Relatório em tabela e em JSON versionado (`docs/simulation/`). Metas em `packages/sim/data/targets.json`. v1.3: o relatório mostra, entre as vitórias, quantas tiveram o selo e quantas tinham evidência para provar; `--daily` confere os desafios do dia (`--days`, padrão 365, a partir de `--from`, padrão hoje): toda data gera o mistério, com solução única e a folga do nível (senão, quebra o build), e avisa se o mistério se repete entre datas ou se a geração passa de 50 ms. v1.4: `--theme` escolhe o caso simulado (padrão `party-cake`); o relatório diz o caso. Uma versão reduzida (`pnpm simulate:check`, 2.000 mistérios por nível e bot, mais 365 desafios do dia; desde a v1.4, em cada caso) roda na CI e **quebra o build** se um nível sair da meta; a faixa do bot casual é só aviso até a calibração com partidas reais.
- **E2E (Playwright):** criar sala, entrar, jogar até vencer, errar uma acusação, tempo esgotado, opinar, desconexão com bot assumindo e volta, mesa (em viewport de tablet; em celular a opção não aparece), um aparelho.
- **Acessibilidade (axe-core):** todas as telas, nos temas claro e escuro.
- **Aparelhos reais:** celular, tablet e navegador de Smart TV antes de fechar a etapa de mesa, inclusive celular com "site para computador" ligado.

## 12. Pontos de extensão (depois da v1)

- **Papéis e habilidades ("Modo Equipe"):** só depois da v1. Quando entrar: `CharacterParams` em dados, um registro de habilidades que o `transition` consulta por assento (`ctx.seat`), opção ligável no lobby, metas de vitória próprias. Na v1 não escrever esse código nem campos reservados no estado.
- **Outros temas:** novo `ThemePack` (elenco, modelos de texto, arte) sem mudar o motor. Só depois da v1.
- **Casos em capítulos** e **enigmas de código** como tipo de pista (inspiração geral de séries de mistério): ideias, sem compromisso.
- **Pistas que apontam onde procurar** (`lead`): entraram na Etapa 7 (nova dinâmica), depois das partidas reais.
- **Nova dinâmica (Etapa 7):** fichas no `ThemePack` (`traits` e a ficha de cada item, validadas pelo schema), novos dados do nível (`leadRate`, `traitRate`, `traitLacksRate`, `clueStyle`, `notebookMode`, `maxWrongAccusations`), fase `exhausted` (acusações esgotadas) e o caderno compartilhado no `kit` (mensagem `mark`, validada por `GameDefinition.parseMark`, fora do estado do jogo). Detalhes em `docs/new-dynamics.md`. Depois da v1.0: pistas que se combinam, escolha da pergunta, enigmas, evidências, desafio do dia.

## 13. Segurança e privacidade

- Princípio do menor privilégio. Validar toda ação no servidor. O servidor é a única fonte da verdade e a única que conhece a solução no modo online.
- Token de assento só como hash. Limites de frequência por conexão. Sala expira em 12 h.
- Sem dados pessoais além do apelido digitado (nunca em log, apagado com a sala) e sem credenciais no repositório (variáveis de ambiente e `wrangler secret`; `.env.example` só com valores fictícios).
- Nenhum log com a solução, a semente ou o conteúdo de cartas fechadas. Erros devolvidos ao cliente não citam esses dados.
- Sem rastreadores, anúncios ou compras. LGPD e ECA Digital: revisão com advogado antes da publicação.
- Em exemplos e testes, usar apenas dados fictícios (apelidos como "Raposa Curiosa"; nomes de teste Ana, Bruno, Carla, Diego, Elisa, Fábio).

## 14. Marcos sugeridos

Veja `docs/ROADMAP.md`, que detalha as etapas, o critério de "pronto" de cada uma e a ordem recomendada (motor, gerador e simulação antes das telas).
