<script lang="ts">
  // Escolha do caso (v1.4): uma opção grande por caso, com o título e uma frase. No lobby deste
  // aparelho e na criação da sala, escolhe; no lobby online, só quem comanda escolhe e os outros
  // veem o caso marcado. Os textos vêm de cada caso (não do caso da partida).
  import { themeIds, themeKit, type ThemeId } from '@magnifier-cases/content'
  import { t, ui } from '../locale.svelte.ts'

  let {
    value,
    onpick,
    disabled = false,
  }: { value: ThemeId; onpick: (id: ThemeId) => void; disabled?: boolean } = $props()
</script>

<fieldset>
  <legend class="label">{t('lobby.case')}</legend>
  <div class="cases">
    {#each themeIds as id (id)}
      <label class="case" class:chosen={value === id} class:locked={disabled}>
        <input
          type="radio"
          name="case"
          value={id}
          checked={value === id}
          {disabled}
          onchange={() => onpick(id)}
        />
        <span class="case-title">{themeKit(id).themeText('theme.title', ui.locale)}</span>
        <span class="case-pitch">{themeKit(id).themeText('theme.pitch', ui.locale)}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .cases {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 8px;
  }
  .case {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 12px;
    border-radius: 12px;
    border: 2px solid var(--outline);
    cursor: pointer;
    min-height: 44px;
  }
  .case.locked {
    cursor: default;
  }
  .case.chosen {
    border: 3px solid var(--accent);
    background: var(--panel);
  }
  .case input {
    position: absolute;
    opacity: 0;
    inset: 0;
    margin: 0;
    cursor: inherit;
  }
  .case:has(input:focus-visible) {
    outline: 3px solid var(--focus);
    outline-offset: 3px;
  }
  .case-title {
    font-family: var(--font-title);
    font-size: 1.125rem;
  }
  .case-pitch {
    font-size: 0.875rem;
    color: var(--text-muted);
  }
</style>
