import type { CSSProperties } from 'react'
import { sceneFontSize, type CloseupLayout, type Rect } from './layout'
import type { AtlasFrame, SpriteAtlas } from './atlas'

/** Estilo inline com variáveis CSS (`--px`, `--ink-*`...). */
export type CssVars = CSSProperties & Record<`--${string}`, string>

/** Estilo de fundo que mostra `frame` do atlas ampliado por `k` (inteiro). */
export function frameBackground(atlas: SpriteAtlas, f: AtlasFrame, k: number): CSSProperties {
  return {
    width: f.w * k,
    height: f.h * k,
    backgroundImage: `url("${atlas.image}")`,
    backgroundPosition: `${-f.sx * k}px ${-f.sy * k}px`,
    backgroundSize: `${atlas.sheet.w * k}px ${atlas.sheet.h * k}px`,
  }
}

/** Retângulo da ilustração → posição em px CSS dentro de um contêiner com origem em `origin`. */
export function place(r: Rect, s: number, origin: { x: number; y: number } = { x: 0, y: 0 }): CSSProperties {
  return { left: (r.x - origin.x) * s, top: (r.y - origin.y) * s, width: r.w * s, height: r.h * s }
}

/**
 * Contêiner da ilustração de um painel-cena (`*__view`): a arte recortada (`layout.crop`) onde o
 * layout cover a pôs na tela, a fonte na escala e `--px` (1 px da arte), mais as variáveis `vars`.
 * Os filhos se posicionam com `place(rect, s, layout.crop)`.
 */
export function sceneViewStyle({ view, scale }: CloseupLayout, vars?: Record<`--${string}`, string>): CssVars {
  return { left: view.x, top: view.y, width: view.w, height: view.h, fontSize: sceneFontSize(scale), '--px': `${scale}px`, ...vars }
}
