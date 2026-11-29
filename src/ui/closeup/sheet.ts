// Contrato da ilustração da visão de perto (docs/arte/specs.md §3): PNG com os frames lado a lado
// + JSON Hash do Aseprite com `meta.frameTags` e `meta.quartoPixel` (contentRect, crops, 9-slice).
// `parseCloseupSheet` normaliza o JSON; o que faltar cai nos valores da spec.
import { isObj, num, obj, rawFrames, resolveSibling, sheetImage, toRect, toSides, toSize, ZERO_RECT } from './json'
import type { CloseupGeometry } from './layout'

export interface SheetFrame {
  /** Posição do frame no PNG (px a 1×). */
  x: number
  y: number
  duration: number
}

export interface NineSlice {
  image: string
  size: { w: number; h: number }
  /** Larguras das fatias em px a 1×. */
  slice: { top: number; right: number; bottom: number; left: number }
  /** Escala inteira das bordas (spec: 2×). */
  scale: number
}

/** Animação pequena por cima da ilustração (vapor da caneca): frames lado a lado. */
export interface Overlay {
  image: string
  /** Posição na ilustração (px a 1×). */
  at: { x: number; y: number }
  frame: { w: number; h: number }
  count: number
  duration: number
}

export interface CloseupSheet extends CloseupGeometry {
  image: string
  /** Tamanho do PNG inteiro (px a 1×). */
  sheet: { w: number; h: number }
  /** Frames por tag (`off`, `boot`, `on`, `off-night`...). */
  tags: Record<string, SheetFrame[]>
  frame9: NineSlice
  steam?: Overlay
}

// Valores da spec, usados quando o JSON não traz o campo.
export const SPEC = {
  size: { w: 320, h: 180 },
  minContent: { w: 640, h: 360 },
  minScale: 3,
  contentRect: { x: 58, y: 13, w: 204, h: 92 },
  crops: { full: { x: 0, y: 0, w: 320, h: 180 }, monitor: { x: 44, y: 0, w: 232, h: 180 } },
  frame9: { size: { w: 48, h: 48 }, slice: { top: 9, right: 8, bottom: 15, left: 8 }, scale: 2 },
} as const

function toSlice(v: unknown, d: NineSlice['slice']): NineSlice['slice'] {
  // Ordem CSS: topo, direita, base, esquerda.
  if (Array.isArray(v) && v.length === 4) {
    const [top, right, bottom, left] = v.map((n, i) => num(n, [d.top, d.right, d.bottom, d.left][i]))
    return { top, right, bottom, left }
  }
  if (isObj(v)) return { top: num(v.top, d.top), right: num(v.right, d.right), bottom: num(v.bottom, d.bottom), left: num(v.left, d.left) }
  return { ...d }
}

/**
 * Normaliza o JSON da ilustração.
 * @param json conteúdo do `.json` (Aseprite Hash ou Array)
 * @param jsonUrl caminho do `.json`, para resolver `meta.image`
 * @param frameUrl caminho padrão do PNG da moldura 9-slice
 */
export function parseCloseupSheet(json: unknown, jsonUrl: string, frameUrl: string): CloseupSheet {
  const root = obj(json)
  const meta = obj(root.meta)
  const qp = obj(meta.quartoPixel)

  // Frames na ordem do arquivo (Hash preserva a ordem de inserção).
  const raw = rawFrames(root)
  const frames: SheetFrame[] = raw.filter(isObj).map((f) => {
    const r = toRect(f.frame, ZERO_RECT)
    return { x: r.x, y: r.y, duration: num(f.duration, 100) }
  })

  const tags: Record<string, SheetFrame[]> = {}
  for (const tag of Array.isArray(meta.frameTags) ? meta.frameTags : []) {
    if (!isObj(tag) || typeof tag.name !== 'string') continue
    const from = num(tag.from, 0), to = num(tag.to, from)
    tags[tag.name] = frames.slice(from, to + 1)
  }
  if (Object.keys(tags).length === 0 && frames.length > 0) tags.on = [frames[0]]

  const size = toSize(qp.size, toSize(obj(raw.find(isObj)?.sourceSize), SPEC.size))
  const metaSize = obj(meta.size)
  const sheet = { w: num(metaSize.w, size.w * Math.max(frames.length, 1)), h: num(metaSize.h, size.h) }

  const crops = obj(qp.crops)
  const n9 = isObj(qp.nineSlice) ? qp.nineSlice : isObj(qp.frame9) ? qp.frame9 : obj(qp.frame)

  return {
    image: sheetImage(meta, jsonUrl),
    sheet,
    size,
    contentRect: toRect(qp.contentRect, SPEC.contentRect),
    minContent: toSize(qp.minContentCss, SPEC.minContent),
    minScale: num(qp.minScale, SPEC.minScale),
    crops: {
      full: toRect(crops.full ?? crops.A ?? crops.scene, { x: 0, y: 0, w: size.w, h: size.h }),
      monitor: toRect(crops.monitor ?? crops.B, SPEC.crops.monitor),
    },
    tags,
    frame9: {
      image: typeof n9.image === 'string' ? resolveSibling(jsonUrl, n9.image) : frameUrl,
      size: toSize(n9.size, SPEC.frame9.size),
      slice: toSlice(n9.slice ?? n9.slices, SPEC.frame9.slice),
      scale: num(n9.scale, SPEC.frame9.scale),
    },
    ...(isObj(qp.bleed) ? { bleed: toSides(qp.bleed) } : {}),
  }
}

/**
 * Normaliza a sobreposição animada: `ref` vem de `meta.quartoPixel.steam` (`image`, `at`) e
 * `json` é o JSON do Aseprite dela (frames lado a lado).
 */
export function parseOverlay(ref: unknown, json: unknown, jsonUrl: string): Overlay | undefined {
  if (!isObj(ref) || typeof ref.image !== 'string') return undefined
  const raw = rawFrames(obj(json))
  const first = raw.find(isObj)
  const r = toRect(first?.frame, { x: 0, y: 0, w: 12, h: 12 })
  const at = Array.isArray(ref.at) ? { x: num(ref.at[0], 0), y: num(ref.at[1], 0) } : toRect(ref.at, ZERO_RECT)
  return {
    image: resolveSibling(jsonUrl, ref.image),
    at: { x: at.x, y: at.y },
    frame: { w: r.w, h: r.h },
    count: Math.max(raw.length, 1),
    duration: num(first?.duration, 200),
  }
}

/**
 * Sequência de frames ao abrir: `boot` (ou `boot-night` / `boot-dusk`) e depois `on`. `period`: `true` =
 * noite, `false` = dia, ou o período; tag do período ausente = a de dia. Durações somadas ficam
 * em no máximo `maxMs` (encurtadas na proporção). Com `reducedMotion`, vai direto para `on`.
 */
export function bootSequence(
  tags: CloseupSheet['tags'],
  period: boolean | 'day' | 'dusk' | 'night',
  reducedMotion: boolean,
  maxMs = 300,
): { boot: SheetFrame[]; on: SheetFrame | undefined } {
  const p = period === true ? 'night' : period === false ? 'day' : period
  const pick = (name: string) => (p === 'day' ? tags[name] : (tags[`${name}-${p}`] ?? tags[name])) ?? []
  const on = pick('on')[0] ?? pick('off')[0]
  if (reducedMotion) return { boot: [], on }
  const boot = pick('boot')
  const total = boot.reduce((s, f) => s + f.duration, 0)
  const k = total > maxMs ? maxMs / total : 1
  return { boot: boot.map((f) => ({ ...f, duration: Math.floor(f.duration * k) })), on }
}
