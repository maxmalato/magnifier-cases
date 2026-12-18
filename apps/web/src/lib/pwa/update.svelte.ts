// Versão nova do jogo (PWA). O service worker novo fica esperando; a tela inicial mostra
// "Tem uma versão nova do jogo." e o botão "Atualizar agora". Só a tela inicial mostra o aviso:
// uma partida deste aparelho não fica salva, e recarregar no meio dela a perderia.
//
// O navegador confere se há versão nova quando o app abre (ao registrar o service worker). Este
// módulo confere também quando o app volta do segundo plano, que é o caso comum do app instalado
// no celular (ele quase nunca abre do zero). Sem conferência periódica (decisão do dono).

/** O que este módulo usa do `navigator.serviceWorker` (fácil de imitar nos testes). */
export type WorkerContainer = Pick<ServiceWorkerContainer, 'register' | 'addEventListener'> & {
  readonly controller: ServiceWorker | null
}

/** O que este módulo usa do `document`. */
export type VisibilitySource = Pick<Document, 'addEventListener' | 'visibilityState'>

export class UpdateWatcher {
  /** Há uma versão nova baixada, esperando a pessoa tocar em "Atualizar agora". */
  ready = $state(false)
  #registration: ServiceWorkerRegistration | null = null
  #container: WorkerContainer
  #reload: () => void

  constructor(container: WorkerContainer, reload: () => void) {
    this.#container = container
    this.#reload = reload
  }

  /** Registra o service worker e passa a acompanhar as versões novas. */
  async start(doc: VisibilitySource, url = '/sw.js'): Promise<void> {
    let registration: ServiceWorkerRegistration
    try {
      registration = await this.#container.register(url, { scope: '/' })
    } catch {
      return // sem service worker (navegador antigo, modo privado): o jogo segue sem cache
    }
    this.#registration = registration
    this.#check()
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed') this.#check()
      })
    })
    doc.addEventListener('visibilitychange', () => {
      if (doc.visibilityState === 'visible') void this.checkNow()
    })
  }

  /** Pergunta ao servidor se há versão nova (sem internet, não faz nada). */
  async checkNow(): Promise<void> {
    try {
      await this.#registration?.update()
    } catch {
      // sem internet ou servidor fora do ar: confere na próxima vez
    }
  }

  /** A versão nova assume e a página recarrega. */
  apply(): void {
    const waiting = this.#registration?.waiting
    if (!waiting) return
    this.#container.addEventListener('controllerchange', () => this.#reload(), { once: true })
    waiting.postMessage({ type: 'SKIP_WAITING' })
  }

  // Só é "versão nova" se já havia uma versão cuidando da página. Na primeira visita, o service
  // worker instalado não é novidade nenhuma.
  #check(): void {
    if (this.#registration?.waiting && this.#container.controller) this.ready = true
  }
}

/** O acompanhamento do jogo de verdade (no navegador sem service worker, fica sempre parado). */
export const updates: UpdateWatcher | null =
  typeof navigator !== 'undefined' && 'serviceWorker' in navigator
    ? new UpdateWatcher(navigator.serviceWorker, () => location.reload())
    : null
