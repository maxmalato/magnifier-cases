// v1.3 (docs/v1.3-proposal.md): maleta de evidências, provar o caso, revelação contada como
// história (com "Ver tudo" e o selo) e desafio do dia no modo de um aparelho. Acessibilidade
// (axe-core nos temas claro e escuro, alvos de 44 px) nas telas novas.
import AxeBuilder from '@axe-core/playwright'
import { partyCake } from '@magnifier-cases/content'
import { dailySeed, difficultyOf, newGame } from '@magnifier-cases/engine'
import { expect, test, type Page } from '@playwright/test'
import { expectTargets, settle, shortName, startGame, type Player } from './helpers.ts'

const TWO_PEOPLE: Player[] = [
  { kind: 'human', name: 'Ana' },
  { kind: 'human', name: 'Bruno' },
]
/**
 * Semente 1 no Aprendiz (calculada com o motor): a Bia levou o bolo para a Feira. "Viu alguém?"
 * ao Tião dá a evidência das rodinhas; "Onde você esteve hoje?" à Bia, a do barulho.
 */
const PROOF_SEED = 1
const DATE = '2026-12-19'

async function noViolations(page: Page, where: string) {
  await settle(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations, where).toEqual([])
}

/** Interroga um suspeito com a pergunta pedida e fecha a tela da pista. */
async function interrogate(page: Page, suspectId: string, question: 'who' | 'where') {
  await page.getByRole('button', { name: 'Interrogar alguém' }).click()
  await page.locator('.item', { hasText: shortName(suspectId) }).click()
  await page
    .getByRole('button', {
      name: question === 'who' ? /^Viu alguém\?/ : /^Onde você esteve hoje\?/,
    })
    .click()
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await page.getByRole('button', { name: 'OK' }).click()
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`maleta, provar o caso e história com selo (tema ${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await startGame(page, 'apprentice', TWO_PEOPLE, { seed: PROOF_SEED })

    // maleta vazia no começo, ao lado do caderno
    await page.getByRole('button', { name: 'Abrir caderno' }).click()
    await page.getByRole('tab', { name: /Maleta/ }).click()
    await expect(page.getByText('A maleta está vazia. As evidências aparecem aqui.')).toBeVisible()
    await page.getByRole('button', { name: 'Voltar ao jogo' }).click()

    await interrogate(page, 'mail-tiao', 'who')
    await interrogate(page, 'skater-bia', 'where')

    // as duas evidências na maleta, com o desenho, o nome e de onde vieram
    await page.getByRole('button', { name: 'Abrir caderno' }).click()
    const tab = page.getByRole('tab', { name: /Maleta/ })
    await expect(tab).toContainText('(2)')
    // setas trocam de aba
    await page.getByRole('tab', { name: 'Caderno do detetive' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    const panel = page.getByRole('tabpanel')
    await expect(panel.getByText('Marcas de rodinhas', { exact: true })).toBeVisible()
    await expect(panel.getByText('Contado pelo Tião', { exact: true })).toBeVisible()
    await expect(panel.getByText('Muito barulho', { exact: true })).toBeVisible()
    await expect(panel.getByText('Contado pela Bia', { exact: true })).toBeVisible()
    await noViolations(page, 'maleta')
    await expectTargets(page, 'maleta')
    await page.getByRole('button', { name: 'Voltar ao jogo' }).click()

    // acusar provando o caso
    await page.getByRole('button', { name: 'Acusar agora' }).click()
    await page.locator('fieldset').nth(0).getByRole('button', { name: 'Bia', exact: true }).click()
    await page
      .locator('fieldset')
      .nth(1)
      .getByRole('button', { name: 'Feira', exact: true })
      .click()
    await expect(page.getByRole('heading', { name: 'Provar o caso (se quiserem)' })).toBeVisible()
    const accuse = page.getByRole('button', { name: 'Acusar a Bia na Feira' })
    // com a prova à mostra, acusar pede as duas evidências (ou "Acusar sem provar")
    await expect(accuse).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Acusar sem provar' })).toBeEnabled()
    await page
      .getByRole('group', { name: 'Qual evidência mostra que foi a Bia?' })
      .getByRole('button', { name: /Marcas de rodinhas/ })
      .click()
    await page
      .getByRole('group', { name: 'Qual evidência mostra o bolo na Feira?' })
      .getByRole('button', { name: /Muito barulho/ })
      .click()
    await noViolations(page, 'provar o caso')
    await expectTargets(page, 'provar o caso')
    await accuse.click()

    // revelação: selo e história (frase a frase; "Ver tudo" mostra todas)
    await expect(page.getByText('Mistério resolvido')).toBeVisible()
    await expect(page.getByText('Caso provado!')).toBeVisible()
    const story = page.locator('.story')
    await expect(story.getByRole('heading', { name: 'A história do caso' })).toBeVisible()
    await story.getByRole('button', { name: 'Ver tudo' }).click()
    await expect(story.getByRole('button', { name: 'Ver tudo' })).toHaveCount(0)
    const lines = story.locator('ol.lines li')
    await expect(lines.first()).toContainText('A Bia queria chegar com o bolo na festa, de skate.')
    await expect(lines.last()).toContainText('A festa foi um sucesso!')
    await expect(story).toContainText(
      'Vocês juntaram as provas: marcas de rodinhas e muito barulho.',
    )
    // o leitor de tela lê o bloco inteiro de uma vez
    await expect(story.locator('.visually-hidden')).toContainText('A festa foi um sucesso!')
    await noViolations(page, 'revelação com história')
    await expectTargets(page, 'revelação com história')
  })
}

test('sem prova, a acusação segue como antes e a revelação fica sem selo', async ({ page }) => {
  await startGame(page, 'apprentice', TWO_PEOPLE, { seed: PROOF_SEED })
  await interrogate(page, 'mail-tiao', 'who')
  await interrogate(page, 'skater-bia', 'where')
  await page.getByRole('button', { name: 'Acusar agora' }).click()
  await page.locator('fieldset').nth(0).getByRole('button', { name: 'Bia', exact: true }).click()
  await page.locator('fieldset').nth(1).getByRole('button', { name: 'Feira', exact: true }).click()
  await page.getByRole('button', { name: 'Acusar sem provar' }).click()
  await expect(page.getByText('Mistério resolvido')).toBeVisible()
  await expect(page.getByText('Caso provado!')).toHaveCount(0)
})

test('"reduzir movimento" mostra a história inteira de uma vez', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await startGame(page, 'apprentice', TWO_PEOPLE, { seed: PROOF_SEED })
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Encerrar', exact: true }).click()
  const story = page.locator('.story')
  await expect(story.getByRole('button', { name: 'Ver tudo' })).toHaveCount(0)
  await expect(story.locator('ol.lines li').last()).toContainText('Mesmo assim, a festa teve bolo!')
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`desafio do dia neste aparelho: mesmo caso da data e aviso de já jogado (tema ${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme })
    const expected = newGame({
      params: difficultyOf('apprentice'),
      theme: partyCake,
      seats: ['seat-1', 'seat-2'],
      seed: dailySeed(DATE, 'apprentice'),
    })
    await page.goto(`/?today=${DATE}&botDelay=0`)
    await expect(page.getByText('O mesmo caso para todos hoje, em cada nível.')).toBeVisible()
    await page.getByRole('button', { name: 'Desafio do dia' }).click()
    const toggle = page.getByRole('button', { name: 'Desafio do dia' })
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Desafio de 19 de dezembro')).toBeVisible()
    await expect(page.getByText('Vocês já jogaram este desafio.')).toHaveCount(0)
    await noViolations(page, 'lobby com desafio')
    await expectTargets(page, 'lobby com desafio')
    await page.locator('.seat').nth(0).getByLabel('Apelido').fill('Ana')
    await page.getByRole('button', { name: 'Montar o mistério' }).click()
    await expect(page.getByText('Desafio de 19 de dezembro')).toBeVisible()
    // o elenco é o do mistério da data (o mesmo em qualquer aparelho)
    for (const id of expected.cast.suspects)
      await expect(page.locator('main')).toContainText(shortName(id))
    await page.getByRole('button', { name: 'Começar a investigação' }).click()
    await page.getByRole('button', { name: 'Encerrar partida' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Encerrar', exact: true }).click()
    await expect(page.getByText('Desafio de 19 de dezembro')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      shortName(expected.solution.culpritId),
    )

    // de volta ao início: o aparelho lembra que jogaram
    await page.getByRole('button', { name: 'Voltar ao início' }).click()
    await page.getByRole('button', { name: 'Desafio do dia' }).click()
    await expect(page.getByText('Vocês já jogaram este desafio.')).toBeVisible()
    // outro nível é outro desafio
    await page.getByRole('radio', { name: /Lenda/ }).check()
    await expect(page.getByText('Vocês já jogaram este desafio.')).toHaveCount(0)
    // o aparelho guarda só a data, o nível e o horário
    const stored = await page.evaluate(() => localStorage.getItem('magnifier-cases:daily'))
    expect(stored).toBe(`{"${DATE}|apprentice":{"solvedAt":null}}`)
    // "Jogar neste aparelho" é a partida comum
    await page.getByRole('button', { name: 'Voltar' }).click()
    await page.getByRole('button', { name: 'Jogar neste aparelho' }).click()
    await expect(page.getByRole('button', { name: 'Desafio do dia' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })
}
