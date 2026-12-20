<script lang="ts">
  // Desenho do enigma (v1.2): o bilhete rasgado (pedaços com bordas que se encaixam) e o cadeado
  // de símbolos (rodas com sequências). Só desenha e avisa o que foi tocado; quem decide o que
  // fazer com a resposta é a tela. Na mesa, aparece grande e só para ver.
  import type { EnigmaPuzzle, TearEdge } from '@magnifier-cases/engine'
  import type { ComponentProps } from 'svelte'
  import { t, ui } from '../locale.svelte.ts'
  import { pieceLetter, symbolText } from '../text.ts'
  import Icon from './Icon.svelte'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const kit = useTheme()

  let {
    puzzle,
    texts,
    answer,
    locked,
    interactive,
    large = false,
    onpiece,
    onoption,
    guidedPiece,
  }: {
    puzzle: EnigmaPuzzle
    /** Bilhete: o texto de cada pedaço, na ordem embaralhada (A, B, C…). */
    texts?: readonly string[] | undefined
    /** Bilhete: pedaços já montados, na ordem. Cadeado: opção de cada roda (-1 = nenhuma). */
    answer: readonly number[]
    /** Quantos itens do começo da resposta são ajudas do jogo (não mudam). */
    locked: number
    interactive: boolean
    large?: boolean
    onpiece?: ((index: number) => void) | undefined
    onoption?: ((wheel: number, option: number) => void) | undefined
    /** Treino: o próximo pedaço a tocar fica destacado. */
    guidedPiece?: number | undefined
  } = $props()

  const W = 120
  /** A linha do rasgo, da esquerda para a direita, numa faixa de 120 × 12. */
  function tearLine(edge: TearEdge, side: 'top' | 'bottom'): string {
    if (edge === 'straight') return side === 'top' ? `M0 0L${W} 0` : `M0 12L${W} 12`
    if (edge === 'waves') {
      let d = 'M0 6'
      for (let x = 0; x < W; x += 20) d += `Q${x + 5} 0 ${x + 10} 6Q${x + 15} 12 ${x + 20} 6`
      return d
    }
    if (edge === 'zigzag') {
      let d = 'M0 2'
      for (let x = 10; x <= W; x += 10) d += `L${x} ${(x / 10) % 2 === 1 ? 10 : 2}`
      return d
    }
    // dentes: degraus retos
    let d = 'M0 2'
    for (let x = 10; x <= W; x += 10) {
      const from = (x / 10) % 2 === 1 ? 2 : 10
      d += `L${x} ${from}L${x} ${from === 2 ? 10 : 2}`
    }
    return d
  }
  /** O papel fica abaixo da borda de cima e acima da borda de baixo. */
  const paperShape = (edge: TearEdge, side: 'top' | 'bottom') =>
    `${tearLine(edge, side)}L${W} ${side === 'top' ? 12 : 0}L0 ${side === 'top' ? 12 : 0}Z`

  const pieces = $derived(puzzle.kind === 'note' ? puzzle.pieces : [])
  const wheels = $derived(puzzle.kind === 'lock' ? puzzle.wheels : [])
  const textOf = (i: number) => texts?.[i] ?? ''
  /** Desenho do símbolo (os ids vêm do tema; os desenhos, de Icon.svelte). */
  const symbolIcon = (id: string) => `symbol-${id}` as ComponentProps<typeof Icon>['name']
</script>

