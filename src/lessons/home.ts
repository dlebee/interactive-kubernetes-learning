import type { Lesson } from './types.ts'
import { SITE_NAME, AUTHOR, AUTHOR_URL, REPO_URL, GITHUB_ICON } from '../config.ts'
import { nav } from './index.ts'
import { heroMap } from './heromap.ts'
import type { NavItem } from './types.ts'

export const home: Lesson = {
  id: 'home',
  title: 'Introduction',
  render(root) {
    root.innerHTML = `
      <h1>${SITE_NAME}</h1>
      <p class="lead">Learn Kubernetes through interactive explanations and hands-on labs, right in your browser.</p>

      ${heroMap()}

      <p>Kubernetes is much easier to understand when you can <em>see</em> it: a machine dying, a
      container being replaced, a cluster healing itself. Each page pairs a short explanation with something you can play
      with. There's nothing to install and no real cluster needed: the labs are simulated in your browser.</p>

      <p><strong>Prerequisite:</strong> you should already know what containers and images are, and be comfortable with
      Docker or another container runtime. Containers themselves aren't covered here: if they're new to you, start with
      <a href="https://dlebee.github.io/interactive-docker-learning/" target="_blank" rel="noopener">Interactive Docker
      Learning</a>, the companion course in the same style.</p>

      <p>Start with <a href="#/intro">Why Kubernetes?</a>, or jump to any topic below.</p>

      <h2 id="outline">Every lesson</h2>
      <div class="outline">${nav
        .filter((sec) => sec.title !== 'Getting started')
        .map((sec) => `<section><h3>${sec.title}</h3><ul>${outlineItems(sec.items)}</ul></section>`)
        .join('')}</div>

      <p class="buddy-note">
        <img src="https://dlebee.github.io/k8s-buddy-site/favicon.svg" alt="" width="20" height="20" referrerpolicy="no-referrer" />
        <span>Also by us: <a href="https://dlebee.github.io/k8s-buddy-site/" target="_blank" rel="noopener">k8s-buddy</a>,
        a little friend that watches your clusters while you learn.</span>
      </p>

      <p style="color:var(--text-muted);font-size:.9rem;margin-top:1rem">By <a href="${AUTHOR_URL}" target="_blank" rel="noopener">${AUTHOR}</a> ·
      <a href="${REPO_URL}" target="_blank" rel="noopener">${GITHUB_ICON} open source on GitHub</a>, contributions welcome</p>
    `
  },
}

/** Every lesson as a plain link, so the whole course is visible from the first page. */
function outlineItems(items: NavItem[]): string {
  return items
    .map((i) => {
      const kids = i.children ? `<ul>${outlineItems(i.children)}</ul>` : ''
      const title = i.lesson ? `<a href="#/${i.lesson.id}">${i.title}</a>` : i.title
      return `<li>${title}${i.blurb ? `<span>${i.blurb}</span>` : ''}${kids}</li>`
    })
    .join('')
}
