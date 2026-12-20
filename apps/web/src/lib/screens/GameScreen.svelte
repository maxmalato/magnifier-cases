<script lang="ts">
  // Conduz a partida: vez de alguém, escolhas, confirmação, telas de resultado e revelação. Vale
  // para a partida deste aparelho e para a online; no online, fora da própria vez, as escolhas
  // viram sugestões (opinar).
  import type { Action, Proof, Question } from '@magnifier-cases/engine'
  import type { GameController } from '../game/controller.ts'
  import ConfirmDialog from '../ui/ConfirmDialog.svelte'
  import EnigmaScreen from './EnigmaScreen.svelte'
  import NoticeBar from '../ui/NoticeBar.svelte'
  import Accuse from './Accuse.svelte'
  import ChoosePlace from './ChoosePlace.svelte'
  import ChooseQuestion from './ChooseQuestion.svelte'
  import ChooseSuspect from './ChooseSuspect.svelte'
  import ClueResult from './ClueResult.svelte'
  import Notebook from './Notebook.svelte'
  import Reveal from './Reveal.svelte'
  import Turn from './Turn.svelte'
  import WrongResult from './WrongResult.svelte'
  import { askParams } from '../text.ts'
  import { duration, t, ui } from '../locale.svelte.ts'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const kit = useTheme()
  const { formatItem } = kit

  let {
    game,
    onagain,
    onhome,
    waitText,
    homeLabel,
  }: {
    game: GameController
    onagain?: (() => void) | undefined
    onhome: () => void
    waitText?: string | undefined
    homeLabel?: string | undefined
  } = $props()

  let page = $state<'turn' | 'suspect' | 'question' | 'place' | 'notebook' | 'accuse'>('turn')
  /** Suspeito escolhido, à espera da pergunta (v1.1). */
  let askingWhom = $state<string | null>(null)
  let asking = $state<Action | null>(null)
  /** Pedindo confirmação para encerrar a partida. */
  let ending = $state(false)
  /** Online, fora da própria vez: as escolhas viram sugestões. */
  const suggesting = $derived(
    !game.canAct &&
      (game.online?.canSuggest ?? false) &&
      (game.online?.suggestionsLeft ?? 0) > 0 &&
      !game.isBotTurn,
  )

  // sem poder jogar nem sugerir (vez de bot, fim), volta para a tela principal
  $effect(() => {
    if (game.isOver || (!game.canAct && !suggesting)) {
      if (page !== 'notebook') page = 'turn'
      asking = null
    }
    if (game.isOver) ending = false
    // enigma aberto (v1.2): as escolhas pela metade voltam para a vez
    if (game.view.enigma && page !== 'notebook') page = 'turn'
  })

  // a cada tela nova, o topo da página
  $effect(() => {
    void page
    void game.overlay
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 })
  })

  function confirmText(action: Action): string {
    const loc = ui.locale
    switch (action.type) {
      case 'interrogate':
        return t('confirm.interrogate', askParams(kit, action.suspectId, action.question, loc))
      case 'investigate':
        return t('confirm.investigate', { place: formatItem(game.view.teamAt, loc) })
      case 'move':
        return t('confirm.move', { place: formatItem(action.placeId, loc, 'to') })
      case 'skip-enigma':
        return t('enigma.skipConfirm')
      // acusar e resolver o enigma não pedem confirmação
      case 'accuse':
      case 'solve':
        return ''
    }
  }

  /** Investigar um lugar com enigma (v1.2): a confirmação avisa o que tem lá. */
  function confirmNote(action: Action): string | undefined {
    if (action.type !== 'investigate') return undefined
    const here = game.view.teamAt
    const entry = game.view.unopened.find((u) => u.source.type === 'place' && u.source.id === here)
    if (entry?.enigma === 'lock') return t('confirm.enigmaLock')
    if (entry?.enigma === 'note') return t('confirm.enigmaNote')
    return undefined
  }

  /** Quanto a ação gasta (pular o enigma pode custar mais de uma ação, nos dados). */
  function confirmMinutes(action: Action): number {
    const cost = action.type === 'skip-enigma' ? game.params.enigmaSkipCost : 1
    return cost * game.params.actionMinutes
  }

  function confirm() {
    const action = asking
    asking = null
    if (!action) return
    page = 'turn'
    game.act(action)
  }

  function pickSuspect(suspectId: string) {
    askingWhom = suspectId
    page = 'question'
  }

  function pickQuestion(question: Question) {
    const suspectId = askingWhom
    if (!suspectId) return
    if (game.canAct) asking = { type: 'interrogate', suspectId, question }
    else {
      game.online?.suggest({ kind: 'suspect', id: suspectId, question })
      page = 'turn'
    }
  }

  function pickPlace(placeId: string) {
    if (game.canAct) asking = { type: 'move', placeId }
    else {
      game.online?.suggest({ kind: 'place', id: placeId })
      page = 'turn'
    }
  }

  function accuse(suspectId: string, placeId: string, proof?: Proof) {
    page = 'turn'
    // v1.3: a prova (opcional) vai junto; o motor confere o formato e o selo só sai no fim
    if (game.canAct) game.act({ type: 'accuse', suspectId, placeId, ...(proof ? { proof } : {}) })
    else game.online?.suggest({ kind: 'pair', suspectId, placeId })
  }
