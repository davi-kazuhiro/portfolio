// Leitura tolerante dos JSON das ilustrações (Aseprite + `meta.quartoPixel`): campo ausente ou com
// o tipo errado cai no valor padrão. Tudo aqui é puro e testável.
import type { Rect, Sides } from './layout'

export type Json = Record<string, unknown>
export const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
export const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
export const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d)
export const obj = (v: unknown): Json => (isObj(v) ? v : {})
/** Só as strings de uma lista (não lista → vazia). */
export const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : [])
/** Só os campos string de um objeto. */
export const strMap = (v: unknown): Record<string, string> =>
  Object.fromEntries(Object.entries(obj(v)).filter((e): e is [string, string] => typeof e[1] === 'string'))

export const R = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
export const ZERO_RECT = R(0, 0, 0, 0)

/** Aceita `[w, h]` ou `{ w, h }`. */
export function toSize(v: unknown, d: { w: number; h: number }) {
  if (Array.isArray(v) && v.length === 2) return { w: num(v[0], d.w), h: num(v[1], d.h) }
  if (isObj(v)) return { w: num(v.w, d.w), h: num(v.h, d.h) }
  return { ...d }
}

/** Aceita `[x, y, w, h]` ou `{ x, y, w, h }`. */
export function toRect(v: unknown, fallback: Rect): Rect {
  if (Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === 'number')) {
    const [x, y, w, h] = v as number[]
    return { x, y, w, h }
  }
  if (isObj(v)) return { x: num(v.x, fallback.x), y: num(v.y, fallback.y), w: num(v.w, fallback.w), h: num(v.h, fallback.h) }
  return { ...fallback }
}

/** Sangria real `{ left, top, right, bottom }` (px de arte, ≥ 0; campo ausente = 0). */
export function toSides(v: unknown): Sides {
  const o = obj(v)
  const n = (k: string) => Math.max(0, Math.floor(num(o[k], 0)))
  return { top: n('top'), right: n('right'), bottom: n('bottom'), left: n('left') }
}

/** Frames do Aseprite na ordem do arquivo, em Hash (valores) ou Array. */
export const rawFrames = (root: Json): unknown[] =>
  Array.isArray(root.frames) ? root.frames : isObj(root.frames) ? Object.values(root.frames) : []

/** Resolve `name` relativo ao diretório de `baseUrl` (o JSON). */
export function resolveSibling(baseUrl: string, name: string): string {
  if (/^(data:|blob:|https?:|\/)/.test(name)) return name
  const dir = baseUrl.includes('/') ? baseUrl.slice(0, baseUrl.lastIndexOf('/') + 1) : ''
  return dir + name
}

/** PNG do atlas: `meta.image` ao lado do JSON; sem ele, o JSON com extensão `.png`. */
export function sheetImage(meta: Json, jsonUrl: string): string {
  return resolveSibling(jsonUrl, str(meta.image, jsonUrl.slice(jsonUrl.lastIndexOf('/') + 1).replace(/\.json$/, '.png')))
}
