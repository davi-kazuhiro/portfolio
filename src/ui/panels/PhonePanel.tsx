import { useTranslation } from 'react-i18next'
import { getContent } from '@/content'
import { ATLASES } from '@/ui/closeup/atlases'
import { phoneGeometry } from '@/ui/closeup/phoneAtlas'
import { useCloseupScene } from '@/ui/closeup/useCloseupScene'
import { PanelLoading } from './chrome'
import { toLocale } from './locale'
import { contactLinks, resumeLinks, type ContactProfile } from './phone/contact'
import type { PhoneModel } from './phone/model'
import { PhoneScene } from './phone/PhoneScene'
import { PhoneText } from './phone/PhoneText'
import type { PanelProps } from './types'

// Celular → Contato + currículo (specs/6-cama-celular.md). Visão de perto em tela cheia: o celular
// apoiado no travesseiro, com o perfil e os botões na tela. A ilustração cobre a janela (regra
// cover); sem escala ≥ 3 possível (telas estreitas), modo texto em tela cheia.
export function PhonePanel({ titleId, onClose }: PanelProps) {
  const { t, i18n } = useTranslation()
  const profile = getContent(toLocale(i18n.language)).profile as ContactProfile
  const { loading, atlas, night, dusk, layout } = useCloseupScene(ATLASES.phone, phoneGeometry)

  if (loading) return <PanelLoading titleId={titleId} title={t('phone.title')} />

  const model: PhoneModel = {
    atlas,
    night,
    dusk,
    profile,
    links: contactLinks(profile, atlas?.apps.ids),
    resumes: resumeLinks(profile),
    titleId,
    onClose,
  }
  return layout && atlas ? <PhoneScene model={model} atlas={atlas} layout={layout} /> : <PhoneText model={model} />
}
