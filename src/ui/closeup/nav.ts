// Navegação por índice das visões de perto (páginas do caderno e dos livros, certificados, itens
// do carrossel, abas). Tudo aqui é puro e testável.

/** Passo de anterior (−1) / próximo (+1). */
export type Step = 1 | -1

/** Setas e cantos de virar: anterior / próximo. */
export type Dir = 'prev' | 'next'
export const DIRS: readonly Dir[] = ['prev', 'next']
export const dirStep = (dir: Dir): Step => (dir === 'prev' ? -1 : 1)

/** Limita `n` a `[0, total − 1]` (0 com a lista vazia). */
export const clampIndex = (n: number, total: number) => Math.min(Math.max(n, 0), Math.max(total - 1, 0))

/** Anterior/próximo preso nas pontas, sem dar a volta (páginas do caderno, certificados). */
export const stepIndex = (current: number, dir: Step, total: number) => clampIndex(current + dir, total)

/** Anterior/próximo dando a volta nas pontas (carrossel do headset e do controle). */
export const cycleIndex = (current: number, dir: Step, total: number) => (total > 0 ? (current + dir + total) % total : 0)

/** Próximo item do ciclo (com volta). Item fora do ciclo começa do primeiro. */
export function cycleStep<T>(cycle: readonly T[], current: T, dir: Step): T {
  if (cycle.length === 0) return current
  const i = cycle.indexOf(current)
  return i < 0 ? cycle[0] : cycle[cycleIndex(i, dir, cycle.length)]
}

/** Se a seta `dir` leva a outro índice numa lista sem volta. */
export const canStep = (current: number, dir: Dir, total: number) => (dir === 'prev' ? current > 0 : current < total - 1)

/** ← / → viram −1 / +1; outra tecla, null. */
export const arrowStep = (key: string): Step | null => (key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : null)

/**
 * Destino do teclado numa lista de abas (padrão tablist da APG): ←/↑ anterior, →/↓ próxima (com
 * volta), Home/End nas pontas. Outra tecla → null.
 */
export function tabKeyTarget(key: string, current: number, total: number): number | null {
  if (total <= 0) return null
  switch (key) {
    case 'ArrowLeft':
    case 'ArrowUp':
      return cycleIndex(current, -1, total)
    case 'ArrowRight':
    case 'ArrowDown':
      return cycleIndex(current, 1, total)
    case 'Home':
      return 0
    case 'End':
      return total - 1
    default:
      return null
  }
}
