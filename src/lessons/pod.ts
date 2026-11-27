import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'

export const pod: Lesson = {
  id: 'pod',
  title: 'Pods',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Core concepts</span>
      <h1>The <span class="grad-text">Pod</span></h1>
      <p class="lead">Kubernetes doesn't run a container on its own. It always wraps it in a <strong>Pod</strong>.
      A Pod is the smallest thing you can run in a cluster.</p>

      <h2 id="pod-simple"><span class="step">1</span>The simplest Pod</h2>
      <p>In its simplest form, a Pod is just a wrapper around <strong>one container</strong>.</p>

      <svg class="viz figure" viewBox="0 0 640 170" role="img" aria-label="A Pod named web containing one container running nginx">
        <g class="box pod"><rect x="190" y="15" width="260" height="140" rx="18" /></g>
        <text x="210" y="44" class="svg-sub">Pod: web</text>
        <g class="box c"><rect x="250" y="66" width="140" height="58" rx="10" /></g>
        <text x="320" y="100" text-anchor="middle" class="label">nginx:1.27</text>
      </svg>

      <p>Here is that Pod written as YAML, the format you'll use to describe things to Kubernetes:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web            <span class="cm"># the Pod's name</span>
spec:
  containers:
    - name: web        <span class="cm"># the container's name</span>
      image: nginx:1.27 <span class="cm"># the image to run</span></pre>
      <p>That's it: a name, and the image to run.</p>

      <h2 id="pod-env"><span class="step">2</span>Environment variables</h2>
      <p>Just like with Docker, you can pass environment variables to a container. Same image, different settings:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: web
      image: nginx:1.27
      <span class="hl">env:
        - name: APP_ENV
          value: production
        - name: LOG_LEVEL
          value: info</span></pre>

      <h2 id="pod-sidecar"><span class="step">3</span>Two containers, side by side</h2>
      <p>Most Pods have one container. Sometimes, though, two containers need to live <strong>right next to each
      other</strong>. Containers in the same Pod share one network, so they can talk over <code>localhost</code>.</p>
      <p>A good example: an internal website, like your team's docs, built as plain static files. It has no login
      code at all, and only your colleagues should see it. Add <strong>oauth2-proxy</strong> to the same Pod. Every
      visitor goes through it first. It makes them sign in with their company account (Google, GitHub, Microsoft…),
      and only then passes the request to the website at <code>localhost</code>. The website itself doesn't change.</p>

      <section class="lab" id="lab-sidecar">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Website + oauth2-proxy in one Pod</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 250" role="img" aria-label="A visitor reaches oauth2-proxy, is sent to sign in with the company login, then oauth2-proxy forwards the request to the website over localhost">
            <g class="box cp"><rect x="10" y="12" width="130" height="56" rx="12" /></g>
            <text x="75" y="45" text-anchor="middle" class="svg-sub">company login</text>
            <path class="wire" d="M75 68 L75 150" />
            <g class="box you"><rect x="10" y="150" width="130" height="60" rx="12" /></g>
            <text x="75" y="185" text-anchor="middle" class="label">visitor</text>
            <path class="wire" d="M140 180 L215 180" />
            <g class="box pod"><rect x="190" y="100" width="460" height="140" rx="18" /></g>
            <text x="210" y="126" class="svg-sub">Pod: team-docs</text>
            <g class="box c side"><rect x="215" y="150" width="170" height="60" rx="10" /></g>
            <text x="300" y="178" text-anchor="middle" class="label">oauth2-proxy</text>
            <text x="300" y="198" text-anchor="middle" class="svg-tiny">:4180</text>
            <path class="wire" d="M385 180 L465 180" />
            <text x="425" y="168" text-anchor="middle" class="svg-tiny">localhost</text>
            <g class="box c"><rect x="465" y="150" width="160" height="60" rx="10" /></g>
            <text x="545" y="178" text-anchor="middle" class="label">website</text>
            <text x="545" y="198" text-anchor="middle" class="svg-tiny">:80</text>
          </svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <p>The Pod lists both containers:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: team-docs
spec:
  containers:
    - name: website
      image: nginx:1.27   <span class="cm"># static files, no login code, port 80</span>
    <span class="hl">- name: oauth2-proxy
      image: quay.io/oauth2-proxy/oauth2-proxy:v7.7.1
      args:
        - --upstream=http://localhost:80   <span class="cm"># the website, next door</span>
        - --http-address=0.0.0.0:4180     <span class="cm"># visitors come in here</span>
        - --provider=google
        - --email-domain=example.com      <span class="cm"># only company accounts</span>
      ports:
        - containerPort: 4180</span>
      <span class="cm"># (it also needs a client ID and secrets, left out here)</span></pre>
      <p>A helper container living next to your main container like this is called a <strong>sidecar</strong>.</p>

      <h2 id="pod-bare"><span class="step">4</span>A Pod alone is not enough</h2>
      <p>A Pod you create directly is called a <strong>bare Pod</strong>. If it's deleted, or the node it runs on
      dies, it's simply gone. Nothing creates it again.</p>

      <section class="lab" id="lab-bare">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Deleting a bare Pod</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term" data-k="term"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout danger">
        <span class="callout-title">That's not what you want</span>
        You want something that keeps saying <em>"there should be a web Pod"</em> and recreates it when it
        disappears.
      </div>
      <p>That something is called a Deployment. But first: labels, which is how it finds its Pods.</p>
    `
    const a = sidecarAnim($(root, '#lab-sidecar'))
    const b = barePodAnim($(root, '#lab-bare'))
    return () => {
      a()
      b()
    }
  },
}

/** visitor → oauth2-proxy → sign in → oauth2-proxy → website over localhost, on a loop. */
function sidecarAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const VISITOR = { x: 75, y: 180 }
  const LOGIN = { x: 75, y: 40 }
  const PROXY = { x: 300, y: 180 }
  const SITE = { x: 545, y: 180 }

  async function hop(from: { x: number; y: number }, to: { x: number; y: number }, ms: number, cls = '') {
    const c = document.createElementNS(SVG_NS, 'circle')
    c.setAttribute('r', '6')
    c.setAttribute('class', `packet ${cls}`)
    svg.append(c)
    await c
      .animate([{ transform: `translate(${from.x}px, ${from.y}px)` }, { transform: `translate(${to.x}px, ${to.y}px)` }], {
        duration: ms,
        easing: 'ease-in-out',
        fill: 'forwards',
      })
      .finished.catch(() => {})
    c.remove()
  }

  return autoplay(lab, async (pause) => {
    caption(lab, 'A visitor opens the internal website…')
    await hop(VISITOR, PROXY, 1000)
    caption(lab, '…oauth2-proxy sees they are not signed in and sends them to the company login.')
    await hop(PROXY, VISITOR, 800, 'down-packet')
    await hop(VISITOR, LOGIN, 800, 'down-packet')
    if (!(await pause(700))) return
    caption(lab, 'They sign in with their company account and come back.')
    await hop(LOGIN, VISITOR, 800)
    await hop(VISITOR, PROXY, 900)
    caption(lab, 'Now oauth2-proxy lets the request through to the website on localhost.')
    await hop(PROXY, SITE, 1000)
    await pause(1800)
  })
}

/** kubectl output for a bare Pod being deleted, on a loop. */
function barePodAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }
  const table = (s: string) => ['NAME   READY   STATUS        AGE', `web    ${s === 'Running' ? '1/1' : '0/1'}     ${s.padEnd(14)}2m`]

  return autoplay(lab, async (pause) => {
    lines.length = 0
    show('$ kubectl get pods', ...table('Running'))
    status(lab, '1 Pod running', 'teal')
    caption(lab, 'A bare Pod, running happily.')
    if (!(await pause(2600))) return
    show('', '$ kubectl delete pod web', 'pod "web" deleted')
    status(lab, 'deleting…', 'amber')
    caption(lab, 'Someone deletes it (or the node it runs on dies)…')
    if (!(await pause(2200))) return
    show('', '$ kubectl get pods', 'No resources found in default namespace.')
    status(lab, '0 Pods', 'red')
    caption(lab, '…and it\'s gone. Nothing brings it back.')
    await pause(3600)
  })
}
