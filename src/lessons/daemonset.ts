import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const daemonSet: Lesson = {
  id: 'daemonset',
  title: 'DaemonSets',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Workloads</span>
      <h1>The <span class="grad-text">DaemonSet</span></h1>
      <p class="lead">A Deployment runs a number of copies, wherever they fit. A <strong>DaemonSet</strong> runs
      exactly <strong>one Pod on every node</strong>, and keeps it that way as nodes come and go.</p>

      <h2 id="ds-why"><span class="step">1</span>One per node</h2>
      <p>Some things belong on every machine, not just somewhere in the cluster: a log collector reading each node's
      logs, a monitoring agent measuring each node, the network plugin wiring each node up.</p>

      <section class="lab" id="lab-ds">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A DaemonSet follows the nodes</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 260" role="img" aria-label="A DaemonSet puts one log collector Pod on each of three nodes. A fourth node joins and gets one automatically. A node is removed and its Pod goes with it"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="ds-yaml"><span class="step">2</span>The YAML</h2>
      <p>A log collector that reads every node's <code>/var/log</code>. There's no <code>replicas</code>: the number of
      nodes decides.</p>
      <pre>apiVersion: apps/v1
<span class="hl">kind: DaemonSet</span>
metadata:
  name: log-collector
spec:
  selector:
    matchLabels:
      app: log-collector
  template:
    metadata:
      labels:
        app: log-collector
    spec:
      containers:
        - name: fluent-bit
          image: cr.fluentbit.io/fluent/fluent-bit:3.2
          volumeMounts:
            - name: varlog
              mountPath: /var/log
              readOnly: true
      volumes:
        - name: varlog
          <span class="hl">hostPath:
            path: /var/log</span>         <span class="cm"># a folder on the node itself</span></pre>
      <p><code>hostPath</code> mounts a folder from the node into the Pod. That's exactly what a node agent needs, and
      exactly what regular apps should avoid.</p>

      <div class="callout tip">
        <span class="callout-title">Only some nodes?</span>
        Add a <code>nodeSelector</code> to the Pod template, and the DaemonSet only runs on nodes with those labels:
        for example, only nodes that have a GPU.
      </div>
      <p>Next: StatefulSets, for apps where every copy is different.</p>
    `
    return dsAnim($(root, '#lab-ds'))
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

/** One Pod per node: nodes join and leave, the DaemonSet follows. */
function dsAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const DS = { x: 10, y: 98, w: 160, h: 64 }
  const NODE = (i: number) => ({ x: 230, y: 8 + i * 62, w: 420, h: 50 })
  const dsOut: Pt = { x: DS.x + DS.w, y: DS.y + 32 }
  const agentAt = (i: number): Pt => ({ x: NODE(i).x + 380, y: NODE(i).y + 25 })
  // a few regular app Pods per node, to show the agent sits next to them
  const apps = [2, 1, 3, 1]

  svg.innerHTML = `
    ${[0, 1, 2, 3].map((i) => `<path class="wire entry" data-wire="${i}" d="M${dsOut.x} ${dsOut.y} L${NODE(i).x} ${NODE(i).y + 25}" />`).join('')}
    <g class="box cp"><rect x="${DS.x}" y="${DS.y}" width="${DS.w}" height="${DS.h}" rx="12" /></g>
    <text x="${DS.x + 16}" y="${DS.y + 28}" class="svg-sub">DaemonSet</text>
    <text x="${DS.x + 16}" y="${DS.y + 46}" class="svg-tiny">log-collector</text>
    ${[0, 1, 2, 3]
      .map(
        (i) => `<g class="entry" data-node="${i}">
          <g class="box worker"><rect x="${NODE(i).x}" y="${NODE(i).y}" width="${NODE(i).w}" height="${NODE(i).h}" rx="12" /></g>
          <text x="${NODE(i).x + 16}" y="${NODE(i).y + 30}" class="svg-sub">worker ${i + 1}</text>
          ${Array.from({ length: apps[i] }, (_, k) => `<g class="ctr" style="transform:translate(${NODE(i).x + 120 + k * 32}px,${NODE(i).y + 13}px)"><rect width="24" height="24" rx="6" /></g>`).join('')}
          <g class="entry" data-agent="${i}">
            <g class="ctr v2" style="transform:translate(${agentAt(i).x - 12}px,${agentAt(i).y - 12}px)"><rect width="24" height="24" rx="6" /></g>
            <text x="${agentAt(i).x - 20}" y="${agentAt(i).y + 4}" text-anchor="end" class="svg-tiny">log-collector</text>
          </g>
        </g>`,
      )
      .join('')}`

  const q = (s: string) => svg.querySelector(s)!
  const set = (s: string, on: boolean) => q(s).classList.toggle('show', on)
  const place = (i: number) => packet(svg, [dsOut, { x: NODE(i).x, y: NODE(i).y + 25 }, agentAt(i)], 900)

  return autoplay(lab, async (pause) => {
    for (const i of [0, 1, 2, 3]) {
      set(`[data-node="${i}"]`, i < 3)
      set(`[data-wire="${i}"]`, i < 3)
      set(`[data-agent="${i}"]`, false)
    }
    caption(lab, 'Three nodes, each running some app Pods.')
    if (!(await pause(2000))) return
    caption(lab, 'Create the DaemonSet: it puts one log collector on every node.')
    await Promise.all([0, 1, 2].map(place))
    ;[0, 1, 2].forEach((i) => set(`[data-agent="${i}"]`, true))
    if (!(await pause(2200))) return
    set('[data-node="3"]', true)
    set('[data-wire="3"]', true)
    caption(lab, 'A fourth node joins the cluster…')
    if (!(await pause(1400))) return
    await place(3)
    set('[data-agent="3"]', true)
    caption(lab, '…and gets its own log collector, without anyone asking.')
    if (!(await pause(2200))) return
    set('[data-node="1"]', false)
    set('[data-wire="1"]', false)
    caption(lab, 'Worker 2 is removed, and its collector goes with it. Still exactly one per node.')
    await pause(3000)
  })
}
