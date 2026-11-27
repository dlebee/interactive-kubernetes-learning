import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const gateway: Lesson = {
  id: 'gateway',
  title: 'Gateway API',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Getting traffic in</span>
      <h1><span class="grad-text">Gateway</span> API</h1>
      <p class="lead">The successor to Ingress. Same job, one entry point for many Services, but split into
      separate pieces so different teams can own different parts.</p>

      <h2 id="gw-pieces"><span class="step">1</span>Three pieces</h2>
      <div class="cards">
        <div class="card">
          <h4>GatewayClass</h4>
          <p>Which implementation runs the gateways. Set up once, usually by whoever runs the cluster.</p>
        </div>
        <div class="card">
          <h4>Gateway</h4>
          <p>The entry point itself: which ports and protocols it listens on. Owned by the platform team.</p>
        </div>
        <div class="card">
          <h4>HTTPRoute</h4>
          <p>The routing rules: this hostname or path goes to that Service. Owned by each app team.</p>
        </div>
      </div>
      <p>With Ingress, everything lives in one object. Here, an app team can add its routes without touching the
      entry point.</p>

      <h2 id="gw-flow"><span class="step">2</span>Routes attach to a Gateway</h2>
      <section class="lab" id="lab-gw">
        <div class="lab-head"><span class="badge">WATCH</span><strong>One Gateway, routes from two teams</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 290" role="img" aria-label="A platform team's Gateway; the docs team and the shop team each attach an HTTPRoute to it; requests are routed by hostname to each team's Service"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout tip">
        <span class="callout-title">Where's the load balancer?</span>
        It depends on the implementation.
        <ul>
          <li><strong>Runs in the cluster</strong> (Envoy Gateway, Istio, Cilium, NGINX Gateway Fabric, Traefik): reverse
          proxy Pods behind a <strong>LoadBalancer Service</strong>, just like an Ingress controller. Many create
          that proxy and Service <strong>per Gateway</strong>, so two Gateways usually means two public addresses.</li>
          <li><strong>Managed by your cloud</strong> (GKE's Gateway controller, Azure Application Gateway for
          Containers, AWS VPC Lattice): no proxy Pods and no LoadBalancer Service. The cloud's own load balancer is
          configured from your Gateway and routes, and sends traffic straight to the Pods.</li>
        </ul>
      </div>

      <h2 id="gw-yaml"><span class="step">3</span>The YAML</h2>
      <p>The platform team's Gateway:</p>
      <pre>apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  <span class="hl">name: public</span>
spec:
  gatewayClassName: example   <span class="cm"># which implementation</span>
  listeners:
    - name: http
      protocol: HTTP
      port: 80</pre>
      <p>The docs team's route, attached to it:</p>
      <pre>apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: docs
spec:
  parentRefs:
    - <span class="hl">name: public</span>            <span class="cm"># attach to this Gateway</span>
  hostnames:
    - docs.example.com
  rules:
    - backendRefs:
        - name: docs            <span class="cm"># the Service</span>
          port: 80</pre>

      <h2 id="gw-more"><span class="step">4</span>More built in</h2>
      <p>Things that needed controller-specific tricks with Ingress are part of the standard here. For example,
      splitting traffic between two Services by weight, for a canary like in the Services lesson:</p>
      <pre>apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: web
spec:
  parentRefs:
    - name: public
  hostnames:
    - www.example.com
  rules:
    - backendRefs:
        - name: web-stable      <span class="cm"># a Service for the stable Pods</span>
          port: 80
          <span class="hl">weight: 90</span>              <span class="cm"># 90% of requests</span>
        - name: web-canary      <span class="cm"># a Service for the canary Pods</span>
          port: 80
          <span class="hl">weight: 10</span>              <span class="cm"># 10% try the new version</span></pre>

      <blockquote>
        Gateway API doesn't always need Pods inside your cluster. Some implementations are run by your cloud
        provider instead. On GKE, for example, Google runs the controller, and Google's own load balancer sends
        traffic straight to your Pods. See the
        <a href="https://cloud.google.com/kubernetes-engine/docs/how-to/deploying-gateways" target="_blank" rel="noopener">GKE Gateway documentation</a>.
      </blockquote>
      <p>See <a href="#/gateway-impls">all the implementations</a>, open source and managed, in Add-ons.</p>
      <p>Next: ExternalDNS, so the names in your routes actually lead somewhere.</p>
    `
    return gwAnim($(root, '#lab-gw'))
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

/** A Gateway; two teams attach HTTPRoutes; requests are routed by hostname. */
function gwAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const USER = { x: 10, y: 117, w: 110, h: 56 }
  const GW = { x: 150, y: 105, w: 130, h: 80 }
  const ROUTES = [
    { name: 'docs', y: 34, cls: '' },
    { name: 'shop', y: 196, cls: 'v2' },
  ]
  const MID = GW.y + GW.h / 2
  const rMid = (i: number) => ROUTES[i].y + 30

  function build() {
    svg.innerHTML = `
      <path class="wire" d="M${USER.x + USER.w} ${MID} L${GW.x} ${MID}" />
      <g class="box you"><rect x="${USER.x}" y="${USER.y}" width="${USER.w}" height="${USER.h}" rx="12" /></g>
      <text x="${USER.x + 55}" y="${USER.y + 24}" text-anchor="middle" class="svg-sub">a user</text>
      <text x="${USER.x + 55}" y="${USER.y + 42}" text-anchor="middle" class="svg-tiny" data-k="host"></text>
      <text x="${GW.x + 65}" y="${GW.y - 10}" text-anchor="middle" class="svg-tiny">platform team</text>
      <g class="box cp"><rect x="${GW.x}" y="${GW.y}" width="${GW.w}" height="${GW.h}" rx="12" /></g>
      <text x="${GW.x + 65}" y="${GW.y + 36}" text-anchor="middle" class="svg-sub">Gateway</text>
      <text x="${GW.x + 65}" y="${GW.y + 56}" text-anchor="middle" class="svg-tiny">public · :80</text>
      ${ROUTES.map(
        (r, i) => `<g class="entry" data-route="${i}">
          <path class="wire svc-wire on" d="M${GW.x + GW.w} ${MID} L330 ${rMid(i)}" />
          <text x="400" y="${r.y - 8}" text-anchor="middle" class="svg-tiny">${r.name} team</text>
          <g class="box svc"><rect x="330" y="${r.y}" width="140" height="60" rx="12" /></g>
          <text x="400" y="${r.y + 25}" text-anchor="middle" class="svg-sub">HTTPRoute</text>
          <text x="400" y="${r.y + 44}" text-anchor="middle" class="svg-tiny">${r.name}.example.com</text>
          <path class="wire" d="M470 ${rMid(i)} L500 ${rMid(i)}" />
          <g class="box"><rect x="500" y="${r.y + 5}" width="80" height="50" rx="10" /></g>
          <text x="540" y="${r.y + 26}" text-anchor="middle" class="svg-tiny">Service</text>
          <text x="540" y="${r.y + 42}" text-anchor="middle" class="svg-tiny">${r.name}</text>
          <path class="wire" d="M580 ${rMid(i)} L600 ${rMid(i)}" />
          ${[0, 1].map((k) => `<g class="ctr ${r.cls}" style="transform:translate(${604 + k * 26}px,${r.y + 18}px)"><rect width="22" height="22" rx="6" /></g>`).join('')}
        </g>`,
      ).join('')}`
  }

  return autoplay(lab, async (pause) => {
    build()
    const host = svg.querySelector('[data-k=host]')!
    caption(lab, 'The platform team runs one Gateway: the entry point, listening on port 80.')
    if (!(await pause(2600))) return
    svg.querySelector('[data-route="0"]')!.classList.add('show')
    caption(lab, 'The docs team writes an HTTPRoute and attaches it to the Gateway.')
    if (!(await pause(2400))) return
    svg.querySelector('[data-route="1"]')!.classList.add('show')
    caption(lab, 'The shop team does the same, on its own. Nobody edits the Gateway.')
    if (!(await pause(2400))) return
    for (const i of [0, 1]) {
      const r = ROUTES[i]
      host.textContent = `${r.name}.example.com`
      caption(lab, `A request for ${r.name}.example.com matches the ${r.name} route, and goes to the ${r.name} Service.`)
      await packet(
        svg,
        [{ x: USER.x + USER.w, y: MID }, { x: GW.x + GW.w / 2, y: MID }, { x: GW.x + GW.w, y: MID }, { x: 330, y: rMid(i) }, { x: 470, y: rMid(i) }, { x: 615, y: rMid(i) }],
        2000,
      )
      if (!(await pause(1200))) return
    }
    host.textContent = ''
    await pause(1800)
  })
}
