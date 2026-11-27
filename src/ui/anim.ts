import { $ } from './dom.ts'

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** Runs `script` in a loop while the element is on screen; returns a stop function. */
export function autoplay(el: HTMLElement, script: (pause: (ms: number) => Promise<boolean>) => Promise<void>): () => void {
  let alive = true
  let visible = false
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.3 })
  io.observe(el)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  /** Wait `ms`, then hold while off screen. Resolves false once stopped. */
  const pause = async (ms: number) => {
    await sleep(reduced ? ms * 1.5 : ms)
    while (alive && !visible) await sleep(250)
    return alive
  }
  ;(async () => {
    while (alive && !visible) await sleep(250)
    while (alive) await script(pause)
  })()
  return () => {
    alive = false
    io.disconnect()
  }
}

export function caption(lab: HTMLElement, text: string) {
  const el = $(lab, '[data-k=caption]')
  el.classList.remove('fade-in')
  void el.offsetWidth
  el.textContent = text
  el.classList.add('fade-in')
}

export function status(lab: HTMLElement, text: string, tone: 'teal' | 'amber' | 'red') {
  const chip = $(lab, '[data-k=status]')
  chip.textContent = text
  chip.className = `chip ${tone}`
}

