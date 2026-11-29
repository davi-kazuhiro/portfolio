import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { CuedSprite } from '@/ui/closeup/CueRing'
import { composeFrames, thumbCount, type FramesAtlas } from '@/ui/closeup/framesAtlas'
import { onArrowKeys, useHot, useSwipe } from '@/ui/closeup/interaction'
import type { CloseupLayout } from '@/ui/closeup/layout'
import { canStep, DIRS, dirStep, type Dir } from '@/ui/closeup/nav'
import { place, sceneViewStyle } from '@/ui/closeup/spriteStyle'
import { SceneHeader } from '../chrome'
import { CertificateText, PdfLink } from './AwardDetail'
import type { FramesModel } from './model'

const HEADING_ID = 'frames-award-title'

// Ilustração dos quadros em escala inteira cobrindo a janela (regra cover): camadas do atlas na
// ordem da spec, texto do certificado no DOM sobre o papel (cada parte no seu rect), setas e miniaturas como botões.
// Ordem de Tab: Fechar → certificado → Abrir PDF → setas → miniaturas.
export function FramesScene({ model, atlas, layout }: { model: FramesModel; atlas: FramesAtlas; layout: CloseupLayout }) {
  const { t } = useTranslation()
  const thumbsHot = useHot<number>()
  const arrowsHot = useHot<Dir>()
  const certRef = useRef<HTMLDivElement>(null)

  const { awards, open } = model
  const total = awards.length
  const cur = awards[open]
  const s = layout.scale
  const origin = layout.crop
  const nThumbs = thumbCount(atlas, total)

  const layers = composeFrames(atlas, {
    count: total,
    open,
    night: model.night,
    dusk: model.dusk,
    hotThumb: thumbsHot.hot,
    hotArrow: arrowsHot.hot,
  })

  // Foco inicial na área do certificado.
  useEffect(() => {
    certRef.current?.focus()
  }, [])

  const swipe = useSwipe(model.step)
  const viewStyle = sceneViewStyle(layout, {
    '--ink-title': atlas.textInk.title,
    '--ink-body': atlas.textInk.body,
    '--ink-counter': atlas.textInk.counter,
    '--ink-kicker': atlas.textInk.kicker,
  })
  const paper = atlas.paper.rect
  const position = t('frames.awardOf', { current: open + 1, total: Math.max(total, 1) })

  return (
    <div className="frames">
      <SceneHeader model={model} title={t('titles.frames')} />
      <div className="frames__view" style={viewStyle} {...swipe}>
        {layers.map((l) => (
          <CuedSprite
            key={l.key}
            atlas={atlas}
            frame={l.frame}
            s={s}
            crop={layout.crop}
            dx={l.dx}
            dy={l.dy}
            bleed={layout.bleed}
            cue={l.cue}
            hot={l.hot}
            ringOnly={l.ringOnly}
          />
        ))}

        <div
          ref={certRef}
          role="group"
          aria-label={cur ? `${cur.title}. ${position}` : t('frames.title')}
          tabIndex={0}
          className="frames__content"
          style={place(paper, s, origin)}
          onKeyDown={onArrowKeys(model.step, true)}
        >
          {cur ? (
            <CertificateText award={cur} headingId={HEADING_ID} atlas={atlas} s={s} origin={paper} />
          ) : (
            <p className="cert__desc award__empty" style={place(atlas.text.title, s, paper)}>
              {t('frames.empty')}
            </p>
          )}
        </div>

        {cur && <PdfLink award={cur} className="frames__pdf" style={place(atlas.pdf, s, origin)} />}

        {total > 0 && (
          <span className="frames__counter" aria-hidden="true" style={place(atlas.counter.text, s, origin)}>
            {open + 1} / {total}
          </span>
        )}

        {total > 1 &&
          DIRS.map((dir) => (
            <button
              key={dir}
              type="button"
              className="frames__hit frames__arrow"
              style={place(atlas.arrows[dir].rect, s, origin)}
              aria-label={dir === 'prev' ? t('frames.prev') : t('frames.next')}
              aria-disabled={!canStep(open, dir, total)}
              onClick={() => model.step(dirStep(dir))}
              {...arrowsHot.bind(dir)}
            />
          ))}

        {nThumbs > 0 && (
          <div role="group" aria-label={t('frames.thumbsLabel')} className="frames__thumbs">
            {awards.slice(0, nThumbs).map((a, j) => (
              <button
                key={a.id}
                type="button"
                className="frames__hit frames__thumb"
                style={place(atlas.thumbs.rects[j], s, origin)}
                aria-label={a.title}
                aria-current={j === open ? 'true' : undefined}
                onClick={() => model.goTo(j)}
                {...thumbsHot.bind(j)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
