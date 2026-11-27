import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { board } from '../ui/board.ts'

export const podAffinity: Lesson = {
  id: 'podaffinity',
  title: 'Pod affinity & anti-affinity',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Where Pods run</span>
      <h1>Pod <span class="grad-text">affinity</span> & anti-affinity</h1>
      <p class="lead">Node affinity looks at the node's labels. <strong>Pod affinity</strong> looks at which
      <em>Pods</em> already run there: "put me next to the cache", or "keep me away from my own copies".</p>

      <h2 id="pa-anti"><span class="step">1</span>Anti-affinity: spread your replicas</h2>
      <p>Three replicas on one node means one node failure takes them all down. Pod anti-affinity tells the scheduler
      to keep them apart:</p>
      <pre>apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      affinity:
        <span class="hl">podAntiAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
            - labelSelector:
                matchLabels:
                  app: web</span>                          <span class="cm"># stay away from web Pods…</span>
              <span class="hl">topologyKey: kubernetes.io/hostname</span>   <span class="cm"># …on the same node</span>
      containers:
        - name: web
          image: nginx:1.27</pre>
      <p>The <strong>topologyKey</strong> says what "the same place" means. With
      <code>kubernetes.io/hostname</code> it's the same node. With <code>topology.kubernetes.io/zone</code> it's the
      same zone, to survive a whole zone going down.</p>

      <section class="lab" id="lab-pa">
        <div class="lab-head"><span class="badge">WATCH</span><strong>One web Pod per node</strong></div>
        <div class="lab-body">
          <svg class="viz" role="img" aria-label="Three web replicas land on three different nodes. A fourth replica with a required anti-affinity has nowhere to go and stays Pending. With a preferred rule, it doubles up on a node instead"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>Like node affinity, there's a <code>preferred…</code> version: spread if you can, double up if you must.
      That's usually the safer choice for a Deployment you might scale past your node count.</p>

      <h2 id="pa-ha"><span class="step">2</span>Three replicas isn't HA on its own</h2>
      <p>Setting <code>replicas: 3</code> feels safe. But nothing stops the scheduler from putting all three on the
      same node, and then one node failure takes them all down. Anti-affinity is what makes three replicas
      <strong>really</strong> highly available:</p>

      <section class="lab" id="lab-ha">
        <div class="lab-head"><span class="badge">WATCH</span><strong>The same node failure, with and without anti-affinity</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 200" role="img" aria-label="Left: three replicas all on worker 1, which dies, leaving none. Right: one replica per node; worker 1 dies and two of three keep running"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <p>This matters most for the things everything else depends on:</p>
      <ul>
        <li><strong>Databases.</strong> A StatefulSet with a primary and two replicas only survives a node failure
        if they're on different nodes, or better, different zones.</li>
        <li><strong>Ingress controllers.</strong> All outside traffic goes through them. If every controller Pod sits
        on one node, that node is your whole front door.</li>
        <li><strong>Anything you scaled for safety.</strong> Even with a preferred rule, the scheduler spreads Pods
        when it can, so you don't end up with too many on the same worker node.</li>
      </ul>

      <h2 id="pa-affinity"><span class="step">3</span>Affinity: stay close</h2>
      <p>The opposite: run a cache on the same node as the app that uses it, so they talk without leaving the
      machine:</p>
      <pre>apiVersion: apps/v1
kind: Deployment
metadata:
  name: cache
spec:
  replicas: 3
  selector:
    matchLabels:
      app: cache
  template:
    metadata:
      labels:
        app: cache
    spec:
      affinity:
        <span class="hl">podAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
            - labelSelector:
                matchLabels:
                  app: web</span>                          <span class="cm"># go where web Pods are…</span>
              <span class="hl">topologyKey: kubernetes.io/hostname</span>   <span class="cm"># …on the same node</span>
      containers:
        - name: cache
          image: redis:7</pre>

      <div class="callout tip">
        <span class="callout-title">Just want things spread evenly?</span>
        <strong>topologySpreadConstraints</strong> is a simpler tool for that: "keep the number of web Pods per zone
        within 1 of each other". Anti-affinity is all or nothing per node; spread constraints balance.
      </div>
      <p>Next: packaging apps with Helm.</p>
    `
    const a = paAnim($(root, '#lab-pa'))
    const b = haAnim($(root, '#lab-ha'))
    return () => {
      a()
      b()
    }
  },
}

function paAnim(lab: HTMLElement): () => void {
  const b = board($<SVGSVGElement>(lab, 'svg'), [
    { name: 'worker-1', labels: [] },
    { name: 'worker-2', labels: [] },
    { name: 'worker-3', labels: [] },
  ])
  return autoplay(lab, async (pause) => {
    b.reset()
    for (const i of [0, 1, 2]) {
      b.pod(`web #${i + 1}`, 'anti-affinity: app=web')
      b.allow([0, 1, 2].filter((n) => n >= i))
      caption(lab, i === 0 ? 'The first web replica can go anywhere.' : `Replica ${i + 1} avoids nodes that already run a web Pod.`)
      if (!(await pause(1200))) return
      await b.place(i)
      if (!(await pause(600))) return
    }
    caption(lab, 'Three replicas, three nodes. Losing one node only loses one replica.')
    if (!(await pause(2200))) return
    b.pod('web #4', 'required anti-affinity')
    b.allow([])
    caption(lab, 'Scale to 4 with a required rule: every node already has a web Pod…')
    if (!(await pause(1400))) return
    b.pending()
    caption(lab, '…so the 4th stays Pending.')
    if (!(await pause(2200))) return
    b.pod('web #4', 'preferred anti-affinity')
    b.allow([0, 1, 2])
    caption(lab, 'With a preferred rule instead, it doubles up on a node rather than wait.')
    if (!(await pause(1200))) return
    await b.place(0)
    await pause(3000)
  })
}

