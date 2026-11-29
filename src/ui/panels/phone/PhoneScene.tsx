import { useEffect, useRef, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { CuedSprite } from '@/ui/closeup/CueRing'
import { useHot } from '@/ui/closeup/interaction'
import type { CloseupLayout, Rect } from '@/ui/closeup/layout'
import { composePhone, PHONE_SPEC, type PhoneAppId, type PhoneAtlas, type ResumeLang } from '@/ui/closeup/phoneAtlas'
import { frameBackground, place, sceneViewStyle } from '@/ui/closeup/spriteStyle'
import { SceneHeader } from '../chrome'
import { externalProps, resumeNote } from './contact'
import { RESUME_NOTE_ID, type PhoneModel } from './model'
import { ResumeButton } from './ResumeButton'

type Hot = PhoneAppId | `cv:${ResumeLang}`

// Ilustração do celular em escala inteira cobrindo a janela (regra cover): camadas do atlas na
// ordem da spec, e o DOM (nome, cargos, cidade, rótulos, botões) nos slots da tela.
export function PhoneScene({ model, atlas, layout }: { model: PhoneModel; atlas: PhoneAtlas; layout: CloseupLayout }) {
  const { t } = useTranslation()
  // Foco vindo do teclado (não de clique): só ele acende o anel, como o hover.
  const { hot, bind } = useHot<Hot>({ keyboardOnly: true })
  const firstRef = useRef<HTMLAnchorElement>(null)

  const s = layout.scale
  const origin = layout.crop
  const { profile, links, resumes } = model
  const available = { pt: false, en: false }
  for (const r of resumes) available[r.lang] = r.href !== null
  const note = resumeNote(resumes)

  const layers = composePhone(atlas, { night: model.night, dusk: model.dusk, hot, resume: available })

  // Foco inicial no primeiro botão (e-mail): Tab segue LinkedIn, GitHub, PT, EN, Fechar.
  useEffect(() => {
    firstRef.current?.focus()
  }, [])

  const { slots, textInk } = atlas
  const viewStyle = sceneViewStyle(layout, {
    '--ink-name': textInk.name,
    '--ink-body': textInk.body,
    '--ink-label': textInk.label,
    '--ink-cv-label': textInk.cvLabel,
    '--ink-cv': textInk.cv,
    '--ink-cv-disabled': textInk.cvDisabled,
  })
  /** Texto de uma linha no slot `r` (line-height = altura do slot), relativo a `o`. */
  const slot = (r: Rect, o: { x: number; y: number } = origin): CSSProperties => ({ ...place(r, s, o), lineHeight: `${r.h * s}px` })
  const pin = atlas.frames[atlas.icons.pin.frame]

  return (
    <div className="phone">
      <SceneHeader model={model} title={t('titles.phone')} />
      <div className="phone__view" style={viewStyle}>
        {layers.map((l) => (
          <CuedSprite key={l.key} atlas={atlas} frame={l.frame} dx={l.dx} s={s} crop={layout.crop} bleed={layout.bleed} cue={l.cue} hot={l.hot} cueEdge={l.cueEdge} />
        ))}

        <span role="img" className="phone__avatar" aria-label={t('phone.avatarAlt')} style={place(atlas.avatar.rect, s, origin)} />
        <p className="phone__name" style={slot(slots.name)}>
          {profile.name}
        </p>
        <ul className="phone__roles" style={{ ...place(slots.roles, s, origin), lineHeight: `${slots.roleLineHeight * s}px` }}>
          {profile.roles.slice(0, slots.roleLines).map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="phone__city" style={slot(slots.city)}>
          {pin && <span className="phone__pin" aria-hidden="true" style={frameBackground(atlas, pin, s)} />}
          <span>{profile.city}</span>
        </p>

        <ul className="phone__apps" aria-label={t('phone.title')}>
          {links.map((link, i) => {
            const art = atlas.apps.items[link.app]
            if (!art) return null
            const label = slots.labels[atlas.apps.ids.indexOf(link.app)]
            return (
              <li key={link.app}>
                <a
                  ref={i === 0 ? firstRef : undefined}
                  href={link.href}
                  className="phone__hit"
                  style={place(art.rect, s, origin)}
                  aria-label={t(`phone.aria.${link.service}`)}
                  {...(link.external ? externalProps : {})}
                  {...bind(link.app)}
                />
                {label && (
                  <span className="phone__label" aria-hidden="true" style={slot(label)}>
                    {t(`phone.${link.service}`)}
                  </span>
                )}
              </li>
            )
          })}
        </ul>

        <p id="phone-cv-label" className="phone__cv-label" style={slot(slots.cvLabel)}>
          {t('phone.resume')}
        </p>
        <ul className="phone__cvs" aria-labelledby="phone-cv-label">
          {resumes.map((r) => {
            const disabled = r.href === null
            return (
              <li key={r.lang}>
                <ResumeButton
                  resume={r}
                  className={`phone__hit phone__cv${disabled ? ' phone__cv--disabled' : ''}`}
                  style={place(atlas.cv.items[r.lang].rect, s, origin)}
                  hot={bind(`cv:${r.lang}`, !disabled || atlas.cv.disabledHasHover)}
                >
                  <span className="phone__cv-text" aria-hidden="true" style={slot(atlas.cv.textRect, { x: 0, y: 0 })}>
                    {t(r.lang === 'pt' ? 'phone.resumePt' : 'phone.resumeEn')}
                  </span>
                </ResumeButton>
              </li>
            )
          })}
        </ul>
        {note && (
          <p className="phone__note" aria-hidden="true" style={slot(PHONE_SPEC.note)}>
            {t(note.key, { langs: note.langs })}
          </p>
        )}
        <span id={RESUME_NOTE_ID} className="visually-hidden">
          {t('phone.aria.resumeUnavailable')}
        </span>
      </div>
    </div>
  )
}
