// Salas online com dois navegadores (Etapa 4): criar, entrar, opinar, jogar até o fim,
// desconexão com bot assumindo e volta do jogador.
import AxeBuilder from '@axe-core/playwright'
import { roomParams } from '@magnifier-cases/protocol'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { accuseUntilEnd, expectTargets, settle } from './helpers.ts'

async function createRoom(page: Page, name: string): Promise<string> {
  await page.goto('/')
  await page.getByRole('button', { name: 'Criar sala online' }).click()
  await page.getByLabel('Apelido').fill(name)
  await page.getByRole('button', { name: 'Criar sala', exact: true }).click()
  const code = page.locator('.code')
  await expect(code).toBeVisible()
  return (await code.innerText()).replace('·', '')
}

async function joinRoom(browser: Browser, code: string, name: string) {
  const context = await browser.newContext({ locale: 'pt-BR' })
  const page = await context.newPage()
  await page.goto(`/?sala=${code}`)
  await page.getByLabel('Apelido').fill(name)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText(`Esperando Ana começar a partida.`)).toBeVisible()
  return { context, page }
}

/** Joga a vez de quem estiver nela: interroga o primeiro suspeito disponível. */
async function interrogate(page: Page) {
  await page.getByRole('button', { name: 'Interrogar alguém' }).click()
  await page.locator('.item:not([disabled])').first().click()
  await page.locator('.item:not([disabled])').first().click()
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await page.getByRole('button', { name: 'OK' }).click()
}

test('criar, entrar, opinar e jogar até o fim', async ({ page: ana, browser }) => {
  test.setTimeout(120_000)
  const code = await createRoom(ana, 'Ana')
  const { page: bruno, context } = await joinRoom(browser, code, 'Bruno')
  await expect(ana.getByText('Bruno')).toBeVisible()
  await ana.getByRole('button', { name: 'Começar a partida' }).click()

  await expect(ana.getByRole('heading', { name: 'Vez de Ana' })).toBeVisible()
  await expect(bruno.getByRole('heading', { name: 'Vez de Ana' })).toBeVisible()
  // Bruno opina fora da vez; Ana vê a sugestão
  await expect(
    bruno.getByText('Vez de Ana. Toquem numa opção para dar uma sugestão.'),
  ).toBeVisible()
  await bruno.getByRole('button', { name: /Ir a outro lugar/ }).click()
  await expect(ana.getByText('Bruno sugere: Ir a outro lugar')).toBeVisible()
  // v1.1: a sugestão de interrogatório leva a pergunta
  await bruno.getByRole('button', { name: 'Interrogar alguém' }).click()
  await bruno.locator('.item:not([disabled])').first().click()
  await bruno.getByRole('button', { name: /^Onde você esteve hoje\?/ }).click()
  await expect(
    ana.getByText(/^Bruno sugere: perguntar .+ “Onde você esteve hoje\?”$/),
  ).toBeVisible()

  // Ana joga; os dois veem a pista; a sugestão some e a vez passa
  await ana.getByRole('button', { name: 'Interrogar alguém' }).click()
  await ana.locator('.item:not([disabled])').first().click()
  await ana.locator('.item:not([disabled])').first().click()
  await ana.getByRole('button', { name: 'Confirmar' }).click()
  await expect(ana.getByText('O que ela mostra')).toBeVisible()
  await expect(bruno.getByText('O que ela mostra')).toBeVisible()
  await ana.getByRole('button', { name: 'OK' }).click()
  await bruno.getByRole('button', { name: 'OK' }).click()
  await expect(bruno.getByRole('heading', { name: 'Vez de Bruno' })).toBeVisible()
  await expect(ana.getByText('Bruno sugere: Ir a outro lugar')).toHaveCount(0)

  // joga até o fim: quem tem a vez acusa uma dupla diferente até vencer ou o tempo acabar
  const end = /Mistério resolvido|Tempo esgotado/
  await accuseUntilEnd([ana, bruno], async () => (await ana.getByText(end).count()) > 0)
  await expect(ana.getByText(end)).toBeVisible()
  await expect(bruno.getByText(end)).toBeVisible()
  // só quem comanda a sala pede um novo mistério
  await expect(bruno.getByText('Esperando Ana pedir um novo mistério.')).toBeVisible()
  await ana.getByRole('button', { name: 'Novo mistério' }).click()
  await expect(bruno.getByText('Esperando Ana começar a partida.')).toBeVisible()
  await context.close()
})