{#snippet edge(shape: TearEdge, side: 'top' | 'bottom')}
  <svg
    class="edge"
    viewBox="0 0 {W} 12"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <path class="paper-fill" d={paperShape(shape, side)} />
    {#if shape !== 'straight'}
      <path class="tear" d={tearLine(shape, side)} vector-effect="non-scaling-stroke" />
    {/if}
  </svg>
{/snippet}

{#snippet paper(i: number)}
  {@const piece = pieces[i]}
  {#if piece}
    <span class="paper">
      {@render edge(piece.top, 'top')}
      <span class="paper-body">
        <span class="tag">{t('enigma.piece', { letter: pieceLetter(i) })}</span>
        {#if textOf(i)}<span class="piece-text">{textOf(i)}</span>{/if}
      </span>
      {@render edge(piece.bottom, 'bottom')}
    </span>
  {/if}
{/snippet}

<div class="board" class:large>
  {#if puzzle.kind === 'note'}
    <section aria-labelledby="pieces-title">
      <h2 id="pieces-title" class="label">{t('enigma.pieces')}</h2>
      <ul class="pieces">
        {#each pieces as _, i (i)}
          {@const used = answer.includes(i)}
          <li>
            <button
              type="button"
              class="piece"
              class:used
              class:guided={guidedPiece === i}
              disabled={!interactive || used}
              aria-label={t('enigma.pieceLabel', { letter: pieceLetter(i), text: textOf(i) })}
              onclick={() => onpiece?.(i)}
            >
              {@render paper(i)}
            </button>
          </li>
        {/each}
      </ul>
    </section>
    <section aria-labelledby="assembled-title">
      <h2 id="assembled-title" class="label">{t('enigma.assembled')}</h2>
      <ol class="assembled">
        {#each pieces as _, slot (slot)}
          {@const placed = answer[slot]}
          <li class:hinted={slot < locked}>
            {#if placed !== undefined}
              {@render paper(placed)}
            {:else}
              <span class="empty" aria-hidden="true">?</span>
            {/if}
          </li>
        {/each}
      </ol>
    </section>
  {:else}
    <ol class="wheels">
      {#each wheels as wheel, w (w)}
        {@const chosen = answer[w] ?? -1}
        <li>
          <fieldset class="wheel" disabled={!interactive || w < locked}>
            <legend class="label">{t('enigma.wheel', { n: w + 1 })}</legend>
            <ul class="sequence">
              {#each wheel.sequence as id, k (k)}
                <li class="chip">
                  <Icon name={symbolIcon(id)} size={20} />{symbolText(kit, id, ui.locale)}
                </li>
              {/each}
              <li class="chip next" class:filled={chosen >= 0}>
                {#if chosen >= 0 && wheel.options[chosen]}
                  {@const id = wheel.options[chosen]}
                  <Icon name={symbolIcon(id)} size={20} />{symbolText(kit, id, ui.locale)}
                {:else}
                  <span aria-hidden="true">?</span>
                {/if}
              </li>
            </ul>
            <div class="options">
              {#each wheel.options as id, o (o)}
                <button
                  type="button"
                  class="option"
                  aria-pressed={chosen === o}
                  onclick={() => onoption?.(w, o)}
                >
                  <Icon name={symbolIcon(id)} size={24} />
                  {symbolText(kit, id, ui.locale)}
                </button>
              {/each}
            </div>
          </fieldset>
        </li>
      {/each}
    </ol>
  {/if}
</div>

<style>
  .board {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  ul,
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .label {
    margin: 0 0 6px;
  }

  /* ---- bilhete ---- */
  .pieces {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .piece {
    display: block;
    width: 100%;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
    border-radius: 6px;
  }
  .piece:disabled {
    cursor: default;
  }
  .piece.used .paper {
    opacity: 0.45;
  }
  .piece.used .paper-body {
    text-decoration: line-through;
  }
  .paper {
    display: block;
    filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.25));
  }
  .edge {
    display: block;
    width: 100%;
    height: 12px;
  }
  .paper-fill {
    fill: var(--card);
  }
  .tear {
    fill: none;
    stroke: var(--card-line);
    stroke-width: 1.5;
  }
  .paper-body {
    /* cobre a emenda de 1 px entre a borda rasgada e o papel */
    position: relative;
    margin: -1px 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 2px 12px;
    background: var(--card);
    color: var(--card-ink);
  }
  .tag {
    font-size: 0.8125rem;
    font-weight: 800;
    color: var(--card-muted);
  }
  .piece-text {
    font-family: var(--font-title);
    font-size: 1.125rem;
    font-weight: 500;
    line-height: 1.25;
  }
  .assembled {
    display: flex;
    flex-direction: column;
  }
  .assembled li + li {
    margin-top: -1px;
  }
  .empty {
    display: grid;
    place-items: center;
    min-height: 48px;
    margin: 4px 0;
    border: 2px dashed var(--outline);
    border-radius: 8px;
    font-weight: 800;
    color: var(--text-soft);
  }

  /* ---- cadeado ---- */
  .wheels {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .wheel {
    margin: 0;
    padding: 10px 12px 12px;
    border: 2px solid var(--outline);
    border-radius: 14px;
    background: var(--panel-2);
    min-width: 0;
  }
  .wheel:disabled {
    border-style: dashed;
  }
  legend {
    padding: 0 4px;
  }
  .sequence {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 999px;
    background: var(--card);
    color: var(--card-ink);
    font-size: 0.875rem;
    font-weight: 800;
  }
  .chip.next {
    min-width: 44px;
    justify-content: center;
    background: transparent;
    color: var(--text);
    border: 2px dashed var(--accent);
  }
  .chip.next.filled {
    border-style: solid;
  }
  .options {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin-top: 10px;
  }
  .option {
    min-height: 48px;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 12px;
    border: 2px solid var(--outline);
    background: var(--panel);
    color: var(--text);
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }
  .option :global(svg) {
    flex: none;
  }
  .option[aria-pressed='true'] {
    border: 3px solid var(--accent);
    background: var(--card);
    color: var(--card-ink);
  }
  .option:disabled {
    cursor: default;
  }

  /* ---- mesa ---- */
  .large .piece-text {
    font-size: 1.5rem;
  }
  .large .chip {
    font-size: 1.0625rem;
  }
  .large .options {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
</style>
