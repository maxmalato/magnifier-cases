<script lang="ts">
  // Caderno do detetive com as fichas. No Aprendiz é automático (derivado das pistas abertas,
  // com a marca "um dos N"). Nos outros níveis quem risca é a equipe: cada item tem o botão
  // Riscar/Desfazer; no Investigador o jogo avisa se riscarem algo que ainda pode ser. O estado
  // nunca depende só de cor: riscado + tarja.
  import { evidenceOf } from '@magnifier-cases/engine'
  import type { GameController } from '../game/controller.ts'
  import {
    isManual,
    notebookRows,
    pairMatches,
    type Domain,
    type NotebookRow,
  } from '../notebook.ts'
  import { askedTitle } from '../text.ts'
  import EvidenceTag from '../ui/EvidenceTag.svelte'
  import Header from '../ui/Header.svelte'
  import TraitChips from '../ui/TraitChips.svelte'
  import Icon from '../ui/Icon.svelte'
  import { t, ui } from '../locale.svelte.ts'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const kit = useTheme()
  const { formatItem, nameOf, renderClue } = kit

  let { game, onback }: { game: GameController; onback: () => void } = $props()
  const view = $derived(game.view)
  const manual = $derived(isManual(view))
  /** v1.1: número das pistas que combinam com cada pista aberta (só nos níveis com a ajuda). */
  const matches = $derived(pairMatches(view))
  /** Aviso do Investigador: item que as pistas ainda não descartam. */
  let warning = $state<string | null>(null)
  /** v1.3: aba do caderno ou da maleta (evidências). */
  let tab = $state<'notebook' | 'case'>('notebook')
  const evidence = $derived(evidenceOf(view.opened))
  const tabs = ['notebook', 'case'] as const

  function select(id: 'notebook' | 'case') {
    tab = id
    // treino: abrir a maleta avança o passo
    if (id === 'case') game.openCase?.()
  }

  /** Setas trocam de aba (padrão de abas do ARIA). */
  function tabKey(event: KeyboardEvent) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    select(tab === 'notebook' ? 'case' : 'notebook')
    document.getElementById(`tab-${tab}`)?.focus()
  }

  function toggle(id: string) {
    warning =
      game.toggleMark(id) === 'still-possible'
        ? t('notebook.stillPossible', { name: formatItem(id, ui.locale) })
        : null
  }
</script>

