import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const ingress: Lesson = {
  id: 'ingress',
  title: 'Ingress',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Getting traffic in</span>
      <h1><span class="grad-text">Ingress</span></h1>
      <p class="lead">An Ingress is only a list of rules. On its own, it does nothing. Here's what actually carries
      the traffic.</p>

      <h2 id="ing-parts"><span class="step">1</span>Two parts</h2>
      <div class="cards">
        <div class="card">
          <h4>The Ingress</h4>
          <p>The rules you write in YAML: "requests for <code>docs.example.com</code> go to the <code>docs</code>
          Service". Kubernetes stores them, like any other object.</p>
        </div>
        <div class="card">
          <h4>The Ingress controller</h4>
          <p>Pods running a <strong>reverse proxy</strong> (Traefik, HAProxy, NGINX…), installed once in the
          cluster. It reads every Ingress and routes traffic the way they say.</p>
        </div>
      </div>
      <p>This is the trick from the last lesson. The controller is installed with <strong>one LoadBalancer
      Service</strong>, pointing at its own Pods. All outside traffic comes in through that single load balancer, and
      the reverse proxy then routes each request to the right Pods.</p>

      <h2 id="ing-flow"><span class="step">2</span>Follow a request</h2>
      <section class="lab" id="lab-ing">
        <div class="lab-head"><span class="badge">WATCH</span><strong>From the rules to a request</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 300" role="img" aria-label="You apply an Ingress; the controller reads its rules from the control plane. A user's request goes through the load balancer to the controller, which sends it to the matching Service's Pods"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout tip">
        <span class="callout-title">Where's the load balancer?</span>
        It depends on the controller.
        <ul>
          <li><strong>Runs in the cluster</strong> (Traefik, HAProxy, NGINX): reverse proxy Pods behind
          <strong>one LoadBalancer Service</strong> for the whole controller, like in the animation. Every Ingress
          shares that one public address.</li>
          <li><strong>Managed by your cloud</strong> (AWS Load Balancer Controller, GKE Ingress, Azure Application
          Gateway): no proxy Pods and no LoadBalancer Service. The cloud's own load balancer is configured from your
          Ingress, and sends traffic straight to the Pods. On AWS and GKE, that's usually a new load balancer per
          Ingress.</li>
        </ul>
      </div>
      <p>See <a href="#/ingress-controllers">all the Ingress controllers</a>, open source and managed, in Add-ons.</p>

      <h2 id="ing-paths"><span class="step">3</span>Routing by path</h2>
      <p>Rules can match the path too. One hostname, two Services:</p>
      <pre>apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: example
spec:
  <span class="hl">ingressClassName: traefik</span>   <span class="cm"># which controller follows these</span>
  rules:
    - host: example.com
      http:
        paths:
          - <span class="hl">path: /api</span>        <span class="cm"># example.com/api… → the api Service</span>
            pathType: Prefix
            backend:
              service:
                name: api
                port:
                  number: 80
          - <span class="hl">path: /</span>           <span class="cm"># everything else → the web Service</span>
            pathType: Prefix
            backend:
              service:
                name: web
                port:
                  number: 80</pre>

      <div class="callout tip">
        <span class="callout-title">No controller, no traffic</span>
        If no Ingress controller is installed, or <code>ingressClassName</code> names one that isn't there, the
        Ingress is accepted and then simply ignored.
      </div>
      <p>Next: Gateway API, the successor to Ingress.</p>
    `
    return flowAnim($(root, '#lab-ing'))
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

/** Apply an Ingress → controller reads the rules → a request flows through LB → controller → Service → Pod. */
function flowAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const YOU = { x: 10, y: 20, w: 120, h: 56 }
  const CP = { x: 250, y: 20, w: 190, h: 56 }
  const USER = { x: 10, y: 196, w: 110, h: 56 }
  const LB = { x: 140, y: 196, w: 100, h: 56 }
  const CTRL = { x: 260, y: 160, w: 200, h: 128 }
  const SVC = { x: 480, y: 196, w: 100, h: 56 }
  const ROW = 224
  const pods = [176, 210, 244]

  function build() {
    svg.innerHTML = `
      <path class="wire" d="M${YOU.x + YOU.w} 48 L${CP.x} 48" />
      <path class="wire" d="M${CTRL.x + CTRL.w / 2} ${CP.y + CP.h} L${CTRL.x + CTRL.w / 2} ${CTRL.y}" />
      <path class="wire" d="M${USER.x + USER.w} ${ROW} L${LB.x} ${ROW}" />
      <path class="wire" d="M${LB.x + LB.w} ${ROW} L${CTRL.x} ${ROW}" />
      <path class="wire" d="M${CTRL.x + CTRL.w} ${ROW} L${SVC.x} ${ROW}" />
      ${pods.map((y) => `<path class="wire" d="M${SVC.x + SVC.w} ${ROW} L612 ${y + 14}" />`).join('')}
      <g class="box you"><rect x="${YOU.x}" y="${YOU.y}" width="${YOU.w}" height="${YOU.h}" rx="12" /></g>
      <text x="${YOU.x + 60}" y="${YOU.y + 24}" text-anchor="middle" class="svg-sub">You</text>
      <text x="${YOU.x + 60}" y="${YOU.y + 42}" text-anchor="middle" class="svg-tiny">kubectl apply</text>
      <g class="box cp"><rect x="${CP.x}" y="${CP.y}" width="${CP.w}" height="${CP.h}" rx="12" /></g>
      <text x="${CP.x + 95}" y="${CP.y + 24}" text-anchor="middle" class="svg-sub">control plane</text>
      <text x="${CP.x + 95}" y="${CP.y + 42}" text-anchor="middle" class="svg-tiny" data-k="stored">no Ingress yet</text>
      <g class="box you"><rect x="${USER.x}" y="${USER.y}" width="${USER.w}" height="${USER.h}" rx="12" /></g>
      <text x="${USER.x + 55}" y="${USER.y + 24}" text-anchor="middle" class="svg-sub">a user</text>
      <text x="${USER.x + 55}" y="${USER.y + 42}" text-anchor="middle" class="svg-tiny">docs.example.com</text>
      <g class="box"><rect x="${LB.x}" y="${LB.y}" width="${LB.w}" height="${LB.h}" rx="12" /></g>
      <text x="${LB.x + 50}" y="${LB.y + 24}" text-anchor="middle" class="svg-sub">LoadBalancer</text>
      <text x="${LB.x + 50}" y="${LB.y + 42}" text-anchor="middle" class="svg-tiny">Service</text>
      <g class="box pod" data-k="ctrl"><rect x="${CTRL.x}" y="${CTRL.y}" width="${CTRL.w}" height="${CTRL.h}" rx="14" /></g>
      <text x="${CTRL.x + 16}" y="${CTRL.y + 26}" class="svg-sub">Ingress controller</text>
      <text x="${CTRL.x + 16}" y="${CTRL.y + 44}" class="svg-tiny">a reverse proxy, in Pods</text>
      <text x="${CTRL.x + 16}" y="${CTRL.y + 82}" class="svg-tiny">rules:</text>
      <text x="${CTRL.x + 16}" y="${CTRL.y + 102}" class="svg-tiny" data-k="rules">(none)</text>
      <g class="box svc" data-k="svc"><rect x="${SVC.x}" y="${SVC.y}" width="${SVC.w}" height="${SVC.h}" rx="12" /></g>
      <text x="${SVC.x + 50}" y="${SVC.y + 24}" text-anchor="middle" class="svg-sub">Service</text>
      <text x="${SVC.x + 50}" y="${SVC.y + 42}" text-anchor="middle" class="svg-tiny">docs</text>
      ${pods.map((y) => `<g class="ctr" style="transform:translate(612px,${y}px)"><rect width="28" height="28" rx="7" /></g>`).join('')}`
  }

  return autoplay(lab, async (pause) => {
    build()
    const stored = svg.querySelector('[data-k=stored]')!
    const rules = svg.querySelector('[data-k=rules]')!
    caption(lab, 'You apply an Ingress: "docs.example.com goes to the docs Service".')
    await packet(svg, [{ x: YOU.x + YOU.w, y: 48 }, { x: CP.x, y: 48 }], 900)
    stored.textContent = 'Ingress: docs.example.com'
    caption(lab, 'The control plane stores it. That\'s all an Ingress is: saved rules.')
    if (!(await pause(2200))) return
    caption(lab, 'The Ingress controller watches for Ingresses and loads the new rule into its proxy.')
    await packet(svg, [{ x: CTRL.x + CTRL.w / 2, y: CP.y + CP.h }, { x: CTRL.x + CTRL.w / 2, y: CTRL.y }], 900, 'down-packet')
    rules.textContent = 'docs.example.com → docs'
    if (!(await pause(2200))) return
    caption(lab, 'A user asks for docs.example.com. The LoadBalancer Service brings it to the controller…')
    await packet(svg, [{ x: USER.x + USER.w, y: ROW }, { x: LB.x + LB.w, y: ROW }, { x: CTRL.x + 20, y: ROW }], 1300)
    caption(lab, '…which checks its rules: docs.example.com means the docs Service…')
    if (!(await pause(1600))) return
    svg.querySelector('[data-k=svc]')!.classList.add('on')
    caption(lab, '…and forwards the request to one of that Service\'s Pods.')
    await packet(svg, [{ x: CTRL.x + 20, y: ROW }, { x: SVC.x, y: ROW }, { x: SVC.x + SVC.w, y: ROW }, { x: 626, y: 224 }], 1500)
    await pause(3000)
  })
}
