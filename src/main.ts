import './style.css'
import { lessons, brandPage } from './lessons/index.ts'
import type { Lesson } from './lessons/types.ts'

const REPO_URL = 'https://github.com/your-username/k8s-interactive-learning'
const VISITED_KEY = 'podyssey:visited'

function loadVisited(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(VISITED_KEY) ?? '[]'))
  } catch {
    return new Set()
  }
}
function saveVisited(v: Set<string>) {
  try {
    localStorage.setItem(VISITED_KEY, JSON.stringify([...v]))
  } catch {
    /* storage unavailable: progress just won't persist */
  }
}

const visited = loadVisited()
const ready = lessons.filter((l) => !l.soon)

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <button class="hamburger" aria-label="Open navigation" aria-expanded="false">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
      <a class="brand" href="#/intro"><img src="${import.meta.env.BASE_URL}favicon.svg" alt="" /><span class="brand-name">Podyssey</span></a>
    </header>

    <aside class="sidebar" aria-label="Lessons">
      <a class="brand" href="#/intro">
        <img src="${import.meta.env.BASE_URL}favicon.svg" alt="" />
        <span><span class="brand-name">Podyssey</span><span class="brand-tag">Kubernetes, one pod at a time</span></span>
      </a>
      <div class="progress">
        <span class="progress-label"></span>
        <div class="progress-bar"><span></span></div>
      </div>
      <nav><ul class="nav"></ul></nav>
      <div class="sidebar-footer">
        <a href="#/brand">Brand kit</a>
        <a href="${REPO_URL}" target="_blank" rel="noopener">Open source on GitHub ↗</a>
      </div>
    </aside>
    <div class="backdrop"></div>

    <main class="content"><article class="lesson"></article></main>
  </div>
`

const shell = app.querySelector<HTMLDivElement>('.shell')!
const navList = app.querySelector<HTMLUListElement>('.nav')!
const article = app.querySelector<HTMLElement>('.lesson')!
const hamburger = app.querySelector<HTMLButtonElement>('.hamburger')!

function setNavOpen(open: boolean) {
  shell.classList.toggle('nav-open', open)
  hamburger.setAttribute('aria-expanded', String(open))
}
hamburger.addEventListener('click', () => setNavOpen(!shell.classList.contains('nav-open')))
app.querySelector('.backdrop')!.addEventListener('click', () => setNavOpen(false))
document.addEventListener('keydown', (e) => e.key === 'Escape' && setNavOpen(false))

function renderNav(activeId: string) {
  let lastSection = ''
  navList.innerHTML = lessons
    .map((l) => {
      const header = l.section !== lastSection ? `<li class="nav-section">${l.section}</li>` : ''
      lastSection = l.section
      const cls = [l.id === activeId && 'active', visited.has(l.id) && l.id !== activeId && 'done', l.soon && 'soon']
        .filter(Boolean)
        .join(' ')
      return `${header}<li><a href="#/${l.id}" class="${cls}"><span class="nav-num">${l.num}</span>${l.title}</a></li>`
    })
    .join('')

  const done = ready.filter((l) => visited.has(l.id)).length
  app.querySelector('.progress-label')!.textContent = `${done} of ${ready.length} lessons explored`
  app.querySelector<HTMLSpanElement>('.progress-bar span')!.style.width = `${(done / ready.length) * 100}%`
}

function pager(lesson: Lesson): string {
  const i = ready.indexOf(lesson)
  if (i < 0) return ''
  const prev = ready[i - 1]
  const next = ready[i + 1]
  const nextSoon = lessons.find((l, idx) => l.soon && idx > lessons.indexOf(lesson))
  return `<nav class="pager">
    ${prev ? `<a class="prev" href="#/${prev.id}"><small>← Previous</small>${prev.title}</a>` : '<span></span>'}
    ${
      next
        ? `<a class="next" href="#/${next.id}"><small>Next →</small>${next.title}</a>`
        : nextSoon
          ? `<a class="next" href="${REPO_URL}" target="_blank" rel="noopener"><small>Coming next</small>${nextSoon.title}</a>`
          : ''
    }
  </nav>`
}

let cleanup: void | (() => void)

function route() {
  const id = location.hash.replace(/^#\/?/, '') || 'intro'
  const lesson = id === 'brand' ? brandPage : (ready.find((l) => l.id === id) ?? ready[0])

  if (typeof cleanup === 'function') cleanup()
  article.innerHTML = ''
  cleanup = lesson.render?.(article)
  article.insertAdjacentHTML('beforeend', pager(lesson))

  if (lesson !== brandPage) visited.add(lesson.id)
  saveVisited(visited)
  renderNav(lesson.id)
  document.title = `${lesson.title} · Podyssey`
  setNavOpen(false)
  window.scrollTo({ top: 0 })
}

window.addEventListener('hashchange', route)
route()
