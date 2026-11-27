import type { Lesson } from './types.ts'
import { SITE_NAME, AUTHOR, AUTHOR_URL, REPO_URL, GITHUB_ICON } from '../config.ts'

export const home: Lesson = {
  id: 'home',
  title: 'Introduction',
  render(root) {
    root.innerHTML = `
      <h1>${SITE_NAME}</h1>
      <p class="lead">Learn Kubernetes through interactive explanations and hands-on labs, right in your browser.</p>

      <p>Kubernetes is much easier to understand when you can <em>see</em> it: a machine dying, a
      container being replaced, a cluster healing itself. Each page pairs a short explanation with something you can play
      with. There's nothing to install and no real cluster needed: the labs are simulated in your browser.</p>

      <p><strong>Prerequisite:</strong> you should already know what containers and images are, and be comfortable with
      Docker or another container runtime. Containers themselves aren't covered here.</p>

      <p>Use the navigation on the left to get started.</p>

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
