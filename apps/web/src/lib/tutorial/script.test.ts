import { describe, expect, it } from 'vitest'
import { evidenceOf, legalActions, solvePuzzle, transition, viewFor } from '@magnifier-cases/engine'
import { buildScript, TUTORIAL_SEAT, tutorialState } from './script.ts'
import { TutorialGame } from './tutorial-game.svelte.ts'

describe('roteiro da partida de treino', () => {
  const state = tutorialState()
  const script = buildScript(state)
  const actions = script.flatMap((s) => (s.action ? [s.action] : []))

  it('tem o formato didático: 3 interrogatórios, ir a 1 lugar, investigar, o bilhete e acusar', () => {
    // se o gerador mudar e este teste falhar, escolha outra semente em packages/content
    expect(actions.map((a) => a.type)).toEqual([
      'interrogate',
      'interrogate',
      'interrogate',
      'move',
      'investigate',
      'solve',
      'accuse',
    ])
    // quem é interrogado não é o culpado (a dedução fica clara)
    for (const a of actions)
      if (a.type === 'interrogate') expect(a.suspectId).not.toBe(state.solution.culpritId)
    expect(script.at(-1)?.key).toBe('done')
  })

  it('ensina as duas perguntas (v1.1): explica antes e volta a um suspeito com a outra', () => {
    expect(script.map((s) => s.key).slice(0, 4)).toEqual([
      'intro',
      'clock',
      'questions',
      'interrogateFirst',
    ])
    const asks = script.filter((s) => s.action?.type === 'interrogate')
    const again = asks.find((s) => s.key === 'interrogateAgain')
    expect(again).toBeDefined()
    const first = asks.find((s) => s.suspect === again?.suspect && s !== again)
    expect(first?.question).toBeDefined()
    expect(first?.question).not.toBe(again?.question)
  })

  it('ensina a dinâmica nova: as 4 pistas são indícios, com "tem" e "não tem"', () => {
    const keys = state.oracle.keyCardIds.map((id) => state.cards.find((c) => c.id === id))
    expect(keys.every((c) => c?.trait)).toBe(true)
    expect(new Set(keys.map((c) => c?.trait?.polarity))).toEqual(new Set(['has', 'lacks']))
    // depois de cada pista, um passo de riscar no caderno o que ela descarta
    const crosses = script.filter((s) => s.kind === 'cross')
    expect(crosses).toHaveLength(4)
    expect(crosses.every((s) => (s.marks?.length ?? 0) > 0)).toBe(true)
    expect(script.length).toBe(20)
  })

  it('mostra a maleta (v1.3) logo depois de riscar a primeira evidência', () => {
    const at = script.findIndex((s) => s.key === 'case')
    expect(script.filter((s) => s.key === 'case')).toHaveLength(1)
    expect(script[at]).toMatchObject({ kind: 'tab', guide: ['case-tab'] })
    expect(script[at - 1]?.kind).toBe('cross')
    // a carta aberta logo antes da maleta é a primeira evidência do roteiro
    let s = state
    for (const step of script.slice(0, at)) {
      if (!step.action) continue
      const r = transition(s, step.action, { seat: TUTORIAL_SEAT })
      if (!r.ok) throw new Error(r.reason)
      s = r.state
    }
    const opened = viewFor(s).opened
    expect(evidenceOf(opened).map((c) => c.id)).toEqual([opened.at(-1)?.id])
  })

  it('ensina o enigma (v1.2): o lugar investigado guarda um bilhete de 3 pedaços', () => {
    const noted = state.cards.filter((c) => c.enigma)
    expect(noted).toHaveLength(1)
    const card = noted[0]
    expect(card?.source.type).toBe('place')
    expect(state.oracle.keyCardIds).toContain(card?.id)
    // o bilhete vem embaralhado e a resposta sai da tela (as bordas), como no jogo
    if (card?.enigma?.puzzle.kind !== 'note') throw new Error('esperava um bilhete')
    expect(card.enigma.puzzle.pieces).toHaveLength(3)
    expect(solvePuzzle(card.enigma.puzzle)).toEqual(card.enigma.answer)
    expect(card.enigma.answer).not.toEqual([0, 1, 2])
    // passo do bilhete logo depois de investigar, com os pedaços destacados na ordem
    const at = script.findIndex((s) => s.key === 'enigma')
    expect(script[at - 1]?.key).toBe('investigate')
    expect(script[at]?.guide).toEqual([
      ...card.enigma.answer.map((i) => `piece:${i}`),
      'enigma-check',
    ])
  })

  it('cada ação do roteiro é válida e, no fim, só sobra a dupla certa', () => {
    let s = state
    for (const action of actions.slice(0, -1)) {
      // a resposta do enigma não entra na lista (há respostas demais); o motor confere
      if (action.type !== 'solve') expect(legalActions(viewFor(s))).toContainEqual(action)
      const r = transition(s, action, { seat: TUTORIAL_SEAT })
      if (!r.ok) throw new Error(r.reason)
      s = r.state
    }
    expect(viewFor(s).candidates.suspects).toEqual([state.solution.culpritId])
    expect(viewFor(s).candidates.places).toEqual([state.solution.hideoutId])
    const won = transition(s, actions.at(-1) as never, { seat: TUTORIAL_SEAT })
    expect(won.ok && won.state.phase).toBe('won')
  })
})

