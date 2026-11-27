import './style.css'
import { nav, lessons, styleGuidePage, homePage, flatNav } from './lessons/index.ts'
import type { Lesson, NavItem } from './lessons/types.ts'
import { SITE_NAME, AUTHOR, AUTHOR_URL, REPO_URL, GITHUB_ICON } from './config.ts'
import { initAnalytics, trackPage, showBanner, analyticsEnabled } from './analytics.ts'
import { initSearch, searchButton } from './search.ts'

const logo = `${import.meta.env.BASE_URL}logo.svg`

const app = document.querySelector<HTMLDivElement>('#app')!
const defaultTitle = document.title
const metaDescription = document.querySelector<HTMLMetaElement>('meta[name=description]')!
const defaultDescription = metaDescription.content
app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <button class="hamburger" aria-label="Open navigation" aria-expanded="false">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
      <a class="brand" href="#/"><img src="${logo}" alt="" /><span class="brand-name">${SITE_NAME}</span></a>
      ${searchButton(true)}
    </header>

    <aside class="sidebar" aria-label="Course navigation">
      <div class="brand">
        <a href="#/" tabindex="-1" aria-hidden="true"><img src="${logo}" alt="" /></a>
        <span>
          <a class="brand-name" href="#/">${SITE_NAME}</a>
          <span class="brand-tag">by <a href="${AUTHOR_URL}" target="_blank" rel="noopener">${AUTHOR}</a>
            <a class="gh-link" href="${REPO_URL}" target="_blank" rel="noopener" title="Contribute on GitHub" aria-label="Contribute on GitHub">${GITHUB_ICON}</a></span>
        </span>
      </div>
      ${searchButton()}
      <nav class="nav"></nav>
      <div class="sidebar-footer">
        <a href="#/style-guide">Style guide</a>
        ${analyticsEnabled ? '<a href="#" data-k="consent">Cookie preferences</a>' : ''}
        <a href="${REPO_URL}" target="_blank" rel="noopener">${GITHUB_ICON} Contribute on GitHub ↗</a>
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
        : i.children
          ? `<span class="nav-label">${i.title}</span>` // a group of lessons, not a page itself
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
  if (i <= 0) return '' // no pager on the home page
  const prev = lessons[i - 1]
  const next = lessons[i + 1]
  return `<nav class="pager">
    ${prev ? `<a class="prev" href="#/${prev.id}"><small>← Previous</small>${prev.title}</a>` : '<span></span>'}
    ${next ? `<a class="next" href="#/${next.id}"><small>Next →</small>${next.title}</a>` : ''}
  </nav>`
}

let cleanup: void | (() => void)

function route() {
  // "#/page" or "#/page#section"
  // some apps rewrite the second "#" as "%23" when sharing, so accept that too
  const [id = '', section] = location.hash.replace(/^#\/?/, '').replace(/%23/gi, '#').split('#')
  const lesson = id === styleGuidePage.id ? styleGuidePage : (lessons.find((l) => l.id === id) ?? homePage)
  const samePage = article.dataset.page === lesson.id

  if (!samePage) {
    if (typeof cleanup === 'function') cleanup()
    article.innerHTML = ''
    cleanup = lesson.render(article)
    article.dataset.page = lesson.id
    article.insertAdjacentHTML('beforeend', pager(lesson))
    addAnchors(lesson.id)
  }

  renderNav(lesson.id)
  document.title = lesson === homePage ? defaultTitle : `${lesson.title} · ${SITE_NAME}`
  const blurb = flatNav().find((e) => e.item.lesson === lesson)?.item.blurb
  metaDescription.content = lesson === homePage || !blurb ? defaultDescription : `${lesson.title}: ${blurb} ${defaultDescription}`
  setNavOpen(false)
  if (!samePage) trackPage(lesson.id, document.title)
  const target = section && document.getElementById(section)
  if (target) {
    target.scrollIntoView({ block: 'start' })
    flash(target)
  } else if (!samePage) window.scrollTo({ top: 0 })
}

/** A "#" link on every section heading, which copies a link straight to that section. */
function addAnchors(page: string) {
  article.querySelectorAll<HTMLElement>('h2[id], h3[id]').forEach((h) => {
    if (h.closest('.lab')) return
    h.insertAdjacentHTML(
      'beforeend',
      `<a class="anchor" href="#/${page}#${h.id}" title="Copy link to this section" aria-label="Copy link to this section">#</a>`,
    )
  })
}

function flash(el: HTMLElement) {
  el.classList.remove('flash')
  void el.offsetWidth
  el.classList.add('flash')
}

let toastTimer = 0
function toast(text: string) {
  let t = document.querySelector<HTMLElement>('.toast')
  if (!t) {
    t = document.createElement('div')
    t.className = 'toast'
    t.setAttribute('role', 'status')
    document.body.append(t)
  }
  t.textContent = text
  t.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => t!.classList.remove('show'), 1800)
}

// The router owns "#/page" links. Plain "#section" links scroll within the current page instead,
// and put the section in the address bar so it can be shared.
article.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]')
  const href = a?.getAttribute('href')
  if (!a || !href) return
  if (a.classList.contains('anchor')) {
    e.preventDefault()
    const id = href.split('#').pop()!
    history.replaceState(null, '', href)
    const url = location.href
    navigator.clipboard?.writeText(url).then(
      () => toast('Link copied'),
      () => toast('Link in the address bar'),
    ) ?? toast('Link in the address bar')
    const target = document.getElementById(id)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      flash(target)
    }
    return
  }
  if (href.startsWith('#/')) return
  e.preventDefault()
  const target = document.getElementById(href.slice(1))
  if (!target) return
  history.replaceState(null, '', `#/${article.dataset.page}#${target.id}`)
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
})

app.querySelector('[data-k=consent]')?.addEventListener('click', (e) => {
  e.preventDefault()
  showBanner()
})

initAnalytics()
initSearch(app)
window.addEventListener('hashchange', route)
route()
