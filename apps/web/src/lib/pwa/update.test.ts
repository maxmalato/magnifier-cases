import { describe, expect, it, vi } from 'vitest'
import { UpdateWatcher, type VisibilitySource, type WorkerContainer } from './update.svelte.ts'

// Service worker de mentira: só o que o UpdateWatcher usa.
class FakeWorker extends EventTarget {
  state: ServiceWorkerState = 'installing'
  readonly posted: unknown[] = []
  postMessage(message: unknown) {
    this.posted.push(message)
  }
  install() {
    this.state = 'installed'
    this.dispatchEvent(new Event('statechange'))
  }
}

class FakeRegistration extends EventTarget {
  installing: FakeWorker | null = null
  waiting: FakeWorker | null = null
  updates = 0
  update = vi.fn(async () => {
    this.updates++
  })
  /** O navegador achou uma versão nova e começou a instalar. */
  found(): FakeWorker {
    const worker = new FakeWorker()
    this.installing = worker
    this.dispatchEvent(new Event('updatefound'))
    return worker
  }
  /** A versão nova terminou de instalar e ficou esperando. */
  installed(worker: FakeWorker) {
    this.installing = null
    this.waiting = worker
    worker.install()
  }
}

function setup(options: { controlled?: boolean; waiting?: boolean } = {}) {
  const registration = new FakeRegistration()
  if (options.waiting) registration.waiting = new FakeWorker()
  const events = new EventTarget()
  const container = Object.assign(events, {
    controller: options.controlled === false ? null : ({} as ServiceWorker),
    register: vi.fn(async () => registration as unknown as ServiceWorkerRegistration),
  }) as unknown as WorkerContainer
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' }) as EventTarget & {
    visibilityState: DocumentVisibilityState
  }
  const reload = vi.fn()
  const watcher = new UpdateWatcher(container, reload)
  return { registration, container, events, doc, reload, watcher }
}

const asDoc = (doc: EventTarget) => doc as unknown as VisibilitySource

describe('versão nova do jogo (PWA)', () => {
  it('registra o service worker e, sem versão nova, não avisa nada', async () => {
    const { watcher, container, doc } = setup()
    await watcher.start(asDoc(doc))
    expect(container.register).toHaveBeenCalledWith('/sw.js', { scope: '/' })
    expect(watcher.ready).toBe(false)
  })

  it('avisa quando a versão nova termina de instalar', async () => {
    const { watcher, registration, doc } = setup()
    await watcher.start(asDoc(doc))
    const worker = registration.found()
    expect(watcher.ready).toBe(false)
    registration.installed(worker)
    expect(watcher.ready).toBe(true)
  })

  it('avisa ao abrir se a versão nova já estava esperando', async () => {
    const { watcher, doc } = setup({ waiting: true })
    await watcher.start(asDoc(doc))
    expect(watcher.ready).toBe(true)
  })

  it('na primeira visita (nenhuma versão cuidando da página), não é versão nova', async () => {
    const { watcher, registration, doc } = setup({ controlled: false })
    await watcher.start(asDoc(doc))
    registration.installed(registration.found())
    expect(watcher.ready).toBe(false)
  })

  it('confere de novo quando o app volta do segundo plano, e só então', async () => {
    const { watcher, registration, doc } = setup()
    await watcher.start(asDoc(doc))
    expect(registration.updates).toBe(0)
    doc.visibilityState = 'hidden'
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(registration.updates).toBe(0)
    doc.visibilityState = 'visible'
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(registration.updates).toBe(1)
  })

  it('sem internet, conferir não quebra nada', async () => {
    const { watcher, registration, doc } = setup()
    registration.update.mockRejectedValueOnce(new Error('offline'))
    await watcher.start(asDoc(doc))
    await expect(watcher.checkNow()).resolves.toBeUndefined()
  })

  it('"Atualizar agora" manda a versão nova assumir e recarrega quando ela assume', async () => {
    const { watcher, registration, events, doc, reload } = setup()
    await watcher.start(asDoc(doc))
    const worker = registration.found()
    registration.installed(worker)
    watcher.apply()
    expect(worker.posted).toEqual([{ type: 'SKIP_WAITING' }])
    expect(reload).not.toHaveBeenCalled()
    events.dispatchEvent(new Event('controllerchange'))
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('sem versão esperando, "Atualizar agora" não faz nada', async () => {
    const { watcher, events, doc, reload } = setup()
    await watcher.start(asDoc(doc))
    watcher.apply()
    events.dispatchEvent(new Event('controllerchange'))
    expect(reload).not.toHaveBeenCalled()
  })

  it('sem service worker no navegador, o jogo segue sem aviso', async () => {
    const { watcher, container, doc } = setup()
    vi.mocked(container.register).mockRejectedValueOnce(new Error('não suportado'))
    await watcher.start(asDoc(doc))
    expect(watcher.ready).toBe(false)
  })
})
