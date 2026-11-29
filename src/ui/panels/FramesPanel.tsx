import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { getContent } from '@/content'
import { ATLASES } from '@/ui/closeup/atlases'
import { framesGeometry } from '@/ui/closeup/framesAtlas'
import { useListNav } from '@/ui/closeup/interaction'
import { useCloseupScene } from '@/ui/closeup/useCloseupScene'
import { LiveMessage, PanelLoading } from './chrome'
import { FramesScene } from './frames/FramesScene'
import { FramesText } from './frames/FramesText'
import type { FramesModel } from './frames/model'
import { toLocale } from './locale'
import type { PanelProps } from './types'

// Quadros → Prêmios e certificados (specs/7-quadros.md, variação A "galeria de molduras").
// Visão de perto em tela cheia: o certificado aberto na moldura grande e as miniaturas na parede.
// A ilustração cobre a janela (regra cover); sem escala ≥ 3 (celular), modo texto em tela cheia.
export function FramesPanel({ titleId, onClose }: PanelProps) {
  const { t, i18n } = useTranslation()
  const awards = getContent(toLocale(i18n.language)).awards
  const { loading, atlas, night, dusk, layout } = useCloseupScene(ATLASES.frames, framesGeometry)

  const total = awards.length
  const announce = useCallback(
    (i: number) => (awards[i] ? t('frames.announce', { current: i + 1, total, title: awards[i].title }) : null),
    [t, total, awards],
  )
  const { index: open, goTo, step, message } = useListNav(total, announce)

  if (loading) return <PanelLoading titleId={titleId} title={t('frames.title')} />

  const model: FramesModel = { atlas, night, dusk, awards, open, goTo, step, titleId, onClose }

  return (
    <>
      {layout && atlas ? <FramesScene model={model} atlas={atlas} layout={layout} /> : <FramesText model={model} />}
      <LiveMessage message={message} />
    </>
  )
}
