import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getContent } from '@/content'
import { ATLASES } from '@/ui/closeup/atlases'
import { useListNav } from '@/ui/closeup/interaction'
import { journalGeometry } from '@/ui/closeup/journalAtlas'
import { useCloseupScene } from '@/ui/closeup/useCloseupScene'
import { LiveMessage, PanelLoading } from './chrome'
import { buildPages } from './journal/experience'
import { JournalScene } from './journal/JournalScene'
import { JournalText } from './journal/JournalText'
import type { JournalModel } from './journal/model'
import { toLocale } from './locale'
import type { PanelProps } from './types'

// Caderno → Experiência e formação (specs.md §5). Visão de perto em tela cheia: caderno aberto na mesa,
// uma experiência por página dupla e a Formação por último, abas com o nome do tipo. A ilustração cobre a janela (regra
// cover); sem escala ≥ 3 possível (celular, tablet em retrato), modo texto em tela cheia.
export function JournalPanel({ titleId, onClose }: PanelProps) {
  const { t, i18n } = useTranslation()
  const content = getContent(toLocale(i18n.language))
  const pages = useMemo(() => buildPages(content.experiences, content.education), [content])
  const { loading, atlas, night, dusk, layout } = useCloseupScene(ATLASES.journal, journalGeometry)
  // "Atual" é calculado com a data da abertura.
  const [now] = useState(() => new Date())

  const total = pages.length
  const announce = useCallback((i: number) => t('journal.pageOf', { current: i + 1, total }), [t, total])
  const { index: page, goTo, step: turn, message } = useListNav(total, announce)

  if (loading) return <PanelLoading titleId={titleId} title={t('journal.title')} />

  const model: JournalModel = { atlas, night, dusk, pages, page, goTo, turn, now, titleId, onClose }

  return (
    <>
      {layout && atlas ? <JournalScene model={model} atlas={atlas} layout={layout} /> : <JournalText model={model} />}
      <LiveMessage message={message} />
    </>
  )
}
