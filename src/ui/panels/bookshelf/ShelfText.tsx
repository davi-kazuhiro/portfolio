import { useTranslation } from 'react-i18next'
import { onArrowKeys, useSwipe } from '@/ui/closeup/interaction'
import { clampIndex, type Step } from '@/ui/closeup/nav'
import { Pager, TextHeader } from '../chrome'
import type { HighlightRef, ShelfModel } from './model'
import { LanguagePage, PlannedPage, SpokenPage, TocPage, ToolsList } from './pages'
import { groupTools, languagePageCount, whereUsed } from './skills'
import { FrameImage } from './Sprite'

type Section = 'languages' | 'spoken-languages' | 'tools' | 'hobbies'

const sectionOf = (open: string): Section =>
  open === 'languages' || open === 'spoken-languages' || open === 'tools' ? open : 'hobbies'

// Modo texto (sem ilustração em cena): telas onde a escala 3 não cabe. Papel em tela cheia com
// as mesmas seções da prateleira; Linguagens página a página, hobby com o objeto ampliado a 2×.
export function ShelfText({ model, focusTarget }: { model: ShelfModel; focusTarget: HighlightRef }) {
  const { t } = useTranslation()
  const section = sectionOf(model.open)
  const sections: { id: Section; label: string }[] = [
    { id: 'languages', label: t('bookshelf.languages') },
    { id: 'spoken-languages', label: t('bookshelf.spokenLanguages') },
    { id: 'tools', label: t('bookshelf.tools') },
    { id: 'hobbies', label: t('bookshelf.hobbies') },
  ]

  return (
    <div className="shelf-text" style={model.atlas ? { background: model.atlas.panelBackground } : undefined}>
      <TextHeader model={model} title={t('bookshelf.title')} />
      <nav className="shelf-text__nav" aria-label={t('bookshelf.sections')}>
        {sections.map((sec) => (
          <button
            key={sec.id}
            type="button"
            className="shelf-text__tab"
            aria-pressed={section === sec.id}
            onClick={() => model.select(sec.id === 'hobbies' ? (model.hobbyCycle[0] ?? 'hobbies') : sec.id)}
          >
            {sec.label}
          </button>
        ))}
      </nav>
      <div className="shelf-text__body">
        {section === 'languages' && <TextLanguages model={model} focusTarget={focusTarget} />}
        {section === 'spoken-languages' && (
          <section ref={focusTarget} tabIndex={-1} aria-label={t('bookshelf.spokenLanguages')} className="shelf-text__section">
            <SpokenPage langs={model.skills.spokenLanguages} atlas={model.atlas} iconK={3} />
            <PlannedPage langs={model.skills.plannedLanguages} atlas={model.atlas} iconK={3} />
          </section>
        )}
        {section === 'tools' && (
          <section ref={focusTarget} tabIndex={-1} aria-labelledby="shelf-tools-title" className="shelf-text__section">
            <h3 id="shelf-tools-title" className="book-page__title">
              {t('bookshelf.tools')}
            </h3>
            {groupTools(model.skills.toolGroups, model.skills.tools).map(({ group, tools }) => (
              <div key={group.id} className="shelf-text__subsection">
                <h4 className="book-page__kicker book-page__kicker--red">{group.name || t('bookshelf.otherTools')}</h4>
                <ToolsList tools={tools} atlas={model.atlas} iconK={3} />
              </div>
            ))}
          </section>
        )}
        {section === 'hobbies' && <TextHobby model={model} focusTarget={focusTarget} />}
      </div>
    </div>
  )
}

function TextLanguages({ model, focusTarget }: { model: ShelfModel; focusTarget: HighlightRef }) {
  const { t } = useTranslation()
  const { languages } = model.skills
  const total = languagePageCount(languages)
  const page = clampIndex(model.pages.languages ?? 0, total)
  const pageLabel = (p: number) => t('bookshelf.pageOf', { n: p + 1, total })
  const go = (p: number, refocus = false) => {
    const next = clampIndex(p, total)
    if (next !== page) model.setPage('languages', next, pageLabel(next), refocus)
  }
  const step = (dir: Step) => go(page + dir)
  const swipe = useSwipe(step)
  const lang = page > 0 ? languages[page - 1] : null
  return (
    <section
      ref={focusTarget}
      tabIndex={0}
      role="group"
      aria-label={`${t('bookshelf.languages')}. ${pageLabel(page)}`}
      className="shelf-text__section shelf-text__book"
      onKeyDown={onArrowKeys(step)}
      {...swipe}
    >
      {lang ? (
        <LanguagePage lang={lang} usedIn={whereUsed(lang, model.projects)} atlas={model.atlas} iconK={3} />
      ) : (
        <TocPage languages={languages} onJump={(p) => go(p, true)} />
      )}
      <Pager
        prevLabel={t('bookshelf.prevPage')}
        nextLabel={t('bookshelf.nextPage')}
        status={pageLabel(page)}
        onStep={step}
        atStart={page === 0}
        atEnd={page === total - 1}
      />
    </section>
  )
}

function TextHobby({ model, focusTarget }: { model: ShelfModel; focusTarget: HighlightRef }) {
  const { t } = useTranslation()
  const n = model.hobbyCycle.indexOf(model.open) + 1
  const name = model.hobbyName(model.open)
  const frame = model.atlas?.highlights[model.open]?.parts[0]?.frame
  const swipe = useSwipe(model.stepHobby)
  return (
    <section
      ref={focusTarget}
      tabIndex={0}
      role="group"
      aria-label={t('bookshelf.hobbyOf', { name, n, total: model.hobbyCycle.length })}
      className="shelf-text__section shelf-text__hobby"
      onKeyDown={onArrowKeys(model.stepHobby)}
      {...swipe}
    >
      <h3 className="book-page__title">{name}</h3>
      <div className="shelf-text__stage">{model.atlas && frame && <FrameImage atlas={model.atlas} frame={frame} k={2} />}</div>
      <Pager
        prevLabel={t('bookshelf.prevHobby')}
        nextLabel={t('bookshelf.nextHobby')}
        status={`${n} / ${model.hobbyCycle.length}`}
        onStep={model.stepHobby}
      />
    </section>
  )
}
