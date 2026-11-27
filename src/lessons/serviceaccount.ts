import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const serviceAccount: Lesson = {
  id: 'serviceaccount',
  title: 'ServiceAccounts',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Security</span>
      <h1>The <span class="grad-text">ServiceAccount</span></h1>
      <p class="lead">When you run <code>kubectl</code>, the API server knows who <em>you</em> are. But some Pods talk
      to the API server too: a CI runner deploying apps, a monitoring tool listing Pods, an operator managing a
      database. A <strong>ServiceAccount</strong> is the identity a Pod uses.</p>

      <h2 id="sa-default"><span class="step">1</span>Every Pod has one</h2>
      <p>Every namespace comes with a ServiceAccount called <code>default</code>, and any Pod that doesn't name one
      runs as it. Kubernetes mounts a short-lived <strong>token</strong> into the Pod, renewed automatically, which
      the Pod presents to prove who it is.</p>

      <h2 id="sa-create"><span class="step">2</span>Giving a Pod its own</h2>
      <p>Create one per app that needs the API, so each gets exactly the access it needs, and nothing more:</p>
      <pre>apiVersion: v1
kind: ServiceAccount
metadata:
  name: pod-watcher
  namespace: team-a</pre>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: pod-watcher
  namespace: team-a
spec:
  <span class="hl">serviceAccountName: pod-watcher</span>   <span class="cm"># run as this identity</span>
  containers:
    - name: watcher
      image: ghcr.io/example/pod-watcher:1.0</pre>
      <p>To the API server, this Pod is now <code>system:serviceaccount:team-a:pod-watcher</code>.</p>

      <h2 id="sa-pull"><span class="step">3</span>Pulling private images</h2>
      <p>Images from a private registry need a login, stored as a Secret: see
      <a href="#/secret#sec-registry">a registry login</a> in the Secrets lesson. A Pod can list that Secret under
      <code>imagePullSecrets</code> itself. But you can also attach it to the ServiceAccount, and then <strong>every
      Pod running as that ServiceAccount</strong> gets it automatically:</p>
      <pre>apiVersion: v1
kind: ServiceAccount
metadata:
  name: pod-watcher
  namespace: team-a
<span class="hl">imagePullSecrets:
  - name: registry-login</span>         <span class="cm"># given to every Pod using it</span></pre>
      <p>Attach it to the namespace's <code>default</code> ServiceAccount, and every Pod in the namespace can pull
      from your registry without anyone remembering to add it.</p>

      <h2 id="sa-nothing"><span class="step">4</span>An identity, not a permission</h2>
      <p>Knowing <em>who</em> a Pod is doesn't mean it can do anything. Every request goes through two checks:</p>
      <section class="lab" id="lab-sa">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Who are you, and are you allowed?</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 200" role="img" aria-label="The pod-watcher Pod sends a request with its token. The API server authenticates it as the pod-watcher ServiceAccount, then checks its permissions, finds none, and answers 403 Forbidden"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>A brand-new ServiceAccount has no permissions. Granting them is RBAC's job, in the next lesson.</p>

      <div class="callout tip">
        <span class="callout-title">Most Pods don't need the API at all</span>
        A web server never talks to Kubernetes. Add <code>automountServiceAccountToken: false</code> to its Pod spec,
        and there's no token inside to steal if the app is ever compromised.
      </div>
      <blockquote>
        On a cloud, a ServiceAccount can also be linked to a cloud identity, so a Pod can reach cloud services like a
        storage account without any stored password. On AKS this is called <strong>Workload Identity</strong>: see
        <a href="#/oidc-issuer">workload identity federation</a>.
      </blockquote>
      <p>Next: RBAC, deciding what an identity is allowed to do.</p>
    `
    return saAnim($(root, '#lab-sa'))
  },
}

async function packet(svg: SVGSVGElement, path: Pt[], ms: number, cls = '') {
  const c = document.createElementNS(SVG_NS, 'circle')
  c.setAttribute('r', '6')
  c.setAttribute('class', `packet ${cls}`)
  svg.append(c)
  await c
    .animate(
      path.map((p) => ({ transform: `translate(${p.x}px, ${p.y}px)` })),
      { duration: ms, easing: 'ease-in-out', fill: 'forwards' },
    )
    .finished.catch(() => {})
  c.remove()
}

/** Pod → API server: authenticated as the ServiceAccount, then authorization finds no rule → 403. */
function saAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const POD = { x: 10, y: 60, w: 170, h: 80 }
  const API = { x: 260, y: 20, w: 390, h: 160 }
  const STEP = (i: number) => ({ x: API.x + 20, y: API.y + 50 + i * 52, w: 350, h: 42 })
  const podOut: Pt = { x: POD.x + POD.w, y: POD.y + 40 }

  svg.innerHTML = `
    <path class="wire" d="M${podOut.x} ${podOut.y} L${API.x} ${podOut.y}" />
    <g class="box pod"><rect x="${POD.x}" y="${POD.y}" width="${POD.w}" height="${POD.h}" rx="12" /></g>
    <text x="${POD.x + 16}" y="${POD.y + 28}" class="svg-sub">Pod: pod-watcher</text>
    <text x="${POD.x + 16}" y="${POD.y + 48}" class="svg-tiny">"list the Pods"</text>
    <text x="${POD.x + 16}" y="${POD.y + 66}" class="svg-tiny">+ its token</text>
    <g class="box cp"><rect x="${API.x}" y="${API.y}" width="${API.w}" height="${API.h}" rx="14" /></g>
    <text x="${API.x + 20}" y="${API.y + 30}" class="svg-sub">API server</text>
    ${['1. who are you?', '2. are you allowed?']
      .map(
        (t, i) => `<g class="box sel" data-step="${i}"><rect x="${STEP(i).x}" y="${STEP(i).y}" width="${STEP(i).w}" height="${STEP(i).h}" rx="10" /></g>
        <text x="${STEP(i).x + 14}" y="${STEP(i).y + 26}" class="label">${t}</text>
        <text x="${STEP(i).x + STEP(i).w - 14}" y="${STEP(i).y + 26}" text-anchor="end" class="label" data-ans="${i}"></text>`,
      )
      .join('')}`

  const q = (s: string) => svg.querySelector(s)!
  const step = (i: number, ans: string, ok: boolean | null) => {
    q(`[data-ans="${i}"]`).textContent = ans
    q(`[data-ans="${i}"]`).classList.toggle('blocked-text', ok === false)
    q(`[data-ans="${i}"]`).classList.toggle('tag-shared', ok === true)
    q(`[data-step="${i}"]`).classList.toggle('match', ok === true)
  }

  return autoplay(lab, async (pause) => {
    step(0, '', null)
    step(1, '', null)
    caption(lab, 'The Pod asks the API server to list Pods, sending its token.')
    await packet(svg, [podOut, { x: API.x, y: podOut.y }], 1000)
    if (!(await pause(600))) return
    step(0, 'team-a:pod-watcher ✓', true)
    caption(lab, 'First, who is it? The token says: the pod-watcher ServiceAccount in team-a.')
    if (!(await pause(2200))) return
    step(1, '403 Forbidden', false)
    caption(lab, 'Then, is it allowed to list Pods? No rule says so, so the answer is 403 Forbidden.')
    await packet(svg, [{ x: API.x, y: podOut.y }, podOut], 1000, 'fail-packet')
    await pause(3200)
  })
}