test('desconexão: o bot assume e a pessoa volta pelo token', async ({ page: ana, browser }) => {
  test.setTimeout(90_000)
  const code = await createRoom(ana, 'Ana')
  const { page: bruno, context } = await joinRoom(browser, code, 'Bruno')
  await ana.getByRole('button', { name: 'Começar a partida' }).click()
  await interrogate(ana)
  // Bruno também viu a pista; fecha a tela dele e vê a própria vez
  await bruno.getByRole('button', { name: 'OK' }).click()
  await expect(bruno.getByRole('heading', { name: 'Vez de Bruno' })).toBeVisible()

  // Bruno some na própria vez: aviso, e o bot assume depois do prazo (1,5 s no teste)
  await bruno.close()
  await expect(ana.getByText('Bruno desconectou.')).toBeVisible()
  await expect(ana.getByText('O bot assumiu a vez de Bruno.')).toBeVisible({ timeout: 10_000 })
  // o bot jogou a vez do Bruno; se abriu uma pista, a Ana fecha a tela dela
  const anaTurn = ana.getByRole('heading', { name: 'Vez de Ana' })
  const anaOk = ana.getByRole('button', { name: 'OK' })
  await expect(anaTurn.or(anaOk)).toBeVisible({ timeout: 10_000 })
  if (await anaOk.isVisible()) await anaOk.click()
  await expect(anaTurn).toBeVisible()

  // Bruno volta pelo token guardado no aparelho (mesmo navegador)
  const back = await context.newPage()
  await back.goto('/')
  await back.getByRole('button', { name: /Voltar para a sala/ }).click()
  await expect(back.getByRole('heading', { name: /Vez de/ })).toBeVisible()
  await expect(ana.getByText('Bruno voltou e joga na próxima vez.')).toBeVisible()
  const ok = ana.getByRole('button', { name: 'OK' })
  if (await ok.isVisible()) await ok.click()
  await interrogate(ana)
  // Bruno, de volta, também vê a pista da Ana e depois retoma a própria vez
  await back.getByRole('button', { name: 'OK' }).click()
  await expect(back.getByRole('heading', { name: 'Vez de Bruno' })).toBeVisible()
  await expect(back.getByRole('button', { name: 'Interrogar alguém' })).toBeEnabled()
  await expect(ana.getByText('Bruno voltou!')).toBeVisible()
  await context.close()
})