describe('partida de treino', () => {
  it('riscar algo que a pista ainda não descarta é recusado (conferência do Investigador)', () => {
    const g = new TutorialGame('Detetive')
    expect(g.toggleMark(g.view.cast.suspects[0] as string)).toBe('still-possible')
    expect(g.marks).toEqual([])
    g.destroy()
  })

  it('só aceita a ação do passo; o resto vira aviso, sem gastar tempo', () => {
    const g = new TutorialGame('Detetive')
    expect(g.step.key).toBe('intro')
    // fora do roteiro: nada acontece
    g.act({ type: 'move', placeId: g.view.cast.places[0] as string })
    expect(g.warning).toBe(true)
    expect(g.view.actionsLeft).toBe(g.params.actionsTotal)
    g.next()
    g.next()
    g.next()
    expect(g.step.key).toBe('interrogateFirst')
    // segue o roteiro até o fim, riscando no caderno o que cada pista descarta
    for (let i = 0; i < 60 && !g.isOver; i++) {
      if (g.step.kind === 'info') g.next()
      else if (g.step.kind === 'ok') g.dismiss()
      else if (g.step.kind === 'cross') for (const id of g.step.marks ?? []) g.toggleMark(id)
      else if (g.step.kind === 'tab') g.openCase()
      else if (g.step.action) g.act(g.step.action)
    }
    // o caderno da equipe terminou só com a dupla certa de fora
    const crossedAll = [...g.view.cast.suspects, ...g.view.cast.places].filter(
      (id) => !g.marks.includes(id),
    )
    expect(crossedAll.sort()).toEqual(
      [g.view.reveal?.solution.culpritId, g.view.reveal?.solution.hideoutId].sort(),
    )
    expect(g.view.phase).toBe('won')
    expect(g.step.key).toBe('done')
    expect(g.warning).toBe(false)
    expect(g.canEnd).toBe(false)
    g.destroy()
  })

  it('no bilhete, a ordem errada vira aviso e não conta como erro', () => {
    const g = new TutorialGame('Detetive')
    for (let i = 0; i < 60 && g.step.key !== 'enigma'; i++) {
      if (g.step.kind === 'info') g.next()
      else if (g.step.kind === 'ok') g.dismiss()
      else if (g.step.kind === 'cross') for (const id of g.step.marks ?? []) g.toggleMark(id)
      else if (g.step.kind === 'tab') g.openCase()
      else if (g.step.action) g.act(g.step.action)
    }
    expect(g.view.enigma?.puzzle.kind).toBe('note')
    g.act({ type: 'solve', answer: [0, 1, 2] })
    expect(g.warning).toBe(true)
    expect(g.view.enigma?.wrongTries).toBe(0)
    if (g.step.action) g.act(g.step.action)
    expect(g.view.enigma).toBeUndefined()
    expect(g.step.key).toBe('readClue')
    expect(g.overlay?.kind === 'clue' && g.overlay.card.enigma?.result).toBe('solved')
    g.destroy()
  })
})
