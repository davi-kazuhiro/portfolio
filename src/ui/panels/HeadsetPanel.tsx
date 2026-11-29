import type { TFunction } from 'i18next'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { getContent, type Album } from '@/content'
import { DeskItemPanel } from './deskItem/DeskItemPanel'
import type { DeskEntry } from './deskItem/model'
import { toLocale } from './locale'
import type { PanelProps } from './types'

/** Linhas da legenda quando o atlas não traz `stage.caption.lines`. */
const LINES = ['title', 'artist']

/** Álbum → item do carrossel; campos null ficam de fora. */
function toEntry(a: Album, t: TFunction): DeskEntry {
  const details: string[] = []
  if (a.year !== null) details.push(t('headset.year', { year: a.year }))
  if (a.note) details.push(a.note)
  return { id: a.id, fields: { title: a.title, artist: a.artist }, details }
}

// Headset → Álbuns que o Davi escuta (specs/8-headset.md). Palco compartilhado com o controle.
export function HeadsetPanel(props: PanelProps) {
  const { t, i18n } = useTranslation()
  const albums = getContent(toLocale(i18n.language)).albums
  const entries = useMemo(() => albums.map((a) => toEntry(a, t)), [albums, t])
  return <DeskItemPanel ns="headset" entries={entries} defaultLines={LINES} {...props} />
}