test('opinar tem limite visível: a contagem cai e, no fim, os botões ficam bloqueados com o motivo', async ({
  page: ana,
  browser,
}) => {
  const limit = roomParams.maxSuggestionChangesPerTurn
  const code = await createRoom(ana, 'Ana')
  const { page: bruno, context } = await joinRoom(browser, code, 'Bruno')
  await ana.getByRole('button', { name: 'Começar a partida' }).click()
  await expect(
    bruno.getByText(`Você ainda pode sugerir ${limit} vezes nesta jogada.`),
  ).toBeVisible()
  // Bruno troca de sugestão até esgotar (alternando entre duas opções)
  for (let i = 0; i < limit; i++) {
    const option = i % 2 === 0 ? /Ir a outro lugar/ : /Interrogar alguém/
    if (i % 2 === 0) await bruno.getByRole('button', { name: option }).click()
    else {
      await bruno.getByRole('button', { name: option }).click()
      await bruno.locator('.item:not([disabled])').first().click()
      await bruno.locator('.item:not([disabled])').first().click()
    }
    const left = limit - i - 1
    if (left > 0)
      await expect(
        bruno.getByText(
          left === 1
            ? 'Você ainda pode sugerir 1 vez nesta jogada.'
            : `Você ainda pode sugerir ${left} vezes nesta jogada.`,
        ),
      ).toBeVisible()
  }
  await expect(
    bruno.getByText(`Você já usou as ${limit} sugestões desta jogada.`, { exact: false }),
  ).toBeVisible()
  await expect(bruno.getByRole('button', { name: /Ir a outro lugar/ })).toBeDisabled()
  await expect(bruno.getByRole('button', { name: 'Interrogar alguém' })).toBeDisabled()
  await expect(bruno.getByRole('button', { name: 'Acusar agora' })).toBeDisabled()
  // tirar a sugestão continua possível; na jogada seguinte a contagem volta
  await expect(bruno.getByRole('button', { name: 'Tirar minha sugestão' })).toBeEnabled()
  await interrogate(ana)
  await bruno.getByRole('button', { name: 'OK' }).click()
  await interrogate(bruno)
  await ana.getByRole('button', { name: 'OK' }).click()
  await expect(
    bruno.getByText(`Você ainda pode sugerir ${limit} vezes nesta jogada.`),
  ).toBeVisible()
  await context.close()
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`telas online sem violações de acessibilidade (tema ${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto('/')
    await page.getByRole('button', { name: 'Criar sala online' }).click()
    await settle(page)
    expect((await new AxeBuilder({ page }).analyze()).violations, 'criar sala').toEqual([])
    await expectTargets(page, 'criar sala')
    await page.getByRole('button', { name: 'Voltar' }).click()
    await page.getByRole('button', { name: 'Entrar com código' }).click()
    await settle(page)
    expect((await new AxeBuilder({ page }).analyze()).violations, 'entrar').toEqual([])
    await page.getByRole('button', { name: 'Voltar' }).click()
    await createRoom(page, 'Ana')
    await expect(page.getByRole('img', { name: /^QR code com o link da sala / })).toBeVisible()
    await expectTargets(page, 'lobby online')
    await settle(page)
    expect((await new AxeBuilder({ page }).analyze()).violations, 'lobby online').toEqual([])
  })
}

test('caderno compartilhado: a marca de um jogador aparece para o outro', async ({
  page: ana,
  browser,
}) => {
  const code = await createRoom(ana, 'Ana')
  const { page: bruno, context } = await joinRoom(browser, code, 'Bruno')
  await ana.getByRole('radio', { name: /Perito/ }).check()
  await ana.getByRole('button', { name: 'Começar a partida' }).click()
  await expect(bruno.getByRole('heading', { name: 'Vez de Ana' })).toBeVisible()
  // Bruno, fora da vez, risca no caderno da equipe
  await bruno.getByRole('button', { name: 'Abrir caderno' }).click()
  await expect(bruno.getByText('O caderno é da equipe: todos veem as marcas.')).toBeVisible()
  await bruno.locator('button.mark').first().click()
  await expect(bruno.locator('button.mark[aria-pressed="true"]')).toHaveCount(1)
  await ana.getByRole('button', { name: 'Abrir caderno' }).click()
  await expect(ana.locator('button.mark[aria-pressed="true"]')).toHaveCount(1)
  await expect(ana.getByText('riscado').first()).toBeVisible()
  await context.close()
})

test('encerrar: só quem comanda a sala vê o botão, e todos veem a resposta', async ({
  page: ana,
  browser,
}) => {
  const code = await createRoom(ana, 'Ana')
  const { page: bruno, context } = await joinRoom(browser, code, 'Bruno')
  await ana.getByRole('button', { name: 'Começar a partida' }).click()
  await expect(bruno.getByRole('heading', { name: 'Vez de Ana' })).toBeVisible()
  await expect(bruno.getByRole('button', { name: 'Encerrar partida' })).toHaveCount(0)
  await ana.getByRole('button', { name: 'Encerrar partida' }).click()
  await expect(
    ana.getByText('O mistério termina para todos na sala.', { exact: false }),
  ).toBeVisible()
  await ana.getByRole('button', { name: 'Encerrar', exact: true }).click()
  for (const page of [ana, bruno]) {
    await expect(page.getByText('Partida encerrada')).toBeVisible()
    await expect(page.getByText('Vocês encerraram a partida. Esta era a resposta:')).toBeVisible()
  }
  // quem comanda pode pedir um novo mistério; Bruno espera
  await expect(ana.getByRole('button', { name: 'Novo mistério' })).toBeVisible()
  await expect(bruno.getByText('Esperando Ana pedir um novo mistério.')).toBeVisible()
  await context.close()
})

test('desafio do dia online: quem criou liga, todos veem o mesmo desafio', async ({
  page: ana,
  browser,
}) => {
  const code = await createRoom(ana, 'Ana')
  const { page: bruno, context } = await joinRoom(browser, code, 'Bruno')
  const toggle = ana.getByRole('button', { name: 'Desafio do dia' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  // só quem criou a sala liga o desafio
  await expect(bruno.getByRole('button', { name: 'Desafio do dia' })).toHaveCount(0)
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(ana.getByText(/Desafio de \d/)).toBeVisible()
  await expect(bruno.getByText(/Desafio de \d/)).toBeVisible()
  await expect(bruno.getByText('O mesmo caso para todos hoje, em cada nível.')).toBeVisible()
  for (const [page, where] of [
    [ana, 'lobby online com desafio (quem criou)'],
    [bruno, 'lobby online com desafio (convidado)'],
  ] as const) {
    await settle(page)
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations, where).toEqual([])
    await expectTargets(page, where)
  }
  // desligar volta à partida comum
  await toggle.click()
  await expect(bruno.getByText(/Desafio de \d/)).toHaveCount(0)
  await context.close()
})

test('caso do acampamento (v1.4): a sala criada com o caso mostra os nomes e a história dele', async ({
  page: ana,
  browser,
  request,
}) => {
  test.setTimeout(120_000)
  // aqui a sala nasce com o caso pela API (o teste seguinte escolhe pelo lobby)
  const created = await request.post('/api/rooms', {
    data: { config: { level: 'apprentice', theme: 'camp-lantern' } },
  })
  expect(created.status()).toBe(201)
  const { code } = (await created.json()) as { code: string }
  await ana.goto(`/?sala=${code}`)
  await ana.getByLabel('Apelido').fill('Ana')
  await ana.getByRole('button', { name: 'Entrar', exact: true }).click()
  const { page: bruno, context } = await joinRoom(browser, code, 'Bruno')
  await ana.getByRole('button', { name: 'Começar a partida' }).click()
  await expect(ana.getByRole('heading', { name: 'Vez de Ana' })).toBeVisible()
  // a equipe começa na Clareira e o relógio fala da caminhada, nos dois aparelhos
  for (const page of [ana, bruno]) {
    await expect(page.getByText(/Clareira/).first()).toBeVisible()
    await expect(page.getByText(/até a caminhada das 18:00/).first()).toBeVisible()
    await expect(page.getByText(/festa|bolo|Praça/)).toHaveCount(0)
  }
  const end = /Mistério resolvido|Tempo esgotado/
  await accuseUntilEnd([ana, bruno], async () => (await ana.getByText(end).count()) > 0)
  await expect(bruno.getByText(/lanterna/).first()).toBeVisible()
  await context.close()
})

test('escolher o caso no lobby online (v1.4): quem criou escolhe, quem entrou vê e não muda', async ({
  page: ana,
  browser,
}) => {
  test.setTimeout(90_000)
  const code = await createRoom(ana, 'Ana')
  const { page: bruno, context } = await joinRoom(browser, code, 'Bruno')
  const camp = (page: Page) => page.getByRole('radio', { name: /^A lanterna do acampamento sumiu/ })
  await expect(camp(bruno)).toBeDisabled()
  await camp(ana).check()
  await expect(camp(ana)).toBeChecked()
  await expect(camp(bruno)).toBeChecked()
  for (const [page, where] of [
    [ana, 'lobby online com o caso (quem criou)'],
    [bruno, 'lobby online com o caso (convidado)'],
  ] as const) {
    await settle(page)
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations, where).toEqual([])
    await expectTargets(page, where)
  }
  await ana.getByRole('button', { name: 'Começar a partida' }).click()
  for (const page of [ana, bruno]) {
    await expect(page.getByText(/Clareira/).first()).toBeVisible()
    await expect(page.getByText(/festa|bolo|Praça/)).toHaveCount(0)
  }
  await context.close()
})

test('criar sala já com o caso do acampamento (v1.4)', async ({ page: ana }) => {
  await ana.goto('/')
  await ana.getByRole('button', { name: 'Criar sala online' }).click()
  await ana.getByRole('radio', { name: /^A lanterna do acampamento sumiu/ }).check()
  await ana.getByLabel('Apelido').fill('Ana')
  await ana.getByRole('button', { name: 'Criar sala', exact: true }).click()
  await expect(ana.locator('.code')).toBeVisible()
  await expect(ana.getByRole('radio', { name: /^A lanterna do acampamento sumiu/ })).toBeChecked()
})
