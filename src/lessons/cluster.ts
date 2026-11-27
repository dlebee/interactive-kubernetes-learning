import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'

export const cluster: Lesson = {
  id: 'cluster',
  title: 'The Cluster',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Core concepts</span>
      <h1>The <span class="grad-text">Cluster</span></h1>
      <p class="lead">Orchestrating containers means running them <em>somewhere</em>. Kubernetes runs them on a
      group of machines that work together: a <strong>cluster</strong>.</p>

      <h2 id="cluster-hosts"><span class="step">1</span>Containers need hosts</h2>
      <p>Every container runs on a machine. In Kubernetes, a machine in the cluster is called a <strong>node</strong>.
      You <em>can</em> run everything on a single node. The problem: if that node dies, every container on it dies
      with it.</p>

      <section class="lab" id="lab-hosts">
        <div class="lab-head"><span class="badge">WATCH</span><strong>One host vs. three</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 640 250" role="img" aria-label="Animation: a single host dies and takes every container with it; with three hosts, containers move to the survivors"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout tip">
        <span class="callout-title">Why three?</span>
        With several nodes, losing one isn't an outage: its containers start again on the nodes that are left.
        Three is a common starting point, because you can lose one and keep running. This is called
        <strong>high availability</strong>. We'll come back to it later.
      </div>

      <h2 id="cluster-nodes"><span class="step">2</span>Two kinds of nodes</h2>
      <div class="cards">
        <div class="card" style="border-color:var(--nebula-violet)"><span class="icon">🧠</span><h4>System nodes</h4>
          <p>Host the <strong>API</strong> you talk to and the <strong>database</strong> that stores the cluster's state.
          Your containers don't run here.</p></div>
        <div class="card" style="border-color:var(--helm-blue)"><span class="icon">🖥️</span><h4>Worker nodes</h4>
          <p>Host your <strong>workloads</strong>: your containers. Need more room? Add more workers.</p></div>
      </div>
      <p>Together, the system nodes are called the <strong>control plane</strong>.</p>

      <h2 id="cluster-state"><span class="step">3</span>Talking to the control plane</h2>
      <p>You never log into a worker to start a container. You tell the <strong>control plane</strong> what you want,
      and it stores that as the <strong>desired state</strong>. The workers make sure that state is respected.</p>

      <section class="lab" id="lab-state">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Changing the desired state</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 680 370" role="img" aria-label="Animation: you send a desired number of containers to the control plane, it stores it, and worker nodes make it happen"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout tip">
        <span class="callout-title">What just happened?</span>
        Nobody touched a container directly. Only the <strong>desired state</strong> changed, and the cluster made
        reality match it. When a container crashed, nobody had to ask: reality no longer matched the desired state,
        so it was fixed. That loop (compare, then fix) is the heart of Kubernetes.
      </div>

      <p>Next: how do you actually talk to the control plane? With a command-line tool.</p>
    `
    const a = hostsLab($(root, '#lab-hosts'))
    const b = stateLab($(root, '#lab-state'))
    return () => {
      a()
      b()
    }
  },
}


/* --------------------------------------------------------------------------
   Animation 1: one host vs three
   -------------------------------------------------------------------------- */

function hostsLab(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const COUNT = 6
  let hostCount = 1
  let alive: boolean[] = []
  let ctrs: { id: number; host: number; down: boolean }[] = []

  const hostW = () => (hostCount === 1 ? 600 : 190)
  const hostX = (i: number) => (hostCount === 1 ? 20 : 20 + i * 210)

  function slot(c: (typeof ctrs)[number]) {
    const cols = hostCount === 1 ? 6 : 3
    const k = ctrs.filter((o) => o.host === c.host && o.id < c.id).length
    const cell = (hostW() - 20) / cols
    return { x: hostX(c.host) + 10 + (k % cols) * cell + (cell - 36) / 2, y: 105 + Math.floor(k / cols) * 52 }
  }

  function setup(n: number) {
    hostCount = n
    alive = Array(n).fill(true)
    ctrs = Array.from({ length: COUNT }, (_, id) => ({ id, host: id % n, down: false }))
    svg.innerHTML =
      alive
        .map(
          (_, i) => `<g class="host">
            <rect x="${hostX(i)}" y="40" width="${hostW()}" height="190" rx="16" />
            <text x="${hostX(i) + 16}" y="70" class="svg-sub">host ${i + 1}</text>
          </g>`,
        )
        .join('') + ctrs.map((c) => `<g class="ctr" data-id="${c.id}"><rect width="36" height="36" rx="8" /></g>`).join('')
    update()
  }

  function update() {
    for (const c of ctrs) {
      const el = svg.querySelector<SVGGElement>(`.ctr[data-id="${c.id}"]`)!
      const { x, y } = slot(c)
      el.style.transform = `translate(${x}px, ${y}px)`
      el.classList.toggle('down', c.down)
    }
    svg.querySelectorAll('.host').forEach((g, i) => g.classList.toggle('dead', !alive[i]))
    const up = ctrs.filter((c) => !c.down).length
    status(lab, `${up}/${COUNT} running`, up === COUNT ? 'teal' : up === 0 ? 'red' : 'amber')
  }

  function kill(h: number) {
    alive[h] = false
    ctrs.filter((c) => c.host === h).forEach((c) => (c.down = true))
    update()
  }

  function moveToSurvivors() {
    const survivors = alive.map((a, i) => (a ? i : -1)).filter((i) => i >= 0)
    for (const c of ctrs.filter((c) => c.down)) {
      c.host = survivors.sort((a, b) => ctrs.filter((o) => o.host === a).length - ctrs.filter((o) => o.host === b).length)[0]
      c.down = false
    }
    update()
  }

  return autoplay(lab, async (pause) => {
    setup(1)
    caption(lab, 'One host running all the containers.')
    if (!(await pause(2200))) return
    kill(0)
    caption(lab, 'The host dies, and every container dies with it. Total outage.')
    if (!(await pause(3000))) return
    setup(3)
    caption(lab, 'Now the same containers are spread over three hosts.')
    if (!(await pause(2200))) return
    kill(2)
    caption(lab, 'Host 3 dies. Its containers go down…')
    if (!(await pause(1600))) return
    moveToSurvivors()
    caption(lab, '…and start again on the hosts that are left. No outage.')
    await pause(3400)
  })
}

/* --------------------------------------------------------------------------
   Animation 2: you → control plane (desired state) → workers
   -------------------------------------------------------------------------- */

function stateLab(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  let desired = 3
  let workers: { id: number; down: boolean }[][] = []
  let nextId = 0

  const YOU = { x: 20, y: 45, w: 120, h: 70 }
  const CP = { x: 250, y: 30, w: 410, h: 100 }
  const W = (i: number) => ({ x: 20 + i * 220, y: 210, w: 200, h: 140 })
  const center = (b: { x: number; y: number; w: number; h: number }) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

  function build() {
    const cp = center(CP)
    svg.innerHTML = `
      <path class="wire" d="M${YOU.x + YOU.w} ${center(YOU).y} L${CP.x} ${center(YOU).y}" />
      ${[0, 1, 2].map((i) => `<path class="wire" d="M${cp.x} ${CP.y + CP.h} L${center(W(i)).x} ${W(i).y}" />`).join('')}
      <g class="box you">
        <rect x="${YOU.x}" y="${YOU.y}" width="${YOU.w}" height="${YOU.h}" rx="14" />
        <text x="${center(YOU).x}" y="${center(YOU).y + 5}" text-anchor="middle" class="svg-title">You</text>
      </g>
      <g class="box cp">
        <rect x="${CP.x}" y="${CP.y}" width="${CP.w}" height="${CP.h}" rx="16" />
        <text x="${CP.x + 18}" y="${CP.y + 28}" class="svg-sub">control plane</text>
        <text x="${CP.x + 18}" y="${CP.y + 70}" class="svg-big">desired: <tspan data-k="db"></tspan></text>
      </g>
      ${[0, 1, 2]
        .map(
          (i) => `<g class="box worker">
            <rect x="${W(i).x}" y="${W(i).y}" width="${W(i).w}" height="${W(i).h}" rx="16" />
            <text x="${W(i).x + 16}" y="${W(i).y + 26}" class="svg-sub">worker ${i + 1}</text>
            <g data-worker="${i}"></g>
          </g>`,
        )
        .join('')}`
  }

  function renderDb(flash: boolean) {
    svg.querySelector('[data-k=db]')!.textContent = String(desired)
    if (!flash) return
    const t = svg.querySelector('.svg-big')!
    t.classList.remove('flash')
    void (t as SVGElement).getBoundingClientRect()
    t.classList.add('flash')
  }

  function renderWorkers() {
    workers.forEach((list, i) => {
      const g = svg.querySelector(`[data-worker="${i}"]`)!
      const w = W(i)
      const existing = new Map([...g.children].map((el) => [Number((el as SVGElement).dataset.id), el as SVGGElement]))
      list.forEach((c, k) => {
        let el = existing.get(c.id)
        existing.delete(c.id)
        if (!el) {
          el = document.createElementNS(SVG_NS, 'g') as SVGGElement
          el.dataset.id = String(c.id)
          el.classList.add('ctr', 'pop')
          el.innerHTML = '<rect width="32" height="32" rx="8" />'
          g.append(el)
        }
        el.classList.toggle('down', c.down)
        el.style.transform = `translate(${w.x + 22 + (k % 4) * 42}px, ${w.y + 48 + Math.floor(k / 4) * 42}px)`
      })
      for (const el of existing.values()) {
        el.classList.add('vanish')
        setTimeout(() => el.remove(), 350)
      }
    })
    const actual = workers.flat().filter((c) => !c.down).length
    const synced = actual === desired
    status(lab, `desired ${desired} · running ${actual}`, synced ? 'teal' : 'amber')
  }

  async function packet(from: { x: number; y: number }, to: { x: number; y: number }, ms: number, cls = '') {
    const c = document.createElementNS(SVG_NS, 'circle')
    c.setAttribute('r', '6')
    c.setAttribute('class', `packet ${cls}`)
    svg.append(c)
    await c
      .animate([{ transform: `translate(${from.x}px, ${from.y}px)` }, { transform: `translate(${to.x}px, ${to.y}px)` }], {
        duration: ms,
        easing: 'ease-in-out',
        fill: 'forwards',
      })
      .finished.catch(() => {})
    c.remove()
  }

  function spread(n: number) {
    const per = [0, 1, 2].map((i) => Math.floor(n / 3) + (i < n % 3 ? 1 : 0))
    workers = workers.map((list, i) => {
      const keep = list.slice(0, per[i])
      while (keep.length < per[i]) keep.push({ id: nextId++, down: false })
      return keep
    })
    renderWorkers()
  }

  async function ask(n: number, pause: (ms: number) => Promise<boolean>) {
    caption(lab, `You tell the control plane: "I want ${n} containers."`)
    await packet({ x: YOU.x + YOU.w, y: center(YOU).y }, { x: CP.x, y: center(YOU).y }, 900)
    desired = n
    renderDb(true)
    renderWorkers()
    caption(lab, 'The control plane saves it as the desired state.')
    if (!(await pause(1500))) return false
    caption(lab, 'The workers see the change…')
    const cp = center(CP)
    await Promise.all([0, 1, 2].map((i) => packet({ x: cp.x, y: CP.y + CP.h }, { x: center(W(i)).x, y: W(i).y }, 900, 'down-packet')))
    spread(n)
    caption(lab, `…and make it happen: ${n} running.`)
    return pause(2200)
  }

  return autoplay(lab, async (pause) => {
    desired = 3
    workers = [[], [], []]
    build()
    renderDb(false)
    spread(3)
    caption(lab, 'The control plane holds the desired state: 3 containers. The workers run them.')
    if (!(await pause(2600))) return
    if (!(await ask(6, pause))) return
    const victim = workers[1][0]
    victim.down = true
    renderWorkers()
    caption(lab, 'A container crashes. Now reality doesn\'t match the desired state…')
    if (!(await pause(1800))) return
    workers[1] = workers[1].map((c) => (c === victim ? { id: nextId++, down: false } : c))
    renderWorkers()
    caption(lab, '…so it gets replaced automatically. Nobody had to ask.')
    if (!(await pause(2600))) return
    if (!(await ask(2, pause))) return
  })
}
