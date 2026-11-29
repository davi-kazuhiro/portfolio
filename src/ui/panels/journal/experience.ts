// Lógica pura do caderno (experiences.json, docs/conteudo/guia-de-conteudo.md).
import type { Education, Experience } from '@/content'

/** "AAAA-MM" → meses desde o ano 0 (NaN se inválido). */
export function monthIndex(ym: string): number {
  const m = /^(\d{4})-(\d{2})$/.exec(ym.trim())
  if (!m) return Number.NaN
  return Number(m[1]) * 12 + (Number(m[2]) - 1)
}

/**
 * "Atual": o mês de `now` está entre `start` e `end` (inclusive). `end` null = sem término.
 * Datas inválidas → false.
 */
export function isCurrent(exp: Pick<Experience, 'start' | 'end'>, now: Date): boolean {
  const today = now.getFullYear() * 12 + now.getMonth()
  const start = monthIndex(exp.start)
  if (Number.isNaN(start) || today < start) return false
  if (exp.end === null) return true
  const end = monthIndex(exp.end)
  return !Number.isNaN(end) && today <= end
}

/** Linha de local: "Organização · Programa, Cidade" (programa só se houver). */
export function locationLine(exp: Pick<Experience, 'organization' | 'program' | 'city'>): string {
  const org = exp.program ? `${exp.organization} · ${exp.program}` : exp.organization
  return exp.city ? `${org}, ${exp.city}` : org
}

// ---------- Páginas do caderno ----------

/** Uma página dupla: uma experiência, ou a "Formação" (bacharelado à esquerda, técnico à direita). */
export type JournalPage =
  | { kind: 'experience'; id: string; type: Experience['type']; exp: Experience }
  | { kind: 'education'; id: 'education'; type: 'education'; items: Education[] }

/** Experiências na ordem do JSON e, por último, a Formação (se houver alguma). */
export function buildPages(experiences: readonly Experience[], education: readonly Education[]): JournalPage[] {
  const pages: JournalPage[] = experiences.map((exp) => ({ kind: 'experience', id: exp.id, type: exp.type, exp }))
  if (education.length > 0) pages.push({ kind: 'education', id: 'education', type: 'education', items: [...education] })
  return pages
}

/** Linha de local da formação: "Instituição, Cidade" (o que existir); null se nada. */
export function educationPlace(ed: Pick<Education, 'institution' | 'city'>): string | null {
  const parts = [ed.institution, ed.city].filter((p): p is string => !!p)
  return parts.length ? parts.join(', ') : null
}