{#snippet row(entry: NotebookRow)}
  {@const crossed = entry.status === 'crossed'}
  {@const name = nameOf(entry.id, ui.locale)}
  <li>
    <div class="who">
      <span class="name" class:struck={crossed}>{name}</span>
      <TraitChips id={entry.id} compact />
    </div>
    <div class="state">
      {#if crossed}
        <span class="badge badge-off">
          {manual ? t('notebook.crossed') : t('notebook.discarded')}
        </span>
      {:else if entry.groupSize}
        <span class="badge badge-group">{t('notebook.oneOf', { n: entry.groupSize })}</span>
      {:else if !manual}
        <span class="badge">{t('notebook.open')}</span>
      {/if}
      {#if manual}
        <button
          type="button"
          class="btn mark"
          class:guided={game.guide?.includes(`mark:${entry.id}`)}
          aria-pressed={crossed}
          aria-label={crossed
            ? t('notebook.uncrossLabel', { name })
            : t('notebook.crossLabel', { name })}
          onclick={() => toggle(entry.id)}
        >
          {crossed ? t('notebook.uncrossButton') : t('notebook.crossButton')}
        </button>
      {/if}
    </div>
  </li>
{/snippet}

{#snippet entries(domain: Domain, title: string, id: string)}
  <section class="panel" aria-labelledby={id}>
    <h2 {id} class="label">{title}</h2>
    <ul>
      {#each notebookRows(view, game.marks, domain) as entry (entry.id)}
        {@render row(entry)}
      {/each}
    </ul>
  </section>
{/snippet}

<main class="screen">
  <Header clock={view.clock} />
  <div class="tabs" role="tablist" aria-label={t('notebook.title')}>
    {#each tabs as id (id)}
      <button
        type="button"
        role="tab"
        id={`tab-${id}`}
        class="tab"
        class:guided={id === 'case' && game.guide?.includes('case-tab')}
        aria-selected={tab === id}
        aria-controls={`panel-${id}`}
        tabindex={tab === id ? 0 : -1}
        onclick={() => select(id)}
        onkeydown={tabKey}
      >
        <Icon name={id === 'case' ? 'case' : 'book'} size={20} />
        {id === 'case' ? t('case.tab') : t('notebook.title')}
        {#if id === 'case'}<span class="count">({evidence.length})</span>{/if}
      </button>
    {/each}
  </div>

  {#if tab === 'case'}
    <div id="panel-case" role="tabpanel" aria-labelledby="tab-case" class="case">
      <h1>{t('case.tab')}</h1>
      {#if evidence.length === 0}
        <p class="sub">{t('case.empty')}</p>
      {:else}
        <ul class="evidence">
          {#each evidence as card (card.id)}<li><EvidenceTag {card} /></li>{/each}
        </ul>
      {/if}
    </div>
  {:else}
    <div id="panel-notebook" role="tabpanel" aria-labelledby="tab-notebook" class="nb-panel">
      <h1>{t('notebook.title')}</h1>
      <p class="sub">{t('notebook.subtitle', { name: game.active.name })}</p>
      {#if manual}
        <p class="hint">
          {t('notebook.manualHint')}
          {#if view.params.notebookMode === 'checked'}{t('notebook.checkedHint')}{/if}
          {#if game.online}{t('notebook.sharedHint')}{/if}
        </p>
      {/if}
      <p class="warning" role="status" aria-live="polite">{warning ?? ''}</p>

      {@render entries('suspects', t('notebook.suspects'), 'nb-suspects')}
      {@render entries('places', t('notebook.places'), 'nb-places')}

      <section class="card" aria-labelledby="nb-clues">
        <h2 id="nb-clues" class="label">{t('notebook.clues')}</h2>
        {#if view.opened.length === 0}
          <p class="empty">{t('notebook.noClues')}</p>
        {:else}
          <!-- da mais nova para a mais antiga (decisão de 16/12/2026); a numeração continua a da pista -->
          <ol class="clues" reversed>
            {#each [...view.opened].reverse() as card (card.id)}
              <li>
                {#if card.source.type === 'suspect'}
                  <span class="asked">
                    {askedTitle(kit, card.source.id, card.source.question, ui.locale)}
                  </span>
                {/if}
                <span>{renderClue(card, ui.locale)}</span>
                {#each matches.get(card.id) ?? [] as n (n)}
                  <span class="match">{t('notebook.pairMatch', { n })}</span>
                {/each}
              </li>
            {/each}
          </ol>
        {/if}
      </section>
    </div>
  {/if}

  <button
    type="button"
    class="btn btn-primary"
    class:guided={game.guide?.includes('notebook-back')}
    onclick={onback}
  >
    {t('notebook.back')}
  </button>
</main>

<style>
  .tabs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .tab {
    min-height: 48px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 14px;
    border: 2px solid var(--outline);
    background: transparent;
    font-weight: 800;
    text-align: center;
  }
  .tab[aria-selected='true'] {
    border: 3px solid var(--accent);
    background: var(--panel);
  }
  .count {
    font-weight: 700;
    color: var(--text-muted);
  }
  .nb-panel,
  .case {
    display: flex;
    flex-direction: column;
    gap: inherit;
  }
  .evidence li {
    display: block;
  }
  h1 {
    font-size: 1.875rem;
  }
  .sub,
  .hint {
    margin: 0;
    color: var(--text-muted);
  }
  .warning {
    margin: 0;
    font-weight: 800;
    color: var(--accent-text);
  }
  .warning:empty {
    display: none;
  }
  ul {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .who {
    min-width: 0;
  }
  .name {
    font-weight: 800;
    font-size: 1.0625rem;
  }
  .state {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    flex-shrink: 0;
  }
  .mark {
    min-height: 44px;
    padding: 0 14px;
  }
  .clues {
    margin: 8px 0 0;
    padding-left: 22px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .clues li {
    display: list-item;
    font-weight: 700;
    font-size: 1rem;
  }
  .clues li > span {
    display: block;
  }
  .asked {
    font-weight: 800;
    color: var(--card-muted);
  }
  .match {
    margin-top: 2px;
    font-style: italic;
  }
  .empty {
    margin: 8px 0 0;
  }
</style>
