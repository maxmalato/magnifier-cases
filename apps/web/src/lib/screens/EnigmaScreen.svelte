<script lang="ts">
  // Enigma pendente (v1.2): quem investigou monta o bilhete ou abre o cadeado. Errar é de graça;
  // pular gasta tempo e mostra a pista. Os outros veem o mesmo enigma: no online, tocam para
  // sugerir uma resposta; com bot na vez, só acompanham. A conferência é sempre do motor.
  import { splitNote } from '@magnifier-cases/content'
  import type { PublicEnigma } from '@magnifier-cases/engine'
  import { untrack } from 'svelte'
  import type { GameController } from '../game/controller.ts'
  import ActionSegments from '../ui/ActionSegments.svelte'
  import EnigmaBoard from '../ui/EnigmaBoard.svelte'
  import Header from '../ui/Header.svelte'
  import SuggestionList from '../ui/SuggestionList.svelte'
  import { duration, t, tn, ui } from '../locale.svelte.ts'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const { renderClue, themeText } = useTheme()

  let {
    game,
    enigma,
    onskip,
  }: {
    game: GameController
    enigma: PublicEnigma
    /** Pede confirmação para pular (gasta tempo). */
    onskip: () => void
  } = $props()

  const view = $derived(game.view)
  const puzzle = $derived(enigma.puzzle)
  const isNote = $derived(puzzle.kind === 'note')
  const size = $derived(puzzle.kind === 'note' ? puzzle.pieces.length : puzzle.wheels.length)
  /** Online, fora da vez: tocar vira sugestão (enquanto houver trocas). */
  const suggesting = $derived(!game.canAct && !game.isBotTurn && (game.online?.canSuggest ?? false))
  const canPropose = $derived(suggesting && (game.online?.suggestionsLeft ?? 0) > 0)
  const interactive = $derived(game.canAct || canPropose)

  /** Bilhete: o texto de cada pedaço (o motor manda a pista inteira; o corte é do conteúdo). */
  const texts = $derived.by(() => {
    if (puzzle.kind !== 'note' || !enigma.note) return undefined
    const parts = splitNote(renderClue(enigma.note, ui.locale), puzzle.pieces.length)
    return puzzle.pieces.map((p) => parts[p.part] ?? '')
  })

  /** O que a pessoa tocou (sem as ajudas do jogo). */
  let picked = $state<number[]>([])
  /** As ajudas do jogo valem sempre: no bilhete, os primeiros pedaços; no cadeado, as rodas. */
  const answer = $derived.by(() => {
    const hinted = enigma.hinted
    if (isNote) return [...hinted, ...picked.filter((i) => !hinted.includes(i))]
    return Array.from({ length: size }, (_, w) => hinted[w] ?? picked[w] ?? -1)
  })
  const complete = $derived(isNote ? answer.length === size : answer.every((option) => option >= 0))

  // errou: avisa, e o bilhete volta para as ajudas (o cadeado guarda as escolhas)
  // (ao abrir a tela de novo, os erros antigos não aparecem como novos)
  let seenWrong = $state(untrack(() => enigma.wrongTries))
  let wrong = $state(false)
  $effect(() => {
    const tries = enigma.wrongTries
    if (tries > seenWrong) {
      wrong = true
      if (isNote) picked = []
    }
    seenWrong = tries
  })

  function pickPiece(index: number) {
    wrong = false
    picked = [...picked.filter((i) => !enigma.hinted.includes(i)), index]
  }
  function pickOption(wheel: number, option: number) {
    wrong = false
    const next = Array.from({ length: size }, (_, w) => picked[w] ?? -1)
    next[wheel] = option
    picked = next
  }
  function undo() {
    wrong = false
    picked = picked.filter((i) => !enigma.hinted.includes(i)).slice(0, -1)
  }
  const canUndo = $derived(isNote && answer.length > enigma.hinted.length)

  function submit() {
    if (!complete) return
    if (game.canAct) game.act({ type: 'solve', answer })
    else if (canPropose) game.online?.suggest({ kind: 'answer', answer })
  }

  /** Treino: os pedaços a tocar, na ordem ("piece:N"); fica destacado o próximo. */
  const guidedPiece = $derived.by(() => {
    const order = (game.guide ?? [])
      .filter((g) => g.startsWith('piece:'))
      .map((g) => Number(g.slice(6)))
    return isNote && order.length > 0 ? order[answer.length] : undefined
  })

  const skipMinutes = $derived(duration(view.params.enigmaSkipCost * view.params.actionMinutes))
  const solver = $derived(game.active.name)
