import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const PODS = [
  { name: 'web-1', labels: { app: 'web', env: 'prod' } },
  { name: 'web-2', labels: { app: 'web', env: 'dev' } },
  { name: 'api-1', labels: { app: 'api', env: 'prod' } },
  { name: 'db-1', labels: { app: 'db', env: 'prod' } },
] as const

export const labels: Lesson = {
  id: 'labels',
  title: 'Labels & annotations',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Core concepts</span>
      <h1><span class="grad-text">Labels</span> & annotations</h1>
      <p class="lead">Both are small <code>key: value</code> notes you attach to a Pod (or anything else in
      Kubernetes). <strong>Labels</strong> are for finding things. <strong>Annotations</strong> are just notes.</p>

      <h2 id="labels"><span class="step">1</span>Labels: tags you can search by</h2>
      <p>Put labels in the Pod's <code>metadata</code>. You choose the keys and values:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web-1
  <span class="hl">labels:
    app: web       <span class="cm"># which app this is</span>
    env: prod      <span class="cm"># which environment</span></span>
spec:
  containers:
    - name: web
      image: nginx:1.27</pre>
      <p>Then you can ask for every Pod that has a label, with <code>-l</code>:</p>

      <section class="lab" id="lab-labels">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Selecting Pods by label</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 200" role="img" aria-label="Four Pods with app and env labels; label queries highlight the Pods that match">
            <text x="20" y="28" class="label" data-k="query"></text>
            ${PODS.map(
              (p, i) => `<g class="box pod sel" data-pod="${i}">
                <rect x="${20 + i * 160}" y="56" width="145" height="116" rx="14" />
                <text x="${40 + i * 160}" y="88" class="svg-title">${p.name}</text>
                <text x="${40 + i * 160}" y="122" class="svg-tiny">app: ${p.labels.app}</text>
                <text x="${40 + i * 160}" y="144" class="svg-tiny">env: ${p.labels.env}</text>
              </g>`,
            ).join('')}
          </svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <p>This is how Kubernetes connects things together. In the next lesson, a Deployment finds <em>its</em> Pods
      with exactly this kind of label query.</p>

      <h2 id="annotations"><span class="step">2</span>Annotations: notes</h2>
      <p>Annotations look the same, but you can't search by them. They hold extra information for people and tools:
      who owns this, a link, a description.</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web-1
  labels:
    app: web
  <span class="hl">annotations:
    owner: "docs-team@example.com"
    description: "The public website"</span>
spec:
  containers:
    - name: web
      image: nginx:1.27</pre>

      <div class="callout tip">
        <span class="callout-title">Which one?</span>
        If you'll ever need to <strong>select</strong> by it, make it a label. Otherwise, an annotation.
      </div>

      <p>Next: the Deployment, which uses labels to keep track of its Pods.</p>
    `
    return selectAnim($(root, '#lab-labels'))
  },
}

/** Cycles through label queries, highlighting the Pods that match. */
function selectAnim(lab: HTMLElement): () => void {
  const query = $(lab, '[data-k=query]')
  const boxes = [...lab.querySelectorAll<SVGGElement>('[data-pod]')]
  const show = (q: Record<string, string> | null) => {
    query.textContent = q
      ? `$ kubectl get pods -l ${Object.entries(q).map(([k, v]) => `${k}=${v}`).join(',')}`
      : '$ kubectl get pods'
    boxes.forEach((b, i) => {
      const labels: Record<string, string> = PODS[i].labels
      const hit = !q || Object.entries(q).every(([k, v]) => labels[k] === v)
      b.classList.toggle('match', !!q && hit)
      b.classList.toggle('dim', !hit)
    })
  }

  return autoplay(lab, async (pause) => {
    show(null)
    caption(lab, 'Four Pods, each with an app and an env label.')
    if (!(await pause(2600))) return
    show({ app: 'web' })
    caption(lab, 'app=web: only the web Pods.')
    if (!(await pause(2600))) return
    show({ env: 'prod' })
    caption(lab, 'env=prod: everything running in production.')
    if (!(await pause(2600))) return
    show({ app: 'web', env: 'prod' })
    caption(lab, 'Both at once: the web Pod in production.')
    await pause(3000)
  })
}
