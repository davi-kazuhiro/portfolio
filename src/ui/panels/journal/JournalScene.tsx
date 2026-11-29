import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CuedSprite } from '@/ui/closeup/CueRing'
import { onArrowKeys, useHot, useRovingTabs, useSwipe } from '@/ui/closeup/interaction'
import { composeJournal, tabArt, tabLabelRect, type JournalAtlas } from '@/ui/closeup/journalAtlas'
import type { CloseupLayout, Rect } from '@/ui/closeup/layout'
import { canStep, DIRS, dirStep, type Dir } from '@/ui/closeup/nav'
import { place, sceneViewStyle } from '@/ui/closeup/spriteStyle'
import { SceneHeader } from '../chrome'
import { isCurrent } from './experience'
import { pageTitle, tabAriaLabel } from './labels'
import type { JournalModel } from './model'
import { Checklist, EducationSide, ExperienceHead } from './pages'

/** Alvo mínimo dos cantos (px de arte): a 3× dá 45 px CSS, acima dos 44 px de toque. */
const CORNER_HIT = 15

/** Rect do canto aumentado para dentro da página (para cima e para o lado da dobra). */
function cornerHit(r: Rect, dir: Dir): Rect {
  const grow = Math.max(0, CORNER_HIT - r.w)
  const growY = Math.max(0, CORNER_HIT - r.h)
  return { x: dir === 'prev' ? r.x : r.x - grow, y: r.y - growY, w: r.w + grow, h: r.h + growY }
}

/** Marca o elemento como focável (tabIndex 0) só quando ele tem rolagem. */
function useScrollable<T extends HTMLElement>(deps: unknown) {
  const ref = useRef<T>(null)
  const [scrolls, setScrolls] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const check = () => setScrolls(el.scrollHeight > el.clientHeight + 1)
    check()
    el.scrollTop = 0
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [deps])
  return [ref, scrolls] as const
}

