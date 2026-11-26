import './style.css'
import { nav, lessons, brandPage, homePage } from './lessons/index.ts'
import type { Lesson, NavItem } from './lessons/types.ts'
import { SITE_NAME, TAGLINE, REPO_URL } from './config.ts'

const logo = `${import.meta.env.BASE_URL}favicon.svg`

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <button class="hamburger" aria-label="Open navigation" aria-expanded="false">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
      <a class="brand" href="#/"><img src="${logo}" alt="" /><span class="brand-name">${SITE_NAME}</span></a>
    </header>

    <aside class="sidebar" aria-label="Course navigation">
      <a class="brand" href="#/">
        <img src="${logo}" alt="" />
        <span><span class="brand-name">${SITE_NAME}</span><span class="brand-tag">${TAGLINE}</span></span>
      </a>
      <nav class="nav"></nav>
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
const navEl = app.querySelector<HTMLElement>('.nav')!
const article = app.querySelector<HTMLElement>('.lesson')!
const hamburger = app.querySelector<HTMLButtonElement>('.hamburger')!

function setNavOpen(open: boolean) {
  shell.classList.toggle('nav-open', open)
  hamburger.setAttribute('aria-expanded', String(open))
}
hamburger.addEventListener('click', () => setNavOpen(!shell.classList.contains('nav-open')))
app.querySelector('.backdrop')!.addEventListener('click', () => setNavOpen(false))
document.addEventListener('keydown', (e) => e.key === 'Escape' && setNavOpen(false))

function navItems(items: NavItem[], activeId: string): string {
  return `<ul>${items
    .map((i) => {
      const link = i.lesson
        ? `<a href="#/${i.lesson.id}" class="${i.lesson.id === activeId ? 'active' : ''}">${i.title}</a>`
        : `<span class="planned" title="Coming soon">${i.title}</span>`
      return `<li>${link}${i.children ? navItems(i.children, activeId) : ''}</li>`
    })
    .join('')}</ul>`
}

function renderNav(activeId: string) {
  navEl.innerHTML = nav
    .map((s) => `<div class="nav-group"><div class="nav-section">${s.title}</div>${navItems(s.items, activeId)}</div>`)
    .join('')
  // keep the active link visible in a long sidebar
  navEl.querySelector('a.active')?.scrollIntoView({ block: 'nearest' })
}

function pager(lesson: Lesson): string {
  const i = lessons.indexOf(lesson)
  if (i < 0) return ''
  const prev = lessons[i - 1]
  const next = lessons[i + 1]
  return `<nav class="pager">
    ${prev ? `<a class="prev" href="#/${prev.id}"><small>← Previous</small>${prev.title}</a>` : '<span></span>'}
    ${next ? `<a class="next" href="#/${next.id}"><small>Next →</small>${next.title}</a>` : ''}
  </nav>`
}

let cleanup: void | (() => void)

function route() {
  const id = location.hash.replace(/^#\/?/, '') || homePage.id
  const lesson = id === brandPage.id ? brandPage : (lessons.find((l) => l.id === id) ?? homePage)

  if (typeof cleanup === 'function') cleanup()
  article.innerHTML = ''
  cleanup = lesson.render(article)
  article.insertAdjacentHTML('beforeend', pager(lesson))

  renderNav(lesson.id)
  document.title = lesson === homePage ? `${SITE_NAME}: learn Kubernetes interactively` : `${lesson.title} · ${SITE_NAME}`
  setNavOpen(false)
  window.scrollTo({ top: 0 })
}

window.addEventListener('hashchange', route)
route()
