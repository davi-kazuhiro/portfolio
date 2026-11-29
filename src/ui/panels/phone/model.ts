import type { PhoneAtlas } from '@/ui/closeup/phoneAtlas'
import type { CloseupModel } from '../types'
import type { ContactLink, ContactProfile, ResumeLink } from './contact'

// Estado compartilhado entre a ilustração (PhoneScene) e o modo texto (PhoneText).
export interface PhoneModel extends CloseupModel<PhoneAtlas> {
  profile: ContactProfile
  links: ContactLink[]
  resumes: ResumeLink[]
}

/** id do texto que descreve o currículo indisponível (aria-describedby dos botões desativados). */
export const RESUME_NOTE_ID = 'phone-resume-note'
