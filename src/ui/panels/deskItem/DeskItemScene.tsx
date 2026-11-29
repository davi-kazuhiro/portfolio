import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { CuedSprite } from '@/ui/closeup/CueRing'
import { composeDeskItem, type DeskItemAtlas, type FloatSpec } from '@/ui/closeup/deskItemAtlas'
import { onArrowKeys, useHot, useSwipe } from '@/ui/closeup/interaction'
import { unionRect, type CloseupLayout } from '@/ui/closeup/layout'
import { DIRS, dirStep, type Dir } from '@/ui/closeup/nav'
import { place, sceneViewStyle, type CssVars } from '@/ui/closeup/spriteStyle'
import { SceneHeader } from '../chrome'
import { captionLines, type DeskItemModel } from './model'

/** Variáveis do wrapper que flutua; fase vira `animation-delay` negativo. */
const floatStyle = (f: FloatSpec): CssVars => ({
  '--float-amp': `${f.amplitude}`,
  '--float-ms': `${f.periodMs}ms`,
  '--float-delay': `${-f.phaseMs}ms`,
})

// Ilustração em escala inteira cobrindo a janela (regra cover): fundo → objeto 3D flutuando → setas →
// item aberto flutuando (como o hobby da prateleira) → DOM (palco focável, legenda, setas).
// Ordem de Tab: Fechar → palco → seta anterior → seta próxima.
export function DeskItemScene({ model, atlas, layout }: { model: DeskItemModel; atlas: DeskItemAtlas; layout: CloseupLayout }) {
  const { t } = useTranslation()
  const arrowsHot = useHot<Dir>()
  const stageRef = useRef<HTMLDivElement>(null)

  const { entries, open, ns } = model
  const total = entries.length
  const cur = entries[open] ?? null
  const s = layout.scale
  const origin = layout.crop

  const layers = composeDeskItem(atlas, { open: cur?.id ?? null, night: model.night, dusk: model.dusk, count: total, hotArrow: arrowsHot.hot })

  // Foco inicial no palco (←/→ já trocam o item).
  useEffect(() => {
    stageRef.current?.focus()
  }, [])

  const swipe = useSwipe(model.step)
  const lines = cur ? captionLines(cur, model.lines) : []
  const itemRect = cur ? atlas.items.rects[cur.id] : undefined
  const stageRect = itemRect ? unionRect(atlas.stage.front, itemRect) : atlas.stage.front
  const position = t(`${ns}.itemOf`, { current: open + 1, total })
  const detailsId = `${ns}-details`

  return (
    <div className="desk-item">
      <SceneHeader model={model} title={t(`titles.${ns}`)} />
      <div className="desk-item__view" style={sceneViewStyle(layout)} {...swipe}>
        {layers.map((l) => {
          const sprite = (
            <CuedSprite
              key={l.key}
              atlas={atlas}
              frame={l.frame}
              s={s}
              crop={layout.crop}
              bleed={l.role === 'background' ? layout.bleed : undefined}
              cue={l.cue}
              hot={l.hot}
            />
          )
          // Objeto 3D e item aberto flutuando: o wrapper cobre a cena e só ele se move (sombras
          // paradas no fundo). Amplitude, período e fase vêm do atlas; parado com reduced motion.
          return l.float ? (
            <div key={l.key} className="shelf__float desk-item__float" aria-hidden="true" style={floatStyle(l.float)}>
              {sprite}
            </div>
          ) : (
            sprite
          )
        })}

        <div
          ref={stageRef}
          className="shelf__group desk-item__stage"
          role="img"
          aria-label={cur ? `${lines.join(', ')}. ${position}` : t(`${ns}.empty`)}
          aria-describedby={cur && cur.details.length > 0 ? detailsId : undefined}
          tabIndex={0}
          style={place(stageRect, s, origin)}
          onKeyDown={onArrowKeys(model.step)}
        />
        {cur && cur.details.length > 0 && (
          <p id={detailsId} className="visually-hidden">
            {cur.details.join('. ')}
          </p>
        )}

        <div className="shelf__caption desk-item__caption" aria-hidden="true" style={place(atlas.stage.caption, s, origin)}>
          {cur ? (
            lines.map((line, i) => (
              <span key={i} className={i === 0 ? 'desk-item__line' : 'desk-item__line desk-item__line--sub'}>
                {line}
              </span>
            ))
          ) : (
            <span className="desk-item__line desk-item__line--sub">{t(`${ns}.empty`)}</span>
          )}
        </div>

        {total > 1 &&
          DIRS.map((dir) => (
            <button
              key={dir}
              type="button"
              className="shelf__arrow"
              style={place(atlas.arrows[dir].hit, s, origin)}
              aria-label={t(`${ns}.${dir}`)}
              onClick={() => model.step(dirStep(dir))}
              {...arrowsHot.bind(dir)}
            />
          ))}
      </div>
    </div>
  )
}
