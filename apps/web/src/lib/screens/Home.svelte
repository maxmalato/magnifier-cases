<script lang="ts">
  import { appName, locales, type Locale } from '@magnifier-cases/content'
  import { formatCode } from '@magnifier-cases/kit'
  import { setLocale, t, ui } from '../locale.svelte.ts'
  import { updates } from '../pwa/update.svelte.ts'
  import HowToPlayButton from '../ui/HowToPlayButton.svelte'
  import Icon from '../ui/Icon.svelte'
  import SoundToggle from '../ui/SoundToggle.svelte'

  let {
    onplay,
    ondaily,
    oncreate,
    onjoin,
    savedCode,
    savedIsTable = false,
    onrejoin,
    ontable,
    tableBlocked = false,
  }: {
    onplay: () => void
    /** Desafio do dia (v1.3) neste aparelho. */
    ondaily: () => void
    oncreate: () => void
    onjoin: () => void
    /** Sala guardada neste aparelho (para voltar pelo token). */
    savedCode: string | null
    /** A sala guardada é a de uma mesa (este aparelho é a tela grande). */
    savedIsTable?: boolean
    onrejoin: () => void
    /** Abrir a mesa: só existe em tela grande (canShowTable). */
    ontable?: (() => void) | undefined
    /** Pediram a mesa (?mesa) num aparelho pequeno: mostra o aviso. */
    tableBlocked?: boolean
  } = $props()
  const languageNames: Record<Locale, string> = { 'pt-BR': 'Português', en: 'English' }
</script>

<main class="screen home">
  <div class="top"><HowToPlayButton /><SoundToggle /></div>
  <div class="hero">
    <img src="/logo-icon.svg" alt="" width="120" height="120" />
    <h1>{appName}</h1>
    <p class="tagline">{t('app.tagline')}</p>
  </div>

  <!-- versão nova do jogo (PWA): só aqui, fora de qualquer partida -->
  <div role="status" class:visually-hidden={!updates?.ready}>
    {#if updates?.ready}
      <div class="update">
        <p>{t('update.ready')}</p>
        <button type="button" class="btn btn-primary" onclick={() => updates?.apply()}>
          {t('update.now')}
        </button>
      </div>
    {/if}
  </div>

  <div class="actions">
    <button type="button" class="btn btn-primary" onclick={onplay}>{t('home.playLocal')}</button>
    <p class="hint">{t('home.playLocalHint')}</p>
    <button type="button" class="btn daily" onclick={ondaily}>
      <Icon name="calendar" size={22} />
      {t('daily.button')}
    </button>
    <p class="hint">{t('daily.hint')}</p>
    <button type="button" class="btn" onclick={oncreate}>{t('home.createRoom')}</button>
    <button type="button" class="btn" onclick={onjoin}>{t('home.joinRoom')}</button>
    {#if savedCode}
      <button type="button" class="btn" onclick={onrejoin}>
        {savedIsTable
          ? t('home.backToTable', { code: formatCode(savedCode) })
          : t('home.backToRoom', { code: formatCode(savedCode) })}
      </button>
    {/if}
    {#if ontable}
      <button type="button" class="btn" onclick={ontable}>{t('home.openTable')}</button>
      <p class="hint">{t('home.openTableHint')}</p>
    {/if}
    {#if tableBlocked}
      <p class="blocked" role="status">{t('home.tableOnlyBig')}</p>
    {/if}
  </div>

  <fieldset class="lang">
    <legend class="label">{t('app.language')}</legend>
    {#each locales as locale (locale)}
      <button
        type="button"
        class="btn"
        aria-pressed={ui.locale === locale}
        lang={locale}
        onclick={() => setLocale(locale)}
      >
        {languageNames[locale]}
      </button>
    {/each}
  </fieldset>

  <p class="version">{t('app.version', { version: __APP_VERSION__ })}</p>
</main>

<style>
  .daily {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .home {
    justify-content: center;
    text-align: center;
    gap: 28px;
  }
  .top {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  .hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }
  h1 {
    font-size: clamp(2.25rem, 8vw, 3.25rem);
  }
  .tagline {
    margin: 0;
    font-size: 1.125rem;
    color: var(--text-soft);
  }
  .actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .blocked {
    margin: 0;
    padding: 10px 12px;
    border-radius: 12px;
    border: 2px solid var(--accent-text);
    font-weight: 800;
  }
  .update {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: 12px;
    border: 2px solid var(--accent);
    background: var(--panel);
  }
  .update p {
    margin: 0;
    font-weight: 800;
  }
  .version {
    margin: 0;
    color: var(--text-muted);
    font-size: 0.875rem;
  }
  .hint {
    margin: 0;
    color: var(--text-muted);
  }
  .lang {
    border: 0;
    padding: 0;
    margin: 0;
    display: flex;
    justify-content: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .lang legend {
    width: 100%;
    margin-bottom: 8px;
  }
  .lang .btn[aria-pressed='true'] {
    border-color: var(--accent);
    background: var(--panel);
  }
</style>
