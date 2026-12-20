<script lang="ts">
  // Barra de ações: um segmento por ação do nível (vem dos dados, nunca fixo em 8).
  import { ui } from '../locale.svelte.ts'
  import { useTheme } from '../theme.ts'

  let { total, left, deadline }: { total: number; left: number; deadline: string } = $props()
  const used = $derived(Math.max(0, total - left))
  // v1.4: o evento do fim do relógio é do caso ("festa", "caminhada")
  const { themeText } = useTheme()
</script>

<div class="segments">
  <div class="bar" aria-hidden="true">
    {#each Array.from({ length: total }, (_, i) => i) as i (i)}
      <span class="seg" class:used={i < used}></span>
    {/each}
  </div>
  <span class="text">
    {themeText(
      `theme.clockLeft.${left === 1 ? 'one' : 'other'}`,
      ui.locale,
      {},
      { n: left, deadline },
    )}
  </span>
</div>

<style>
  .segments {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .bar {
    display: flex;
    gap: 4px;
  }
  .seg {
    flex: 1;
    height: 8px;
    border-radius: 4px;
    background: var(--panel-2);
  }
  .seg.used {
    background: var(--accent);
  }
  .text {
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--text-muted);
  }
</style>
