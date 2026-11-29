import { useCallback, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { isKeyboardFocus } from '@/ui/a11y/focusReturn'
import { arrowStep, clampIndex, cycleIndex, stepIndex, tabKeyTarget, type Step } from './nav'

// Interação compartilhada pelas visões de perto: item aberto de uma lista, teclado (←/→, abas),
// swipe e o "aceso" (hover ou foco) que troca o anel de clicável da arte.

/**
 * Item aberto de uma lista (página do caderno, certificado, item do carrossel): `goTo(i)` pula e
 * `step(±1)` anda, preso nas pontas ou, com `wrap`, dando a volta. Cada troca põe em `message` o
 * anúncio `announce(i)` para o leitor de tela (null = sem anúncio). `announce` deve ser estável.
 */
export function useListNav(total: number, announce: (i: number) => string | null, { wrap = false } = {}) {
  const [raw, setRaw] = useState(0)
  const [message, setMessage] = useState('')
  const index = clampIndex(raw, total)
  const goTo = useCallback(
    (i: number) => {
      const next = clampIndex(i, total)
      setRaw(next)
      const text = announce(next)
      if (text !== null) setMessage(text)
    },
    [total, announce],
  )
  const step = useCallback(
    (dir: Step) => {
      const next = wrap ? cycleIndex(index, dir, total) : stepIndex(index, dir, total)
      if (next !== index) goTo(next)
    },
    [wrap, index, total, goTo],
  )
  return { index, goTo, step, message }
}

/**
 * `onKeyDown` que vira ←/→ em `step(−1 | +1)`. `selfOnly`: só quando o próprio elemento tem o foco
 * (as setas de um link ou botão dentro dele não viram a página).
 */
export function onArrowKeys(step: (dir: Step) => void, selfOnly = false) {
  return (e: KeyboardEvent) => {
    if (selfOnly && e.target !== e.currentTarget) return
    const dir = arrowStep(e.key)
    if (dir === null) return
    e.preventDefault()
    step(dir)
  }
}

// Swipe horizontal (toque ou caneta): arrastar para a esquerda avança (+1) e para a direita
// volta (−1), como virar página. O mouse usa os botões.
export function useSwipe(onSwipe: (dir: Step) => void, minPx = 40) {
  const start = useRef<{ x: number; y: number } | null>(null)
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return
      start.current = { x: e.clientX, y: e.clientY }
    },
    onPointerUp: (e: PointerEvent) => {
      const s = start.current
      start.current = null
      if (!s) return
      const dx = e.clientX - s.x
      const dy = e.clientY - s.y
      if (Math.abs(dx) >= minPx && Math.abs(dx) > Math.abs(dy)) onSwipe(dx < 0 ? 1 : -1)
    },
    onPointerCancel: () => {
      start.current = null
    },
  }
}

/** Handlers de hover/foco que um botão da cena repassa. */
export interface HotHandlers {
  onMouseEnter?: () => void
  onMouseLeave?: () => void
  onFocus?: (e: FocusEvent<HTMLElement>) => void
  onBlur?: () => void
}

/**
 * Qual clicável da cena está "aceso" (anel parado e brilhando): `bind(id)` dá os handlers do
 * botão; `hot` = o do mouse, senão o do foco. `keyboardOnly`: só o foco de teclado acende (um
 * clique não deixa o anel aceso). `bind(id, false)`: sem hover (ex.: botão desativado).
 */
export function useHot<T>({ keyboardOnly = false } = {}) {
  const [hover, setHover] = useState<T | null>(null)
  const [focus, setFocus] = useState<T | null>(null)
  const bind = (id: T, canHover = true): HotHandlers => ({
    onMouseEnter: canHover ? () => setHover(id) : undefined,
    onMouseLeave: canHover ? () => setHover((h) => (h === id ? null : h)) : undefined,
    onFocus: (e) => {
      if (!keyboardOnly || isKeyboardFocus(e.currentTarget)) setFocus(id)
    },
    onBlur: () => setFocus((f) => (f === id ? null : f)),
  })
  return { hot: hover ?? focus, hover, focus, bind }
}

/**
 * Abas com tabindex móvel (APG): `tabRef(i)` guarda cada aba e `onTabKey(e, i)` leva as setas e
 * Home/End para a aba de destino (seleciona e foca).
 */
export function useRovingTabs(count: number, select: (i: number) => void) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  return {
    tabRef: (i: number) => (el: HTMLButtonElement | null) => {
      refs.current[i] = el
    },
    onTabKey: (e: KeyboardEvent, i: number) => {
      const next = tabKeyTarget(e.key, i, count)
      if (next === null) return
      e.preventDefault()
      select(next)
      refs.current[next]?.focus()
    },
  }
}
