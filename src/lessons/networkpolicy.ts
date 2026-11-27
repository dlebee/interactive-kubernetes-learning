import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const networkPolicy: Lesson = {
  id: 'networkpolicy',
  title: 'Network policies',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Security</span>
      <h1>Network <span class="grad-text">policies</span></h1>
      <p class="lead">RBAC controls who can <em>change</em> things in the cluster. It says nothing about who can
      <em>talk</em> to whom. In a cluster shared by several teams, that gap matters: by default, every Pod can reach
      every other Pod, in any namespace.</p>

      <h2 id="np-open"><span class="step">1</span>Open by default</h2>
      <p>team-b has no business talking to team-a's database. Nothing stops it, until a <strong>NetworkPolicy</strong>
      does:</p>
      <section class="lab" id="lab-netpol">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Locking down a database</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 200" role="img" aria-label="Without a policy, a Pod in team-b reaches team-a's database. After a NetworkPolicy allows only the api Pods, api still gets through, while team-b and team-a's web Pod are blocked"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="np-policy"><span class="step">2</span>A NetworkPolicy</h2>
      <p>A policy picks some Pods with a label selector, and lists who may connect to them. As soon as a Pod is picked
      by any policy, everything not allowed is <strong>blocked</strong>:</p>
      <pre>apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: db-allow-api
  namespace: team-a
spec:
  <span class="hl">podSelector:
    matchLabels:
      app: db</span>                         <span class="cm"># this policy protects the db Pods…</span>
  policyTypes:
    - Ingress                         <span class="cm"># …incoming traffic</span>
  ingress:
    - from:
        - <span class="hl">podSelector:
            matchLabels:
              app: api</span>                 <span class="cm"># only from api Pods (in team-a)</span>
      ports:
        - protocol: TCP
          port: 5432</pre>

      <h2 id="np-namespace"><span class="step">3</span>Locking down a whole namespace</h2>
      <p>On a shared cluster, a common starting point is: block everything coming in, then open what's needed. First,
      deny all incoming traffic to every Pod in the namespace:</p>
      <pre>apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: team-a
spec:
  <span class="hl">podSelector: {}</span>                     <span class="cm"># every Pod in team-a</span>
  policyTypes:
    - Ingress                         <span class="cm"># and no rules: nothing gets in</span></pre>
      <p>Then let in the team's own Pods, and the Ingress controller that brings outside traffic:</p>
      <pre>apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-team-and-ingress
  namespace: team-a
spec:
  podSelector: {}
  policyTypes:
    - Ingress
  ingress:
    - from:
        - <span class="hl">podSelector: {}</span>               <span class="cm"># any Pod in team-a…</span>
        - <span class="hl">namespaceSelector:</span>           <span class="cm"># …or the Ingress controller</span>
            <span class="hl">matchLabels:
              kubernetes.io/metadata.name: traefik</span></pre>
      <p>Entries under <code>from</code> are alternatives: matching any one of them is enough. Every namespace gets the
      <code>kubernetes.io/metadata.name</code> label automatically, so you can select one by name.</p>
      <p>Policies can also restrict <strong>outgoing</strong> traffic, with <code>Egress</code>, for example to stop Pods
      from reaching the internet.</p>

      <div class="callout warn">
        <span class="callout-title">Your network plugin has to support them</span>
        NetworkPolicies are only rules. The cluster's network plugin enforces them, and not every plugin does:
        Calico and Cilium do, and on AKS you pick a network policy engine when you create the cluster. Without one,
        policies are accepted and then <strong>silently ignored</strong>.
      </div>
      <div class="callout tip">
        <span class="callout-title">A job for the cluster admin</span>
        Namespace admins can write policies for their own namespace. A good habit for the platform team is to add a
        default-deny policy to every new namespace, so teams start closed and open what they need.
      </div>
      <p>See <a href="https://kubernetes.io/docs/concepts/services-networking/network-policies/" target="_blank" rel="noopener">network
      policies</a> in the Kubernetes docs.</p>
      <p>Next: the security context, what a container may do on its node.</p>
    `
    return netpolAnim($(root, '#lab-netpol'))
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

/** team-b reaches team-a's db; a policy then allows only api. */
function netpolAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const P = {
    web: { x: 34, y: 100 },
    api: { x: 164, y: 100 },
    db: { x: 324, y: 100 },
    other: { x: 514, y: 100 },
  }
  const W = 96
  const H = 50
  const c = (k: keyof typeof P): Pt => ({ x: P[k].x + W / 2, y: P[k].y + H / 2 })
  const pod = (k: keyof typeof P, label: string, cls = '') => `
    <g class="box pod ${cls}" data-p="${k}"><rect x="${P[k].x}" y="${P[k].y}" width="${W}" height="${H}" rx="10" /></g>
    <text x="${c(k).x}" y="${c(k).y + 5}" text-anchor="middle" class="label">${label}</text>`

  svg.innerHTML = `
    <g class="box"><rect x="10" y="20" width="440" height="160" rx="16" /></g>
    <text x="28" y="46" class="svg-sub">namespace: team-a</text>
    <g class="box"><rect x="480" y="20" width="170" height="160" rx="16" /></g>
    <text x="496" y="46" class="svg-sub">namespace: team-b</text>
    ${pod('web', 'web')}${pod('api', 'api')}${pod('db', 'db')}${pod('other', 'app')}
    <g class="entry" data-k="policy">
      <rect class="bar bar-buffer" x="${c('db').x - 80}" y="${P.db.y - 32}" width="160" height="24" rx="6" />
      <text x="${c('db').x}" y="${P.db.y - 16}" text-anchor="middle" class="svg-tiny bar-text">policy: only from api</text>
    </g>
    <text x="${P.db.x - 14}" y="${c('db').y + 26}" text-anchor="middle" class="svg-big blocked" data-x="left">✕</text>
    <text x="${P.db.x + W + 14}" y="${c('db').y + 26}" text-anchor="middle" class="svg-big blocked" data-x="right">✕</text>`

  const q = (s: string) => svg.querySelector(s)!
  const show = (s: string, on: boolean) => q(s).classList.toggle('show', on)
  const leftEdge: Pt = { x: P.db.x - 6, y: c('db').y }
  const rightEdge: Pt = { x: P.db.x + W + 6, y: c('db').y }
  const below = (k: keyof typeof P): Pt => ({ x: c(k).x, y: P[k].y + H + 14 })

  return autoplay(lab, async (pause) => {
    show('[data-k=policy]', false)
    show('[data-x=left]', false)
    show('[data-x=right]', false)
    status(lab, 'no policy', 'red')
    caption(lab, 'No policy yet: a Pod in team-b connects straight to team-a\'s database.')
    await packet(svg, [c('other'), rightEdge, c('db')], 1400, 'down-packet')
    if (!(await pause(2000))) return
    show('[data-k=policy]', true)
    status(lab, 'policy applied', 'teal')
    caption(lab, 'Apply a NetworkPolicy to db: only Pods labelled app=api may connect.')
    if (!(await pause(2000))) return
    caption(lab, 'api still gets through…')
    await packet(svg, [c('api'), c('db')], 1000)
    if (!(await pause(900))) return
    caption(lab, '…team-b is blocked…')
    await packet(svg, [c('other'), rightEdge], 1000, 'fail-packet')
    show('[data-x=right]', true)
    if (!(await pause(1400))) return
    caption(lab, '…and so is team-a\'s own web Pod: it isn\'t on the list either.')
    await packet(svg, [c('web'), below('web'), { x: leftEdge.x - 20, y: below('web').y }, leftEdge], 1300, 'fail-packet')
    show('[data-x=left]', true)
    await pause(3200)
  })
}
