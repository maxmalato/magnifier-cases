<script lang="ts">
  // Mapa do bairro: grade com os lugares do nível e a Praça. Só visual (sem vizinhança): ir de
  // qualquer lugar a qualquer lugar custa o mesmo. 3 colunas até 9 células; 4 com 10 lugares.
  import type { PublicView } from '@magnifier-cases/engine'
  import { t, ui } from '../locale.svelte.ts'
  import { isManual } from '../notebook.ts'
  import Icon from './Icon.svelte'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const { nameOf } = useTheme()

  let {
    view,
    onpick,
    guide,
    crossed,
    large = false,
  }: {
    view: PublicView
    onpick?: ((placeId: string) => void) | undefined
    /** Treino: lugares destacados ("place:ID"). */
    guide?: readonly string[] | undefined
    /**
     * Lugares riscados (notebook.ts: no Aprendiz, os descartados pelas pistas; nos outros
     * níveis, as marcas da equipe). Sem isto, usa os candidatos do motor.
     */
    crossed?: readonly string[] | undefined
    /** Tamanho da tela da mesa (TV, notebook ou tablet). */
    large?: boolean
  } = $props()

  const cells = $derived.by(() => {
    const all = [...view.cast.places]
    // a Praça fica no meio da grade (no centro do 3 × 3 quando há 6 ou 8 lugares)
    const middle = all.length >= 6 && all.length <= 8 ? 4 : Math.floor(all.length / 2)
    all.splice(middle, 0, 'square')
    return all
  })
  const columns = $derived(cells.length <= 9 ? 3 : 4)

  /** Enigma visível no mapa (v1.2): o tipo é público; o desenho só ao investigar. */
  function enigmaOf(id: string): 'lock' | 'note' | null {
    const entry = view.unopened.find((u) => u.source.type === 'place' && u.source.id === id)
    return entry?.enigma ?? null
  }
  const anyEnigma = $derived(view.unopened.some((u) => u.enigma))

  function status(id: string): { note: string; kind: 'here' | 'off' | 'plain' } {
    if (view.teamAt === id) return { note: t('turn.here'), kind: 'here' }
    if (id === 'square') return { note: t('turn.start'), kind: 'plain' }
    const off = crossed ? crossed.includes(id) : !view.candidates.places.includes(id)
    if (off)
      return { note: isManual(view) ? t('notebook.crossed') : t('turn.discarded'), kind: 'off' }
    const closed = view.unopened.some((u) => u.source.type === 'place' && u.source.id === id)
    return { note: closed ? t('turn.clueClosed') : t('turn.clueOpen'), kind: 'plain' }
  }

  /** O que a célula diz: a situação e, se houver, o enigma (no lugar de "tem pista"). */
  function tileOf(id: string) {
    const s = status(id)
    const enigma = enigmaOf(id)
    const enigmaNote = enigma ? t(enigma === 'lock' ? 'map.lock' : 'map.note') : null
    const note = s.kind === 'plain' && enigmaNote ? enigmaNote : s.note
    const extra = s.kind !== 'plain' ? enigmaNote : null
    return {
      kind: s.kind,
      note,
      extra,
      enigma,
      label: [note, extra].filter(Boolean).join(', '),
    }
  }
</script>

{#snippet content(name: string, tile: ReturnType<typeof tileOf>)}
  <span class="name" class:struck={tile.kind === 'off'}>{name}</span>
  <span class="note">
    {#if tile.enigma && !tile.extra}<Icon name={tile.enigma} size={18} />{/if}
    {tile.note}
  </span>
  {#if tile.extra && tile.enigma}
    <span class="note enigma"><Icon name={tile.enigma} size={18} /> {tile.extra}</span>
  {/if}
{/snippet}

<div class="grid" class:large style:grid-template-columns="repeat({columns}, minmax(0, 1fr))">
  {#each cells as id (id)}
    {@const tile = tileOf(id)}
    {@const name = nameOf(id, ui.locale)}
    {#if onpick && id !== 'square' && tile.kind !== 'here'}
      <button
        type="button"
        class="tile {tile.kind}"
        class:guided={guide?.includes(`place:${id}`)}
        onclick={() => onpick(id)}
        aria-label="{name}: {tile.label}"
      >
        {@render content(name, tile)}
      </button>
    {:else}
      <div class="tile {tile.kind}" aria-label="{name}: {tile.label}" role="group">
        {@render content(name, tile)}
      </div>
    {/if}
  {/each}
</div>
{#if anyEnigma}
  <p class="legend" class:large>
    <Icon name="lock" size={18} /><Icon name="note" size={18} />
    {t('map.enigmaLegend')}
  </p>
{/if}

<style>
  .grid {
    display: grid;
    gap: 8px;
  }
  .tile {
    min-height: 72px;
    border-radius: 12px;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    text-align: left;
    border: 2px solid transparent;
    background: var(--panel-2);
    color: var(--text);
  }
  .tile.here {
    background: var(--card);
    color: var(--card-ink);
    border: 3px solid var(--accent);
  }
  .tile.off {
    background: var(--panel);
    border: 2px dashed var(--outline);
  }
  .name {
    font-family: var(--font-title);
    font-weight: 600;
    font-size: 1rem;
    line-height: 1.1;
  }
  .note {
    font-size: 0.875rem;
    font-weight: 800;
    color: var(--text-soft);
  }
  /* o ícone do enigma corre junto com o texto (que pode quebrar a linha) */
  .note :global(svg) {
    display: inline-block;
    vertical-align: -3px;
    margin-right: 2px;
  }
  .legend {
    margin: 8px 0 0;
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--text-soft);
  }
  .legend :global(svg) {
    flex: none;
  }
  .legend.large {
    font-size: 1rem;
  }
  .tile.here .note {
    color: var(--card-muted);
  }
  .tile.off .note {
    color: var(--off);
  }
  .large {
    gap: 12px;
  }
  .large .tile {
    min-height: 108px;
    border-radius: 16px;
    padding: 12px 14px;
  }
  .large .name {
    font-size: 1.375rem;
  }
  .large .note {
    font-size: 1rem;
  }
  button.tile:hover {
    border-color: var(--accent);
  }
</style>
