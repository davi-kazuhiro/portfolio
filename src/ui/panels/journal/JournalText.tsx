import { useTranslation } from 'react-i18next'
import { onArrowKeys, useRovingTabs, useSwipe } from '@/ui/closeup/interaction'
import type { CssVars } from '@/ui/closeup/spriteStyle'
import { Pager, TextHeader } from '../chrome'
import { isCurrent } from './experience'
import { tabAriaLabel } from './labels'
import type { JournalModel } from './model'
import { Checklist, EducationSide, ExperienceHead } from './pages'

/** Escala dos ícones e das caixinhas no modo texto (7×7 → 14 px). */
const ICON_K = 2

// Modo texto (sem ilustração): telas onde a escala 3 não cabe. Papel em tela cheia com as
// mesmas informações; ordem de Tab = Fechar → abas → experiência → anterior/próxima.
export function JournalText({ model }: { model: JournalModel }) {
  const { t } = useTranslation()
  const { pages, page, atlas } = model
  const total = pages.length
  const cur = pages[page]
  const swipe = useSwipe(model.turn)
  const tabs = useRovingTabs(total, model.goTo)
  const ink = (cur && atlas?.types[cur.type]?.ink) || undefined
  const style: CssVars = {
    ...(atlas ? { background: atlas.panelBackground, '--ink-title': atlas.textInk.title, '--ink-body': atlas.textInk.body } : {}),
    ...(ink ? { '--ink-type': ink } : {}),
  }

  return (
    <div className="shelf-text journal-text" style={style}>
      <TextHeader model={model} title={t('journal.title')} />
      {total > 0 && (
        <div role="tablist" aria-label={t('journal.tabsLabel')} className="shelf-text__nav journal-text__tabs">
          {pages.map((p, j) => (
            <button
              key={p.id}
              ref={tabs.tabRef(j)}
              type="button"
              role="tab"
              id={`journal-tab-${j}`}
              aria-selected={j === page}
              aria-controls="journal-spread"
              aria-label={tabAriaLabel(t, p)}
              tabIndex={j === page ? 0 : -1}
              className={`shelf-text__tab journal-text__tab journal-text__tab--${p.type}`}
              style={atlas?.types[p.type] ? ({ '--tab': atlas.types[p.type].tab } as CssVars) : undefined}
              onClick={() => model.goTo(j)}
              onKeyDown={(ev) => tabs.onTabKey(ev, j)}
            >
              <span className="journal-text__swatch" aria-hidden="true" />
              {t(`journal.type.${p.type}`)}
            </button>
          ))}
        </div>
      )}
      <div className="shelf-text__body">
        {cur ? (
          <section
            id="journal-spread"
            role="tabpanel"
            aria-labelledby={`journal-tab-${page}`}
            tabIndex={0}
            className="shelf-text__section journal-text__panel"
            onKeyDown={onArrowKeys(model.turn, true)}
            {...swipe}
          >
            {cur.kind === 'experience' ? (
              <>
                <ExperienceHead exp={cur.exp} current={isCurrent(cur.exp, model.now)} atlas={atlas} k={ICON_K} />
                <Checklist exp={cur.exp} atlas={atlas} k={ICON_K} labelId="journal-checklist" />
              </>
            ) : (
              cur.items.map((ed) => <EducationSide key={ed.id} ed={ed} atlas={atlas} k={ICON_K} />)
            )}
            {total > 1 && (
              <Pager
                prevLabel={t('journal.prevPage')}
                nextLabel={t('journal.nextPage')}
                status={t('journal.pageOf', { current: page + 1, total })}
                onStep={model.turn}
                atStart={page === 0}
                atEnd={page === total - 1}
              />
            )}
          </section>
        ) : (
          <p className="journal-head__empty">{t('journal.empty')}</p>
        )}
      </div>
    </div>
  )
}
