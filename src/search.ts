import { lessons, homePage } from './lessons/index.ts'

/** One searchable chunk: a lesson's intro, or one of its h2/h3 sections. */
type Entry = { href: string; page: string; parent: string; heading: string; text: string; hay: string }

const SEARCH_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`
const isMac = /Mac|iPhone|iPad/.test(navigator.platform)

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const squash = (s: string) => s.replace(/\s+/g, ' ').trim()
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

let index: Entry[] | null = null

/** Renders every lesson off screen once, and splits its text by heading. */
function buildIndex(): Entry[] {
  const out: Entry[] = []
  for (const lesson of lessons) {
    if (lesson === homePage) continue // its outline repeats every other page
    const el = document.createElement('div')
    let stop: void | (() => void)
    try {
      stop = lesson.render(el)
    } catch {
      continue
    }
    el.querySelectorAll('svg, .viz-caption, .chip').forEach((n) => n.remove())
    const page = lesson.title
    let parent = ''
    let cur: Entry = { href: `#/${lesson.id}`, page, parent, heading: page, text: '', hay: '' }
    const push = () => {
      cur.text = squash(cur.text)
      cur.hay = norm(`${cur.page} ${cur.parent} ${cur.heading} ${cur.text}`)
      if (cur.text || cur.heading !== page) out.push(cur)
    }
    for (const child of Array.from(el.children)) {
      if (child.matches('h2[id], h3[id]')) {
        push()
        const h = child.cloneNode(true) as HTMLElement
        h.querySelectorAll('.step').forEach((n) => n.remove())
        const heading = squash(h.textContent ?? '')
        if (child.tagName === 'H2') parent = ''
        cur = { href: `#/${lesson.id}#${child.id}`, page, parent, heading, text: '', hay: '' }
        if (child.tagName === 'H2') parent = heading
      } else if (!child.matches('h1, .eyebrow, .pager')) {
        cur.text += ' ' + (child.textContent ?? '')
      }
    }
    push()
    try {
      if (typeof stop === 'function') stop()
    } catch {
      /* ignore */
    }
  }
  return out
}

function search(query: string): { e: Entry; score: number }[] {
  const terms = norm(query).split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  index ??= buildIndex()
  const hits: { e: Entry; score: number }[] = []
  for (const e of index) {
    if (!terms.every((t) => e.hay.includes(t))) continue
    const heading = norm(e.heading)
    const page = norm(e.page)
    let score = 0
    const parent = norm(e.parent)
    for (const t of terms) {
      if (heading.includes(t)) score += heading.startsWith(t) ? 10 : 8
      if (parent.includes(t)) score += 4
      if (page.includes(t)) score += 3
      score += Math.min(3, norm(e.text).split(t).length - 1)
    }
    const phrase = terms.join(' ')
    if (terms.length > 1 && heading.includes(phrase)) score += 20
    else if (terms.length > 1 && e.hay.includes(phrase)) score += 16
    if (e.heading === e.page) score += 2 // the lesson itself, for equal matches
    hits.push({ e, score })
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 30)
}

function highlight(text: string, terms: string[]): string {
  let html = esc(text)
  for (const t of terms) {
    if (t.length < 2) continue
    html = html.replace(new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>')
  }
  return html
}

/** ~160 characters around the first match. */
function snippet(text: string, terms: string[]): string {
  const t = norm(text)
  // centre on the whole phrase if it's there, else on the longest word
  const word = [...terms].sort((a, b) => b.length - a.length)[0] ?? ''
  const at = Math.max(0, t.includes(terms.join(' ')) ? t.indexOf(terms.join(' ')) : t.indexOf(word))
  const start = Math.max(0, at - 50)
  const cut = text.slice(start, start + 160)
  return (start > 0 ? '…' : '') + cut + (start + 160 < text.length ? '…' : '')
}

export function searchButton(compact = false): string {
  return compact
    ? `<button class="search-icon" data-k="search" aria-label="Search">${SEARCH_ICON}</button>`
    : `<button class="search-btn" data-k="search">${SEARCH_ICON}<span>Search</span><kbd>${isMac ? '⌘' : 'Ctrl '}K</kbd></button>`
}

export function initSearch(app: HTMLElement) {
  const dlg = document.createElement('div')
  dlg.className = 'search'
  dlg.hidden = true
  dlg.innerHTML = `
    <div class="search-box" role="dialog" aria-modal="true" aria-label="Search the course">
      <div class="search-field">${SEARCH_ICON}
        <input type="search" placeholder="Search lessons…" aria-label="Search lessons" autocomplete="off" spellcheck="false" />
        <kbd>Esc</kbd>
      </div>
      <ul class="search-results" role="listbox"></ul>
    </div>`
  document.body.append(dlg)
  const input = dlg.querySelector('input')!
  const list = dlg.querySelector('ul')!
  let active = 0
  let lastFocus: Element | null = null

  const items = () => Array.from(list.querySelectorAll<HTMLAnchorElement>('a'))
  const setActive = (i: number) => {
    const all = items()
    if (!all.length) return
    active = (i + all.length) % all.length
    all.forEach((a, j) => a.setAttribute('aria-selected', String(j === active)))
    all[active].scrollIntoView({ block: 'nearest' })
  }

  const render = () => {
    const q = input.value.trim()
    if (!q) {
      list.innerHTML = `<li class="search-hint">Try <em>PVC</em>, <em>kubectl debug</em>, <em>ZRS</em> or <em>CrashLoopBackOff</em>.</li>`
      return
    }
    const terms = norm(q).split(/\s+/).filter(Boolean)
    const hits = search(q)
    list.innerHTML = hits.length
      ? hits
          .map(
            ({ e }) => `<li><a href="${e.href}" role="option">
              <span class="search-where">${esc(e.page)}${e.parent ? ` › ${esc(e.parent)}` : ''}</span>
              ${e.heading !== e.page ? `<strong>${highlight(e.heading, terms)}</strong>` : ''}
              ${e.text ? `<small>${highlight(snippet(e.text, terms), terms)}</small>` : ''}
            </a></li>`,
          )
          .join('')
      : `<li class="search-hint">Nothing for “${esc(q)}”.</li>`
    setActive(0)
  }

  const open = () => {
    if (!dlg.hidden) return
    lastFocus = document.activeElement
    dlg.hidden = false
    document.body.classList.add('search-open')
    input.select()
    input.focus()
    render()
  }
  const close = () => {
    if (dlg.hidden) return
    dlg.hidden = true
    document.body.classList.remove('search-open')
    ;(lastFocus as HTMLElement | null)?.focus?.()
  }
  const go = (a: HTMLAnchorElement) => {
    const href = a.getAttribute('href')!
    close()
    if (href === location.hash) window.dispatchEvent(new HashChangeEvent('hashchange'))
    else location.hash = href
  }

  input.addEventListener('input', render)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setActive(active + (e.key === 'ArrowDown' ? 1 : -1))
    } else if (e.key === 'Enter') {
      const a = items()[active]
      if (a) {
        e.preventDefault()
        go(a)
      }
    }
  })
  list.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest('a')
    if (!a) return
    e.preventDefault()
    go(a)
  })
  dlg.addEventListener('mousedown', (e) => e.target === dlg && close())

  app.querySelectorAll('[data-k=search]').forEach((b) => b.addEventListener('click', open))
  document.addEventListener('keydown', (e) => {
    const typing = e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
      e.preventDefault()
      open()
    } else if (e.key === 'Escape') close()
  })
}
