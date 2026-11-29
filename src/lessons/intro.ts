import type { Lesson } from './types.ts'
import { $, logLine, clock, shortId } from '../ui/dom.ts'

export const intro: Lesson = {
  id: 'intro',
  title: 'Why Kubernetes?',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Getting started</span>
      <h1>Why <span class="grad-text">Kubernetes</span>?</h1>
      <p class="lead">Containers made apps easy to ship. Running lots of them across many machines is a different
      problem, and Kubernetes is the answer most of the industry settled on.</p>

      <div class="callout">
        <span class="callout-title">This page in 30 seconds</span>
        <ol class="tldr">
          <li>You already know <a href="#why-containers">containers</a>. This site starts from there.</li>
          <li><a href="#why-problem">Running many of them</a> by hand doesn't scale. You need an orchestrator.</li>
          <li><a href="#why-k8s">Kubernetes</a> became that orchestrator: you describe what you want, it keeps it that way.</li>
        </ol>
      </div>

      <h2 id="why-containers"><span class="step">1</span>Start from containers</h2>

      <div class="callout warn">
        <span class="callout-title">Before you start</span>
        Learning containers is outside the scope of this site. It assumes you already know what a
        <strong>container</strong> and an <strong>image</strong> are, and that you're familiar with Docker or another
        container runtime: running an image, passing environment variables, mapping ports and mounting volumes.
        New to containers? Start with
        <a href="https://dlebee.github.io/interactive-docker-learning/" target="_blank" rel="noopener">Interactive Docker
        Learning</a>, the companion course in the same style, or the official
        <a href="https://docs.docker.com/get-started/" target="_blank" rel="noopener">Docker getting-started guide</a>.
      </div>

      <p>Kubernetes manages containers; it doesn't replace them. Everything you already know (immutable images,
      env vars, ports, volumes) carries straight over. Keep one thing in mind: Kubernetes replaces containers
      <em>all the time</em>, so anything written inside a container that isn't on a volume will be lost.</p>

      <h3>Docker didn't invent containers</h3>
      <p>Docker (2013) made containers <em>easy</em>, but it stood on years of work in the Linux kernel. The two key
      pieces are <strong>namespaces</strong>, which give a process its own private view of the system (its own
      processes, network, files), and <strong>cgroups</strong>, which limit how much CPU and memory it can use.
      cgroups were started at Google by Paul Menage and Rohit Seth. <strong>LXC</strong> (Linux Containers) combined
      both into usable containers in 2008, and the first versions of Docker ran on top of LXC.</p>

      <details class="deep">
        <summary>Dig deeper: the container timeline</summary>
        <ol class="timeline">
          <li><b>1979</b><code>chroot</code> in Unix V7: give a process its own root folder. The first step toward isolation.</li>
          <li><b>2000</b>FreeBSD <strong>jails</strong>: isolated mini-systems sharing one kernel.</li>
          <li><b>2004</b>Solaris <strong>Zones</strong> bring the same idea to Solaris.</li>
          <li><b>2002–2013</b>Linux gains <strong>namespaces</strong> one by one: mount, PID, network, user…</li>
          <li><b>2008</b><strong>cgroups</strong> (developed at Google since 2006) land in Linux 2.6.24. <strong>LXC</strong> is released the same year.</li>
          <li class="k8s"><b>2013</b><strong>Docker</strong> launches on top of LXC and adds what was missing: an easy image format, a CLI and a registry to share images.</li>
          <li><b>2014</b>Docker replaces LXC with its own library, <code>libcontainer</code>.</li>
          <li class="k8s"><b>2015</b>The <strong>Open Container Initiative (OCI)</strong> standardizes images and runtimes. Docker donates <code>runc</code> as the reference runtime.</li>
        </ol>
      </details>

      <h2 id="why-problem"><span class="step">2</span>Running many containers is hard</h2>
      <p>One container on one machine is easy. Dozens of services, each with several copies, on many machines,
      raises questions:</p>
      <ul>
        <li>A container crashed at 3 AM. Who restarts it?</li>
        <li>A server died. Where do its containers go?</li>
        <li>Traffic tripled. Who starts more copies, and where?</li>
      </ul>
      <p>Answering those automatically is called <strong>orchestration</strong>. Try it with the switch off, then on:</p>

      <section class="lab" id="lab-orch">
        <div class="lab-head"><span class="badge">LAB</span><strong>Life without (and with) an orchestrator</strong>
          <span style="margin-left:auto" class="row"><span class="chip" data-k="health"></span></span>
        </div>
        <div class="lab-body">
          <div class="row" style="margin-bottom:1rem">
            <button class="btn" data-act="crash">💥 Crash a container</button>
            <button class="btn" data-act="kill-server">🔥 Kill a server</button>
            <button class="btn" data-act="spike">📈 Traffic spike</button>
            <button class="btn" data-act="reset">↺ Reset</button>
            <label class="row" style="margin-left:auto;gap:.5rem;font-size:.9rem">
              <input type="checkbox" data-k="orch" /> Orchestrator
            </label>
          </div>
          <div class="cards" data-k="servers" style="margin:0"></div>
          <div class="log" data-k="log"><div>Orchestrator is OFF. You are the orchestrator. Good luck.</div></div>
        </div>
      </section>

      <h2 id="why-k8s"><span class="step">3</span>So Kubernetes came to life</h2>
      <p>Docker's own answer was <strong>Docker Swarm</strong>. It's simple and fine for small setups, but teams needed
      more: richer scheduling, pluggable networking and storage, access control, and ways to extend the system. The
      industry rallied around Kubernetes instead.</p>

      <ol class="timeline">
        <li class="k8s"><b>2014</b>Google open-sources <strong>Kubernetes</strong>, based on lessons from Borg, its internal container system.</li>
        <li><b>2015</b>Kubernetes 1.0 ships and is donated to the new Cloud Native Computing Foundation (CNCF), so no single company owns it.</li>
        <li><b>2016</b>Docker builds swarm mode into the Docker engine.</li>
        <li><b>2016</b>Kubernetes adds a standard plug for container runtimes, so it's no longer tied to Docker. Other runtimes, like containerd and CRI-O, can run your containers too.</li>
        <li class="k8s"><b>2017</b>Docker adds Kubernetes support itself. AWS, Azure and Google all offer managed Kubernetes.</li>
      </ol>

      <div class="callout">
        <span class="callout-title">The one idea to remember</span>
        You stop saying <em>"run this container on that server"</em>. You describe the <strong>desired state</strong>,
        like <em>"3 copies of my web app"</em>, and Kubernetes keeps working to make reality match it.
        (<em>Kubernetes</em> is Greek for helmsman. <em>K8s</em> = K + 8 letters + s.)
      </div>

      <p>Next: an orchestrator needs machines to run containers on. Let's look at the cluster.</p>
    `

    return orchestratorLab($(root, '#lab-orch'))
  },
}

/* -------------------------------------------------------------------------- */

interface Ctr {
  id: string
  app: string
  state: 'running' | 'crashed' | 'starting'
}
interface Server {
  name: string
  alive: boolean
  ctrs: Ctr[]
}

function orchestratorLab(lab: HTMLElement): () => void {
  const log = $(lab, '[data-k=log]')
  const orch = $<HTMLInputElement>(lab, '[data-k=orch]')
  const timers = new Set<number>()
  let servers: Server[] = []
  let desired: Record<string, number> = {}

  const later = (ms: number, fn: () => void) => {
    const t = window.setTimeout(() => {
      timers.delete(t)
      fn()
    }, ms)
    timers.add(t)
  }

  function reset() {
    timers.forEach(clearTimeout)
    timers.clear()
    const c = (app: string): Ctr => ({ id: shortId(4), app, state: 'running' })
    servers = [
      { name: 'server-1', alive: true, ctrs: [c('web'), c('api')] },
      { name: 'server-2', alive: true, ctrs: [c('web'), c('db')] },
      { name: 'server-3', alive: true, ctrs: [c('api'), c('worker')] },
    ]
    desired = { web: 2, api: 2, db: 1, worker: 1 }
  }

  const running = (app?: string) =>
    servers.filter((s) => s.alive).flatMap((s) => s.ctrs).filter((c) => c.state === 'running' && (!app || c.app === app)).length
  const totalDesired = () => Object.values(desired).reduce((a, b) => a + b, 0)

  function render() {
    const up = running()
    const want = totalDesired()
    const health = $(lab, '[data-k=health]')
    health.className = `chip ${up === want ? 'teal' : up >= want * 0.7 ? 'amber' : 'red'}`
    health.textContent = `${up}/${want} running`

    $(lab, '[data-k=servers]').innerHTML = servers
      .map(
        (s) => `<div class="card" style="padding:.8rem;${s.alive ? '' : 'opacity:.5;border-style:dashed'}">
          <div class="row" style="justify-content:space-between;margin-bottom:.5rem">
            <strong style="font-family:var(--font-display);font-size:.95rem">🖥️ ${s.name}</strong>
            <span class="status ${s.alive ? '' : 'red'}"></span>
          </div>
          <div class="row">${
            s.alive
              ? s.ctrs
                  .map(
                    (c) =>
                      `<span class="chip ${c.state === 'running' ? 'teal' : c.state === 'starting' ? 'amber' : 'red'} pop">${c.state === 'crashed' ? '✗' : '📦'} ${c.app}</span>`,
                  )
                  .join('') || '<span style="color:var(--text-muted);font-size:.85rem">idle</span>'
              : '<span style="color:var(--crash-red);font-size:.85rem">unreachable</span>'
          }</div>
        </div>`,
      )
      .join('')
  }

  /** The orchestrator's control loop: compare desired vs actual and fix the difference. */
  function reconcile() {
    if (!orch.checked) return
    // 1. remove crashed containers so they can be replaced
    for (const s of servers) {
      for (const c of s.ctrs.filter((c) => c.state === 'crashed')) {
        logLine(log, `[${clock()}] orchestrator: ${c.app} on ${s.name} crashed → restarting`, 'warn')
        c.state = 'starting'
        later(700, () => {
          c.state = 'running'
          logLine(log, `[${clock()}] orchestrator: ${c.app} is running again`, 'ok')
          render()
        })
      }
    }
    // 2. dead servers: drop their containers, then start missing replicas on healthy servers
    for (const s of servers.filter((s) => !s.alive && s.ctrs.length)) s.ctrs = []
    for (const [app, want] of Object.entries(desired)) {
      const have = servers.filter((s) => s.alive).flatMap((s) => s.ctrs).filter((c) => c.app === app).length
      for (let i = have; i < want; i++) {
        const target = servers.filter((s) => s.alive).sort((a, b) => a.ctrs.length - b.ctrs.length)[0]
        if (!target) return
        const c: Ctr = { id: shortId(4), app, state: 'starting' }
        target.ctrs.push(c)
        logLine(log, `[${clock()}] orchestrator: ${app} needs ${want}, has ${i} → scheduling on ${target.name}`, 'warn')
        later(800, () => {
          c.state = 'running'
          render()
        })
      }
    }
    render()
  }

  const onClick = (e: Event) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]')
    if (!btn) return
    const alive = servers.filter((s) => s.alive)
    switch (btn.dataset.act) {
      case 'crash': {
        const all = alive.flatMap((s) => s.ctrs.filter((c) => c.state === 'running').map((c) => ({ s, c })))
        if (!all.length) return logLine(log, 'Nothing left to crash 😅', 'err')
        const { s, c } = all[Math.floor(Math.random() * all.length)]
        c.state = 'crashed'
        logLine(log, `[${clock()}] 💥 ${c.app} on ${s.name} exited with code 137`, 'err')
        if (!orch.checked) logLine(log, `    …nobody restarts it. Your phone buzzes at 3:14 AM.`, 'err')
        break
      }
      case 'kill-server': {
        if (alive.length <= 1) return logLine(log, 'Keeping the last server alive so you can still play.', 'warn')
        const s = alive[Math.floor(Math.random() * alive.length)]
        s.alive = false
        logLine(log, `[${clock()}] 🔥 ${s.name} lost power. ${s.ctrs.length} container(s) gone with it.`, 'err')
        if (!orch.checked) logLine(log, `    …you now need to SSH somewhere and docker run them by hand.`, 'err')
        break
      }
      case 'spike':
        desired.web += 2
        logLine(log, `[${clock()}] 📈 traffic tripled! We need ${desired.web} copies of web now.`, 'warn')
        if (!orch.checked) logLine(log, `    …which servers have room? You'll have to figure it out.`, 'err')
        break
      case 'reset':
        reset()
        logLine(log, '— reset —')
        break
    }
    render()
    later(400, reconcile)
  }

  const onToggle = () => {
    logLine(
      log,
      orch.checked
        ? `[${clock()}] Orchestrator ON: it watches desired vs. actual state and fixes the difference.`
        : `[${clock()}] Orchestrator OFF.`,
      orch.checked ? 'ok' : '',
    )
    reconcile()
  }

  reset()
  render()
  lab.addEventListener('click', onClick)
  orch.addEventListener('change', onToggle)
  return () => {
    timers.forEach(clearTimeout)
    lab.removeEventListener('click', onClick)
    orch.removeEventListener('change', onToggle)
  }
}
