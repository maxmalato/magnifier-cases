<script lang="ts">
  // Acusação: um suspeito e um lugar. No Aprendiz, itens descartados ficam bloqueados com o
  // motivo; nos outros níveis qualquer item vale (bloquear entregaria a dedução) e as marcas da
  // equipe aparecem só como lembrete. A dupla já acusada fica bloqueada. O texto da regra e o
  // limite de erros vêm dos dados do nível (nada fixo na tela).
  //
  // v1.3: com evidência de suspeito e de lugar na maleta, a equipe pode provar o caso (se
  // quiser): uma evidência para cada metade. Provar só dá o selo; nunca muda vitória nem tempo.
  // Sem as duas evidências, a acusação segue como antes, sem aviso.
  import { evidenceDomain, evidenceOf, type Proof } from '@magnifier-cases/engine'
  import type { GameController } from '../game/controller.ts'
  import EvidenceTag from '../ui/EvidenceTag.svelte'
  import Header from '../ui/Header.svelte'
  import Icon from '../ui/Icon.svelte'
  import { crossedIds, isManual, wrongAccusationsLeft } from '../notebook.ts'
  import { duration, t, tn, ui } from '../locale.svelte.ts'
  import { useTheme } from '../theme.ts'

  // v1.4: nomes e textos do caso da partida
  const { formatItem, nameOf, themeText } = useTheme()

  let {
    game,
    mode = 'act',
    onaccuse,
    onback,
  }: {
    game: GameController
    /** act: acusar de verdade; suggest: sugerir a dupla (online, fora da própria vez). */
    mode?: 'act' | 'suggest'
    onaccuse: (suspectId: string, placeId: string, proof?: Proof) => void
    onback: () => void
  } = $props()

  const view = $derived(game.view)
  let suspect = $state<string | null>(null)
  let place = $state<string | null>(null)
  const tried = $derived(
    suspect !== null &&
      place !== null &&
      view.wrongAccusations.some((w) => w.suspectId === suspect && w.placeId === place),
  )
  const errorEnds = $derived(view.actionsLeft <= view.params.wrongAccusationCost)
  const errorMinutes = $derived(view.params.wrongAccusationCost * view.params.actionMinutes)
  const manual = $derived(isManual(view))
  const crossed = $derived(crossedIds(view, game.marks))
  const wrongLeft = $derived(wrongAccusationsLeft(view))

  // ---- provar o caso (v1.3) ----
  const evidence = $derived(evidenceOf(view.opened))
  const suspectEvidence = $derived(evidence.filter((c) => evidenceDomain(c) === 'suspect'))
  const placeEvidence = $derived(evidence.filter((c) => evidenceDomain(c) === 'place'))
  /**
   * Só ao acusar de verdade, com a dupla escolhida e evidência das duas metades. O treino
   * (com `guide`) ensina a acusação básica e não mostra a prova.
   */
  const canProve = $derived(
    mode === 'act' &&
      game.guide === undefined &&
      suspect !== null &&
      place !== null &&
      suspectEvidence.length > 0 &&
      placeEvidence.length > 0,
  )
  let proofSuspect = $state<string | null>(null)
  let proofPlace = $state<string | null>(null)
  const proof = $derived<Proof | null>(
    canProve && proofSuspect && proofPlace
      ? { suspectCardId: proofSuspect, placeCardId: proofPlace }
      : null,
  )

  function submit(withProof: boolean) {
    if (!suspect || !place) return
    if (withProof && proof) onaccuse(suspect, place, proof)
    else onaccuse(suspect, place)
  }
</script>

