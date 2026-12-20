<script lang="ts">
  // Nova pista ou depoimento. "OK" só fecha esta tela neste aparelho: o estado já mudou e a
  // pista fica no caderno.
  import type { GameController, Overlay } from '../game/controller.ts'
  import ActionSegments from '../ui/ActionSegments.svelte'
  import Avatar from '../ui/Avatar.svelte'
  import Header from '../ui/Header.svelte'
  import { askedTitle, effectSummary } from '../text.ts'
  import { isManual } from '../notebook.ts'
  import { t, ui } from '../locale.svelte.ts'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const kit = useTheme()
  const { formatItem, nameOf, renderClue, themeText, titleOf } = kit

  let {
    game,
    overlay,
    onok,
    onnotebook,
  }: {
    game: GameController
    overlay: Extract<Overlay, { kind: 'clue' }>
    onok: () => void
    /** Fecha a tela e abre o caderno (níveis em que a equipe risca). */
    onnotebook?: (() => void) | undefined
  } = $props()
  const view = $derived(game.view)
  const card = $derived(overlay.card)
  const manual = $derived(isManual(view))
  /**
   * "O que ela mostra" só no Aprendiz (decisão de 16/12/2026): nos outros níveis a equipe tira a
   * conclusão sozinha e risca no caderno. Pista-guia e ruído não pedem risco.
   */
  const showSummary = $derived(!manual)
  const asksToCross = $derived(card.effect.kind !== 'lead' && card.effect.kind !== 'none')
  let okButton: HTMLButtonElement | undefined = $state()
  $effect(() => okButton?.focus())
</script>

<main class="screen">
  <Header clock={view.clock} />
  <ActionSegments
    total={view.params.actionsTotal}
    left={view.actionsLeft}
    deadline={view.params.deadline}
  />

  <div role="status" aria-live="polite" class="live">
    <p class="who">
      {overlay.via === 'investigate'
        ? t('result.investigated', {
            name: overlay.seat.name,
            place: formatItem(card.source.id, ui.locale),
          })
        : t('result.interrogated', { name: overlay.seat.name })}
    </p>
    {#if card.enigma}
      <p class="enigma">
        {t(card.enigma.result === 'solved' ? 'enigma.solved' : 'enigma.skipped', {
          name: overlay.seat.name,
        })}
        {#if card.enigma.result === 'solved'}
          {themeText(
            card.enigma.kind === 'note' ? 'theme.enigma.noteSolved' : 'theme.enigma.lockSolved',
            ui.locale,
          )}
        {/if}
      </p>
    {/if}

    {#if overlay.via === 'interrogate'}
      <div class="speaker">
        <Avatar name={nameOf(card.source.id, ui.locale)} />
        <div>
          <span class="label">{t('result.testimony')}</span>
          <h1>{titleOf(card.source.id, ui.locale)}</h1>
          {#if card.source.type === 'suspect'}
            <p class="asked">{askedTitle(kit, card.source.id, card.source.question, ui.locale)}</p>
          {/if}
        </div>
      </div>
    {/if}

    <article class="card clue anim-pop">
      <span class="label">
        {t('result.clue', { n: overlay.number, source: nameOf(card.source.id, ui.locale) })}
      </span>
      <p class="text">
        {overlay.via === 'interrogate'
          ? `“${renderClue(card, ui.locale)}”`
          : renderClue(card, ui.locale)}
      </p>
      {#if showSummary}
        <hr />
        <span class="label">{t('result.shows')}</span>
        <p class="shows">{effectSummary(kit, card.effect, ui.locale)}</p>
      {:else if asksToCross}
        <hr />
        <p class="shows">{t('result.crossYourself')}</p>
      {/if}
    </article>
  </div>

  {#if !manual && overlay.changes.length > 0}
    <section class="panel changes" aria-labelledby="changes-title">
      <h2 id="changes-title" class="label">{t('result.notebookUpdated')}</h2>
      <ul>
        {#each overlay.changes as change, i (change.id)}
          <li>
            <span class:struck={change.change === 'discarded'}>{nameOf(change.id, ui.locale)}</span>
            {#if change.change === 'discarded'}
              <span class="badge badge-off anim-stamp" style:--i={i}>
                {t('notebook.discarded')}
              </span>
            {:else}
              <span class="badge badge-group anim-stamp" style:--i={i}>
                {t('notebook.oneOf', { n: change.groupSize ?? 2 })}
              </span>
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <div class="foot">
    <p>{t('result.readTogether')}</p>
    {#if overlay.next}<p>{t('result.next', { name: overlay.next.name })}</p>{/if}
  </div>

  <button
    type="button"
    class="btn btn-primary ok"
    class:guided={game.guide?.includes('ok')}
    bind:this={okButton}
    onclick={onok}
  >
    {t('app.ok')}
  </button>
  {#if manual && onnotebook}
    <button type="button" class="btn" onclick={onnotebook}>{t('turn.notebook')}</button>
  {/if}
</main>

<style>
  .live {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .who {
    margin: 0;
    font-weight: 700;
    color: var(--text-soft);
  }
  .enigma {
    margin: 0;
    font-weight: 800;
    font-size: 1.125rem;
  }
  .speaker {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .speaker h1 {
    font-size: 1.5rem;
  }
  .asked {
    margin: 2px 0 0;
    font-weight: 800;
    color: var(--text-soft);
  }
  .clue {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .text {
    margin: 0;
    font-family: var(--font-title);
    font-weight: 500;
    font-size: 1.5rem;
    line-height: 1.25;
  }
  hr {
    width: 100%;
    border: 0;
    height: 2px;
    background: var(--card-line);
    margin: 4px 0;
  }
  .shows {
    margin: 0;
    font-size: 1.0625rem;
    font-weight: 700;
  }
  .changes ul {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .changes li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-weight: 800;
  }
  .foot p {
    margin: 0;
    color: var(--text-muted);
    font-weight: 700;
  }
  .ok {
    margin-top: auto;
  }
</style>
