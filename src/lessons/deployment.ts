import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'

export const deployment: Lesson = {
  id: 'deployment',
  title: 'Deployments',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Core concepts</span>
      <h1>The <span class="grad-text">Deployment</span></h1>
      <p class="lead">A bare Pod disappears for good. A <strong>Deployment</strong> is how you say
      <em>"keep 3 of these running"</em>, and Kubernetes keeps it true.</p>

      <h2 id="dep-what"><span class="step">1</span>What is a Deployment?</h2>
      <p>You give a Deployment two things: the Pod you want, and how many copies. It doesn't run the Pods itself.
      It creates a <strong>ReplicaSet</strong>, whose only job is to keep exactly that many Pods running.</p>

      <section class="lab" id="lab-heal">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A Deployment keeps its Pods alive</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 190" role="img" aria-label="A Deployment creates a ReplicaSet, which keeps 3 Pods running and replaces one that is deleted"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="dep-yaml"><span class="step">2</span>The YAML</h2>
      <p>The <code>template</code> part is just the Pod you already know. The <code>selector</code> is a label
      query, like <code>kubectl get pods -l app=web</code>: it's how the Deployment finds its Pods. That's why the
      template gives each Pod the same label.</p>
      <pre>apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3            <span class="cm"># how many Pods</span>
  selector:
    matchLabels:
      app: web           <span class="cm"># the label query</span>
  <span class="hl">template:              <span class="cm"># the Pod, same as before</span>
    metadata:
      labels:
        app: web         <span class="cm"># each Pod gets this label, so it matches</span>
    spec:
      containers:
        - name: web
          image: nginx:1.27</span></pre>

      <h2 id="dep-heal"><span class="step">3</span>Delete a Pod, it comes back</h2>
      <p>Remember the bare Pod: delete it, and it's gone for good. Now save the YAML above as <code>web.yaml</code>,
      apply it, and delete one of its Pods:</p>

      <section class="lab" id="lab-term">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Deleting a Pod from a Deployment</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term" data-k="term" style="min-height:25em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout tip">
        <span class="callout-title">Read the Pod names</span>
        <code>web-7d9f8c6b5-x2k4p</code> is the Deployment's name (<code>web</code>), then the ReplicaSet's
        hash (<code>7d9f8c6b5</code>), then a random suffix for each Pod. The replacement gets a
        <strong>new</strong> suffix: it's a brand-new Pod, not the old one restarted.
      </div>

      <h2 id="dep-update"><span class="step">4</span>Changing the image</h2>
      <p>Now change the image to <code>nginx:1.28</code> and apply the file again. Each time you change the Pod
      template (the image, an env var…), the Deployment creates a <strong>new ReplicaSet</strong> for that version,
      then moves Pods over from the old one.</p>

      <section class="lab" id="lab-roll">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A rolling update</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 280" role="img" aria-label="The Deployment creates a new ReplicaSet for nginx 1.28 and replaces old Pods one at a time"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout tip">
        <span class="callout-title">Only the template counts</span>
        Changing <code>replicas</code> doesn't create a new ReplicaSet. It just resizes the current one.
      </div>

      <h2 id="dep-strategy"><span class="step">5</span>Update strategy</h2>
      <p>How Pods get replaced depends on the Deployment's <strong>strategy</strong>. There are two:</p>
      <div class="cards">
        <div class="card">
          <h4>RollingUpdate <span class="chip teal">default</span></h4>
          <p>Replace Pods a few at a time, so the app stays up. By default it can add up to 25% extra Pods and have
          up to 25% unavailable during the update. With 3 Pods, that means one new Pod at a time, like above.</p>
        </div>
        <div class="card">
          <h4>Recreate</h4>
          <p>Stop all old Pods first, then start the new ones. There's a short outage. Use it when two versions
          can't run at the same time.</p>
        </div>
      </div>
      <pre>apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3
  <span class="hl">strategy:
    type: RollingUpdate    <span class="cm"># or Recreate</span></span>
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: nginx:1.28</pre>

      <h2 id="dep-recap">What you learned</h2>
      <ul>
        <li>A Deployment keeps a number of Pods running, through a <strong>ReplicaSet</strong>.</li>
        <li>Changing the Pod template creates a new ReplicaSet, and Pods move over to it.</li>
        <li>By default, that happens as a <strong>rolling update</strong>: a few Pods at a time, no downtime.</li>
      </ul>
      <p>Next: Pods keep changing names. How does another app reach them? With a Service.</p>
    `
    const a = healAnim($(root, '#lab-heal'))
    const b = rollAnim($(root, '#lab-roll'))
    const c = termAnim($(root, '#lab-term'))
    return () => {
      a()
      b()
      c()
    }
  },
}

type PodDot = { id: number; v2?: boolean; down?: boolean }

/** Keeps the Pod squares in a <g> in sync with `pods`, popping new ones in and fading removed ones out. */
function syncPods(g: Element, pods: PodDot[], x: number, y: number) {
  const existing = new Map([...g.children].map((el) => [Number((el as SVGElement).dataset.id), el as SVGGElement]))
  pods.forEach((p, k) => {
    let el = existing.get(p.id)
    existing.delete(p.id)
    if (!el) {
      el = document.createElementNS(SVG_NS, 'g') as SVGGElement
      el.dataset.id = String(p.id)
      el.classList.add('ctr', 'pop')
      el.innerHTML = '<rect width="32" height="32" rx="8" />'
      g.append(el)
    }
    el.classList.toggle('v2', !!p.v2)
    el.classList.toggle('down', !!p.down)
    el.style.transform = `translate(${x + k * 44}px, ${y}px)`
  })
  for (const el of existing.values()) {
    el.classList.add('vanish')
    setTimeout(() => el.remove(), 350)
  }
}

const depBox = (sub: string) => `
  <g class="box cp"><rect x="20" y="14" width="620" height="52" rx="14" /></g>
  <text x="40" y="46" class="svg-title">Deployment: web</text>
  <text x="620" y="46" text-anchor="end" class="label" data-k="dep">${sub}</text>`

const rsBox = (i: number, y: number, name: string, image: string) => `
  <path class="wire" d="M60 66 L60 ${y}" />
  <g class="box" data-rs="${i}"><rect x="20" y="${y}" width="620" height="84" rx="14" /></g>
  <text x="40" y="${y + 36}" class="svg-sub">ReplicaSet ${name}</text>
  <text x="40" y="${y + 58}" class="svg-tiny">${image}</text>
  <text x="620" y="${y + 48}" text-anchor="end" class="svg-sub" data-count="${i}"></text>
  <g data-pods="${i}"></g>`

/** Deployment → ReplicaSet → 3 Pods; one Pod is deleted and replaced, on a loop. */
function healAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  let next = 0
  let pods: PodDot[] = []
  const render = () => {
    syncPods(svg.querySelector('[data-pods="0"]')!, pods, 290, 116)
    const up = pods.filter((p) => !p.down).length
    svg.querySelector('[data-count="0"]')!.textContent = `${up} / 3 Pods`
    status(lab, `wanted 3 · running ${up}`, up === 3 ? 'teal' : 'amber')
  }

  return autoplay(lab, async (pause) => {
    svg.innerHTML = depBox('replicas: 3') + rsBox(0, 90, 'web-7d9f8c6b5', 'nginx:1.27')
    pods = []
    render()
    caption(lab, 'You create a Deployment that wants 3 web Pods. It creates a ReplicaSet…')
    if (!(await pause(1800))) return
    for (let i = 0; i < 3; i++) {
      pods.push({ id: next++ })
      render()
      if (!(await pause(350))) return
    }
    caption(lab, '…and the ReplicaSet creates the 3 Pods.')
    if (!(await pause(2400))) return
    pods[1].down = true
    render()
    caption(lab, 'A Pod gets deleted (or its node dies)…')
    if (!(await pause(1600))) return
    pods.splice(1, 1)
    render()
    if (!(await pause(500))) return
    pods.splice(1, 0, { id: next++ })
    render()
    caption(lab, '…and the ReplicaSet creates a new one right away. Unlike a bare Pod.')
    await pause(3400)
  })
}

/** nginx 1.27 → 1.28 with the default rolling update: one new Pod in, then one old Pod out. */
function rollAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  let next = 100
  let oldPods: PodDot[] = []
  let newPods: PodDot[] = []
  const render = () => {
    syncPods(svg.querySelector('[data-pods="0"]')!, oldPods, 290, 116)
    const g = svg.querySelector('[data-pods="1"]')
    if (g) syncPods(g, newPods, 290, 216)
    svg.querySelector('[data-count="0"]')!.textContent = `${oldPods.length} Pod${oldPods.length === 1 ? "" : "s"}`
    const c1 = svg.querySelector('[data-count="1"]')
    if (c1) c1.textContent = `${newPods.length} Pod${newPods.length === 1 ? "" : "s"}`
    status(lab, `1.27: ${oldPods.length} · 1.28: ${newPods.length}`, newPods.length && oldPods.length ? 'amber' : 'teal')
  }

  return autoplay(lab, async (pause) => {
    svg.innerHTML = depBox('image: nginx:1.27') + rsBox(0, 90, 'web-7d9f8c6b5', 'nginx:1.27')
    oldPods = [{ id: next++ }, { id: next++ }, { id: next++ }]
    newPods = []
    render()
    caption(lab, 'Version 1.27 is running: one ReplicaSet, 3 Pods.')
    if (!(await pause(2400))) return

    const dep = svg.querySelector('[data-k=dep]')!
    dep.textContent = 'image: nginx:1.28'
    caption(lab, 'You change the image to nginx:1.28. The Deployment creates a new ReplicaSet.')
    svg.insertAdjacentHTML('beforeend', rsBox(1, 190, 'web-5c4b6d9f7', 'nginx:1.28'))
    svg.querySelector('[data-rs="1"]')!.classList.add('new-rs')
    render()
    if (!(await pause(2200))) return

    for (let i = 0; i < 3; i++) {
      newPods.push({ id: next++, v2: true })
      render()
      caption(lab, i === 0 ? 'One new Pod starts…' : `New Pod ${i + 1} starts…`)
      if (!(await pause(1400))) return
      oldPods.shift()
      render()
      caption(lab, i === 0 ? '…once it\'s ready, one old Pod is removed. The app never goes down.' : '…then another old Pod is removed.')
      if (!(await pause(1400))) return
    }
    caption(lab, 'Done: 3 Pods on 1.28. The old ReplicaSet stays, empty, so you can roll back.')
    await pause(3600)
  })
}

/** kubectl session: apply, list, delete a Pod, list again and see a new one. */
function termAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }
  const RS = 'web-7d9f8c6b5'
  // Kubernetes builds Pod suffixes from this alphabet (no vowels, so no accidental words)
  const shortId = () => Array.from({ length: 5 }, () => 'bcdfghjklmnpqrstvwxz2456789'[Math.floor(Math.random() * 27)]).join('')
  const row = (name: string, ready: string, st: string, age: string) =>
    `${name.padEnd(23)}${ready.padEnd(8)}${st.padEnd(19)}${'0'.padEnd(11)}${age}`
  const header = row('NAME', 'READY', 'STATUS', 'AGE').replace(/0(\s+)AGE$/, 'RESTARTS   AGE')

  return autoplay(lab, async (pause) => {
    const pods = [1, 2, 3].map(() => `${RS}-${shortId()}`)
    lines.length = 0
    show('$ kubectl apply -f web.yaml', 'deployment.apps/web created')
    status(lab, 'applied', 'teal')
    caption(lab, 'Apply the Deployment.')
    if (!(await pause(1800))) return
    show('', '$ kubectl get pods', header, ...pods.map((p) => row(p, '1/1', 'Running', '12s')))
    status(lab, '3 Pods running', 'teal')
    caption(lab, 'Three Pods, all named after the Deployment and its ReplicaSet.')
    if (!(await pause(3000))) return
    const victim = pods[1]
    show('', `$ kubectl delete pod ${victim}`, `pod "${victim}" deleted`)
    status(lab, 'deleting…', 'amber')
    caption(lab, 'Delete one of them…')
    if (!(await pause(2200))) return
    const fresh = `${RS}-${shortId()}`
    show('', '$ kubectl get pods', header, row(pods[0], '1/1', 'Running', '41s'), row(pods[2], '1/1', 'Running', '41s'), row(fresh, '0/1', 'ContainerCreating', '1s'))
    status(lab, '2 running · 1 starting', 'amber')
    caption(lab, '…and a new Pod is already starting, with a new name.')
    if (!(await pause(2600))) return
    lines.length -= 6 // a few seconds later, the same command again
    show('', '$ kubectl get pods', header, row(pods[0], '1/1', 'Running', '45s'), row(pods[2], '1/1', 'Running', '45s'), row(fresh, '1/1', 'Running', '5s'))
    status(lab, '3 Pods running', 'teal')
    caption(lab, 'Back to 3. Unlike a bare Pod, it came back on its own.')
    await pause(4000)
  })
}
