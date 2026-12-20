// O último caso escolhido neste aparelho (v1.4, docs/v1.4-proposal.md, seção 3): só uma
// preferência, sem nome nem dado pessoal. Na primeira vez (ou se não der para ler), o original.
import { defaultThemeId, themeIdOr, type ThemeId } from '@magnifier-cases/content'

const STORAGE_KEY = 'magnifier-cases:case'

const defaultStorage = (): Storage | undefined => {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

/** O caso que o aparelho lembra; desconhecido ou ausente vira o original. */
export function savedCase(storage: Storage | undefined = defaultStorage()): ThemeId {
  try {
    return themeIdOr(storage?.getItem(STORAGE_KEY) ?? defaultThemeId)
  } catch {
    return defaultThemeId
  }
}

/** Lembra o caso escolhido (se não der para gravar, só não lembra). */
export function rememberCase(id: ThemeId, storage: Storage | undefined = defaultStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, id)
  } catch {
    // sem espaço ou bloqueado
  }
}
