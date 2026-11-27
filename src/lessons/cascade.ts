import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

/** The cascading-failure part of the Requests & limits lesson. */
export const cascadeHtml = `
      <h2 id="cas-how"><span class="step">5</span>Without limits: the domino effect</h2>
      <p>Picture a DDoS attack, or just a very bad day. Your web Pods have no memory limits, so they grow with the
      traffic:</p>
      <ol>
        <li>One node runs out of memory. The system starts killing processes, sometimes the ones that keep the node
        itself running, and the node goes <strong>NotReady</strong>.</li>
        <li>Kubernetes does what it's built to do: it recreates those Pods on the remaining nodes.</li>
        <li>But the attack is still going. The moved Pods bring the same load with them, plus the load those nodes
        already had.</li>
        <li>The next node runs out of memory. Then the next.</li>
      </ol>

      <section class="lab" id="lab-cascade">
        <div class="lab-head"><span class="badge">WATCH</span><strong>The same attack, without and with limits</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 290" role="img" aria-label="Without limits, attack traffic fills worker 1's memory until it fails, its Pods move to the other nodes, and they fail in turn until no worker is left. With limits, the same attack makes some Pods restart, but every node stays healthy"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="cas-limits"><span class="step">6</span>What limits change</h2>
      <p>With memory limits, a Pod that grows too much is killed and restarted on its own: the damage stays
      <strong>inside that Pod</strong>. The node keeps its memory, the kubelet keeps running, and nothing needs to
      move. Your app has a bad day; your cluster doesn't.</p>
      <div class="callout tip">
        <span class="callout-title">Make limits the default</span>
        A <strong>LimitRange</strong> gives every container in a namespace default requests and limits, so a missing
        one doesn't slip through. A <strong>ResourceQuota</strong> caps the total a namespace can use.
      </div>
      <div class="callout warn">
        <span class="callout-title">Limits aren't DDoS protection</span>
        They keep a flood from killing the cluster. Stopping the flood is a job for rate limiting at your Ingress or
        Gateway, autoscaling, and your cloud's DDoS protection.
      </div>
`

async function packet(svg: SVGSVGElement, path: Pt[], ms: number, cls = '') {
  const c = document.createElementNS(SVG_NS, 'circle')
  c.setAttribute('r', '5')
  c.setAttribute('class', `packet ${cls}`)
  svg.append(c)
  await c
    .animate(
      path.map((p) => ({ transform: `translate(${p.x}px, ${p.y}px)` })),
      { duration: ms, easing: 'ease-in', fill: 'forwards' },
    )
    .finished.catch(() => {})
  c.remove()
}

