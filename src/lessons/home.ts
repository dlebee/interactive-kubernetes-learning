import type { Lesson } from './types.ts'
import { SITE_NAME, REPO_URL } from '../config.ts'
// index.ts imports this file too. That's fine: `nav` is only read inside render(), after both modules have loaded.
import * as navModule from './index.ts'

export const home: Lesson = {
  id: 'home',
  title: 'Introduction',
  render(root) {
    const { nav } = navModule
    const path = nav
      .map((s) => {
        const items = s.items
        const ready = items.filter((i) => i.lesson && i.lesson.id !== 'home')
        const planned = items.filter((i) => !i.lesson).map((i) => i.title)
        if (!ready.length && !planned.length) return ''
        return `<div class="path-section">
          <h3>${s.title}${ready.length ? '' : ' <span class="chip">coming soon</span>'}</h3>
          ${ready
            .map(
              (i) => `<a class="path-item" href="#/${i.lesson!.id}">
                <strong>${i.title}</strong><span>${i.blurb ?? ''}</span><em>→</em>
              </a>`,
            )
            .join('')}
          ${planned.length ? `<p class="path-planned">${planned.join(' · ')}</p>` : ''}
        </div>`
      })
      .join('')

    root.innerHTML = `
      <span class="eyebrow">Introduction</span>
      <h1>Learn Kubernetes by <span class="grad-text">doing</span></h1>
      <p class="lead">${SITE_NAME} teaches Kubernetes through interactive explanations and hands-on labs.
      Click around, break things, and watch the cluster react, right in your browser.</p>

      <div class="row" style="margin:1.5rem 0 2rem">
        <a class="btn primary" href="#/intro" style="text-decoration:none;padding:.65rem 1.1rem">Start learning →</a>
        <a class="btn" href="${REPO_URL}" target="_blank" rel="noopener" style="text-decoration:none;padding:.65rem 1.1rem">★ Open source on GitHub</a>
      </div>

      <div class="hero-cluster" aria-hidden="true">
        <div class="hc-cp">🧠 control plane</div>
        <div class="hc-nodes">
          ${['worker-1', 'worker-2', 'worker-3']
            .map(
              (n, i) => `<div class="hc-node"><small>🖥️ ${n}</small><div class="row">${Array.from(
                { length: 3 - (i % 2) },
                (_, j) => `<span class="hc-pod" style="animation-delay:${(i * 3 + j) * 0.35}s">⬡</span>`,
              ).join('')}</div></div>`,
            )
            .join('')}
        </div>
      </div>

      <h2>Why this exists</h2>
      <p>Most Kubernetes tutorials start with a wall of YAML and a list of terms. Kubernetes is much easier to
      understand when you can <em>see</em> it: a Pod disappearing, a scheduler picking a node, a cluster healing
      itself. Every page here pairs a short explanation with something you can play with.</p>

      <div class="cards">
        <div class="card"><span class="icon">📖</span><h4>Short explanations</h4><p>One idea at a time, in plain language. New terms are defined the first time they appear.</p></div>
        <div class="card"><span class="icon">🧪</span><h4>Hands-on labs</h4><p>Build Pods, crash nodes, type <code>kubectl</code> commands. The labs react the way a real cluster would.</p></div>
        <div class="card"><span class="icon">🚫</span><h4>Nothing to install</h4><p>No cluster, no Docker, no account. Everything is simulated in your browser, so you can't break anything real.</p></div>
      </div>

      <div class="callout tip">
        <span class="callout-title">Who it's for</span>
        Developers who have heard of Docker and Kubernetes but never felt comfortable with them. If you know what a
        program and a server are, you're ready. We'll start from containers and build up from there.
      </div>

      <h2>The learning path</h2>
      <p>Follow it top to bottom, or jump to whatever you're curious about. New topics are added over time.</p>
      <div class="path">${path}</div>

      <div class="callout">
        <span class="callout-title">Open source</span>
        ${SITE_NAME} is free and MIT-licensed. Spotted a mistake, or want to write a lesson?
        <a href="${REPO_URL}" target="_blank" rel="noopener">Contributions are welcome on GitHub</a>.
      </div>
    `
  },
}