</script>

<main class="screen">
  <Header clock={view.clock} />
  <ActionSegments
    total={view.params.actionsTotal}
    left={view.actionsLeft}
    deadline={view.params.deadline}
  />

  <div class="intro">
    <span class="label">{t('turn.of', { name: solver })}</span>
    <h1>{themeText(isNote ? 'theme.enigma.noteTitle' : 'theme.enigma.lockTitle', ui.locale)}</h1>
    <p>{themeText(isNote ? 'theme.enigma.noteIntro' : 'theme.enigma.lockIntro', ui.locale)}</p>
    {#if !game.canAct}
      <p class="status" role="status" aria-live="polite">
        {t(suggesting ? 'enigma.solvingSuggest' : 'enigma.solving', { name: solver })}
      </p>
      {#if suggesting}
        <p class="left">
          {canPropose
            ? tn('suggest.left', game.online?.suggestionsLeft ?? 0)
            : t('suggest.none', { n: game.online?.suggestionLimit ?? 0 })}
        </p>
      {/if}
    {/if}
  </div>

  <SuggestionList online={game.online} {puzzle} />

  <div class="how">
    <p>{t(isNote ? 'enigma.noteHow' : 'enigma.lockHow')}</p>
    {#if isNote}<p class="soft">{t('enigma.noteHelp')}</p>{/if}
  </div>

  <div aria-live="polite" class="feedback">
    {#if wrong}<p class="wrong">{t('enigma.wrong')}</p>{/if}
    {#if enigma.hinted.length > 0}
      <p class="hint">{t(isNote ? 'enigma.hintNote' : 'enigma.hintLock')}</p>
    {/if}
  </div>

  <EnigmaBoard
    {puzzle}
    {texts}
    {answer}
    locked={enigma.hinted.length}
    {interactive}
    onpiece={pickPiece}
    onoption={pickOption}
    {guidedPiece}
  />

  {#if interactive}
    <div class="row">
      {#if isNote}
        <button type="button" class="btn" disabled={!canUndo} onclick={undo}>
          {t('enigma.undo')}
        </button>
      {/if}
      <button
        type="button"
        class="btn btn-primary"
        class:guided={complete && (game.guide?.includes('enigma-check') ?? false)}
        disabled={!complete}
        onclick={submit}
      >
        {game.canAct ? t(isNote ? 'enigma.check' : 'enigma.open') : t('enigma.suggest')}
      </button>
    </div>
  {/if}

  {#if game.canAct}
    {#if enigma.canSkip}
      <button type="button" class="btn skip" onclick={onskip}>
        <span class="skip-title">{t('enigma.skip')}</span>
        <span class="skip-sub">{t('enigma.skipSub', { duration: skipMinutes })}</span>
      </button>
    {:else}
      <p class="soft" role="status">{t('enigma.noSkip')}</p>
    {/if}
  {/if}
</main>

<style>
  .intro {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .intro p,
  .how p,
  .feedback p {
    margin: 0;
  }
  .status {
    font-weight: 800;
  }
  .left,
  .soft {
    color: var(--text-soft);
    font-weight: 700;
  }
  .how {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-weight: 700;
  }
  .feedback {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .feedback:empty {
    display: none;
  }
  .wrong,
  .hint {
    padding: 8px 12px;
    border-radius: 12px;
    font-weight: 800;
    background: var(--panel-2);
  }
  .wrong {
    border: 2px solid var(--outline);
  }
  .hint {
    border: 2px dashed var(--accent);
  }
  .row {
    display: flex;
    gap: 10px;
  }
  .row .btn {
    flex: 1;
  }
  .skip {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  .skip-sub {
    font-size: 0.875rem;
    font-weight: 700;
  }
</style>
