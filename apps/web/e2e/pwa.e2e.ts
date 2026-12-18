// PWA (Etapa 5): instalável (manifesto com nome e ícones) e com o modo de um aparelho
// funcionando sem internet depois do primeiro acesso; desde a v1.2.1, avisa quando há versão nova.
import AxeBuilder from '@axe-core/playwright'
import { appName } from '@magnifier-cases/content'
import { expect, test } from '@playwright/test'
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startGame } from './helpers.ts'

test('manifesto instalável com o nome do jogo e os ícones', async ({ page, request }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBeTruthy()
  const manifest = (await (await request.get(`/${href?.replace(/^\//, '')}`)).json()) as {
    name: string
    display: string
    icons: { sizes: string; purpose?: string }[]
  }
  expect(manifest.name).toBe(appName)
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))
  expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true)
})

test('o modo de um aparelho funciona sem internet depois do primeiro acesso', async ({
  page,
  context,
}) => {
  await page.goto('/')
  // espera o service worker assumir a página (guarda tudo no aparelho)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller)
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
      )
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(appName)
  await startGame(page, 'apprentice', [
    { kind: 'human', name: 'Ana' },
    { kind: 'human', name: 'Bruno' },
  ])
  await expect(page.getByRole('heading', { name: 'Vez de Ana' })).toBeVisible()
  await context.setOffline(false)
})

// Versão nova (v1.2.1): o service worker novo espera, a tela inicial avisa e "Atualizar agora"
// recarrega já com a versão nova. O navegador busca o sw.js por fora das rotas do Playwright, então
// o teste serve uma cópia do dist num servidor próprio e troca o sw.js no disco, como faria um
// deploy. Depois simula o app voltando do segundo plano.
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json',
}

/** Servidor estático mínimo (com volta ao index.html, como a Cloudflare) para uma pasta. */
async function serve(root: string): Promise<{ url: string; close: () => Promise<void> }> {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
    let file = join(root, normalize(path))
    if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory())
      file = join(root, 'index.html')
    res.writeHead(200, {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache',
    })
    res.end(readFileSync(file))
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  }
}

test('versão nova: a tela inicial avisa e "Atualizar agora" recarrega com ela', async ({
  page,
}) => {
  const root = mkdtempSync(join(tmpdir(), 'magnifier-pwa-'))
  cpSync(fileURLToPath(new URL('../dist', import.meta.url)), root, { recursive: true })
  const site = await serve(root)
  try {
    await page.goto(`${site.url}/`)
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
      if (!navigator.serviceWorker.controller)
        await new Promise((resolve) =>
          navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
        )
    })
    await expect(page.getByText(/^Versão \d+\.\d+\.\d+$/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Atualizar agora' })).toHaveCount(0)

    // deploy de uma versão nova
    const sw = join(root, 'sw.js')
    writeFileSync(sw, `${readFileSync(sw, 'utf8')}\n// próxima versão\n`)
    // o app volta do segundo plano: confere se há versão nova
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(page.getByText('Tem uma versão nova do jogo.')).toBeVisible()
    const update = page.getByRole('button', { name: 'Atualizar agora' })
    const box = await update.boundingBox()
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations, colorScheme).toEqual([])
    }

    const reloaded = page.waitForEvent('load')
    await update.click()
    await reloaded
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(appName)
    await expect(page.getByRole('button', { name: 'Atualizar agora' })).toHaveCount(0)
    // a versão nova é a que cuida da página agora, e não há outra esperando
    expect(
      await page.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration()
        return {
          controlled: Boolean(navigator.serviceWorker.controller),
          waiting: Boolean(registration?.waiting),
        }
      }),
    ).toEqual({ controlled: true, waiting: false })
  } finally {
    await site.close()
    rmSync(root, { recursive: true, force: true })
  }
})
