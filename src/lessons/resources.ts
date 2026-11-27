import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'
import { cascadeHtml, cascadeAnim } from './cascade.ts'

export const resources: Lesson = {
  id: 'resources',
  title: 'Requests & limits',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1>Requests & <span class="grad-text">limits</span></h1>
      <p class="lead">Every node has a fixed amount of CPU and memory. <strong>Requests</strong> tell Kubernetes how
      much a container needs. <strong>Limits</strong> say how much it may ever use.</p>

      <h2 id="res-alloc"><span class="step">1</span>Not all of a node is yours</h2>
      <p>A worker node needs some of its own resources just to work: the operating system, the kubelet and container
      runtime that run your Pods, and a safety buffer so the node never runs completely dry. What's left is called
      <strong>allocatable</strong>, and that's all your Pods get to share.</p>

      <section class="lab" id="lab-alloc">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Capacity, allocatable, and requests</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 190" role="img" aria-label="A node with 16 GiB of memory. Parts are reserved for the OS, the kubelet and an eviction buffer, leaving about 14 GiB allocatable. Pod requests fill the allocatable part, and a Pod requesting more than what's left stays Pending"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>The scheduler only counts <strong>requests</strong>, not what Pods actually use. A node can be nearly idle
      and still "full" if its Pods requested a lot. To compare your requests with real usage, use
      <a href="#/cli-look#look-top"><code>kubectl top</code></a>.</p>

      <h2 id="res-yaml"><span class="step">2</span>Setting them</h2>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: web
      image: nginx:1.27
      <span class="hl">resources:
        requests:
          cpu: 250m</span>          <span class="cm"># a quarter of a CPU core, reserved for it</span>
          <span class="hl">memory: 256Mi
        limits:
          cpu: "1"</span>           <span class="cm"># one core at most: slowed down past this</span>
          <span class="hl">memory: 512Mi</span>     <span class="cm"># 512 MiB at most: killed past this</span></pre>
      <p>CPU is counted in cores: <code>1</code> is one core, <code>500m</code> ("500 millicores") is half of one.
      Memory uses <code>Mi</code> and <code>Gi</code>.</p>

      <h2 id="res-squeeze"><span class="step">3</span>Limits let you squeeze more in. Requests don't.</h2>
      <p>The scheduler adds up <strong>requests</strong> to decide what fits. It never looks at
      <strong>limits</strong>. That difference is a dial you control:</p>
      <ul>
        <li><strong>Requests = limits.</strong> Every Pod reserves its worst case. Safe, but most of that memory sits
        unused, and fewer Pods fit on each node.</li>
        <li><strong>Requests below limits.</strong> Each Pod reserves what it <em>usually</em> needs, and may burst up
        to its limit. More Pods fit. The node is <strong>overcommitted</strong>: their limits add up to more than it
        has, betting they won't all burst at once.</li>
      </ul>
      <section class="lab" id="lab-squeeze">
        <div class="lab-head"><span class="badge">WATCH</span><strong>The same node, two ways to set requests</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 200" role="img" aria-label="With requests equal to limits of 5 GiB, only 2 Pods fit in 13.9 GiB allocatable. With requests of 3 GiB and limits of 5 GiB, 4 Pods fit, and their limits add up to 20 GiB, more than the node has"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>Overcommitting is normal and usually fine: it's how clusters stay affordable. The bet only goes wrong when
      everything bursts together, like during an attack. Then limits are what keep it from getting worse.</p>

      <h2 id="res-mem-cpu"><span class="step">4</span>Memory is obvious. CPU isn't.</h2>
      <p>Going over a limit doesn't do the same thing for both:</p>
      <section class="lab" id="lab-usage">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Hitting a memory limit vs. a CPU limit</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 200" role="img" aria-label="Memory use climbs past the request up to the limit, and the container is OOMKilled and restarted. CPU use climbs to its limit and stays flat there: the container is throttled and responses get slower"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <div class="cards">
        <div class="card">
          <h4>Memory over the limit</h4>
          <p>Memory can't be taken back from a process, so the container is killed: <strong>OOMKilled</strong>
          (out of memory). It restarts, and if it keeps happening, you'll see <code>CrashLoopBackOff</code>.</p>
        </div>
        <div class="card">
          <h4>CPU over the limit</h4>
          <p>CPU time can just be handed out more slowly, so the container is <strong>throttled</strong>: nothing
          crashes, everything gets slower. Requests take longer, timeouts creep in, and it's easy to miss.</p>
        </div>
      </div>

      <div class="callout warn">
        <span class="callout-title">CPU limits are slow, but not optional</span>
        Because throttling hurts latency, some teams skip CPU limits. That's a trade-off, not a free pass: without
        one, a single busy Pod can take every spare cycle on the node. Set CPU limits generously, watch for
        throttling, and raise them when you see it. And always set memory limits: here's why.
      </div>
${cascadeHtml}
      <p>Next: probes, how Kubernetes knows a container is really healthy.</p>
    `
    const a = allocAnim($(root, '#lab-alloc'))
    const b = usageAnim($(root, '#lab-usage'))
    const c = squeezeAnim($(root, '#lab-squeeze'))
    const d = cascadeAnim($(root, '#lab-cascade'))
    return () => {
      a()
      b()
      c()
      d()
    }
  },
}

/** A 16 GiB node: reservations appear, then Pod requests fill the allocatable part. */
function allocAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const X0 = 20
  const W = 620
  const GI = W / 16 // pixels per GiB
  const seg = (k: string, x: number, w: number, cls: string, label: string) => `
    <g class="entry" data-seg="${k}">
      <rect class="bar ${cls}" x="${x}" y="60" width="${w}" height="44" rx="6" />
      <text x="${x + w / 2}" y="87" text-anchor="middle" class="svg-tiny bar-text">${label}</text>
    </g>`
  const reserved = [
    ['os', 0, 0.8, 'bar-sys', ''],
    ['kubelet', 0.8, 0.8, 'bar-sys', ''],
    ['evict', 1.6, 0.5, 'bar-buffer', ''],
  ] as const
  const pods = [
    ['web', 2.1, 2, 'web 2Gi'],
    ['db', 4.1, 6, 'db 6Gi'],
    ['cache', 10.1, 3, 'cache 3Gi'],
  ] as const
  svg.innerHTML = `
    <text x="${X0}" y="30" class="svg-sub">worker-1 · memory</text>
    <text x="${X0 + W}" y="30" text-anchor="end" class="svg-tiny" data-k="free"></text>
    <rect class="bar bar-cap" x="${X0}" y="60" width="${W}" height="44" rx="6" />
    <g class="entry" data-seg="resv-label">
      <text x="${X0}" y="52" class="svg-tiny">reserved: OS, kubelet, buffer</text>
    </g>
    ${reserved.map(([k, s, w, c, l]) => seg(k, X0 + s * GI, w * GI, c, l)).join('')}
    ${pods.map(([k, s, w, l]) => seg(k, X0 + s * GI + 1, w * GI - 2, 'bar-pod', l)).join('')}
    <g class="entry" data-seg="alloc">
      <path class="wire" d="M${X0 + 2.1 * GI} 118 L${X0 + 2.1 * GI} 128 L${X0 + W} 128 L${X0 + W} 118" />
      <text x="${X0 + (2.1 + 16) / 2 * GI}" y="146" text-anchor="middle" class="svg-tiny tag-shared">allocatable: about 13.9 GiB</text>
    </g>
    <text x="${X0}" y="178" class="label" data-k="pending"></text>`

  const show = (k: string, on: boolean) => svg.querySelector(`[data-seg="${k}"]`)!.classList.toggle('show', on)
  const free = (t: string) => (svg.querySelector('[data-k=free]')!.textContent = t)
  const pend = (t: string) => (svg.querySelector('[data-k=pending]')!.textContent = t)

  return autoplay(lab, async (pause) => {
    ;['os', 'kubelet', 'evict', 'resv-label', 'alloc', 'web', 'db', 'cache'].forEach((k) => show(k, false))
    free('capacity: 16 GiB')
    pend('')
    caption(lab, 'A worker node with 16 GiB of memory…')
    if (!(await pause(1800))) return
    for (const [k] of reserved) {
      show(k, true)
      if (!(await pause(500))) return
    }
    show('resv-label', true)
    caption(lab, '…but the OS, the kubelet and a safety buffer come first.')
    if (!(await pause(1800))) return
    show('alloc', true)
    caption(lab, 'What\'s left is allocatable: the part your Pods share.')
    if (!(await pause(2000))) return
    let left = 13.9
    for (const [k, , w] of pods) {
      show(k, true)
      left -= w
      free(`${left.toFixed(1)} GiB left to request`)
      caption(lab, `The scheduler adds up requests: ${k} asks for ${w} GiB.`)
      if (!(await pause(1300))) return
    }
    pend('new Pod requests 4Gi → Pending: only 2.9 GiB left')
    caption(lab, 'A Pod asking for 4 GiB doesn\'t fit anymore, even if the others are barely using theirs.')
    await pause(3600)
  })
}

/** Two gauges: memory climbs to the limit and is OOMKilled; CPU climbs to the limit and is throttled. */
function usageAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const X0 = 140
  const W = 480
  const gauge = (k: string, y: number, title: string, req: number, lim: number, reqL: string, limL: string) => `
    <text x="10" y="${y + 26}" class="svg-sub">${title}</text>
    <rect class="bar bar-cap" x="${X0}" y="${y}" width="${W}" height="40" rx="6" />
    <rect class="bar bar-pod" data-use="${k}" x="${X0}" y="${y}" width="0" height="40" rx="6" />
    <path class="gauge-mark" d="M${X0 + req * W} ${y - 6} L${X0 + req * W} ${y + 46}" />
    <text x="${X0 + req * W}" y="${y - 10}" text-anchor="middle" class="svg-tiny">request ${reqL}</text>
    <path class="gauge-mark limit" d="M${X0 + lim * W} ${y - 6} L${X0 + lim * W} ${y + 46}" />
    <text x="${X0 + lim * W}" y="${y - 10}" text-anchor="middle" class="svg-tiny">limit ${limL}</text>
    <text x="${X0 + 12}" y="${y + 25}" class="label" data-state="${k}"></text>`
  svg.innerHTML = gauge('mem', 30, 'memory', 0.3, 0.6, '256Mi', '512Mi') + gauge('cpu', 130, 'CPU', 0.25, 0.75, '250m', '1')

  const use = (k: string, frac: number, ms = 600) => {
    const el = svg.querySelector<SVGRectElement>(`[data-use="${k}"]`)!
    el.style.transition = `width ${ms}ms linear, fill .3s`
    el.setAttribute('width', String(frac * W))
  }
  const state = (k: string, t: string, bad = false) => {
    const el = svg.querySelector(`[data-state="${k}"]`)!
    el.textContent = t
    el.classList.toggle('blocked-text', bad)
    svg.querySelector(`[data-use="${k}"]`)!.classList.toggle('bar-bad', bad)
  }

  return autoplay(lab, async (pause) => {
    use('mem', 0.1, 0)
    use('cpu', 0.1, 0)
    state('mem', '')
    state('cpu', '')
    caption(lab, 'Traffic grows. Memory use climbs past the request, toward the limit…')
    use('mem', 0.45, 1500)
    use('cpu', 0.5, 1500)
    if (!(await pause(1700))) return
    use('mem', 0.6, 1200)
    if (!(await pause(1300))) return
    state('mem', 'OOMKilled', true)
    caption(lab, '…and hits it: the container is OOMKilled, then restarted.')
    if (!(await pause(1600))) return
    use('mem', 0.08, 300)
    state('mem', 'restarted (restarts: 1)')
    if (!(await pause(1400))) return
    caption(lab, 'CPU climbs to its limit too, but nothing gets killed…')
    use('cpu', 0.75, 1200)
    if (!(await pause(1400))) return
    state('cpu', 'throttled: responses 120ms → 900ms', true)
    caption(lab, '…it\'s throttled. It stays flat at the limit, and every response gets slower.')
    await pause(3600)
  })
}

/** requests = limits fits 2 Pods; requests < limits fits 4, overcommitting the node. */
function squeezeAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const X0 = 20
  const NODE_W = 400 // 16 GiB
  const GI = NODE_W / 16
  const ALLOC0 = X0 + 2.1 * GI
  svg.innerHTML = `
    <text x="${X0}" y="24" class="svg-sub">worker-1 · memory requests</text>
    <text x="${X0 + NODE_W}" y="24" text-anchor="end" class="svg-tiny">16 GiB</text>
    <rect class="bar bar-cap" x="${X0}" y="40" width="${NODE_W}" height="40" rx="6" />
    <rect class="bar bar-sys" x="${X0}" y="40" width="${2.1 * GI}" height="40" rx="6" />
    <g data-k="req"></g>
    <text x="${X0}" y="106" class="svg-tiny">their limits</text>
    <g data-k="lim"></g>
    <path class="gauge-mark limit" d="M${X0 + NODE_W} 32 L${X0 + NODE_W} 170" />
    <text x="${X0 + NODE_W + 6}" y="160" class="svg-tiny">end of the node</text>
    <text x="${X0}" y="190" class="label" data-k="note"></text>`

  const q = (s: string) => svg.querySelector(s)!
  const draw = (n: number, req: number, lim: number, fitted: number) => {
    q('[data-k=req]').innerHTML = Array.from({ length: n }, (_, i) => {
      const x = ALLOC0 + i * req * GI
      const ok = i < fitted
      return `<rect class="bar ${ok ? 'bar-pod' : 'bar-bad'}" x="${x + 1}" y="44" width="${req * GI - 2}" height="32" rx="4" />
        <text x="${x + (req * GI) / 2}" y="64" text-anchor="middle" class="svg-tiny bar-text">${ok ? `pod ${i + 1}` : 'Pending'}</text>`
    }).join('')
    q('[data-k=lim]').innerHTML = Array.from({ length: Math.min(n, fitted) }, (_, i) => {
      const x = ALLOC0 + i * lim * GI
      const w = lim * GI - 2
      return `<rect class="bar bar-buffer" x="${x + 1}" y="114" width="${w}" height="16" rx="4" />`
    }).join('')
  }

  return autoplay(lab, async (pause) => {
    draw(0, 5, 5, 0)
    q('[data-k=note]').textContent = ''
    status(lab, 'requests = limits = 5Gi', 'teal')
    caption(lab, 'Requests equal limits: every Pod reserves its worst case, 5 GiB.')
    if (!(await pause(1600))) return
    for (const n of [1, 2, 3]) {
      draw(n, 5, 5, 2)
      if (!(await pause(800))) return
    }
    q('[data-k=note]').textContent = 'only 2 Pods fit (13.9 GiB allocatable)'
    caption(lab, 'Only 2 Pods fit. The third stays Pending, though the others mostly use far less.')
    if (!(await pause(3000))) return
    draw(0, 3, 5, 0)
    q('[data-k=note]').textContent = ''
    status(lab, 'requests 3Gi · limits 5Gi', 'amber')
    caption(lab, 'Now each Pod requests 3 GiB, what it usually uses, with a 5 GiB limit for bursts.')
    if (!(await pause(1800))) return
    for (const n of [1, 2, 3, 4]) {
      draw(n, 3, 5, 4)
      if (!(await pause(700))) return
    }
    q('[data-k=note]').textContent = '4 Pods fit · their limits add up to 20 GiB > 16 GiB'
    caption(lab, 'Four Pods fit. Their limits add up to more than the node has: it\'s overcommitted.')
    await pause(3800)
  })
}
