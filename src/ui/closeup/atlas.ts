// Base comum dos atlas das visões de perto (prateleira §4, caderno §5 de docs/arte/specs.md,
// celular, quadros, headset e controle em specs/6 a 9): PNG com frames recortados (trimmed) + JSON
// Hash do Aseprite. Cada frame traz a posição na ilustração 320×180 em `spriteSourceSize`
// (negativa na sangria). Tudo aqui é puro e testável.
import { isObj, num, obj, R, sheetImage, str, toRect, toSides, toSize, ZERO_RECT, type Json } from './json'
import type { CloseupGeometry, Rect, Sides } from './layout'

export interface AtlasFrame {
  /** Posição no PNG (px a 1×). */
  sx: number
  sy: number
  w: number
  h: number
  /** Posição na ilustração (px a 1×), de `spriteSourceSize`. */
  x: number
  y: number
}

/** O mínimo para desenhar frames: imagem, tamanho do PNG e frames por nome. */
export interface SpriteAtlas {
  image: string
  /** Tamanho do PNG (px a 1×). */
  sheet: { w: number; h: number }
  frames: Record<string, AtlasFrame>
}

/**
 * Marca de clicável numa camada de visão de perto (bíblia, regra 14): `cue` = desenhar o anel
 * branco piscando em volta do frame; `hot` = em hover/foco (anel aceso); `ringOnly` = só o anel
 * (o desenho normal já está no fundo, ex.: setas dos quadros, cantos do caderno).
 */
export interface CueFlags {
  cue?: boolean
  hot?: boolean
  ringOnly?: boolean
  /** Borda escura de 1 px por fora do anel, para fundos claros (tela do celular). */
  cueEdge?: boolean
}

/** Algo desenhado com variante de dia e de noite. */
export interface Drawable {
  rect: Rect
  day: string
  night: string
  /** Entardecer (dia × tint-dusk); ausente = `day`. */
  dusk?: string
}

/** Frame do período: noite → `night`; entardecer → `dusk` (ou `day`, se não houver); dia → `day`. */
export const pickPeriod = (d: { day: string; night: string; dusk?: string }, night: boolean, dusk = false) =>
  night ? d.night : dusk ? (d.dusk ?? d.day) : d.day

/** `{ rect, day, night, dusk }` (night e dusk ausentes = day). */
export function toDrawable(v: unknown): Drawable | null {
  if (!isObj(v) || typeof v.day !== 'string') return null
  return { rect: toRect(v.rect, ZERO_RECT), day: v.day, night: str(v.night, v.day), dusk: str(v.dusk, v.day) }
}

/** Frame posicionado na ilustração. */
export interface Placed {
  rect: Rect
  frame: string
}

/** Frame com a variante de hover (`/hover`) ao lado. */
export interface PlacedHover extends Placed {
  hover: Placed | null
}

/** `{ rect, frame }` do JSON; sem `frame`, o padrão `frame` (ou null, sem padrão). */
export function toPlaced(v: unknown, rect: Rect = ZERO_RECT, frame?: string): Placed | null {
  const f = isObj(v) && typeof v.frame === 'string' ? v.frame : frame
  if (!f) return null
  return { rect: isObj(v) ? toRect(v.rect, rect) : rect, frame: f }
}

/** `{ rect, frame, hover: { rect, frame } }` (o hover herda o rect do normal). */
export function toPlacedHover(v: unknown, rect?: Rect): PlacedHover | null {
  const p = toPlaced(v, rect)
  if (!p) return null
  return { ...p, hover: isObj(v) ? toPlaced(v.hover, p.rect) : null }
}

export interface AtlasBase extends SpriteAtlas {
  /** `meta.quartoPixel` (objeto vazio se ausente). */
  qp: Json
}

/**
 * Frames por nome (Hash: a chave; Array: `filename`), imagem resolvida ao lado do JSON e
 * `meta.quartoPixel`.
 * @param json conteúdo do `.json`
 * @param jsonUrl caminho do `.json`, para resolver `meta.image`
 */
