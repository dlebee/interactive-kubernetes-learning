/** Escape user-provided text before putting it into innerHTML. */
export function esc(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function $<T extends Element = HTMLElement>(root: ParentNode, sel: string): T {
  const el = root.querySelector<T>(sel)
  if (!el) throw new Error(`Missing element: ${sel}`)
  return el
}

/** Append a line to a `.log` element and keep it scrolled to the bottom. */
export function logLine(log: HTMLElement, text: string, kind: '' | 'ok' | 'err' | 'warn' = '') {
  const line = document.createElement('div')
  if (kind) line.className = kind
  line.textContent = text
  log.append(line)
  log.scrollTop = log.scrollHeight
}

export function clock(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function shortId(len = 5): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let s = ''
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return s
}
