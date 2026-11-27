import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const nodePort: Lesson = {
  id: 'nodeport',
  title: 'NodePort Service',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Getting traffic in</span>
      <h1>The <span class="grad-text">NodePort</span> Service</h1>
      <p class="lead">The most basic way in: open the same port on <strong>every worker node</strong>, and send
      whatever arrives there to the Service.</p>

      <h2 id="np-yaml"><span class="step">1</span>One port, every node</h2>
      <pre>apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  <span class="hl">type: NodePort</span>
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 80
      <span class="hl">nodePort: 30080</span>      <span class="cm"># optional, 30000 to 32767</span></pre>
      <p>Now every worker node listens on port <code>30080</code>. Call any node's address on that port, and you
      reach the Service.</p>

      <h2 id="np-flow"><span class="step">2</span>Any node will do</h2>
      <section class="lab" id="lab-np">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Port 30080 on every node</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 260" role="img" aria-label="A user calls port 30080 on worker 2, which runs no web Pod; the request is forwarded to a web Pod on worker 3. Then a call to worker 1 lands on its own Pod"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="np-why"><span class="step">3</span>Mostly a building block</h2>
      <p>You rarely give a NodePort to users directly. They'd need your nodes' addresses, which change as nodes come
      and go, and an odd port like <code>30080</code>.
      NodePorts only go from 30000 to 32767, while users expect 80 and 443.</p>
      <p>When people do, they usually put a DNS name in front: one <strong>A record per node</strong>, so clients
      spread across them. Some cloud DNS services do this for you, checking which nodes are healthy and handing out
      different answers each time the <abbr title="time to live: how long a DNS answer is cached">TTL</abbr>
      expires.</p>

      <section class="lab" id="lab-dns">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A DNS name kept up to date for you</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 280" role="img" aria-label="A cloud DNS keeps one A record per worker node and health-checks them. A user looks up web.example.com and gets a node's address. When a node dies, its record is removed, so new lookups only return healthy nodes"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <div class="callout warn">
        <span class="callout-title">Why this isn't used much</span>
        DNS isn't really a health check. Removing a dead node's record only affects <em>new</em> lookups. Anyone who
        already has the old answer keeps using it until the TTL runs out, and some clients and resolvers cache for
        longer than they should. So for a while, people still get sent to a node that's gone. A load balancer is
        different: it checks its nodes every few seconds and picks a node for each new connection itself, so it stops
        sending traffic to a dead node almost right away.
      </div>

      <div class="callout tip">
        <span class="callout-title">Where NodePort shines: local testing</span>
        On your own machine, with a local cluster like <strong>minikube</strong>, a NodePort is the quickest way to
        open your app in a browser. There's one node, no cloud, and nothing to expose to the internet. minikube even
        gives you the address:
        <pre style="margin-top:.6rem">$ minikube service web --url
http://192.168.49.2:30080</pre>
      </div>

      <p>It's still everywhere, under the hood. On your own servers (bare metal), there's no cloud to create a load
      balancer for you. So an external reverse proxy, like HAProxy or an F5, points at the NodePort on every node,
      and it's the only thing users ever see:</p>

      <section class="lab" id="lab-bm">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A reverse proxy in front of bare-metal nodes</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 270" role="img" aria-label="An external reverse proxy with one public address health-checks three bare-metal worker nodes on port 30080 and spreads requests across them. When a node dies, it stops sending traffic there within seconds"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <p>Unlike DNS, users only ever know the proxy's address, so when a node dies there's nothing stale for them to
      hold on to. In the next lesson, a LoadBalancer Service gets a node port too, and many cloud load balancers do
      exactly what this proxy does.</p>

      <p>Next: the LoadBalancer Service.</p>
    `
    const a = npAnim($(root, '#lab-np'))
    const b = dnsAnim($(root, '#lab-dns'))
    const c = bareMetalAnim($(root, '#lab-bm'))
    return () => {
      a()
      b()
      c()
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

/** user → :30080 on a node → a web Pod, possibly on another node. */
function npAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const USER = { x: 10, y: 102, w: 120, h: 56 }
  const NODE = (i: number) => ({ x: 190, y: 12 + i * 82, w: 460, h: 70 })
  const PORT = (i: number) => ({ x: 206, y: NODE(i).y + 22, w: 84, h: 34 })
  const portIn = (i: number): Pt => ({ x: PORT(i).x, y: PORT(i).y + 17 })
  const portOut = (i: number): Pt => ({ x: PORT(i).x + PORT(i).w, y: PORT(i).y + 17 })
  // web Pods live on workers 1 and 3 only
  const WEB: Record<number, Pt> = { 0: { x: 560, y: NODE(0).y + 21 }, 2: { x: 560, y: NODE(2).y + 21 } }
  const podCenter = (i: number): Pt => ({ x: WEB[i].x + 14, y: WEB[i].y + 14 })
  const ips = ['10.0.0.11', '10.0.0.12', '10.0.0.13']

  svg.innerHTML = `
    ${[0, 1, 2].map((i) => `<path class="wire" d="M${USER.x + USER.w} 130 L${portIn(i).x} ${portIn(i).y}" />`).join('')}
    <g class="box you"><rect x="${USER.x}" y="${USER.y}" width="${USER.w}" height="${USER.h}" rx="12" /></g>
    <text x="${USER.x + 60}" y="${USER.y + 24}" text-anchor="middle" class="svg-sub">a user</text>
    <text x="${USER.x + 60}" y="${USER.y + 42}" text-anchor="middle" class="svg-tiny" data-k="dest"></text>
    ${[0, 1, 2]
      .map(
        (i) => `<g class="box worker"><rect x="${NODE(i).x}" y="${NODE(i).y}" width="${NODE(i).w}" height="${NODE(i).h}" rx="14" /></g>
        <g class="box svc on"><rect x="${PORT(i).x}" y="${PORT(i).y}" width="${PORT(i).w}" height="${PORT(i).h}" rx="8" /></g>
        <text x="${PORT(i).x + 42}" y="${PORT(i).y + 22}" text-anchor="middle" class="label">:30080</text>
        <text x="310" y="${NODE(i).y + 32}" class="svg-sub">worker ${i + 1}</text>
        <text x="310" y="${NODE(i).y + 50}" class="svg-tiny">${ips[i]}</text>
        ${WEB[i] ? `<g class="ctr" style="transform:translate(${WEB[i].x}px,${WEB[i].y}px)"><rect width="28" height="28" rx="7" /></g>` : `<text x="574" y="${NODE(i).y + 40}" text-anchor="middle" class="svg-tiny">no web Pod</text>`}`,
      )
      .join('')}`

  const dest = svg.querySelector('[data-k=dest]')!
  return autoplay(lab, async (pause) => {
    caption(lab, 'Every worker node listens on port 30080.')
    if (!(await pause(2200))) return
    dest.textContent = `${ips[1]}:30080`
    caption(lab, 'A user calls worker 2 on port 30080. Worker 2 doesn\'t even run a web Pod…')
    await packet(svg, [{ x: USER.x + USER.w, y: 130 }, portIn(1)], 1000)
    if (!(await pause(900))) return
    caption(lab, '…so it forwards the request to a web Pod on another node.')
    await packet(svg, [portOut(1), { x: 520, y: portOut(1).y }, podCenter(2)], 1300)
    if (!(await pause(1600))) return
    dest.textContent = `${ips[0]}:30080`
    caption(lab, 'Call worker 1 instead, and you reach the Service just the same.')
    await packet(svg, [{ x: USER.x + USER.w, y: 130 }, portIn(0), portOut(0), podCenter(0)], 1800)
    if (!(await pause(2400))) return
    dest.textContent = ''
  })
}

/** A cloud DNS with one A record per node, health checks, and a node dying. */
function dnsAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const CLIENT = { x: 10, y: 30, w: 150, h: 60 }
  const DNS = { x: 10, y: 140, w: 260, h: 128 }
  const NODE = (i: number) => ({ x: 390, y: 14 + i * 88, w: 260, h: 64 })
  const pod = (i: number): Pt => ({ x: NODE(i).x + 222, y: NODE(i).y + 32 })
  const ips = ['198.51.100.11', '198.51.100.12', '198.51.100.13']
  const nodeIn = (i: number): Pt => ({ x: NODE(i).x, y: NODE(i).y + 32 })
  const dnsOut: Pt = { x: DNS.x + DNS.w, y: DNS.y + 64 }
  const clientOut: Pt = { x: CLIENT.x + CLIENT.w, y: CLIENT.y + 30 }
  const clientDown: Pt = { x: CLIENT.x + CLIENT.w / 2, y: CLIENT.y + CLIENT.h }
  const dnsTop: Pt = { x: CLIENT.x + CLIENT.w / 2, y: DNS.y }

  function build() {
    svg.innerHTML = `
      <path class="wire" d="M${clientDown.x} ${clientDown.y} L${dnsTop.x} ${dnsTop.y}" />
      ${[0, 1, 2].map((i) => `<path class="wire" d="M${clientOut.x} ${clientOut.y} L${nodeIn(i).x} ${nodeIn(i).y}" />`).join('')}
      ${[0, 1, 2].map((i) => `<path class="wire" d="M${dnsOut.x} ${dnsOut.y} L${nodeIn(i).x} ${nodeIn(i).y}" />`).join('')}
      <path class="wire svc-wire on" d="M${NODE(1).x + 153} ${NODE(1).y + 48} L${pod(2).x} ${pod(2).y - 14}" />
      <g class="box you"><rect x="${CLIENT.x}" y="${CLIENT.y}" width="${CLIENT.w}" height="${CLIENT.h}" rx="12" /></g>
      <text x="${CLIENT.x + 75}" y="${CLIENT.y + 25}" text-anchor="middle" class="svg-sub">a user</text>
      <text x="${CLIENT.x + 75}" y="${CLIENT.y + 44}" text-anchor="middle" class="svg-tiny" data-k="ip">web.example.com</text>
      <g class="box cp"><rect x="${DNS.x}" y="${DNS.y}" width="${DNS.w}" height="${DNS.h}" rx="12" /></g>
      <text x="${DNS.x + 18}" y="${DNS.y + 26}" class="svg-sub">cloud DNS</text>
      <text x="${DNS.x + DNS.w - 18}" y="${DNS.y + 26}" text-anchor="end" class="svg-tiny">TTL 30s</text>
      <text x="${DNS.x + 18}" y="${DNS.y + 48}" class="svg-tiny">web.example.com</text>
      ${ips.map((ip, i) => `<text x="${DNS.x + 30}" y="${DNS.y + 72 + i * 19}" class="label rec" data-rec="${i}">A  ${ip}</text>`).join('')}
      ${[0, 1, 2]
        .map(
          (i) => `<g class="host" data-node="${i}"><rect x="${NODE(i).x}" y="${NODE(i).y}" width="${NODE(i).w}" height="${NODE(i).h}" rx="14" /></g>
          <text x="${NODE(i).x + 16}" y="${NODE(i).y + 28}" class="svg-sub">worker ${i + 1}</text>
          <text x="${NODE(i).x + 16}" y="${NODE(i).y + 46}" class="svg-tiny">${ips[i]}</text>
          <g class="box svc on"><rect x="${NODE(i).x + 118}" y="${NODE(i).y + 16}" width="70" height="32" rx="8" /></g>
          <text x="${NODE(i).x + 153}" y="${NODE(i).y + 37}" text-anchor="middle" class="svg-tiny">:30080</text>
          ${i === 1
            ? `<text x="${NODE(i).x + 222}" y="${NODE(i).y + 30}" text-anchor="middle" class="svg-tiny">no web</text>
               <text x="${NODE(i).x + 222}" y="${NODE(i).y + 44}" text-anchor="middle" class="svg-tiny">Pod</text>`
            : `<path class="wire" d="M${NODE(i).x + 188} ${NODE(i).y + 32} L${NODE(i).x + 208} ${NODE(i).y + 32}" />
               <g class="ctr" data-npod="${i}" style="transform:translate(${NODE(i).x + 208}px,${NODE(i).y + 18}px)"><rect width="28" height="28" rx="7" /></g>`}`,
        )
        .join('')}`
  }

  const ipEl = () => svg.querySelector('[data-k=ip]')!
  const healthCheck = (nodes: number[], cls = 'down-packet') =>
    Promise.all(nodes.map((i) => packet(svg, [dnsOut, nodeIn(i)], 800, cls)))
  async function lookup(i: number) {
    ipEl().textContent = 'web.example.com ?'
    await packet(svg, [clientDown, dnsTop], 600)
    await packet(svg, [dnsTop, clientDown], 600)
    ipEl().textContent = `→ ${ips[i]}`
  }

  return autoplay(lab, async (pause) => {
    build()
    caption(lab, 'A cloud DNS keeps one A record per worker node, and keeps checking that each node is healthy.')
    await healthCheck([0, 1, 2])
    if (!(await pause(1200))) return
    caption(lab, 'A user looks up web.example.com and gets one node\'s address…')
    await lookup(0)
    caption(lab, '…connects to that node on port 30080, and the request goes on to its web Pod.')
    await packet(svg, [clientOut, nodeIn(0), { x: NODE(0).x + 153, y: NODE(0).y + 32 }, pod(0)], 1500)
    if (!(await pause(1400))) return
    caption(lab, 'When the 30-second TTL expires, they look it up again, and may get another node.')
    await lookup(1)
    await packet(svg, [clientOut, nodeIn(1), { x: NODE(1).x + 153, y: NODE(1).y + 32 }], 1100)
    caption(lab, 'Worker 2 runs no web Pod. No problem: the Service sends the request over the cluster\'s internal network to a Pod on worker 3.')
    if (!(await pause(900))) return
    await packet(svg, [{ x: NODE(1).x + 153, y: NODE(1).y + 48 }, { x: pod(2).x, y: pod(2).y - 14 }, pod(2)], 1200)
    if (!(await pause(1400))) return
    if (!(await pause(1400))) return
    svg.querySelector('[data-node="0"]')!.classList.add('dead')
    svg.querySelector('[data-npod="0"]')!.classList.add('down')
    caption(lab, 'Worker 1 dies. The next health check notices…')
    if (!(await pause(1000))) return
    await healthCheck([0], 'fail-packet')
    svg.querySelector('[data-rec="0"]')!.classList.add('gone')
    caption(lab, '…and removes its record. New lookups only return healthy nodes.')
    if (!(await pause(1800))) return
    ipEl().textContent = `cached: ${ips[0]}`
    caption(lab, 'But a user who looked it up a moment ago still has worker 1\'s address cached…')
    if (!(await pause(1400))) return
    await packet(svg, [clientOut, nodeIn(0)], 1000, 'fail-packet')
    caption(lab, '…so their request goes to a dead node and fails, until their cached answer expires.')
    if (!(await pause(2400))) return
    caption(lab, 'Only once it expires do they get a healthy node.')
    await lookup(2)
    await packet(svg, [clientOut, nodeIn(2), { x: NODE(2).x + 153, y: NODE(2).y + 32 }, pod(2)], 1500)
    if (!(await pause(1200))) return
    svg.querySelector('[data-node="0"]')!.classList.remove('dead')
    svg.querySelector('[data-npod="0"]')!.classList.remove('down')
    caption(lab, 'Worker 1 comes back, passes its health check, and its record returns. Nobody touched the DNS.')
    await healthCheck([0])
    svg.querySelector('[data-rec="0"]')!.classList.remove('gone')
    await pause(3000)
  })
}

/** An external reverse proxy health-checks bare-metal nodes and spreads requests across their NodePorts. */
function bareMetalAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const USER = { x: 10, y: 107, w: 110, h: 56 }
  const PROXY = { x: 150, y: 95, w: 150, h: 80 }
  const DC = { x: 330, y: 6, w: 324, h: 258 }
  const NODE = (i: number) => ({ x: 350, y: 34 + i * 76, w: 290, h: 60 })
  const portC = (i: number): Pt => ({ x: NODE(i).x + 168, y: NODE(i).y + 30 })
  const pod = (i: number): Pt => ({ x: NODE(i).x + 254, y: NODE(i).y + 30 })
  const proxyOut: Pt = { x: PROXY.x + PROXY.w, y: PROXY.y + 40 }
  const nodeIn = (i: number): Pt => ({ x: NODE(i).x, y: NODE(i).y + 30 })
  const ROW = PROXY.y + 40

  svg.innerHTML = `
    <g class="host cluster-edge"><rect x="${DC.x}" y="${DC.y}" width="${DC.w}" height="${DC.h}" rx="16" /></g>
    <text x="${DC.x + 16}" y="${DC.y + 20}" class="svg-tiny">your servers (bare metal)</text>
    <path class="wire" d="M${USER.x + USER.w} ${ROW} L${PROXY.x} ${ROW}" />
    ${[0, 1, 2].map((i) => `<path class="wire" d="M${proxyOut.x} ${proxyOut.y} L${nodeIn(i).x} ${nodeIn(i).y}" />`).join('')}
    <g class="box you"><rect x="${USER.x}" y="${USER.y}" width="${USER.w}" height="${USER.h}" rx="12" /></g>
    <text x="${USER.x + 55}" y="${USER.y + 24}" text-anchor="middle" class="svg-sub">a user</text>
    <text x="${USER.x + 55}" y="${USER.y + 42}" text-anchor="middle" class="svg-tiny">→ 203.0.113.50</text>
    <g class="box cp"><rect x="${PROXY.x}" y="${PROXY.y}" width="${PROXY.w}" height="${PROXY.h}" rx="12" /></g>
    <text x="${PROXY.x + 75}" y="${PROXY.y + 28}" text-anchor="middle" class="svg-sub">reverse proxy</text>
    <text x="${PROXY.x + 75}" y="${PROXY.y + 46}" text-anchor="middle" class="svg-tiny">HAProxy, F5…</text>
    <text x="${PROXY.x + 75}" y="${PROXY.y + 64}" text-anchor="middle" class="svg-tiny">203.0.113.50:443</text>
    ${[0, 1, 2]
      .map(
        (i) => `<g class="host" data-bm="${i}"><rect x="${NODE(i).x}" y="${NODE(i).y}" width="${NODE(i).w}" height="${NODE(i).h}" rx="12" /></g>
        <text x="${NODE(i).x + 14}" y="${NODE(i).y + 26}" class="svg-sub">worker ${i + 1}</text>
        <text x="${NODE(i).x + 14}" y="${NODE(i).y + 44}" class="svg-tiny">10.0.0.${11 + i}</text>
        <g class="box svc on"><rect x="${NODE(i).x + 134}" y="${NODE(i).y + 14}" width="68" height="32" rx="8" /></g>
        <text x="${portC(i).x}" y="${NODE(i).y + 35}" text-anchor="middle" class="svg-tiny">:30080</text>
        <path class="wire" d="M${NODE(i).x + 202} ${pod(i).y} L${NODE(i).x + 240} ${pod(i).y}" />
        <g class="ctr" data-bmpod="${i}" style="transform:translate(${NODE(i).x + 240}px,${NODE(i).y + 16}px)"><rect width="28" height="28" rx="7" /></g>`,
      )
      .join('')}`

  const health = (nodes: number[], dead = -1) =>
    Promise.all(nodes.map((i) => packet(svg, [proxyOut, nodeIn(i)], 700, i === dead ? 'fail-packet' : 'down-packet')))
  const request = (i: number) =>
    packet(svg, [{ x: USER.x + USER.w, y: ROW }, { x: PROXY.x + PROXY.w / 2, y: ROW }, proxyOut, nodeIn(i), portC(i), pod(i)], 1700)
  const setDead = (on: boolean) => {
    svg.querySelector('[data-bm="1"]')!.classList.toggle('dead', on)
    svg.querySelector('[data-bmpod="1"]')!.classList.toggle('down', on)
  }

  return autoplay(lab, async (pause) => {
    setDead(false)
    caption(lab, 'The reverse proxy has the one public address. It checks every node\'s NodePort every few seconds.')
    await health([0, 1, 2])
    if (!(await pause(1000))) return
    caption(lab, 'Requests come in, and the proxy spreads them across the nodes.')
    for (const i of [0, 1, 2]) {
      await request(i)
      if (!(await pause(150))) return
    }
    if (!(await pause(800))) return
    setDead(true)
    caption(lab, 'Worker 2 dies…')
    if (!(await pause(1000))) return
    await health([0, 1, 2], 1)
    caption(lab, '…the next health check fails, and the proxy stops sending it traffic. Users notice nothing.')
    if (!(await pause(1200))) return
    for (const i of [2, 0]) {
      await request(i)
      if (!(await pause(150))) return
    }
    if (!(await pause(1000))) return
    setDead(false)
    caption(lab, 'Worker 2 comes back, passes its health check, and gets traffic again.')
    await health([0, 1, 2])
    await request(1)
    await pause(2200)
  })
}