/** Side by side: all replicas on one node vs. spread, then that node dies. */
function haAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const PANELS = [
    { x: 10, title: 'without anti-affinity', spread: [3, 0, 0] },
    { x: 340, title: 'with anti-affinity', spread: [1, 1, 1] },
  ]
  const NODE = (px: number, i: number) => ({ x: px + i * 104, y: 30, w: 92, h: 110 })
  svg.innerHTML = PANELS.map(
    (p, pi) => `
    <text x="${p.x}" y="18" class="svg-tiny">${p.title}</text>
    ${[0, 1, 2]
      .map((i) => {
        const n = NODE(p.x, i)
        const pods = Array.from({ length: p.spread[i] }, (_, k) => `<g class="ctr" data-ha="${pi}-${i}" style="transform:translate(${n.x + 33}px,${n.y + 34 + k * 24}px)"><rect width="22" height="20" rx="5" /></g>`).join('')
        return `<g class="host" data-hn="${pi}-${i}"><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="12" /></g>
          <text x="${n.x + n.w / 2}" y="${n.y + 22}" text-anchor="middle" class="svg-tiny">worker-${i + 1}</text>${pods}`
      })
      .join('')}
    <text x="${p.x + 150}" y="172" text-anchor="middle" class="label" data-up="${pi}"></text>`,
  ).join('')

  const q = (s: string) => svg.querySelector(s)!
  const kill = (on: boolean) =>
    [0, 1].forEach((pi) => {
      q(`[data-hn="${pi}-0"]`).classList.toggle('dead', on)
      svg.querySelectorAll(`[data-ha="${pi}-0"]`).forEach((el) => el.classList.toggle('down', on))
    })

  return autoplay(lab, async (pause) => {
    kill(false)
    q('[data-up="0"]').textContent = '3 of 3 running'
    q('[data-up="1"]').textContent = '3 of 3 running'
    caption(lab, 'Both have 3 replicas. On the left, the scheduler happened to put them all on worker-1.')
    if (!(await pause(2800))) return
    kill(true)
    caption(lab, 'worker-1 dies…')
    if (!(await pause(1200))) return
    q('[data-up="0"]').textContent = '0 of 3 running: outage'
    q('[data-up="1"]').textContent = '2 of 3 running'
    caption(lab, '…on the left, everything is down. On the right, two replicas keep serving.')
    await pause(3800)
  })
}
