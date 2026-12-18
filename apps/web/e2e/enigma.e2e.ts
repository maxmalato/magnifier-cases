// Enigmas (v1.2): o enigma aparece no mapa, a confirmação avisa, a tela do bilhete e a do
// cadeado conferem a resposta pelo motor, errar é de graça e pular gasta tempo. O teste sabe a
// resposta pelo próprio motor (mesma semente), sem olhar a tela.
import AxeBuilder from '@axe-core/playwright'
import type { EnigmaKind } from '@magnifier-cases/engine'
import { expect, test, type Page } from '@playwright/test'
import { expectTargets, mysteryOf, settle, shortName, startGame, type Player } from './helpers.ts'

const PLAYERS: Player[] = [
  { kind: 'human', name: 'Ana' },
  { kind: 'human', name: 'Bruno' },
]

const SYMBOLS: Record<string, string> = {
  cake: 'Bolo',
  candle: 'Vela',
  star: 'Estrela',
  moon: 'Lua',
  flower: 'Flor',
  balloon: 'Balão',
}

/** Primeira semente (a partir de 42) cujo mistério do Aprendiz tem um enigma do tipo pedido. */
function caseOf(kind: EnigmaKind) {
  for (let seed = 42; seed < 400; seed++) {
    const { cards } = mysteryOf('apprentice', PLAYERS, seed)
    const card = cards.find((c) => c.enigma?.puzzle.kind === kind)
    if (card?.enigma) return { seed, place: card.source.id, enigma: card.enigma }
  }
  throw new Error(`nenhum mistério com ${kind}`)
}

/** Ana leva a equipe ao lugar do enigma; Bruno investiga (a confirmação avisa o enigma). */
async function openEnigma(page: Page, kind: EnigmaKind, seed: number, place: string) {
  const label = kind === 'lock' ? 'caixa trancada' : 'bilhete rasgado'
  await startGame(page, 'apprentice', PLAYERS, { seed })
  await expect(page.getByText('Caixa ou bilhete no mapa', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: `${shortName(place)}: ${label}` }).click()
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await page.getByRole('button', { name: /^Investigar / }).click()
  await expect(page.getByRole('dialog')).toContainText(
    kind === 'lock' ? 'Lá tem uma caixa trancada.' : 'Lá tem um bilhete rasgado.',
  )
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await expect(
    page.getByRole('heading', {
      name: kind === 'lock' ? 'Uma caixa com cadeado!' : 'Um bilhete rasgado!',
    }),
  ).toBeVisible()
}

const letter = (i: number) => String.fromCharCode(65 + i)

async function pickNote(page: Page, order: readonly number[]) {
  for (const i of order)
    await page.getByRole('button', { name: new RegExp(`^Pedaço ${letter(i)}:`) }).click()
}

async function pickLock(page: Page, options: readonly string[]) {
  for (const [w, id] of options.entries())
    await page
      .getByRole('group', { name: `Roda ${w + 1}` })
      .getByRole('button', { name: SYMBOLS[id] as string, exact: true })
      .click()
}

test('bilhete rasgado: errar é de graça e montar abre a pista', async ({ page }) => {
  const { seed, place, enigma } = caseOf('note')
  if (enigma.puzzle.kind !== 'note') throw new Error('esperava um bilhete')
  const pieces = enigma.puzzle.pieces
  await openEnigma(page, 'note', seed, place)
  await expect(page.getByText('As bordas rasgadas se encaixam.')).toBeVisible()
  // o bilhete nunca aparece já em ordem: A, B, C… está errado
  const clock = await page.getByLabel(/^Relógio:/).getAttribute('aria-label')
  await pickNote(
    page,
    pieces.map((_, i) => i),
  )
  await page.getByRole('button', { name: 'Conferir' }).click()
  await expect(page.getByText('Ainda não. Tentem de novo.')).toBeVisible()
  expect(await page.getByLabel(/^Relógio:/).getAttribute('aria-label')).toBe(clock)
  // desfazer tira o último pedaço
  await pickNote(page, [enigma.answer[0] as number])
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.getByRole('button', { name: 'Conferir' })).toBeDisabled()
  await pickNote(page, enigma.answer)
  await page.getByRole('button', { name: 'Conferir' }).click()
  await expect(page.getByText('Bruno resolveu o enigma! Vocês montaram o bilhete!')).toBeVisible()
  await expect(page.getByText('Pista 1', { exact: false })).toBeVisible()
})

