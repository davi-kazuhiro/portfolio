import { useTranslation } from 'react-i18next'
import { FRAMES_SPEC, paperTheme } from '@/ui/closeup/framesAtlas'
import { onArrowKeys, useRovingTabs, useSwipe } from '@/ui/closeup/interaction'
import type { CssVars } from '@/ui/closeup/spriteStyle'
import { Pager, TextHeader } from '../chrome'
import { AwardDetail, PdfLink } from './AwardDetail'
import type { FramesModel } from './model'

// Modo texto (sem ilustração): telas onde a escala 3 não cabe. Papel em tela cheia com abas dos
// certificados (emissor e ano), o detalhe, o PDF e a paginação. Ordem de Tab = Fechar → abas →
// certificado → Abrir PDF → anterior/próximo.
export function FramesText({ model }: { model: FramesModel }) {
  const { t } = useTranslation()
  const { awards, open, atlas } = model
  const total = awards.length
  const cur = awards[open]
  const swipe = useSwipe(model.step)
  const tabs = useRovingTabs(total, model.goTo)
  const style: CssVars | undefined = atlas
    ? { background: atlas.panelBackground, '--ink-title': atlas.textInk.title, '--ink-body': atlas.textInk.body }
    : undefined

  return (
    <div className="shelf-text frames-text" style={style}>
      <TextHeader model={model} title={t('frames.title')} />
      {total > 0 && (
        <div role="tablist" aria-label={t('frames.thumbsLabel')} className="shelf-text__nav">
          {awards.map((a, j) => {
            const year = a.date.slice(0, 4)
            return (
              <button
                key={a.id}
                ref={tabs.tabRef(j)}
                type="button"
                role="tab"
                id={`frames-tab-${j}`}
                aria-selected={j === open}
                aria-controls="frames-award"
                aria-label={t('frames.tabAria', { issuer: a.issuer, year, title: a.title })}
                tabIndex={j === open ? 0 : -1}
                className="shelf-text__tab frames-text__tab"
                onClick={() => model.goTo(j)}
                onKeyDown={(ev) => tabs.onTabKey(ev, j)}
              >
                {a.issuer} {year}
              </button>
            )
          })}
        </div>
      )}
      <div className="shelf-text__body">
        {cur ? (
          <section
            id="frames-award"
            role="tabpanel"
            aria-labelledby={`frames-tab-${open}`}
            tabIndex={0}
            className="shelf-text__section frames-text__panel"
            data-theme={atlas ? paperTheme(atlas, open) : FRAMES_SPEC.paper.themes[open % FRAMES_SPEC.paper.themes.length]}
            onKeyDown={onArrowKeys(model.step, true)}
            {...swipe}
          >
            <AwardDetail award={cur} headingId="frames-award-title" />
            <PdfLink award={cur} className="pixel-btn frames-text__pdf" />
            {total > 1 && (
              <Pager
                prevLabel={t('frames.prev')}
                nextLabel={t('frames.next')}
                status={t('frames.awardOf', { current: open + 1, total })}
                onStep={model.step}
                atStart={open === 0}
                atEnd={open === total - 1}
              />
            )}
          </section>
        ) : (
          <p className="award__empty">{t('frames.empty')}</p>
        )}
      </div>
    </div>
  )
}