</script>

{#if game.isOver}
  <Reveal {game} {onagain} {onhome} {waitText} {homeLabel} />
{:else if game.overlay?.kind === 'clue'}
  <ClueResult
    {game}
    overlay={game.overlay}
    onok={() => game.dismiss()}
    onnotebook={() => {
      game.dismiss()
      page = 'notebook'
    }}
  />
{:else if game.overlay?.kind === 'wrong'}
  <WrongResult {game} overlay={game.overlay} onok={() => game.dismiss()} />
{:else if game.view.enigma}
  {#key game.view.enigma.source.id}
    <EnigmaScreen
      {game}
      enigma={game.view.enigma}
      onskip={() => (asking = { type: 'skip-enigma' })}
    />
  {/key}
{:else if page === 'notebook'}
  <Notebook {game} onback={() => (page = 'turn')} />
{:else if page === 'suspect'}
  <ChooseSuspect {game} onpick={pickSuspect} onback={() => (page = 'turn')} />
{:else if page === 'question' && askingWhom}
  <ChooseQuestion
    {game}
    suspectId={askingWhom}
    onpick={pickQuestion}
    onback={() => (page = 'suspect')}
  />
{:else if page === 'place'}
  <ChoosePlace {game} onpick={pickPlace} onback={() => (page = 'turn')} />
{:else if page === 'accuse'}
  <Accuse
    {game}
    mode={game.canAct ? 'act' : 'suggest'}
    onaccuse={accuse}
    onback={() => (page = 'turn')}
  />
{:else}
  <Turn
    {game}
    onask={(action) => (asking = action)}
    onchoose={(what) => (page = what === 'suspect' ? 'suspect' : 'place')}
    onnotebook={() => (page = 'notebook')}
    onaccuse={() => (page = 'accuse')}
    onend={() => (ending = true)}
  />
{/if}

<NoticeBar online={game.online} />

{#if asking}
  <ConfirmDialog
    title={confirmText(asking)}
    note={confirmNote(asking)}
    text={t('confirm.cost', { duration: duration(confirmMinutes(asking)) })}
    guided={game.guide?.includes('confirm') ?? false}
    onconfirm={confirm}
    oncancel={() => (asking = null)}
  />
{/if}

{#if ending}
  <ConfirmDialog
    title={t('end.title')}
    text={game.online ? t('end.textOnline') : t('end.text')}
    yes={t('end.yes')}
    onconfirm={() => {
      ending = false
      game.end()
    }}
    oncancel={() => (ending = false)}
  />
{/if}
