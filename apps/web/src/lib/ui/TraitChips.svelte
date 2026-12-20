<script lang="ts">
  // Ficha de um suspeito ou lugar: as características, cada uma com ícone e nome (nunca só o
  // ícone nem só a cor). Vem do caso da partida (packages/content), igual para todos os aparelhos.
  import { ui } from '../locale.svelte.ts'
  import Icon from './Icon.svelte'
  import { useTheme } from '../theme.ts'

  // v1.4: fichas e nomes do caso da partida
  const kit = useTheme()

  let { id, compact = false }: { id: string; compact?: boolean } = $props()

  const item = $derived(
    [...kit.content.pack.suspects, ...kit.content.pack.places].find((i) => i.id === id),
  )
  const traits = $derived(
    (item?.traits ?? []).flatMap((traitId) => {
      const trait = kit.content.pack.traits.find((t) => t.id === traitId)
      return trait ? [{ id: trait.id, name: kit.themeText(trait.nameKey, ui.locale) }] : []
    }),
  )
  type IconName = Parameters<typeof Icon>[1]['name']
</script>

<ul class="chips" class:compact>
  {#each traits as trait (trait.id)}
    <li class="chip">
      <Icon name={trait.id as IconName} size={compact ? 16 : 18} />
      <span>{trait.name}</span>
    </li>
  {/each}
</ul>

<style>
  .chips {
    list-style: none;
    margin: 4px 0 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1.5px solid var(--outline);
    font-size: 0.875rem;
    font-weight: 700;
    color: inherit;
  }
  .compact .chip {
    font-size: 0.8125rem;
    padding: 1px 6px;
  }
</style>
