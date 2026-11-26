import type { Lesson } from './types.ts'

const COLORS = [
  { name: 'Helm Blue', hex: '#4F7CFF', v: '--helm-blue', use: 'Primary: links, active nav, primary buttons' },
  { name: 'Nebula Violet', hex: '#7C5CFF', v: '--nebula-violet', use: 'Gradient partner, Pod outlines, control plane' },
  { name: 'Pod Teal', hex: '#2DD4BF', v: '--pod-teal', use: 'Running / healthy / success' },
  { name: 'Signal Amber', hex: '#F5B544', v: '--signal-amber', use: 'Pending / warnings / heads-up' },
  { name: 'Crash Red', hex: '#FF5D6C', v: '--crash-red', use: 'Errors / crashed / deleted' },
  { name: 'Deep Space', hex: '#0B1020', v: '--bg', use: 'Dark background, code blocks' },
]

export const brand: Lesson = {
  id: 'brand',
  title: 'Brand kit',
  section: 'Meta',
  num: '★',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Brand kit</span>
      <h1><span class="grad-text">Podyssey</span></h1>
      <p class="lead">Kubernetes, one pod at a time. An open-source, interactive journey from containers to clusters.</p>

      <h2>Logo</h2>
      <div class="cards">
        <div class="card" style="display:grid;place-items:center;padding:2rem;background:#0b1020">
          <div class="row" style="gap:.8rem"><img src="${import.meta.env.BASE_URL}favicon.svg" width="56" height="56" alt="" />
            <span style="font-family:var(--font-display);font-weight:700;font-size:2rem;color:#fff;letter-spacing:-.02em">Podyssey</span></div>
        </div>
        <div class="card" style="display:grid;place-items:center;padding:2rem;background:#fff">
          <div class="row" style="gap:.8rem"><img src="${import.meta.env.BASE_URL}favicon.svg" width="56" height="56" alt="" />
            <span style="font-family:var(--font-display);font-weight:700;font-size:2rem;color:#141a2e;letter-spacing:-.02em">Podyssey</span></div>
        </div>
      </div>
      <p>The mark is a <strong>hexagon (a Pod)</strong> holding <strong>three containers</strong>. Two white ones are the
      main app, the teal one is a sidecar. It reads as "a group of containers that travel together", which is the
      core idea of the whole course. File: <code>public/favicon.svg</code>.</p>
      <ul>
        <li>Keep clear space around the mark of at least ¼ of its width.</li>
        <li>Don't recolor the hexagon outside the blue→violet gradient, and don't rotate it.</li>
        <li>Don't use the official Kubernetes logo (the helm wheel) as our logo. It's a CNCF trademark.</li>
      </ul>

      <h2>Color</h2>
      <div class="cards">
        ${COLORS.map(
          (c) => `<div class="card" style="padding:0;overflow:hidden">
            <div style="height:72px;background:${c.hex}"></div>
            <div style="padding:.7rem .9rem">
              <h4>${c.name}</h4>
              <div style="font-family:var(--font-mono);font-size:.78rem;color:var(--text-muted)">${c.hex} · var(${c.v})</div>
              <p style="margin-top:.35rem">${c.use}</p>
            </div>
          </div>`,
        ).join('')}
      </div>
      <div class="card" style="height:64px;background:var(--gradient);border:0;display:grid;place-items:center;color:#fff;font-family:var(--font-mono);font-size:.85rem">
        Signature gradient · 135° Helm Blue → Nebula Violet
      </div>
      <p>Status colors are <strong>semantic</strong> and match Kubernetes states: teal = Running, amber = Pending,
      red = Error/Deleted. Never use them for decoration.</p>

      <h2>Typography</h2>
      <div class="cards">
        <div class="card"><div style="font-family:var(--font-display);font-size:2rem;font-weight:700">Aa</div><h4>Space Grotesk</h4><p>Headings, logo wordmark, card titles. 500–700.</p></div>
        <div class="card"><div style="font-family:var(--font-body);font-size:2rem">Aa</div><h4>Inter</h4><p>Body copy and UI. 400–600, 16px base, 1.65 line height.</p></div>
        <div class="card"><div style="font-family:var(--font-mono);font-size:2rem">Aa</div><h4>JetBrains Mono</h4><p>Code, YAML, terminal, eyebrows, data chips.</p></div>
      </div>

      <h2>Voice</h2>
      <div class="cards">
        <div class="card"><h4>✅ Friendly guide</h4><p>"Delete a bare Pod and you end up with nothing. That's not what you want."</p></div>
        <div class="card"><h4>✅ Show, then tell</h4><p>Every concept gets a lab first, then the explanation of what just happened.</p></div>
        <div class="card"><h4>❌ Jargon walls</h4><p>Introduce one new term at a time and define it the first time you use it.</p></div>
        <div class="card"><h4>✅ Honest scope</h4><p>Say plainly when something is out of scope for now ("keep the control plane a black box").</p></div>
      </div>

      <h2>Components</h2>
      <div class="row" style="margin-bottom:1rem">
        <button class="btn primary">Primary</button><button class="btn">Default</button>
        <button class="btn danger">Danger</button><button class="btn ghost">Ghost</button>
      </div>
      <div class="row" style="margin-bottom:1rem">
        <span class="chip teal"><span class="status"></span>Running</span>
        <span class="chip amber"><span class="status amber"></span>Pending</span>
        <span class="chip red"><span class="status red"></span>Error</span>
        <span class="chip blue">APP_ENV=prod</span>
      </div>
      <div class="callout"><span class="callout-title">Callout · info</span>Key idea of a section.</div>
      <div class="callout tip"><span class="callout-title">Callout · tip</span>"What just happened" after a lab.</div>
      <div class="callout warn"><span class="callout-title">Callout · warn</span>Rules of thumb and gotchas.</div>
      <div class="callout danger"><span class="callout-title">Callout · danger</span>Failure modes, like losing a bare Pod.</div>
      <p>Full rules live in <code>BRAND.md</code> at the repo root.</p>
    `
  },
}
