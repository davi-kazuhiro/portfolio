import { useTranslation } from 'react-i18next'
import { useGameStore } from '@/store/useGameStore'
import { CloseButton } from '@/ui/hud/PixelIcon'
import type { PanelProps } from './types'

// Painel provisório para objetos que ainda não têm painel temático (M3).
export function GenericPanel({ titleId, onClose }: PanelProps) {
  const { t } = useTranslation()
  const openId = useGameStore((s) => s.openId)

  return (
    <div className="panel generic-panel">
      <div className="generic-panel__head">
        <h2 id={titleId}>{openId ? t(`titles.${openId}`) : ''}</h2>
        <CloseButton autoFocus tipAlign="right" onClick={onClose} />
      </div>
      <p>{t('panel.placeholder')}</p>
    </div>
  )
}
