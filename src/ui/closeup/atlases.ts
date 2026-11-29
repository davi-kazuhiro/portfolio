import { createAtlasLoader } from './atlasLoader'
import { parseDeskItemAtlas, type DeskItemAtlas } from './deskItemAtlas'
import { parseFramesAtlas } from './framesAtlas'
import { parseJournalAtlas } from './journalAtlas'
import { parsePhoneAtlas } from './phoneAtlas'
import { parseShelfAtlas } from './shelfAtlas'

// Atlas dos painéis que são a própria visão de perto, por id do objeto (specs.md §4 e §5,
// specs/6 a 9). Caminhos relativos ao index.html (build com `base: './'`). Sem o JSON, o PNG ou o
// frame principal, `missing`: o painel usa o modo texto. Headset e controle usam o mesmo palco.
const hasBackground = (a: DeskItemAtlas) => Boolean(a.frames[a.background.day])

export const ATLASES = {
  bookshelf: createAtlasLoader('assets/ui/closeup-bookshelf.json', parseShelfAtlas, (a) => a.shelf.length > 0),
  journal: createAtlasLoader('assets/ui/closeup-journal.json', parseJournalAtlas, (a) => Boolean(a.frames[a.book.frame])),
  phone: createAtlasLoader('assets/ui/closeup-phone.json', parsePhoneAtlas, (a) => Boolean(a.frames[a.phone.frame])),
  frames: createAtlasLoader('assets/ui/closeup-frames.json', parseFramesAtlas, (a) => Boolean(a.frames[a.background.day])),
  headset: createAtlasLoader('assets/ui/closeup-headset.json', parseDeskItemAtlas, hasBackground),
  controller: createAtlasLoader('assets/ui/closeup-controller.json', parseDeskItemAtlas, hasBackground),
}

/** Itens da mesa com o palco compartilhado; também o namespace do i18n. */
export type DeskItemKind = 'headset' | 'controller'
