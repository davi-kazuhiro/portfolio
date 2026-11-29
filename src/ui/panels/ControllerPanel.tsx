import type { TFunction } from 'i18next'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { getContent, type Game } from '@/content'
import { DeskItemPanel } from './deskItem/DeskItemPanel'
import type { DeskEntry } from './deskItem/model'
import { toLocale } from './locale'
import type { PanelProps } from './types'

/** Linhas da legenda quando o atlas não traz `stage.caption.lines`. */
const LINES = ['title', 'genre']

/** Jogo → item do carrossel; campos null ficam de fora. */
function toEntry(g: Game, t: TFunction): DeskEntry {
  const details: string[] = []
  if (g.platform) details.push(t('controller.platform', { platform: g.platform }))
  if (g.hours !== null) details.push(t('controller.hours', { count: g.hours }))
  if (g.note) details.push(g.note)
  return { id: g.id, fields: { title: g.title, genre: g.genre }, details }
}

// Controle → Jogos que o Davi joga (specs/9-controle.md). Palco compartilhado com o headset.
export function ControllerPanel(props: PanelProps) {
  const { t, i18n } = useTranslation()
  const games = getContent(toLocale(i18n.language)).games
  const entries = useMemo(() => games.map((g) => toEntry(g, t)), [games, t])
  return <DeskItemPanel ns="controller" entries={entries} defaultLines={LINES} {...props} />
}
