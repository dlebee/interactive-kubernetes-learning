import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const loadBalancer: Lesson = {
  id: 'loadbalancer',
  title: 'LoadBalancer Service',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Getting traffic in</span>
      <h1>The <span class="grad-text">LoadBalancer</span> Service</h1>
      <p class="lead">The simplest way in. Change one line of a Service, and your cloud provider gives it a public
      address, through its load balancer.</p>

      <h2 id="lb-yaml"><span class="step">1</span>One line</h2>
      <p>It's the same Service as before, with a <code>type</code>:</p>
      <pre>apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  <span class="hl">type: LoadBalancer</span>       <span class="cm"># the default is ClusterIP: inside only</span>
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 80</pre>

      <h2 id="lb-ip"><span class="step">2</span>Waiting for an address</h2>
      <p>Kubernetes asks your cloud provider for a load balancer. It takes a moment, then the Service gets an
      <strong>external IP</strong>:</p>
      <section class="lab" id="lab-lb-term">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Getting an external IP</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term" data-k="term" style="min-height:14em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <p>See <code>80:31380/TCP</code>? The <code>31380</code> is a node port, like in the last lesson. Many cloud
      load balancers send their traffic to it.</p>

      <h2 id="lb-flow"><span class="step">3</span>Follow a request</h2>
      <section class="lab" id="lab-lb">
        <div class="lab-head"><span class="badge">WATCH</span><strong>From the internet to a Pod</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 230" role="img" aria-label="Requests from a user go to the cloud load balancer at the cluster's edge, then to the Service, then to one of its Pods"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="lb-cost"><span class="step">4</span>What your cloud actually creates</h2>
      <p>Kubernetes only says "this Service needs to be reachable from outside". How that happens depends on your
      provider:</p>
      <table class="simple">
        <thead><tr><th>Provider</th><th>For each LoadBalancer Service</th></tr></thead>
        <tbody>
          <tr><td>Azure (AKS)</td><td>No new load balancer. The cluster shares one, and each Service adds a public IP
          and rules to it.</td></tr>
          <tr><td>DigitalOcean</td><td>A new load balancer.</td></tr>
          <tr><td>Linode / Akamai (LKE)</td><td>A new NodeBalancer.</td></tr>
          <tr><td>AWS (EKS)</td><td>A new load balancer (a Network Load Balancer, with the AWS Load Balancer
          Controller).</td></tr>
          <tr><td>Google Cloud (GKE)</td><td>A new network load balancer, with its own IP.</td></tr>
          <tr><td>Your own servers</td><td>Nothing, until you install something like MetalLB to hand out
          addresses.</td></tr>
        </tbody>
      </table>
      <p>Either way, every Service gets its own public address, and usually its own bill. It also works at the
      connection level: it can't look inside a request to send <code>docs.example.com</code> one way and
      <code>shop.example.com</code> another.</p>

      <div class="callout tip">
        <span class="callout-title">The trick</span>
        Make <strong>one</strong> LoadBalancer Service, and point it at a reverse proxy running in Pods. Let the proxy
        read each request and route it to the right Pods. That's exactly what an Ingress controller is.
      </div>
      <p>Next: Ingress.</p>
    `
    const a = termAnim($(root, '#lab-lb-term'))
    const b = flowAnim($(root, '#lab-lb'))
    return () => {
      a()
      b()
    }
  },
}

/** kubectl apply, then the EXTERNAL-IP goes from <pending> to a real address. */
function termAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }
  const row = (cols: string[]) => cols.map((c, i) => c.padEnd([7, 15, 15, 15, 15][i] ?? 0)).join('')
  const header = row(['NAME', 'TYPE', 'CLUSTER-IP', 'EXTERNAL-IP', 'PORT(S)', 'AGE'])
  const svc = (ip: string, age: string) => row(['web', 'LoadBalancer', '10.96.142.17', ip, '80:31380/TCP', age])

  return autoplay(lab, async (pause) => {
    lines.length = 0
    show('$ kubectl apply -f web-service.yaml', 'service/web created')
    status(lab, 'created', 'teal')
    caption(lab, 'Apply the Service.')
    if (!(await pause(1600))) return
    show('', '$ kubectl get service web', header, svc('<pending>', '5s'))
    status(lab, 'waiting for the cloud…', 'amber')
    caption(lab, 'No external IP yet: the cloud provider is still creating the load balancer.')
    if (!(await pause(3000))) return
    lines.length -= 4
    show('', '$ kubectl get service web', header, svc('203.0.113.10', '50s'))
    status(lab, 'public IP ready', 'teal')
    caption(lab, 'Now it has one. Anyone on the internet can reach http://203.0.113.10.')
    await pause(4000)
  })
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

/** user → cloud load balancer → Service → one of the Pods, a few times. */
function flowAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const USER = { x: 10, y: 88, w: 120, h: 54 }
  const LB = { x: 170, y: 82, w: 120, h: 66 }
  const SVC = { x: 370, y: 88, w: 130, h: 54 }
  const EDGE_X = 340
  const ROW = 115
  const pods = [44, 101, 158]

  svg.innerHTML = `
    <g class="host cluster-edge"><rect x="${EDGE_X}" y="10" width="310" height="210" rx="18" /></g>
    <text x="${EDGE_X + 20}" y="36" class="svg-sub">cluster</text>
    <text x="${LB.x + LB.w / 2}" y="${LB.y - 12}" text-anchor="middle" class="svg-tiny">in your cloud</text>
    <path class="wire" d="M${USER.x + USER.w} ${ROW} L${LB.x} ${ROW}" />
    <path class="wire" d="M${LB.x + LB.w} ${ROW} L${SVC.x} ${ROW}" />
    ${pods.map((y) => `<path class="wire" d="M${SVC.x + SVC.w} ${ROW} L590 ${y + 14}" />`).join('')}
    <g class="box you"><rect x="${USER.x}" y="${USER.y}" width="${USER.w}" height="${USER.h}" rx="12" /></g>
    <text x="${USER.x + 60}" y="${USER.y + 24}" text-anchor="middle" class="svg-sub">a user</text>
    <text x="${USER.x + 60}" y="${USER.y + 42}" text-anchor="middle" class="svg-tiny">on the internet</text>
    <g class="box cp"><rect x="${LB.x}" y="${LB.y}" width="${LB.w}" height="${LB.h}" rx="12" /></g>
    <text x="${LB.x + 60}" y="${LB.y + 28}" text-anchor="middle" class="svg-sub">load balancer</text>
    <text x="${LB.x + 60}" y="${LB.y + 48}" text-anchor="middle" class="svg-tiny">203.0.113.10</text>
    <g class="box svc on"><rect x="${SVC.x}" y="${SVC.y}" width="${SVC.w}" height="${SVC.h}" rx="12" /></g>
    <text x="${SVC.x + 65}" y="${SVC.y + 24}" text-anchor="middle" class="svg-sub">Service: web</text>
    <text x="${SVC.x + 65}" y="${SVC.y + 42}" text-anchor="middle" class="svg-tiny">LoadBalancer</text>
    ${pods.map((y) => `<g class="ctr" style="transform:translate(590px,${y}px)"><rect width="28" height="28" rx="7" /></g>`).join('')}`

  return autoplay(lab, async (pause) => {
    caption(lab, 'A user calls http://203.0.113.10. The cloud load balancer receives it…')
    await packet(svg, [{ x: USER.x + USER.w, y: ROW }, { x: LB.x + LB.w / 2, y: ROW }], 900)
    caption(lab, '…passes it into the cluster, to the Service…')
    await packet(svg, [{ x: LB.x + LB.w / 2, y: ROW }, { x: SVC.x + SVC.w / 2, y: ROW }], 900)
    caption(lab, '…which sends it to one of the Pods, like any Service.')
    await packet(svg, [{ x: SVC.x + SVC.w, y: ROW }, { x: 604, y: pods[0] + 14 }], 700)
    if (!(await pause(1400))) return
    caption(lab, 'More requests, spread across the Pods.')
    for (const y of [pods[2], pods[1]]) {
      await packet(svg, [{ x: USER.x + USER.w, y: ROW }, { x: SVC.x + SVC.w, y: ROW }, { x: 604, y: y + 14 }], 1600)
      if (!(await pause(200))) return
    }
    await pause(2400)
  })
}
