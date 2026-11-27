import { GA_ID } from './config.ts'

/**
 * Google Analytics 4, with Consent Mode: nothing is stored on the visitor's device until they accept.
 * Hash routes (#/pod) are sent as their own pages (/pod), since GA ignores the part after "#".
 * Only runs in production builds, so local development isn't counted.
 */
type Gtag = (...args: unknown[]) => void
const KEY = 'ikl-analytics-consent'
const enabled = import.meta.env.PROD && !!GA_ID
let gtag: Gtag = () => {}

function readChoice(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function saveChoice(choice: 'granted' | 'denied') {
  try {
    localStorage.setItem(KEY, choice)
  } catch {
    /* private mode: ask again next visit */
  }
  gtag('consent', 'update', { analytics_storage: choice })
}

export function initAnalytics() {
  if (!enabled) return
  const w = window as unknown as { dataLayer: unknown[]; gtag: Gtag }
  w.dataLayer = w.dataLayer || []
  w.gtag = function () {
    // gtag needs the real `arguments` object
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments)
  }
  gtag = w.gtag
  const choice = readChoice()
  gtag('consent', 'default', {
    analytics_storage: choice === 'granted' ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
  gtag('js', new Date())
  gtag('config', GA_ID, { send_page_view: false })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.append(s)
  if (!choice) showBanner()
}

/** One page view per lesson. */
export function trackPage(id: string, title: string) {
  if (!enabled) return
  const base = `${location.origin}${location.pathname}`
  gtag('event', 'page_view', {
    page_title: title,
    page_location: id === 'home' ? base : `${base}${id}`,
  })
}

/** Show the banner again, from the "Cookie preferences" link. */
export function showBanner() {
  if (!enabled || document.querySelector('.consent')) return
  const el = document.createElement('div')
  el.className = 'consent'
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-label', 'Analytics cookies')
  el.innerHTML = `
    <p>Can we count your visit with Google Analytics? It uses cookies, and only tells us which lessons people read.</p>
    <div class="consent-actions">
      <button type="button" class="btn ghost" data-c="denied">No thanks</button>
      <button type="button" class="btn primary" data-c="granted">Accept</button>
    </div>`
  el.addEventListener('click', (e) => {
    const c = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-c]')?.dataset.c
    if (c !== 'granted' && c !== 'denied') return
    saveChoice(c)
    el.remove()
  })
  document.body.append(el)
}

export const analyticsEnabled = enabled