export function parseAtlasBase(json: unknown, jsonUrl: string): AtlasBase {
  const root = obj(json)
  const meta = obj(root.meta)
  const entries: [string, unknown][] = Array.isArray(root.frames)
    ? root.frames.filter(isObj).map((f) => [str(f.filename), f])
    : Object.entries(obj(root.frames))
  const frames: Record<string, AtlasFrame> = {}
  for (const [name, f] of entries) {
    if (!name || !isObj(f)) continue
    const r = toRect(f.frame, ZERO_RECT)
    const src = obj(f.spriteSourceSize)
    frames[name] = { sx: r.x, sy: r.y, w: r.w, h: r.h, x: num(src.x, 0), y: num(src.y, 0) }
  }
  const metaSize = obj(meta.size)
  return {
    image: sheetImage(meta, jsonUrl),
    sheet: { w: num(metaSize.w, 0), h: num(metaSize.h, 0) },
    frames,
    qp: obj(meta.quartoPixel),
  }
}

// ---------- Ilustração em tela cheia (painéis-cena, regra "cover" de layout.ts) ----------

/** Campos comuns das ilustrações que cobrem a janela (prateleira, caderno, celular, quadros, mesa). */
export interface SceneAtlas extends SpriteAtlas {
  /** Tamanho da ilustração (320×180). */
  size: { w: number; h: number }
  /** Região desenhada (`crops.full`). */
  crop: Rect
  minScale: number
  /** Sangria real em volta da ilustração (`meta.quartoPixel.bleed`, px de arte). */
  bleed: Sides
  /** Fundo do modo texto (papel). */
  panelBackground: string
  background: Drawable
  /** Fundo com a sangria real em volta (`background.bleed`, ex.: `bleed/day` 480×308 em −80, −64). */
  backgroundBleed: Drawable | null
}

/** Papel creme dos modos texto quando o JSON não traz `panelBackground`. */
export const PAPER = '#f6f2ec'

/**
 * Atlas base + campos comuns da ilustração (`spec` = valores da spec quando o JSON não traz o
 * campo). Devolve também `qp` para o parser específico ler o resto.
 */
export function parseSceneAtlas(
  json: unknown,
  jsonUrl: string,
  spec: { size: { w: number; h: number }; minScale: number; panelBackground?: string },
): SceneAtlas & { qp: Json } {
  const base = parseAtlasBase(json, jsonUrl)
  const { qp } = base
  const size = toSize(qp.size, spec.size)
  return {
    ...base,
    size,
    crop: toRect(obj(qp.crops).full, R(0, 0, size.w, size.h)),
    minScale: num(qp.minScale, spec.minScale),
    bleed: toSides(qp.bleed),
    panelBackground: str(qp.panelBackground, spec.panelBackground ?? PAPER),
    background: toDrawable(qp.background) ?? { rect: R(0, 0, size.w, size.h), day: 'bg/day', night: 'bg/night' },
    backgroundBleed: isObj(qp.background) ? toDrawable(qp.background.bleed) : null,
  }
}

/** Frame do fundo no período: com a sangria real, se o atlas tem esse frame; senão, só a ilustração. */
export function backgroundFrame(atlas: SceneAtlas, night: boolean, dusk = false): string {
  const pick = (d: Drawable) => pickPeriod(d, night, dusk)
  const bleed = atlas.backgroundBleed
  return pick(bleed && atlas.frames[pick(bleed)] ? bleed : atlas.background)
}

/** Camadas de uma composição: `push` pula frames ausentes do atlas. */
export function layerList<L extends { frame: string }>(atlas: SpriteAtlas) {
  const layers: L[] = []
  const push = (l: L) => {
    if (atlas.frames[l.frame]) layers.push(l)
  }
  return { layers, push }
}

/**
 * Sangria sintética máxima por lado (px de arte) das ilustrações em tela cheia. Maior que a do
 * computador porque em volta delas só há parede, tampo e lençol, que esticados continuam iguais.
 */
export const SCENE_MAX_BLEED = 48

/** Geometria para `pickCloseupLayout`: a ilustração inteira, com `contentRect` sempre visível. */
export function sceneGeometry(atlas: SceneAtlas, contentRect: Rect): CloseupGeometry {
  return {
    size: atlas.size,
    contentRect,
    crops: { full: atlas.crop },
    minContent: { w: 0, h: 0 },
    minScale: atlas.minScale,
    bleed: atlas.bleed,
    maxBleed: SCENE_MAX_BLEED,
  }
}
