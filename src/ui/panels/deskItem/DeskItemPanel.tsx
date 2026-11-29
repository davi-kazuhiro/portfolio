import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { ATLASES, type DeskItemKind } from '@/ui/closeup/atlases'
import { deskItemGeometry } from '@/ui/closeup/deskItemAtlas'
import { useListNav } from '@/ui/closeup/interaction'
import { useCloseupScene } from '@/ui/closeup/useCloseupScene'
import { LiveMessage, PanelLoading } from '../chrome'
import type { PanelProps } from '../types'
import { DeskItemScene } from './DeskItemScene'
import { DeskItemText } from './DeskItemText'
import { captionLines, type DeskEntry, type DeskItemModel } from './model'

interface DeskItemPanelProps extends PanelProps {
  ns: DeskItemKind
  entries: DeskEntry[]
  /** Linhas da legenda quando o atlas não traz `stage.caption.lines`. */
  defaultLines: string[]
}

// Palco compartilhado do headset (álbuns) e do controle (jogos), specs/8-headset.md e
// 9-controle.md: o objeto 3D desenhado à esquerda e, à direita, o item aberto flutuando com a
// legenda embaixo e setas dos lados. A ilustração cobre a janela (regra cover); sem escala ≥ 3
// possível (telas estreitas) ou sem atlas, modo texto em tela cheia.
export function DeskItemPanel({ titleId, onClose, ns, entries, defaultLines }: DeskItemPanelProps) {
  const { t } = useTranslation()
  const { loading, atlas, night, dusk, layout } = useCloseupScene(ATLASES[ns], deskItemGeometry)
  const lines = atlas?.stage.lines ?? defaultLines

  const total = entries.length
  const announce = useCallback(
    (i: number) => t(`${ns}.announce`, { label: captionLines(entries[i], lines).join(', '), current: i + 1, total }),
    [ns, entries, lines, total, t],
  )
  const { index: open, step, message } = useListNav(total, announce, { wrap: true })

  if (loading) return <PanelLoading titleId={titleId} title={t(`${ns}.title`)} />

  const model: DeskItemModel = { ns, atlas, night, dusk, entries, lines, open, step, titleId, onClose }

  return (
    <>
      {layout && atlas ? <DeskItemScene model={model} atlas={atlas} layout={layout} /> : <DeskItemText model={model} />}
      <LiveMessage message={message} />
    </>
  )
}
