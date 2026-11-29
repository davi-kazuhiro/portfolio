import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CuedSprite } from '@/ui/closeup/CueRing'
import { onArrowKeys, useHot, useRovingTabs, useSwipe, type HotHandlers } from '@/ui/closeup/interaction'
import { unionRect, type CloseupLayout } from '@/ui/closeup/layout'
import { clampIndex, DIRS, dirStep, type Step } from '@/ui/closeup/nav'
import { composeShelf, shelfButtons, type ShelfAtlas, type ShelfItem } from '@/ui/closeup/shelfAtlas'
import { place, sceneViewStyle, type CssVars } from '@/ui/closeup/spriteStyle'
import { SceneHeader } from '../chrome'
import type { HighlightRef, ShelfModel } from './model'
import { LanguagePage, PlannedPage, SpokenPage, TocPage, ToolsList } from './pages'
import { groupTools, languagePageCount, spreadCount, spreadOf, whereUsed } from './skills'

function useItemLabel(model: ShelfModel) {
  const { t } = useTranslation()
  return (item: ShelfItem) => {
    if (item.id === 'languages') return t('bookshelf.openLanguages')
    if (item.id === 'spoken-languages') return t('bookshelf.openSpokenLanguages')
    if (item.id === 'tools') return t('bookshelf.openTools')
    return t('bookshelf.openHobby', { name: model.hobbyName(item.id) })
  }
}

// Ilustração da prateleira em escala inteira cobrindo a janela (regra cover): camadas do atlas na
// ordem da spec, sangria nas bordas, botões sobre o `hit` de cada item e o destaque aberto com o
// texto no DOM.
export function ShelfScene({
  model,
  atlas,
  layout,
  focusTarget,
}: {
  model: ShelfModel
  atlas: ShelfAtlas
  layout: CloseupLayout
  focusTarget: HighlightRef
}) {
  const { t } = useTranslation()
  // Itens e setas acesos: o do mouse e o do foco podem estar acesos ao mesmo tempo.
  const { hover, focus, bind } = useHot<string>()
  const itemLabel = useItemLabel(model)
  const s = layout.scale
  const origin = layout.crop
  const hot = [hover, focus].filter((h): h is string => h !== null)
  const layers = composeShelf(atlas, { open: model.open, night: model.night, dusk: model.dusk, hot })
  const highlight = atlas.highlights[model.open]
  const part: PartProps = { model, atlas, s, origin, focusTarget }

  return (
    <div
      className="shelf"
      onClick={(e) => {
        if (e.target === e.currentTarget) model.onClose()
      }}
    >
      <SceneHeader model={model} title={t('titles.bookshelf')} />
      <div className="shelf__view" style={sceneViewStyle(layout, { '--paper': atlas.panelBackground })}>
        {layers.map((l) => {
          const sprite = (
            <CuedSprite
              key={l.key}
              atlas={atlas}
              frame={l.frame}
              s={s}
              crop={layout.crop}
              lifted={l.lifted}
              bleed={layout.bleed}
              cue={l.cue}
              hot={l.hot}
            />
          )
          // Objeto selecionado flutuando: o wrapper cobre a cena e só ele se move.
          return l.float ? (
            <div key={l.key} className="shelf__float">
              {sprite}
            </div>
          ) : (
            sprite
          )
        })}

        <ul className="shelf__items" aria-label={t('bookshelf.shelfLabel')}>
          {shelfButtons(atlas, model.open).map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={`shelf__hit${focus === item.id ? ' shelf__hit--lifted' : ''}`}
                style={place(item.hit!, s, origin)}
                aria-label={itemLabel(item)}
                onClick={() => model.select(item.id)}
                {...bind(item.id)}
              />
            </li>
          ))}
        </ul>

        {highlight?.layout === 'book' && <SceneBook {...part} />}
        {highlight?.layout === 'tools' && <SceneTools {...part} />}
        {highlight?.layout === 'hobby' && <SceneHobby {...part} bind={bind} />}
      </div>
    </div>
  )
}

interface PartProps {
  model: ShelfModel
  atlas: ShelfAtlas
  s: number
  origin: { x: number; y: number }
  focusTarget: HighlightRef
}