export function cascadeAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const SRC = { x: 10, y: 112, w: 130, h: 64 }
  const NODE = (i: number) => ({ x: 190, y: 8 + i * 94, w: 460, h: 82 })
  const BAR = (i: number) => ({ x: NODE(i).x + 130, y: NODE(i).y + 46, w: 160, h: 14 })
  const srcOut: Pt = { x: SRC.x + SRC.w, y: SRC.y + 32 }
  const nodeIn = (i: number): Pt => ({ x: NODE(i).x, y: NODE(i).y + 41 })

  svg.innerHTML = `
    ${[0, 1, 2].map((i) => `<path class="wire" d="M${srcOut.x} ${srcOut.y} L${nodeIn(i).x} ${nodeIn(i).y}" />`).join('')}
    <g class="box you"><rect x="${SRC.x}" y="${SRC.y}" width="${SRC.w}" height="${SRC.h}" rx="12" /></g>
    <text x="${SRC.x + 65}" y="${SRC.y + 28}" text-anchor="middle" class="svg-sub">attack traffic</text>
    <text x="${SRC.x + 65}" y="${SRC.y + 46}" text-anchor="middle" class="svg-tiny" data-k="mode"></text>
    ${[0, 1, 2]
      .map(
        (i) => `<g class="host" data-n="${i}"><rect x="${NODE(i).x}" y="${NODE(i).y}" width="${NODE(i).w}" height="${NODE(i).h}" rx="14" /></g>
        <text x="${NODE(i).x + 16}" y="${NODE(i).y + 28}" class="svg-sub">worker-${i + 1}</text>
        <text x="${NODE(i).x + 16}" y="${NODE(i).y + 74}" class="svg-tiny" data-st="${i}"></text>
        <text x="${BAR(i).x}" y="${BAR(i).y - 8}" class="svg-tiny">memory</text>
        <rect class="bar bar-cap" x="${BAR(i).x}" y="${BAR(i).y}" width="${BAR(i).w}" height="${BAR(i).h}" rx="4" />
        <rect class="bar bar-pod" data-mem="${i}" x="${BAR(i).x}" y="${BAR(i).y}" width="0" height="${BAR(i).h}" rx="4" />
        <g data-pods="${i}"></g>`,
      )
      .join('')}`

  const q = (s: string) => svg.querySelector(s)!
  const mem = (i: number, frac: number, ms = 900) => {
    const el = q(`[data-mem="${i}"]`) as SVGRectElement
    el.style.transition = `width ${ms}ms ease, fill .3s`
    el.setAttribute('width', String(Math.min(1, frac) * BAR(i).w))
    el.classList.toggle('bar-bad', frac >= 0.95)
  }
  const pods = (i: number, n: number, bad: number[] = []) => {
    q(`[data-pods="${i}"]`).innerHTML = Array.from(
      { length: n },
      (_, k) => `<g class="ctr${bad.includes(k) ? ' down' : ''}" style="transform:translate(${NODE(i).x + 318 + k * 22}px,${NODE(i).y + 32}px)"><rect width="18" height="18" rx="5" /></g>`,
    ).join('')
  }
  const node = (i: number, t: string, dead = false) => {
    q(`[data-st="${i}"]`).textContent = t
    q(`[data-n="${i}"]`).classList.toggle('dead', dead)
  }
  const flood = (targets: number[]) =>
    Promise.all(targets.flatMap((i) => [0, 160, 320].map((d) => new Promise<void>((r) => setTimeout(() => packet(svg, [srcOut, nodeIn(i)], 700, 'down-packet').then(r), d)))))
  const start = (mode: string) => {
    q('[data-k=mode]').textContent = mode
    ;[0, 1, 2].forEach((i) => {
      node(i, 'Ready')
      mem(i, 0.35, 0)
      pods(i, 2)
    })
  }

  return autoplay(lab, async (pause) => {
    // --- without limits ---
    start('no memory limits')
    status(lab, '3 of 3 nodes ready', 'teal')
    caption(lab, 'Three healthy nodes, two web Pods each. No memory limits.')
    if (!(await pause(2200))) return
    caption(lab, 'An attack starts. With no limits, the web Pods grow with the traffic…')
    await flood([0, 1, 2])
    mem(0, 0.75)
    mem(1, 0.6)
    mem(2, 0.6)
    await flood([0, 1, 2])
    mem(0, 1)
    if (!(await pause(900))) return
    node(0, 'NotReady: out of memory', true)
    pods(0, 0)
    status(lab, '2 of 3 nodes ready', 'amber')
    caption(lab, 'worker-1 runs out of memory and goes NotReady.')
    if (!(await pause(1800))) return
    pods(1, 3)
    pods(2, 3)
    mem(1, 0.85)
    mem(2, 0.8)
    caption(lab, 'Its Pods are recreated on the other nodes, bringing the same load with them…')
    if (!(await pause(1400))) return
    await flood([1, 2])
    mem(1, 1)
    if (!(await pause(900))) return
    node(1, 'NotReady: out of memory', true)
    pods(1, 0)
    status(lab, '1 of 3 nodes ready', 'red')
    caption(lab, '…so worker-2 goes down next.')
    if (!(await pause(1600))) return
    pods(2, 6)
    mem(2, 1)
    await flood([2])
    node(2, 'NotReady: out of memory', true)
    pods(2, 0)
    status(lab, '0 of 3 nodes ready', 'red')
    caption(lab, 'Then the last one. No worker nodes left: a full outage, from one traffic spike.')
    if (!(await pause(3600))) return

    // --- with limits ---
    start('memory limits set')
    status(lab, '3 of 3 nodes ready', 'teal')
    caption(lab, 'Same cluster, same attack. This time, every container has a memory limit.')
    if (!(await pause(2400))) return
    await flood([0, 1, 2])
    mem(0, 0.7)
    mem(1, 0.65)
    mem(2, 0.65)
    await flood([0, 1, 2])
    pods(0, 2, [1])
    pods(1, 2, [0])
    node(0, 'Ready · 1 Pod OOMKilled, restarting')
    node(1, 'Ready · 1 Pod OOMKilled, restarting')
    caption(lab, 'Pods that hit their limit are OOMKilled and restart. The app is slower, some requests fail…')
    if (!(await pause(2400))) return
    pods(0, 2)
    pods(1, 2)
    node(0, 'Ready')
    node(1, 'Ready')
    caption(lab, '…but no node runs out of memory. All three stay Ready, and the cluster survives the attack.')
    await pause(3800)
  })
}
