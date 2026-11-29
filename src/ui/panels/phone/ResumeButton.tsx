import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { HotHandlers } from '@/ui/closeup/interaction'
import type { ResumeLink } from './contact'
import { RESUME_NOTE_ID } from './model'

/**
 * Botão de currículo: com PDF, `<a download>`; sem PDF, `<button aria-disabled>` que não faz nada,
 * descrito pelo aviso "Currículo indisponível por enquanto". Fica na ordem de Tab nos dois casos.
 */
export function ResumeButton({
  resume,
  className,
  style,
  children,
  hot,
}: {
  resume: ResumeLink
  className: string
  style?: CSSProperties
  children: ReactNode
  /** Hover/foco que a cena usa para acender o anel; o modo texto não passa. */
  hot?: HotHandlers
}) {
  const { t } = useTranslation()
  const label = t(resume.lang === 'pt' ? 'phone.aria.resumePt' : 'phone.aria.resumeEn')
  if (resume.href) {
    return (
      <a href={resume.href} download className={className} style={style} aria-label={label} {...hot}>
        {children}
      </a>
    )
  }
  return (
    <button
      type="button"
      className={className}
      style={style}
      aria-label={label}
      aria-disabled="true"
      aria-describedby={RESUME_NOTE_ID}
      onClick={(e) => e.preventDefault()}
      onFocus={hot?.onFocus}
      onBlur={hot?.onBlur}
    >
      {children}
    </button>
  )
}
