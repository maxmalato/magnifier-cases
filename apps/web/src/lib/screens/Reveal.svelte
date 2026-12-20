<script lang="ts">
  // Revelação (vitória ou tempo esgotado): solução, as pistas que bastavam (conjunto de custo
  // mínimo do solucionador) e a dica gerada delas. Sem punição.
  //
  // v1.3: o caso contado como história, frase a frase ("Ver tudo" mostra todas; com "reduzir
  // movimento", todas de uma vez). O leitor de tela lê o bloco inteiro de uma vez, sem anunciar
  // frase a frase. O selo "Caso provado" aparece se a equipe provou. No desafio do dia, o
  // aparelho lembra que jogaram (e o horário da vitória).
  import { onDestroy, untrack } from 'svelte'
  import { dailyLabel, rememberDaily } from '../daily.ts'
  import type { GameController } from '../game/controller.ts'
  import Avatar from '../ui/Avatar.svelte'
  import Header from '../ui/Header.svelte'
  import Icon from '../ui/Icon.svelte'
  import { t, ui } from '../locale.svelte.ts'
  import { endTitleKey } from '../text.ts'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const kit = useTheme()
  const { formatList, nameOf, renderClue, storyLines, themeText } = kit

  /** Tempo entre uma frase e a próxima (ms). */
  const LINE_MS = 1400

  let {
    game,
    onagain,
    onhome,
    waitText,
    homeLabel,
  }: {
    game: GameController
    /** Novo mistério; ausente no online para quem não comanda a sala. */
    onagain?: (() => void) | undefined
    onhome: () => void
    /** Texto de espera no lugar do botão de novo mistério. */
    waitText?: string | undefined
    /** Texto do botão de saída (padrão: "Voltar ao início"). */
    homeLabel?: string | undefined
  } = $props()
  const view = $derived(game.view)
  const reveal = $derived(view.reveal)
  const won = $derived(view.phase === 'won')
  const ended = $derived(view.phase === 'ended')

  const lines = $derived(
    reveal && view.phase !== 'playing' ? storyLines(reveal, view.phase, ui.locale, view.clock) : [],
  )
  const reduce =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let shown = $state(reduce ? Number.POSITIVE_INFINITY : 1)
  const timer = setInterval(() => {
    shown += 1
    if (shown >= lines.length) clearInterval(timer)
  }, LINE_MS)
  onDestroy(() => clearInterval(timer))
  function showAll() {
    shown = Number.POSITIVE_INFINITY
    clearInterval(timer)
  }

  // desafio do dia: o aparelho lembra que jogaram (uma vez, ao abrir a revelação)
  $effect(() => {
    untrack(() => {
      if (game.daily) rememberDaily(game.daily, view.level, kit.id, won ? view.clock : null)
    })
  })
</script>

<main class="screen">
  <Header clock={view.clock} />
  {#if reveal}
    <div class="top anim-pop" role="status" aria-live="polite">
      <Avatar name={nameOf(reveal.solution.culpritId, ui.locale)} size={96} />
      <span class="case-title">{themeText('theme.title', ui.locale)}</span>
      {#if game.daily}
        <span class="daily">
          <Icon name="calendar" size={18} />
          {t('daily.title', { date: dailyLabel(game.daily, ui.locale) })}
        </span>
      {/if}
      <span class="label">
        {t(endTitleKey(view.phase))}
      </span>
      {#if ended}
        <p class="lead">{t('reveal.endedLead')}</p>
      {:else if view.phase === 'exhausted'}
        <p class="lead">{t('reveal.exhaustedLead')}</p>
      {:else if !won}
        <p class="lead">{themeText('theme.timeoutTitle', ui.locale)}</p>
      {/if}
      <h1>
        {themeText('theme.revealCulprit', ui.locale, { culprit: [reveal.solution.culpritId] })}
      </h1>
      <p class="lead">
        {themeText('theme.revealHideout', ui.locale, { hideout: [reveal.solution.hideoutId] })}
      </p>
    </div>

    <section class="panel story" aria-labelledby="story-title">
      <h2 id="story-title" class="label">{t('story.title')}</h2>
      <p class="visually-hidden">{lines.join(' ')}</p>
      <ol class="lines" aria-hidden="true">
        {#each lines.slice(0, shown) as line, i (i)}<li class="anim-pop">{line}</li>{/each}
      </ol>
      {#if shown < lines.length}
        <button type="button" class="btn show-all" onclick={showAll}>{t('story.showAll')}</button>
      {/if}
    </section>

    {#if reveal.proved}
      <p class="seal"><Icon name="seal" size={30} /> {t('story.proved')}</p>
    {/if}

    <section class="card" aria-labelledby="key-clues">
      <h2 id="key-clues" class="label">{t('reveal.keyClues')}</h2>
      <ol>
        {#each reveal.keyCards as card (card.id)}
          <li>
            {renderClue(card, ui.locale)}
            {#if !card.opened}<span class="not-opened">({t('reveal.notOpened')})</span>{/if}
          </li>
        {/each}
      </ol>
      <p class="hint">
        {t('reveal.hint', {
          list: formatList(
            reveal.keyCards.map((c) => c.source.id),
            ui.locale,
            'of',
          ),
        })}
      </p>
    </section>

    {#if won}
      <div class="stats">
        <div class="stat"><strong>{view.clock}</strong><span>{t('reveal.solvedAt')}</span></div>
        <div class="stat">
          <strong>{view.actionsLeft}</strong><span>{t('reveal.actionsLeft')}</span>
        </div>
        <div class="stat">
          <strong>{view.opened.length}</strong><span>{t('reveal.cluesUsed')}</span>
        </div>
      </div>
    {:else}
      <p class="no-blame">{t('reveal.noBlame')}</p>
    {/if}
  {/if}

  {#if onagain}
    <button type="button" class="btn btn-primary" onclick={onagain}>
      {t('reveal.newMystery')}
    </button>
  {:else if waitText}
    <p class="no-blame" role="status">{waitText}</p>
  {/if}
  <button type="button" class="btn" onclick={onhome}>{homeLabel ?? t('reveal.home')}</button>
</main>

<style>
  .top {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 8px;
  }
  h1 {
    font-size: 2.25rem;
  }
  .lead {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 700;
  }
  ol {
    margin: 10px 0 0;
    padding-left: 22px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-weight: 700;
  }
  .not-opened {
    color: var(--card-muted);
    font-weight: 600;
  }
  .hint {
    margin: 12px 0 0;
    font-weight: 700;
    color: var(--card-muted);
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .stat {
    background: var(--panel);
    border-radius: 14px;
    padding: 12px 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .stat strong {
    font-family: var(--font-title);
    font-size: 1.75rem;
    color: var(--accent-text);
  }
  .stat span {
    font-size: 0.875rem;
    color: var(--text-muted);
  }
  .no-blame {
    margin: 0;
    text-align: center;
    color: var(--text-muted);
  }
  .case-title {
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--text-muted);
  }
  .daily {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 800;
  }
  .story {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .lines {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 1.0625rem;
    font-weight: 700;
  }
  .show-all {
    align-self: flex-start;
  }
  .seal {
    margin: 0;
    align-self: center;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 18px;
    border-radius: 999px;
    border: 3px solid var(--accent);
    font-family: var(--font-title);
    font-size: 1.375rem;
    color: var(--accent-text);
  }
</style>
