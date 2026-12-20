// O caso (tema) da partida para as telas (v1.4). O App diz qual é o caso (pela visão da partida)
// uma vez só, pelo contexto do Svelte; cada tela pede as funções de texto com `useTheme()` e usa
// os nomes de sempre: `const { formatItem } = useTheme()`. Cada chamada lê o caso de novo, então
// as telas se atualizam sozinhas quando o caso muda. Sem caso (visão antiga), vale o original.
import { themeKit, type ThemeKit } from '@magnifier-cases/content'
import { getContext, setContext } from 'svelte'

const KEY = Symbol('magnifier-cases/theme')

type ThemeSource = () => string | undefined

/** Liga as telas abaixo do componente ao caso devolvido por `source` (chame na inicialização). */
export function provideTheme(source: ThemeSource): void {
  setContext(KEY, source)
}

/** Funções de texto do caso, lidas a cada chamada (chame na inicialização do componente). */
export function useTheme(): ThemeKit {
  return themeFrom(getContext<ThemeSource | undefined>(KEY) ?? (() => undefined))
}

/** O kit que segue `source`: as telas chamam `useTheme`; os testes podem usar direto. */
export function themeFrom(source: ThemeSource): ThemeKit {
  const kit = () => themeKit(source())
  return {
    get id() {
      return kit().id
    },
    get content() {
      return kit().content
    },
    nameOf: (...args) => kit().nameOf(...args),
    titleOf: (...args) => kit().titleOf(...args),
    formatItem: (...args) => kit().formatItem(...args),
    formatList: (...args) => kit().formatList(...args),
    renderText: (...args) => kit().renderText(...args),
    renderClue: (...args) => kit().renderClue(...args),
    themeText: (...args) => kit().themeText(...args),
    storyLines: (...args) => kit().storyLines(...args),
    symbolName: (...args) => kit().symbolName(...args),
  }
}
