import { useMemo } from 'react'
import type { AtlasLoader } from './atlasLoader'
import { useViewportSize } from './hooks'
import { HUD_BAND, pickCloseupLayout, type CloseupGeometry } from './layout'
import { useNightAtOpen } from './useNightAtOpen'

/**
 * Estado comum dos painéis-cena: o atlas, o período fixado na abertura e o layout cover da
 * ilustração na janela atual (regra de layout.ts). `layout` null = modo texto em tela cheia (sem
 * atlas, ou nenhuma escala ≥ `minScale` cabe: celular, tablet em retrato).
 */
export function useCloseupScene<A>(loader: AtlasLoader<A>, geometryOf: (atlas: A) => CloseupGeometry) {
  const state = loader.useAtlas()
  const atlas = state.status === 'ready' ? state.atlas : null
  const vp = useViewportSize()
  const { night, dusk } = useNightAtOpen()
  const geometry = useMemo(() => (atlas ? geometryOf(atlas) : null), [atlas, geometryOf])
  const layout = geometry ? pickCloseupLayout(vp.w, vp.h, geometry, HUD_BAND) : null
  return { loading: state.status === 'loading', atlas, night, dusk, layout: layout?.mode === 'cover' ? layout : null }
}
