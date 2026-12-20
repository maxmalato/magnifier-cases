<script lang="ts">
  // v1.1: escolha da pergunta do interrogatório. Cada pergunta é uma pista diferente; a que já
  // foi feita fica com a tarja "Já perguntado".
  import { questions, type Question } from '@magnifier-cases/engine'
  import type { GameController } from '../game/controller.ts'
  import Avatar from '../ui/Avatar.svelte'
  import Header from '../ui/Header.svelte'
  import { askParams, questionHint, questionText } from '../text.ts'
  import { t, ui } from '../locale.svelte.ts'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const kit = useTheme()
  const { nameOf, titleOf } = kit

  let {
    game,
    suspectId,
    onpick,
    onback,
  }: {
    game: GameController
    suspectId: string
    onpick: (question: Question) => void
    onback: () => void
  } = $props()

  const view = $derived(game.view)
  const open = (question: Question) =>
    view.unopened.some(
      (u) =>
        u.source.type === 'suspect' && u.source.id === suspectId && u.source.question === question,
    )
</script>

<main class="screen">
  <Header clock={view.clock} />
  <div class="speaker">
    <Avatar name={nameOf(suspectId, ui.locale)} />
    <span class="label">{titleOf(suspectId, ui.locale)}</span>
  </div>
  <h1>{t('choose.questionTitle', askParams(kit, suspectId, 'who', ui.locale))}</h1>
  <ul class="list">
    {#each questions as question (question)}
      <li>
        <button
          type="button"
          class="item"
          class:guided={game.guide?.includes(`question:${question}`)}
          disabled={!open(question)}
          onclick={() => onpick(question)}
        >
          <span class="text">
            <span class="title">{questionText(kit, question, ui.locale)}</span>
            <span class="sub">{questionHint(kit, question, ui.locale)}</span>
          </span>
          {#if !open(question)}
            <span class="badge">{t('choose.questionAsked')}</span>
          {/if}
        </button>
      </li>
    {/each}
  </ul>
  <button type="button" class="btn" onclick={onback}>{t('app.back')}</button>
</main>

<style>
  h1 {
    font-size: 1.75rem;
  }
  .speaker {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .item {
    width: 100%;
    min-height: 64px;
    padding: 10px 14px;
    border-radius: 14px;
    border: 2px solid var(--outline);
    background: var(--panel);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    text-align: left;
  }
  .item:disabled {
    opacity: 0.7;
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .title {
    font-weight: 800;
    font-size: 1.125rem;
  }
  .sub {
    font-weight: 700;
    font-size: 0.9375rem;
    color: var(--text-soft);
  }
</style>
