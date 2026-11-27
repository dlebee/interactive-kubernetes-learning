import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const service: Lesson = {
  id: 'service',
  title: 'Services',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Core concepts</span>
      <h1>The <span class="grad-text">Service</span></h1>
      <p class="lead">Pods come and go, with new names every time. So how does one app find another?
      With a <strong>Service</strong>: a stable name inside the cluster.</p>

      <h2 id="svc-what"><span class="step">1</span>A stable name</h2>
      <p>A Service is essentially an <strong>internal DNS name</strong>. Create a Service called <code>web</code>,
      and any Pod in the cluster can call <code>http://web</code>. The Service passes each request to one of the
      Pods it selects, by <strong>label</strong>.</p>
      <p>Most of the time, the Service uses the same label as a Deployment, so it reaches that Deployment's Pods:</p>

      <section class="lab" id="lab-svc">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Deployment → ReplicaSet → Pods ← Service</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 260" role="img" aria-label="A Deployment creates a ReplicaSet which creates 3 Pods labelled app=web. A Service named web selects those Pods, and requests to http://web are spread across them"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <pre>apiVersion: v1
kind: Service
metadata:
  name: web              <span class="cm"># the DNS name: http://web</span>
spec:
  <span class="hl">selector:
    app: web             <span class="cm"># send traffic to Pods with this label</span></span>
  ports:
    - port: 80           <span class="cm"># the port you call on the Service</span>
      targetPort: 80     <span class="cm"># the port the container listens on</span></pre>
      <p>When a Pod is replaced, the new one has the same label, so the Service finds it right away. Nobody has to
      update anything.</p>

      <h2 id="svc-labels"><span class="step">2</span>A Service points to labels, not to a Deployment</h2>
      <p>This part matters: a Service doesn't know about Deployments at all. It sends traffic to <em>any</em> Pod
      whose labels match its selector, wherever that Pod came from.</p>
      <p>So you can have two Deployments, each keeping its own Pods up with its <strong>own</strong> label, and one
      Service that reaches both through a <strong>shared</strong> label. For example, a few Pods of a new version
      (a <em>canary</em>) next to the current ones:</p>

      <section class="lab" id="lab-two">
        <div class="lab-head"><span class="badge">WATCH</span><strong>One Service, two Deployments</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 320" role="img" aria-label="Deployment web-stable selects track=stable, Deployment web-canary selects track=canary. All their Pods also have app=web, and the Service selects app=web, so it reaches Pods from both"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <p>The stable Deployment:</p>
      <pre>apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-stable
spec:
  replicas: 3
  selector:
    matchLabels:
      track: stable      <span class="cm"># its own label</span>
  template:
    metadata:
      labels:
        track: stable
        <span class="hl">app: web         <span class="cm"># shared label</span></span>
    spec:
      containers:
        - name: web
          image: nginx:1.27</pre>
      <p>The canary Deployment, with its own label and the new image:</p>
      <pre>apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-canary
spec:
  replicas: 1
  selector:
    matchLabels:
      track: canary      <span class="cm"># its own label</span>
  template:
    metadata:
      labels:
        track: canary
        <span class="hl">app: web         <span class="cm"># shared label</span></span>
    spec:
      containers:
        - name: web
          image: nginx:1.28</pre>
      <p>And the Service, which only cares about the shared label:</p>
      <pre>apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector:
    <span class="hl">app: web             <span class="cm"># matches Pods from both</span></span>
  ports:
    - port: 80
      targetPort: 80</pre>

      <div class="callout tip">
        <span class="callout-title">The one idea to remember</span>
        Deployments keep Pods running. Services find Pods by label. They are connected only through labels.
      </div>
      <p>Next: namespaces, for splitting one cluster into smaller spaces.</p>
    `
    const a = svcAnim($(root, '#lab-svc'))
    const b = twoAnim($(root, '#lab-two'))
    return () => {
      a()
      b()
    }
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

const suffix = () => Array.from({ length: 5 }, () => 'bcdfghjklmnpqrstvwxz2456789'[Math.floor(Math.random() * 27)]).join('')

/** Deployment → ReplicaSet → Pods ← Service, with requests spread across the Pods. */
function svcAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const POD = (i: number) => ({ x: 330, y: 30 + i * 74, w: 150, h: 54 })
  const SVC = { x: 520, y: 128, w: 130, h: 60 }
  const CLIENT = { x: 520, y: 14, w: 130, h: 54 }
  const podIn = (i: number): Pt => ({ x: POD(i).x + POD(i).w, y: POD(i).y + POD(i).h / 2 })

  function build(names: string[]) {
    svg.innerHTML = `
      <path class="wire" d="M150 158 L180 158" />
      ${[0, 1, 2].map((i) => `<path class="wire" d="M300 158 L${POD(i).x} ${POD(i).y + POD(i).h / 2}" />`).join('')}
      ${[0, 1, 2].map((i) => `<path class="wire svc-wire" d="M${SVC.x} ${SVC.y + SVC.h / 2} L${podIn(i).x} ${podIn(i).y}" />`).join('')}
      <path class="wire" d="M${CLIENT.x + CLIENT.w / 2} ${CLIENT.y + CLIENT.h} L${CLIENT.x + CLIENT.w / 2} ${SVC.y}" />
      <g class="box cp"><rect x="10" y="128" width="140" height="60" rx="12" /></g>
      <text x="80" y="154" text-anchor="middle" class="svg-sub">Deployment</text>
      <text x="80" y="174" text-anchor="middle" class="svg-tiny">web</text>
      <g class="box"><rect x="180" y="128" width="120" height="60" rx="12" /></g>
      <text x="240" y="154" text-anchor="middle" class="svg-sub">ReplicaSet</text>
      <text x="240" y="174" text-anchor="middle" class="svg-tiny">web-7d9f8c6b5</text>
      ${[0, 1, 2]
        .map((i) => {
          const p = POD(i)
          return `<g class="box pod sel" data-pod="${i}"><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="10" /></g>
            <text x="${p.x + 14}" y="${p.y + 23}" class="svg-tiny" data-name="${i}">…${names[i]}</text>
            <text x="${p.x + 14}" y="${p.y + 41}" class="svg-tiny">app=web</text>`
        })
        .join('')}
      <g class="box you"><rect x="${CLIENT.x}" y="${CLIENT.y}" width="${CLIENT.w}" height="${CLIENT.h}" rx="12" /></g>
      <text x="${CLIENT.x + 65}" y="${CLIENT.y + 23}" text-anchor="middle" class="svg-sub">another Pod</text>
      <text x="${CLIENT.x + 65}" y="${CLIENT.y + 41}" text-anchor="middle" class="svg-tiny">http://web</text>
      <g class="box svc" data-k="svc"><rect x="${SVC.x}" y="${SVC.y}" width="${SVC.w}" height="${SVC.h}" rx="12" /></g>
      <text x="${SVC.x + 65}" y="${SVC.y + 26}" text-anchor="middle" class="svg-sub">Service: web</text>
      <text x="${SVC.x + 65}" y="${SVC.y + 45}" text-anchor="middle" class="svg-tiny">selector app=web</text>`
  }

  const pods = () => [...svg.querySelectorAll('[data-pod]')]
  const request = async (i: number) => {
    const top: Pt = { x: CLIENT.x + CLIENT.w / 2, y: CLIENT.y + CLIENT.h }
    const mid: Pt = { x: SVC.x, y: SVC.y + SVC.h / 2 }
    await packet(svg, [top, { x: top.x, y: SVC.y + 20 }, mid, podIn(i)], 1500)
  }

  return autoplay(lab, async (pause) => {
    const names = [suffix(), suffix(), suffix()]
    build(names)
    caption(lab, 'The Deployment and its ReplicaSet keep 3 Pods running, each labelled app=web.')
    if (!(await pause(2600))) return
    svg.querySelector('[data-k=svc]')!.classList.add('on')
    pods().forEach((p) => p.classList.add('match'))
    svg.querySelectorAll('.svc-wire').forEach((w) => w.classList.add('on'))
    caption(lab, 'The Service named web selects every Pod with app=web.')
    if (!(await pause(2400))) return
    caption(lab, 'Another Pod calls http://web. Each request goes to one of the matching Pods.')
    for (const i of [0, 2, 1]) {
      await request(i)
      if (!(await pause(250))) return
    }
    if (!(await pause(800))) return
    const pod = pods()[1]
    pod.classList.remove('match')
    pod.classList.add('dim')
    caption(lab, 'A Pod is replaced…')
    if (!(await pause(1400))) return
    svg.querySelector('[data-name="1"]')!.textContent = `…${suffix()}`
    pod.classList.remove('dim')
    pod.classList.add('match')
    caption(lab, '…new name, same label. The Service picks it up on its own.')
    if (!(await pause(1000))) return
    await request(1)
    await pause(2600)
  })
}

/** Two Deployments with their own labels, one Service selecting the shared app=web label. */
function twoAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const STABLE = { x: 10, y: 14, w: 370, h: 150 }
  const CANARY = { x: 400, y: 14, w: 250, h: 150 }
  const SVC = { x: 255, y: 236, w: 150, h: 64 }
  const CLIENT = { x: 10, y: 240, w: 150, h: 56 }
  const stablePods: Pt[] = [0, 1, 2].map((k) => ({ x: STABLE.x + 40 + k * 52, y: 78 }))
  const canaryPods: Pt[] = [{ x: CANARY.x + 40, y: 78 }]
  const center = (p: Pt): Pt => ({ x: p.x + 16, y: p.y + 16 })

  const dep = (b: typeof STABLE, name: string, track: string, k: string, pts: Pt[], v2: boolean) => `
    <g class="box sel" data-dep="${k}"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="14" /></g>
    <text x="${b.x + 20}" y="${b.y + 30}" class="svg-sub">Deployment: ${name}</text>
    <text x="${b.x + 20}" y="${b.y + 50}" class="svg-tiny" data-sel="${k}">selector ${track}</text>
    ${pts.map((p) => `<g class="ctr${v2 ? ' v2' : ''}" style="transform:translate(${p.x}px,${p.y}px)"><rect width="32" height="32" rx="8" /></g>`).join('')}
    <text x="${b.x + 20}" y="${b.y + 132}" class="svg-tiny">Pods: <tspan data-own="${k}">${track}</tspan>, <tspan data-shared="${k}">app=web</tspan></text>`

  function build() {
    svg.innerHTML = `
      <path class="wire svc-wire" d="M${SVC.x + 50} ${SVC.y} L${STABLE.x + 190} ${STABLE.y + STABLE.h}" />
      <path class="wire svc-wire" d="M${SVC.x + 100} ${SVC.y} L${CANARY.x + 120} ${CANARY.y + CANARY.h}" />
      <path class="wire" d="M${CLIENT.x + CLIENT.w} ${SVC.y + 32} L${SVC.x} ${SVC.y + 32}" />
      ${dep(STABLE, 'web-stable', 'track=stable', 's', stablePods, false)}
      ${dep(CANARY, 'web-canary', 'track=canary', 'c', canaryPods, true)}
      <g class="box you"><rect x="${CLIENT.x}" y="${CLIENT.y}" width="${CLIENT.w}" height="${CLIENT.h}" rx="12" /></g>
      <text x="${CLIENT.x + 75}" y="${CLIENT.y + 24}" text-anchor="middle" class="svg-sub">another Pod</text>
      <text x="${CLIENT.x + 75}" y="${CLIENT.y + 42}" text-anchor="middle" class="svg-tiny">http://web</text>
      <g class="box svc" data-k="svc"><rect x="${SVC.x}" y="${SVC.y}" width="${SVC.w}" height="${SVC.h}" rx="12" /></g>
      <text x="${SVC.x + 75}" y="${SVC.y + 28}" text-anchor="middle" class="svg-sub">Service: web</text>
      <text x="${SVC.x + 75}" y="${SVC.y + 47}" text-anchor="middle" class="svg-tiny">selector <tspan class="tag-shared">app=web</tspan></text>`
  }

  const mark = (sel: string, on: boolean, cls: string) => svg.querySelectorAll(sel).forEach((el) => el.classList.toggle(cls, on))

  return autoplay(lab, async (pause) => {
    build()
    caption(lab, 'Two Deployments. Each one keeps its own Pods up, using its own label.')
    mark('[data-own], [data-sel]', true, 'tag-own')
    mark('[data-dep]', true, 'match')
    if (!(await pause(3000))) return
    mark('[data-own], [data-sel]', false, 'tag-own')
    mark('[data-dep]', false, 'match')
    mark('[data-shared]', true, 'tag-shared')
    caption(lab, 'But all their Pods also share one label: app=web.')
    if (!(await pause(2600))) return
    svg.querySelector('[data-k=svc]')!.classList.add('on')
    mark('.svc-wire', true, 'on')
    caption(lab, 'The Service selects app=web, so it reaches the Pods of both Deployments.')
    if (!(await pause(2400))) return
    const from: Pt = { x: CLIENT.x + CLIENT.w, y: SVC.y + 32 }
    const mid: Pt = { x: SVC.x + SVC.w / 2, y: SVC.y }
    const targets = [center(stablePods[0]), center(canaryPods[0]), center(stablePods[2]), center(stablePods[1])]
    caption(lab, 'Most requests land on stable, some on the canary: an easy way to try a new version on a bit of traffic.')
    for (const [n, t] of targets.entries()) {
      await packet(svg, [from, { x: SVC.x, y: from.y }, mid, t], 1400, n === 1 ? 'canary-packet' : '')
      if (!(await pause(200))) return
    }
    await pause(3000)
  })
}