function SceneBook({ model, atlas, s, origin, focusTarget }: PartProps) {
  const { t } = useTranslation()
  const L = atlas.layouts.book
  const isLanguages = model.open === 'languages'
  const { languages, spokenLanguages, plannedLanguages } = model.skills
  // Idiomas: esquerda = os que falo, direita = os que pretendo estudar (um único par de páginas).
  const total = isLanguages ? languagePageCount(languages) : 2
  const spreads = spreadCount(total)
  const page = clampIndex(model.pages[model.open] ?? 0, total)
  const spread = spreadOf(page)
  const title = isLanguages ? t('bookshelf.languages') : t('bookshelf.spokenLanguages')
  const spreadLabel = (n: number) => t('bookshelf.pageOf', { n: n + 1, total: spreads })

  const turn = (dir: Step) => {
    const next = clampIndex(spread + dir, spreads)
    if (next !== spread) model.setPage(model.open, next * 2, spreadLabel(next))
  }
  const jump = (p: number) => model.setPage(model.open, p, spreadLabel(spreadOf(p)), true)
  const swipe = useSwipe(turn)

  const renderPage = (p: number) => {
    if (p >= total) return null
    if (!isLanguages) return p === 0 ? <SpokenPage langs={spokenLanguages} atlas={atlas} iconK={s} /> : <PlannedPage langs={plannedLanguages} atlas={atlas} iconK={s} />
    if (p === 0) return <TocPage languages={languages} onJump={jump} />
    const lang = languages[p - 1]
    return <LanguagePage lang={lang} usedIn={whereUsed(lang, model.projects)} atlas={atlas} iconK={s} />
  }

  const box = L.cover
  return (
    <div
      ref={focusTarget}
      className={`shelf__group shelf-book shelf-book--${isLanguages ? 'red' : 'blue'}`}
      role="group"
      aria-label={`${title}. ${spreadLabel(spread)}`}
      tabIndex={0}
      style={place(box, s, origin)}
      onKeyDown={onArrowKeys(turn)}
      {...swipe}
    >
      {(['left', 'right'] as const).map((side, i) => {
        const p = spread * 2 + i
        return (
          <div key={side} className="shelf-book__page" style={place(L.content[side], s, box)}>
            {renderPage(p)}
            {p < total && (
              <span className="shelf-book__num" aria-hidden="true">
                {p + 1}
              </span>
            )}
          </div>
        )
      })}
      {spreads > 1 &&
        DIRS.map((dir) => (
          <button
            key={dir}
            type="button"
            className="shelf__corner"
            style={place(L.pageTurn[dir], s, box)}
            aria-label={dir === 'prev' ? t('bookshelf.prevPage') : t('bookshelf.nextPage')}
            aria-disabled={dir === 'prev' ? spread === 0 : spread === spreads - 1}
            onClick={() => turn(dirStep(dir))}
          />
        ))}
    </div>
  )
}

function SceneTools({ model, atlas, s, origin, focusTarget }: PartProps) {
  const { t } = useTranslation()
  const L = atlas.layouts.tools
  const sections = groupTools(model.skills.toolGroups, model.skills.tools)
  const [tab, setTab] = useState(0)
  const current = clampIndex(tab, sections.length)
  const tabs = useRovingTabs(sections.length, setTab)
  const section = sections[current]
  return (
    <section
      ref={focusTarget}
      className="shelf__group shelf-tools"
      aria-labelledby="shelf-tools-title"
      tabIndex={-1}
      style={place(L.content, s, origin)}
    >
      <div className="shelf-tools__head" style={{ height: L.titleH * s }}>
        <h3 id="shelf-tools-title" className="shelf-tools__title">
          {t('bookshelf.tools')}
        </h3>
        {sections.length > 1 && (
          <div className="shelf-tools__tabs" role="tablist" aria-label={t('bookshelf.toolSections')} onKeyDown={(e) => tabs.onTabKey(e, current)}>
            {sections.map(({ group }, i) => (
              <button
                key={group.id}
                ref={tabs.tabRef(i)}
                type="button"
                role="tab"
                id={`shelf-tools-tab-${group.id}`}
                aria-selected={i === current}
                aria-controls="shelf-tools-panel"
                tabIndex={i === current ? 0 : -1}
                className="shelf-tools__tab"
                onClick={() => setTab(i)}
              >
                {group.name || t('bookshelf.otherTools')}
              </button>
            ))}
          </div>
        )}
      </div>
      <span className="shelf-tools__rule" aria-hidden="true" style={{ top: L.ruleY * s }} />
      <div
        id="shelf-tools-panel"
        role={sections.length > 1 ? 'tabpanel' : undefined}
        aria-labelledby={sections.length > 1 && section ? `shelf-tools-tab-${section.group.id}` : undefined}
        className="shelf-tools__rows"
        style={
          {
            top: L.firstRowY * s,
            '--row': `${L.rowPitch * s}px`,
            '--row-text-x': `${L.rowTextX * s}px`,
          } as CssVars
        }
      >
        <ToolsList tools={section?.tools ?? []} atlas={atlas} iconK={s} />
      </div>
    </section>
  )
}

/** Distância (px de arte) da base do palco do hobby até o meio da legenda do objeto selecionado. */
const CAPTION_GAP = 13

function SceneHobby({ model, focusTarget, atlas, s, origin, bind }: PartProps & { bind: (id: string) => HotHandlers }) {
  const { t } = useTranslation()
  const L = atlas.layouts.hobby
  const box = unionRect(L.stage, L.arrows.prev.rect, L.arrows.next.rect)
  const n = model.hobbyCycle.indexOf(model.open) + 1
  const label = t('bookshelf.hobbyOf', { name: model.hobbyName(model.open), n, total: model.hobbyCycle.length })
  const swipe = useSwipe(model.stepHobby)
  return (
    <div
      className="shelf-hobby"
      role="group"
      aria-label={t('bookshelf.hobbies')}
      style={place(box, s, origin)}
      onKeyDown={onArrowKeys(model.stepHobby)}
    >
      <div
        ref={focusTarget}
        className="shelf__group shelf-hobby__stage"
        role="img"
        aria-label={label}
        tabIndex={0}
        style={place(L.stage, s, box)}
        {...swipe}
      />
      <span
        className="shelf__caption"
        aria-hidden="true"
        style={{ left: (L.stage.x + L.stage.w / 2 - box.x) * s, top: (L.stage.y + L.stage.h + CAPTION_GAP - box.y) * s }}
      >
        {model.hobbyName(model.open)}
      </span>
      {DIRS.map((dir) => (
        <button
          key={dir}
          type="button"
          className="shelf__arrow"
          style={place(L.arrows[dir].rect, s, box)}
          aria-label={dir === 'prev' ? t('bookshelf.prevHobby') : t('bookshelf.nextHobby')}
          onClick={() => model.stepHobby(dirStep(dir))}
          {...bind(`arrow:${dir}`)}
        />
      ))}
    </div>
  )
}