// Ilustração do caderno em escala inteira cobrindo a janela (regra cover): camadas do atlas na
// ordem da spec (§5), abas como tablist, a página dupla como tabpanel com o texto no DOM
// alinhado à pauta, cantos que viram a página.
export function JournalScene({ model, atlas, layout }: { model: JournalModel; atlas: JournalAtlas; layout: CloseupLayout }) {
  const { t } = useTranslation()
  const tabsHot = useHot<number>()
  const cornersHot = useHot<Dir>()
  const spreadRef = useRef<HTMLDivElement>(null)

  const { pages, page } = model
  const total = pages.length
  const cur = pages[page]
  const s = layout.scale
  const origin = layout.crop
  const nTabs = Math.min(total, atlas.tabs.slots)
  const tabs = useRovingTabs(nTabs, model.goTo)
  const canTurn = (dir: Dir) => total > 1 && canStep(page, dir, total)

  const layers = composeJournal(atlas, {
    types: pages.map((p) => p.type),
    open: page,
    night: model.night,
    dusk: model.dusk,
    hotTab: tabsHot.hot,
    hotCorner: cornersHot.hot,
    turnable: { prev: canTurn('prev'), next: canTurn('next') },
  })

  // Foco inicial na página dupla (o Tab volta para Fechar e as abas).
  useEffect(() => {
    spreadRef.current?.focus()
  }, [])

  const swipe = useSwipe(model.turn)
  const [rightRef, rightScrolls] = useScrollable<HTMLDivElement>(`${page}:${s}:${cur?.id}`)

  const pitch = atlas.ruling.pitch
  const book = atlas.book.rect
  const viewStyle = sceneViewStyle(layout, {
    '--line': `${pitch * s}px`,
    '--text-x': `${atlas.checklist.textX * s}px`,
    '--check-top': `${atlas.checklist.at.y * s}px`,
    '--ink-title': atlas.textInk.title,
    '--ink-body': atlas.textInk.body,
    '--ink-type': (cur && atlas.types[cur.type]?.ink) || atlas.textInk.body,
    '--ink-tab': atlas.tabs.labelInk,
  })
  // Primeira linha no topo do conteúdo (= caixa da linha 0 da pauta). Na esquerda, o texto para
  // nas linhas acima do carimbo.
  const { left, right } = atlas.content
  const freeLines = Math.max(1, Math.floor((atlas.stamp.rect.y - left.y) / pitch))
  const pageLabel = t('journal.pageOf', { current: page + 1, total: Math.max(total, 1) })

  return (
    <div className="journal">
      <SceneHeader model={model} title={t('titles.journal')} />
      <div className="journal__view" style={viewStyle}>
        {layers.map((l) => (
          <CuedSprite
            key={l.key}
            atlas={atlas}
            frame={l.frame}
            s={s}
            crop={layout.crop}
            dy={l.dy}
            bleed={layout.bleed}
            cue={l.cue}
            hot={l.hot}
            ringOnly={l.ringOnly}
          />
        ))}

        {nTabs > 0 && (
          <div role="tablist" aria-label={t('journal.tabsLabel')} aria-orientation="vertical" className="journal__tabs">
            {pages.slice(0, nTabs).map((p, j) => {
              const art = tabArt(atlas, j, page, p.type)
              if (!art) return null
              return (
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
                  className="journal__tab"
                  style={place(art.rect, s, origin)}
                  onClick={() => model.goTo(j)}
                  onKeyDown={(ev) => tabs.onTabKey(ev, j)}
                  {...tabsHot.bind(j)}
                >
                  <span className="journal__tab-label" aria-hidden="true" style={place(tabLabelRect(atlas, j, page), s, art.rect)}>
                    {t(`journal.type.${p.type}`)}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <div
          ref={spreadRef}
          id="journal-spread"
          role={nTabs > 0 ? 'tabpanel' : 'group'}
          aria-label={cur ? `${pageTitle(t, cur)}. ${pageLabel}` : t('journal.title')}
          tabIndex={0}
          className="journal__spread"
          style={place(book, s, origin)}
          onKeyDown={onArrowKeys(model.turn, true)}
          {...swipe}
        >
          {cur ? (
            <>
              <div className="journal__page" style={place({ ...left, h: freeLines * pitch }, s, book)}>
                {cur.kind === 'experience' ? (
                  <ExperienceHead exp={cur.exp} current={isCurrent(cur.exp, model.now)} atlas={atlas} k={s} />
                ) : (
                  cur.items[0] && <EducationSide ed={cur.items[0]} atlas={atlas} k={s} />
                )}
              </div>
              <span
                role="img"
                className="journal__stamp"
                aria-label={t('journal.stampAria', { type: t(`journal.type.${cur.type}`) })}
                style={place(atlas.stamp.rect, s, book)}
              />
              <div
                ref={rightRef}
                className="journal__page journal__page--right"
                style={place(right, s, book)}
                tabIndex={rightScrolls ? 0 : undefined}
                role={rightScrolls ? 'region' : undefined}
                aria-label={rightScrolls ? (cur.kind === 'experience' ? t('journal.checklistLabel') : cur.items[1]?.level) : undefined}
              >
                {cur.kind === 'experience' ? (
                  <Checklist exp={cur.exp} atlas={atlas} k={s} labelId="journal-checklist" />
                ) : (
                  cur.items.slice(1).map((ed) => <EducationSide key={ed.id} ed={ed} atlas={atlas} k={s} />)
                )}
              </div>
            </>
          ) : (
            <div className="journal__page" style={place(left, s, book)}>
              <p className="journal-head__empty">{t('journal.empty')}</p>
            </div>
          )}

          {total > 1 &&
            DIRS.map((dir) => (
              <button
                key={dir}
                type="button"
                className="journal__corner"
                style={place(cornerHit(atlas.pageTurn[dir].rect, dir), s, book)}
                aria-label={dir === 'prev' ? t('journal.prevPage') : t('journal.nextPage')}
                aria-disabled={!canTurn(dir)}
                onClick={() => model.turn(dirStep(dir))}
                {...cornersHot.bind(dir)}
              />
            ))}
        </div>
      </div>
    </div>
  )
}
