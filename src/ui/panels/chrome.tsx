import { useTranslation } from 'react-i18next'
import { CloseButton } from '@/ui/hud/PixelIcon'
import type { Step } from '@/ui/closeup/nav'
import type { PanelProps } from './types'

// Peças repetidas dos painéis-cena: título + X da ilustração, cabeçalho do modo texto, paginação,
// "Carregando..." e o aviso para leitor de tela.

/** Ilustração: título visível da visão de perto (A2, sem fundo, no topo) e o X no canto. */
export function SceneHeader({ model, title }: { model: PanelProps; title: string }) {
  return (
    <>
      <h2 id={model.titleId} className="closeup-title">
        {title}
      </h2>
      <CloseButton className="shelf__close" onClick={model.onClose} />
    </>
  )
}

/** Modo texto: título à esquerda e o X à direita (primeiro na ordem de Tab depois do título). */
export function TextHeader({ model, title }: { model: PanelProps; title: string }) {
  return (
    <header className="shelf-text__header">
      <h2 id={model.titleId}>{title}</h2>
      <CloseButton tipAlign="right" onClick={model.onClose} />
    </header>
  )
}

/**
 * "‹ Anterior · n de total · Próximo ›" do modo texto. `atStart`/`atEnd` marcam o botão como
 * desativado (lista presa nas pontas); omitidos, a lista dá a volta.
 */
export function Pager({
  prevLabel,
  nextLabel,
  status,
  onStep,
  atStart,
  atEnd,
}: {
  prevLabel: string
  nextLabel: string
  status: string
  onStep: (dir: Step) => void
  atStart?: boolean
  atEnd?: boolean
}) {
  return (
    <div className="shelf-text__pager">
      <button type="button" className="pixel-btn" aria-disabled={atStart} onClick={() => onStep(-1)}>
        <span aria-hidden="true">‹ </span>
        {prevLabel}
      </button>
      <span>{status}</span>
      <button type="button" className="pixel-btn" aria-disabled={atEnd} onClick={() => onStep(1)}>
        {nextLabel}
        <span aria-hidden="true"> ›</span>
      </button>
    </div>
  )
}

/** Enquanto o painel ou o atlas carrega: o diálogo já tem título (aria-labelledby) e o aviso. */
export function PanelLoading({ titleId, title }: { titleId: string; title: string }) {
  const { t } = useTranslation()
  return (
    <div className="panel" role="status">
      <h2 id={titleId}>{title}</h2>
      <p>{t('panel.loading')}</p>
    </div>
  )
}

/** Anúncio educado para leitor de tela (troca de página, item, certificado). */
export function LiveMessage({ message }: { message: string }) {
  return (
    <div className="visually-hidden" aria-live="polite">
      {message}
    </div>
  )
}
