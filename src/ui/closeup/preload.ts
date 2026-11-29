import type { InteractableId } from '@/game/objects/registry'
import { ATLASES } from './atlases'
import { CLOSEUPS } from './closeups'
import { loadCloseup } from './useCloseupSheet'

// Pré-carrega as ilustrações das visões de perto (são pequenas) para o boot entrar na abertura.
// Fica num chunk próprio (import dinâmico no PanelHost), fora do JS inicial.
export function preloadCloseups() {
  for (const id of Object.keys(CLOSEUPS) as InteractableId[]) void loadCloseup(id)
  for (const atlas of Object.values(ATLASES)) void atlas.load()
}
