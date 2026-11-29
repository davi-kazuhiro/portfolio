import type { Award } from '@/content'
import type { FramesAtlas } from '@/ui/closeup/framesAtlas'
import type { Step } from '@/ui/closeup/nav'
import type { CloseupModel } from '../types'

// Estado compartilhado entre a ilustração (FramesScene) e o modo texto (FramesText).
export interface FramesModel extends CloseupModel<FramesAtlas> {
  /** Certificados na ordem de awards.json (mais recente primeiro; não reordenar). */
  awards: Award[]
  /** Certificado aberto. */
  open: number
  /** Pula para o certificado `i` e anuncia "Certificado n de total". */
  goTo: (i: number) => void
  /** Anterior/próximo (preso nas pontas). */
  step: (dir: Step) => void
}
