<script lang="ts">
  // Uma evidência da maleta (v1.3): etiqueta com o mesmo ícone da característica nas fichas, o
  // nome da evidência, de onde veio e, se pedido, o que a pista diz. Nunca só o ícone.
  import type { OpenedCard } from '@magnifier-cases/engine'
  import { t, ui } from '../locale.svelte.ts'
  import Icon from './Icon.svelte'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const { formatItem, renderClue, themeText } = useTheme()

  let { card, details = true }: { card: OpenedCard; details?: boolean } = $props()
  type IconName = Parameters<typeof Icon>[1]['name']

  const trait = $derived(card.trait?.id ?? '')
  const from = $derived(
    card.source.type === 'place'
      ? t('case.foundIn', { place: formatItem(card.source.id, ui.locale, 'in') })
      : t('case.toldBy', { suspect: formatItem(card.source.id, ui.locale, 'by') }),
  )
</script>

<span class="tag">
  <span class="hole" aria-hidden="true"></span>
  <span class="icon"><Icon name={trait as IconName} size={26} /></span>
  <span class="text">
    <span class="name">{themeText(`evidence.${trait}`, ui.locale)}</span>
    <span class="from">{from}</span>
    {#if details}<span class="says">{renderClue(card, ui.locale)}</span>{/if}
  </span>
</span>

<style>
  .tag {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 12px 10px 26px;
    border-radius: 14px;
    border: 2px solid var(--outline);
    background: var(--panel);
    text-align: left;
  }
  /* o furinho da etiqueta */
  .hole {
    position: absolute;
    left: 9px;
    top: 50%;
    width: 9px;
    height: 9px;
    margin-top: -4.5px;
    border-radius: 50%;
    border: 2px solid var(--outline);
    background: var(--bg);
  }
  .icon {
    display: inline-flex;
    flex: none;
    padding-top: 2px;
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .name {
    font-weight: 800;
    font-size: 1.0625rem;
  }
  .from {
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--text-muted);
  }
  .says {
    font-size: 0.9375rem;
  }
</style>
