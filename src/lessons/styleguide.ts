import type { Lesson } from './types.ts'

const COLORS = [
  { name: 'Blue', hex: '#4F7CFF', v: '--helm-blue', use: 'Primary: links, active nav, primary buttons' },
  { name: 'Violet', hex: '#7C5CFF', v: '--nebula-violet', use: 'Gradient partner, Pod outlines, control plane' },
  { name: 'Teal', hex: '#2DD4BF', v: '--pod-teal', use: 'Running / healthy / success' },
  { name: 'Amber', hex: '#F5B544', v: '--signal-amber', use: 'Pending / warnings / heads-up' },
  { name: 'Red', hex: '#FF5D6C', v: '--crash-red', use: 'Errors / crashed / deleted' },
  { name: 'Background', hex: '#0B1020', v: '--bg', use: 'Dark background, code blocks' },
]

export const styleGuide: Lesson = {
  id: 'style-guide',
  title: 'Style guide',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">For contributors</span>
      <h1>Style <span class="grad-text">guide</span></h1>
      <p class="lead">How lessons look and read, so new pages feel like the rest of the site. The same rules are in
      <code>STYLE_GUIDE.md</code> at the repo root.</p>

      <h2>Site icon</h2>
      <div class="row" style="gap:1rem">
        <img src="${import.meta.env.BASE_URL}logo.svg" width="64" height="64" alt="" />
        <img src="${import.meta.env.BASE_URL}favicon.svg" width="40" height="40" alt="" />
        <p style="margin:0;flex:1;min-width:220px">"Kube": the cluster as a gradient hexagon head, with two Pods for eyes.
        With a graduation cap (<code>public/logo.svg</code>) next to the site name; without it
        (<code>public/favicon.svg</code>) as the browser tab icon, where it still reads at 16px.</p>
      </div>

      <h2>Color</h2>
      <div class="cards">
        ${COLORS.map(
          (c) => `<div class="card" style="padding:0;overflow:hidden">
            <div style="height:64px;background:${c.hex}"></div>
            <div style="padding:.7rem .9rem">
              <h4>${c.name}</h4>
              <div style="font-family:var(--font-mono);font-size:.78rem;color:var(--text-muted)">${c.hex} · var(${c.v})</div>
              <p style="margin-top:.35rem">${c.use}</p>
            </div>
          </div>`,
        ).join('')}
      </div>
      <p>Teal, amber and red always mean Running, Pending and Error. Don't use them for decoration. The blue→violet
      gradient is for the icon, primary buttons and one highlighted word per page title.</p>

      <h2>Typography</h2>
      <div class="cards">
        <div class="card"><div style="font-family:var(--font-display);font-size:2rem;font-weight:700">Aa</div><h4>Space Grotesk</h4><p>Headings and card titles.</p></div>
        <div class="card"><div style="font-family:var(--font-body);font-size:2rem">Aa</div><h4>Inter</h4><p>Body text and UI. 16px base.</p></div>
        <div class="card"><div style="font-family:var(--font-mono);font-size:2rem">Aa</div><h4>JetBrains Mono</h4><p>Code, YAML, terminal, labels.</p></div>
      </div>

      <h2>Writing</h2>
      <ul>
        <li>Short sentences, second person ("you").</li>
        <li>One new term at a time, in <strong>bold</strong> the first time it appears.</li>
        <li>Show, then tell: a lab first, then a callout explaining what just happened.</li>
        <li>Say plainly when something is out of scope for now.</li>
        <li>Simulated <code>kubectl</code> output should match what the real tool prints.</li>
        <li>YAML examples are always complete manifests, never fragments. Highlight the part being taught.</li>
        <li>Links to other sites open in a new tab (<code>target="_blank" rel="noopener"</code>); links within the course don't.</li>
      </ul>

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
    `
  },
}
