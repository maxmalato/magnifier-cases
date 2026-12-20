<script lang="ts">
  // Sugestões da equipe (opinar): cada jogador tem uma ativa; somem quando a vez muda.
  import type { EnigmaPuzzle } from '@magnifier-cases/engine'
  import type { OnlineControls } from '../game/controller.ts'
  import { suggestionText } from '../text.ts'
  import { t, ui } from '../locale.svelte.ts'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const kit = useTheme()

  let {
    online,
    puzzle,
  }: {
    online: OnlineControls | undefined
    /** Enigma pendente (v1.2): para dizer a resposta sugerida com letras ou símbolos. */
    puzzle?: EnigmaPuzzle | undefined
  } = $props()
</script>

{#if online && online.suggestions.length > 0}
  <section class="panel" aria-labelledby="suggestions-title" aria-live="polite">
    <h2 id="suggestions-title" class="label">{t('suggest.title')}</h2>
    <ul>
      {#each online.suggestions as s (s.seat.id)}
        <li class:mine={s.seat.id === online.mySeat}>
          {t('suggest.by', {
            name: s.seat.name,
            what: suggestionText(kit, s.target, ui.locale, puzzle),
          })}
        </li>
      {/each}
    </ul>
    {#if online.mySuggestion}
      <button type="button" class="btn small" onclick={() => online.unsuggest()}>
        {t('suggest.remove')}
      </button>
    {/if}
  </section>
{/if}

<style>
  ul {
    list-style: none;
    margin: 8px 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-weight: 700;
  }
  .mine {
    text-decoration: underline;
    text-decoration-color: var(--accent-text);
    text-decoration-thickness: 3px;
  }
  .small {
    min-height: 44px;
  }
</style>