test('cadeado: escolher os símbolos certos abre a caixa', async ({ page }) => {
  const { seed, place, enigma } = caseOf('lock')
  if (enigma.puzzle.kind !== 'lock') throw new Error('esperava um cadeado')
  const wheels = enigma.puzzle.wheels
  await openEnigma(page, 'lock', seed, place)
  const right = wheels.map((wheel, w) => wheel.options[enigma.answer[w] as number] as string)
  const wrong = wheels.map(
    (wheel, w) =>
      wheel.options[((enigma.answer[w] as number) + 1) % wheel.options.length] as string,
  )
  await pickLock(page, wrong)
  await page.getByRole('button', { name: 'Abrir' }).click()
  await expect(page.getByText('Ainda não. Tentem de novo.')).toBeVisible()
  await pickLock(page, right)
  await page.getByRole('button', { name: 'Abrir' }).click()
  await expect(page.getByText('Bruno resolveu o enigma! O cadeado abriu!')).toBeVisible()
})

test('pular o enigma pede confirmação, gasta tempo e mostra a pista', async ({ page }) => {
  const { seed, place } = caseOf('lock')
  await openEnigma(page, 'lock', seed, place)
  await page.getByRole('button', { name: /^Pular enigma/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Pular o enigma?')
  await expect(page.getByRole('dialog')).toContainText('Isso gasta 30 min do relógio.')
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await expect(page.getByText('Bruno pulou o enigma.')).toBeVisible()
  await page.getByRole('button', { name: 'OK' }).click()
  await expect(page.getByRole('heading', { name: 'Vez de Ana' })).toBeVisible()
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`telas do enigma sem violações de acessibilidade e com alvos de 44 px (tema ${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme })
    for (const kind of ['note', 'lock'] as const) {
      const { seed, place } = caseOf(kind)
      await openEnigma(page, kind, seed, place)
      await settle(page)
      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations, kind).toEqual([])
      await expectTargets(page, kind)
      // cabe na tela sem rolar para o lado
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, kind).toBeLessThanOrEqual(0)
    }
  })
}

/** Aperta Tab até o foco chegar no alvo (no máximo `max` vezes). */
async function tabTo(page: Page, target: ReturnType<Page['locator']>, max = 40) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  await expect(target).toBeFocused()
}

test('o bilhete se monta só com o teclado', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'teclado físico: desktop')
  const { seed, place, enigma } = caseOf('note')
  await openEnigma(page, 'note', seed, place)
  for (const i of enigma.answer) {
    const piece = page.getByRole('button', { name: new RegExp(`^Pedaço ${letter(i)}:`) })
    await tabTo(page, piece)
    expect(await piece.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none')
    await page.keyboard.press('Enter')
  }
  await tabTo(page, page.getByRole('button', { name: 'Conferir' }))
  await page.keyboard.press('Enter')
  await expect(page.getByText('Bruno resolveu o enigma! Vocês montaram o bilhete!')).toBeVisible()
})

test.describe('tela estreita (320 px, zoom de 400%)', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('o bilhete e o cadeado cabem sem rolagem lateral', async ({ page }) => {
    for (const kind of ['note', 'lock'] as const) {
      const { seed, place } = caseOf(kind)
      await openEnigma(page, kind, seed, place)
      await settle(page)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        kind,
      ).toBeLessThanOrEqual(320)
    }
  })
})