{#snippet proofOptions(
  cards: typeof evidence,
  chosen: string | null,
  pick: (id: string) => void,
  legend: string,
)}
  <fieldset>
    <legend class="label">{legend}</legend>
    <div class="proof-grid">
      {#each cards as card (card.id)}
        <button
          type="button"
          class="proof-opt"
          class:chosen={chosen === card.id}
          aria-pressed={chosen === card.id}
          onclick={() => pick(card.id)}
        >
          <EvidenceTag {card} details={false} />
          {#if chosen === card.id}<span class="check"><Icon name="check" size={20} /></span>{/if}
        </button>
      {/each}
    </div>
  </fieldset>
{/snippet}

{#snippet options(
  ids: readonly string[],
  open: readonly string[],
  chosen: string | null,
  pick: (id: string) => void,
  legend: string,
  domain: 'suspect' | 'place',
)}
  <fieldset>
    <legend class="label">{legend}</legend>
    <div class="grid">
      {#each ids as id (id)}
        {@const off = !manual && !open.includes(id)}
        {@const marked = manual && crossed.includes(id)}
        <button
          type="button"
          class="opt"
          class:chosen={chosen === id}
          class:guided={game.guide?.includes(`accuse-${domain}:${id}`)}
          disabled={off}
          aria-pressed={chosen === id}
          onclick={() => pick(id)}
        >
          <span class="opt-name" class:struck={off || marked}>{nameOf(id, ui.locale)}</span>
          {#if off}<span class="opt-note">{t('accuse.discarded')}</span>{/if}
          {#if marked}<span class="opt-note">{t('accuse.crossedNote')}</span>{/if}
          {#if chosen === id}<span class="check"><Icon name="check" size={20} /></span>{/if}
        </button>
      {/each}
    </div>
  </fieldset>
{/snippet}

<main class="screen">
  <Header clock={view.clock} />
  <h1>{themeText('theme.accuseQuestion', ui.locale)}</h1>
  <p class="sub">{t('accuse.subtitle', { name: game.active.name })}</p>

  {@render options(
    view.cast.suspects,
    view.candidates.suspects,
    suspect,
    (id) => (suspect = id),
    t('accuse.suspect'),
    'suspect',
  )}
  {@render options(
    view.cast.places,
    view.candidates.places,
    place,
    (id) => (place = id),
    t('accuse.place'),
    'place',
  )}

  <p class="card rule">
    {errorEnds ? t('accuse.ruleLast') : t('accuse.rule', { duration: duration(errorMinutes) })}
    {#if wrongLeft !== null}
      <strong class="left">
        {wrongLeft === 0 ? t('accuse.lastChance') : tn('accuse.wrongLeft', wrongLeft)}
      </strong>
    {/if}
  </p>
  {#if tried}<p class="tried" role="alert">{t('accuse.tried')}</p>{/if}

  {#if canProve && suspect && place && !tried}
    <section class="prove" aria-labelledby="prove-title">
      <h2 id="prove-title" class="prove-title">
        <Icon name="case" size={22} />
        {t('accuse.prove')}
      </h2>
      {@render proofOptions(
        suspectEvidence,
        proofSuspect,
        (id) => (proofSuspect = id),
        t('accuse.proveSuspect', { suspect: formatItem(suspect, ui.locale) }),
      )}
      {@render proofOptions(
        placeEvidence,
        proofPlace,
        (id) => (proofPlace = id),
        themeText('theme.provePlace', ui.locale, { place: [place] }),
      )}
    </section>
  {/if}

  <button
    type="button"
    class="btn btn-primary"
    class:guided={game.guide?.includes('accuse-submit')}
    disabled={suspect === null || place === null || tried || (canProve && proof === null)}
    onclick={() => submit(true)}
  >
    {mode === 'suggest'
      ? t('suggest.pair')
      : suspect && place
        ? t('accuse.button', {
            suspect: formatItem(suspect, ui.locale),
            place: formatItem(place, ui.locale, 'in'),
          })
        : t('accuse.choose')}
  </button>
  {#if canProve && !tried}
    <button type="button" class="btn" onclick={() => submit(false)}>
      {t('accuse.noProof')}
    </button>
  {/if}
  <button type="button" class="btn" onclick={onback}>{t('accuse.back')}</button>
</main>

<style>
  h1 {
    font-size: 1.75rem;
  }
  .sub {
    margin: 0;
    color: var(--text-muted);
  }
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
  }
  legend {
    margin-bottom: 8px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .opt {
    position: relative;
    min-height: 56px;
    padding: 8px 36px 8px 14px;
    border-radius: 14px;
    border: 2px solid var(--outline);
    background: transparent;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    text-align: left;
    font-weight: 800;
  }
  .opt:disabled {
    border-style: dashed;
    background: var(--panel);
  }
  .opt.chosen {
    background: var(--accent);
    color: var(--accent-ink);
    border-color: var(--accent);
  }
  .opt-note {
    font-size: 0.8125rem;
    color: var(--off);
  }
  .check {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    display: inline-flex;
  }
  .rule {
    margin: 0;
    padding: 14px 16px;
    font-size: 1rem;
  }
  .left {
    display: block;
    margin-top: 6px;
  }
  .tried {
    margin: 0;
    font-weight: 800;
  }
  .prove {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px 16px;
    border-radius: 16px;
    border: 2px dashed var(--outline);
  }
  .prove-title {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 1.125rem;
  }
  .proof-grid {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .proof-opt {
    position: relative;
    display: block;
    min-height: 44px;
    padding: 0;
    border: 3px solid transparent;
    border-radius: 17px;
    background: transparent;
    color: inherit;
  }
  .proof-opt.chosen {
    border-color: var(--accent);
  }
  .proof-opt :global(.tag) {
    padding-right: 40px;
  }
</style>
