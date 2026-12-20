// v1.4 (docs/v1.4-proposal.md): escolha do caso no lobby deste aparelho, lembrada no aparelho;
// título, relógio e nomes do acampamento nas telas; desafio do dia por caso. Acessibilidade
// (axe-core nos temas claro e escuro, alvos de 44 px, teclado e 320 px) no lobby e nas telas.
import AxeBuilder from '@axe-core/playwright'
import { themeDailySeed, themeKit, themes } from '@magnifier-cases/content'
import { difficultyOf, newGame } from '@magnifier-cases/engine'
import { expect, test, type Page } from '@playwright/test'
import { expectTargets, settle } from './helpers.ts'

const DATE = '2026-12-20'
const camp = themeKit('camp-lantern')

async function noViolations(page: Page, where: string) {
  await settle(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations, where).toEqual([])
}

const caseRadio = (page: Page, title: string) =>
  page.getByRole('radio', { name: new RegExp(`^${title}`) })

for (const colorScheme of ['light', 'dark'] as const) {
  test(`escolher o acampamento no lobby e jogar com os nomes dele (tema ${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto('/?seed=7&botDelay=0')
    await page.getByRole('button', { name: 'Jogar neste aparelho' }).click()
    // na primeira vez, o bolo; os dois casos com título e frase
    const cake = caseRadio(page, 'O bolo da festa sumiu!')
    const lantern = caseRadio(page, 'A lanterna do acampamento sumiu!')
    await expect(page.getByRole('group', { name: 'Caso' })).toBeVisible()
    await expect(cake).toBeChecked()
    await expect(page.getByText('Um acampamento com lago, trilhas e fogueira.')).toBeVisible()
    await lantern.check()
    await expect(lantern).toBeChecked()
    await noViolations(page, 'lobby com a escolha do caso')
    await expectTargets(page, 'lobby com a escolha do caso')

    await page.locator('.seat').nth(0).getByLabel('Apelido').fill('Ana')
    await page.getByRole('button', { name: 'Montar o mistério' }).click()
    await expect(
      page.getByRole('heading', { name: 'A lanterna do acampamento sumiu!' }),
    ).toBeVisible()
    await expect(page.getByText(/^Começa às \d\d:\d\d, caminhada às 18:00$/)).toBeVisible()
    await expect(page.getByText(/A equipe começa na Clareira/)).toBeVisible()
    // o elenco é o do acampamento
    const expected = newGame({
      params: difficultyOf('apprentice'),
      theme: themes['camp-lantern'].pack,
      seats: ['seat-1', 'seat-2'],
      seed: 7,
    })
    for (const id of expected.cast.suspects)
      await expect(page.locator('main')).toContainText(camp.titleOf(id, 'pt-BR'))
    await noViolations(page, 'briefing do acampamento')
    await expectTargets(page, 'briefing do acampamento')

    await page.getByRole('button', { name: 'Começar a investigação' }).click()
    await expect(page.getByText(/até a caminhada das 18:00/)).toBeVisible()
    await expect(page.getByText(/festa|bolo|Praça/)).toHaveCount(0)
    await page.getByRole('button', { name: 'Encerrar partida' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Encerrar', exact: true }).click()
    // a revelação diz o caso e conta a história da lanterna
    await expect(page.getByText('A lanterna do acampamento sumiu!')).toBeVisible()
    await expect(page.getByText(/caminhada teve lanterna/)).toBeVisible()

    // o aparelho lembra o caso (só o id dele)
    await page.goto('/')
    await page.getByRole('button', { name: 'Jogar neste aparelho' }).click()
    await expect(caseRadio(page, 'A lanterna do acampamento sumiu!')).toBeChecked()
    expect(await page.evaluate(() => localStorage.getItem('magnifier-cases:case'))).toBe(
      'camp-lantern',
    )
  })
}

test('desafio do dia por caso: cada caso tem o seu mistério e o seu "jogado"', async ({ page }) => {
  const expected = newGame({
    params: difficultyOf('apprentice'),
    theme: themes['camp-lantern'].pack,
    seats: ['seat-1', 'seat-2'],
    seed: themeDailySeed(DATE, 'apprentice', 'camp-lantern'),
  })
  await page.goto(`/?today=${DATE}&botDelay=0`)
  await page.getByRole('button', { name: 'Desafio do dia' }).click()
  await caseRadio(page, 'A lanterna do acampamento sumiu!').check()
  await expect(page.getByText('Vocês já jogaram este desafio.')).toHaveCount(0)
  await page.locator('.seat').nth(0).getByLabel('Apelido').fill('Ana')
  await page.getByRole('button', { name: 'Montar o mistério' }).click()
  await expect(page.getByText('Desafio de 20 de dezembro')).toBeVisible()
  // o elenco é o do desafio do acampamento nesta data
  for (const id of expected.cast.suspects)
    await expect(page.locator('main')).toContainText(camp.titleOf(id, 'pt-BR'))
  await page.getByRole('button', { name: 'Começar a investigação' }).click()
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Encerrar', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    camp.nameOf(expected.solution.culpritId, 'pt-BR'),
  )

  // de volta: o acampamento está "jogado"; o bolo, não
  await page.getByRole('button', { name: 'Voltar ao início' }).click()
  await page.getByRole('button', { name: 'Desafio do dia' }).click()
  await expect(caseRadio(page, 'A lanterna do acampamento sumiu!')).toBeChecked()
  await expect(page.getByText('Vocês já jogaram este desafio.')).toBeVisible()
  await caseRadio(page, 'O bolo da festa sumiu!').check()
  await expect(page.getByText('Vocês já jogaram este desafio.')).toHaveCount(0)
  const stored = await page.evaluate(() => localStorage.getItem('magnifier-cases:daily'))
  expect(stored).toBe(`{"${DATE}|apprentice|camp-lantern":{"solvedAt":null}}`)
})

test('escolher o caso só com o teclado (setas no grupo de rádios)', async ({ page }) => {
  await page.goto('/?seed=7&botDelay=0')
  await page.getByRole('button', { name: 'Jogar neste aparelho' }).click()
  const cake = caseRadio(page, 'O bolo da festa sumiu!')
  const lantern = caseRadio(page, 'A lanterna do acampamento sumiu!')
  await cake.focus()
  await page.keyboard.press('ArrowDown')
  await expect(lantern).toBeChecked()
  await expect(lantern).toBeFocused()
  // o cartão escolhido mostra o contorno de foco
  const outline = await page
    .locator('label', { has: lantern })
    .evaluate((el) => getComputedStyle(el).outlineStyle)
  expect(outline).not.toBe('none')
  await page.keyboard.press('ArrowUp')
  await expect(cake).toBeChecked()
})

test.describe('tela estreita (320 px, zoom de 400%)', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('escolha do caso e telas do acampamento cabem sem rolagem lateral', async ({ page }) => {
    const noSideScroll = async (where: string) =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        where,
      ).toBeLessThanOrEqual(320)
    await page.goto('/?seed=7&botDelay=0')
    await page.getByRole('button', { name: 'Jogar neste aparelho' }).click()
    await caseRadio(page, 'A lanterna do acampamento sumiu!').check()
    await noSideScroll('lobby com a escolha do caso')
    await page.locator('.seat').nth(0).getByLabel('Apelido').fill('Ana')
    await page.getByRole('button', { name: 'Montar o mistério' }).click()
    await expect(
      page.getByRole('heading', { name: 'A lanterna do acampamento sumiu!' }),
    ).toBeVisible()
    await noSideScroll('briefing do acampamento')
    await page.getByRole('button', { name: 'Começar a investigação' }).click()
    await expect(page.getByText(/até a caminhada das 18:00/).first()).toBeVisible()
    await noSideScroll('vez no acampamento')
    await page.getByRole('button', { name: 'Interrogar alguém' }).click()
    await noSideScroll('escolher suspeito no acampamento')
    await page.getByRole('button', { name: 'Voltar' }).first().click()
    await page.getByRole('button', { name: 'Abrir caderno' }).click()
    await noSideScroll('caderno do acampamento')
    await page.getByRole('button', { name: 'Voltar ao jogo' }).click()
    await page.getByRole('button', { name: 'Encerrar partida' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Encerrar', exact: true }).click()
    await expect(page.getByText('A lanterna do acampamento sumiu!')).toBeVisible()
    await noSideScroll('revelação do acampamento')
  })
})
