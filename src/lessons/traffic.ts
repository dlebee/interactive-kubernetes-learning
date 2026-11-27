import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const traffic: Lesson = {
  id: 'traffic-in',
  title: 'Introduction',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Getting traffic in</span>
      <h1>Getting traffic <span class="grad-text">in</span></h1>
      <p class="lead">A Service gives your Pods a name <em>inside</em> the cluster. But your users are on the
      outside. Something has to let their traffic in.</p>

      <h2 id="in-internal"><span class="step">1</span>Services are internal</h2>
      <p>By default, a Service only works from inside the cluster. Another Pod can call <code>http://web</code>.
      Someone on the internet can't: the name and address mean nothing out there.</p>

      <section class="lab" id="lab-edge">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Inside works, outside doesn't</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 230" role="img" aria-label="A Pod inside the cluster reaches the Service. A user outside is blocked at the cluster's edge until an entry point is added"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="in-ways"><span class="step">2</span>The ways in</h2>
      <p>There are a few ways to put an entry point at the edge of the cluster:</p>
      <div class="cards">
        <div class="card">
          <h4>NodePort</h4>
          <p>Opens the same port (30000 to 32767) on every node, and sends it to the Service. Simple, but you deal
          with node addresses yourself. Mostly for testing.</p>
        </div>
        <div class="card">
          <h4>LoadBalancer</h4>
          <p>Asks your cloud provider for a real load balancer, with its own public address, in front of the Service.
          Easy, but it's one load balancer per Service.</p>
        </div>
        <div class="card">
          <h4>Ingress</h4>
          <p>One entry point for many Services. It reads each request's hostname and path, and sends it to the right
          Service.</p>
        </div>
        <div class="card">
          <h4>Gateway API</h4>
          <p>The newer successor to Ingress. Same idea, one entry point for many Services, but more flexible and split
          into clearer roles.</p>
        </div>
      </div>

      <p>Next: the most basic way in, the NodePort Service.</p>
    `
    return edgeAnim($(root, '#lab-edge'))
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

const squares = (x: number, ys: number[], cls = '') =>
  ys.map((y) => `<g class="ctr ${cls}" style="transform:translate(${x}px,${y}px)"><rect width="28" height="28" rx="7" /></g>`).join('')

/** An outside user is blocked at the cluster's edge; an entry point lets them in. */
function edgeAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const USER = { x: 10, y: 88, w: 140, h: 54 }
  const SVC = { x: 350, y: 88, w: 140, h: 54 }
  const INSIDE = { x: 330, y: 164, w: 180, h: 46 }
  const EDGE_X = 230
  const svcIn: Pt = { x: SVC.x, y: SVC.y + SVC.h / 2 }
  const svcOut: Pt = { x: SVC.x + SVC.w, y: SVC.y + SVC.h / 2 }
  const pods = [44, 101, 158]

  function build() {
    svg.innerHTML = `
      <g class="host cluster-edge"><rect x="${EDGE_X}" y="10" width="420" height="210" rx="18" /></g>
      <text x="${EDGE_X + 20}" y="36" class="svg-sub">cluster</text>
      ${pods.map((y) => `<path class="wire" d="M${svcOut.x} ${svcOut.y} L590 ${y + 14}" />`).join('')}
      <path class="wire" d="M${SVC.x + SVC.w / 2} ${INSIDE.y} L${SVC.x + SVC.w / 2} ${SVC.y + SVC.h}" />
      <path class="wire" d="M${USER.x + USER.w} ${svcIn.y} L${svcIn.x} ${svcIn.y}" />
      <g class="box you"><rect x="${USER.x}" y="${USER.y}" width="${USER.w}" height="${USER.h}" rx="12" /></g>
      <text x="${USER.x + 70}" y="${USER.y + 24}" text-anchor="middle" class="svg-sub">a user</text>
      <text x="${USER.x + 70}" y="${USER.y + 42}" text-anchor="middle" class="svg-tiny">on the internet</text>
      <g class="box svc on"><rect x="${SVC.x}" y="${SVC.y}" width="${SVC.w}" height="${SVC.h}" rx="12" /></g>
      <text x="${SVC.x + 70}" y="${SVC.y + 33}" text-anchor="middle" class="svg-sub">Service: web</text>
      <g class="box"><rect x="${INSIDE.x}" y="${INSIDE.y}" width="${INSIDE.w}" height="${INSIDE.h}" rx="12" /></g>
      <text x="${INSIDE.x + 90}" y="${INSIDE.y + 28}" text-anchor="middle" class="svg-sub">another Pod</text>
      ${squares(590, pods)}
      <g class="entry" data-k="entry">
        <g class="box cp"><rect x="${EDGE_X - 48}" y="${USER.y + 2}" width="96" height="50" rx="12" /></g>
        <text x="${EDGE_X}" y="${USER.y + 32}" text-anchor="middle" class="svg-sub">a way in</text>
      </g>
      <text x="${EDGE_X}" y="${USER.y - 12}" text-anchor="middle" class="svg-big blocked" data-k="x">✕</text>`
  }

  return autoplay(lab, async (pause) => {
    build()
    const entry = svg.querySelector('[data-k=entry]')!
    const x = svg.querySelector('[data-k=x]')!
    caption(lab, 'Inside the cluster, another Pod calls http://web. It works.')
    await packet(svg, [{ x: SVC.x + SVC.w / 2, y: INSIDE.y }, { x: SVC.x + SVC.w / 2, y: SVC.y + SVC.h }, svcOut, { x: 604, y: 115 }], 1500)
    if (!(await pause(1000))) return
    caption(lab, 'A user on the internet tries the same…')
    await packet(svg, [{ x: USER.x + USER.w, y: svcIn.y }, { x: EDGE_X - 4, y: svcIn.y }], 900, 'down-packet')
    x.classList.add('show')
    caption(lab, '…and is stopped at the edge. The Service has no address out there.')
    if (!(await pause(2600))) return
    x.classList.remove('show')
    entry.classList.add('show')
    caption(lab, 'Add an entry point at the edge of the cluster…')
    if (!(await pause(1600))) return
    await packet(svg, [{ x: USER.x + USER.w, y: svcIn.y }, svcIn, svcOut, { x: 604, y: 58 }], 1800)
    caption(lab, '…and outside traffic reaches the Service, then the Pods.')
    await pause(2800)
  })
}
