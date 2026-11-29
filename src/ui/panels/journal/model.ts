import type { JournalAtlas } from '@/ui/closeup/journalAtlas'
import type { Step } from '@/ui/closeup/nav'
import type { CloseupModel } from '../types'
import type { JournalPage } from './experience'

// Estado compartilhado entre a ilustração (JournalScene) e o modo texto (JournalText).
export interface JournalModel extends CloseupModel<JournalAtlas> {
  /** Experiências na ordem de experiences.json (não reordenar) e, por último, a Formação. */
  pages: JournalPage[]
  /** Página dupla aberta. */
  page: number
  /** Pula para a página `i` e anuncia "Página n de total". */
  goTo: (i: number) => void
  /** Vira uma página dupla (presa nas pontas). */
  turn: (dir: Step) => void
  /** Data da abertura, para o selo "Atual". */
  now: Date
}
