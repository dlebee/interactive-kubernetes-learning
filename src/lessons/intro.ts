import type { Lesson } from './types.ts'
import { $, esc, logLine, clock, shortId } from '../ui/dom.ts'

const IMAGES = [
  { ref: 'nginx:1.27', port: 80, path: '/usr/share/nginx/html' },
  { ref: 'redis:7', port: 6379, path: '/data' },
  { ref: 'node:22-alpine', port: 3000, path: '/app' },
  { ref: 'postgres:17', port: 5432, path: '/var/lib/postgresql/data' },
]

export const intro: Lesson = {
  id: 'intro',
  title: 'Why Kubernetes?',
  section: 'Foundations',
  num: '01',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Lesson 01 · Foundations</span>
      <h1>From containers to <span class="grad-text">Kubernetes</span></h1>
      <p class="lead">Before we touch Kubernetes, let's look at the thing it manages: the container. Containers are
      incredibly useful. They're also not enough on their own, and that gap is why Kubernetes exists.</p>

      <h2>Containers are very useful</h2>
      <p>A container packages your app together with everything it needs to run: the runtime, the libraries, the
      config. It runs the same way on your laptop, on a teammate's laptop, and on a server in the cloud.</p>

      <div class="cards">
        <div class="card"><span class="icon">🔒</span><h4>Immutable image</h4><p>The image is a read-only snapshot. Every container started from <code>nginx:1.27</code> starts identical.</p></div>
        <div class="card"><span class="icon">🔧</span><h4>Environment variables</h4><p>The same image behaves differently per environment: <code>LOG_LEVEL=debug</code> in dev, <code>info</code> in prod.</p></div>
        <div class="card"><span class="icon">🔌</span><h4>Ports</h4><p>A container listens on its own port; you map it to a port on the host so traffic can reach it.</p></div>
        <div class="card"><span class="icon">💾</span><h4>Volumes</h4><p>Map a folder on disk into the container so data survives when the container is replaced.</p></div>
      </div>

      <section class="lab" id="lab-container">
        <div class="lab-head"><span class="badge">LAB</span><strong>Build a container</strong></div>
        <div class="lab-body">
          <div class="lab-grid">
            <div>
              <label class="field"><span>Image (read-only)</span>
                <select data-k="image">${IMAGES.map((i) => `<option>${i.ref}</option>`).join('')}</select>
              </label>
              <div class="field"><span>Environment variables</span>
                <div data-k="envs"></div>
                <div class="row"><button class="btn small" data-act="add-env">+ Add variable</button></div>
              </div>
              <label class="field"><span>Port mapping (host → container)</span>
                <div class="row"><input class="mono" data-k="hostPort" type="number" value="8080" style="width:7rem" /> → <code data-k="ctrPort"></code></div>
              </label>
              <label class="field"><span>Volume (host folder → container path)</span>
                <div class="row"><input class="mono" data-k="hostPath" value="./data" style="flex:1" placeholder="leave empty for none" /></div>
              </label>
            </div>
            <div>
              <div data-k="viz"></div>
            </div>
          </div>
          <div class="field" style="margin-top:.5rem"><span>The same thing as a command</span><pre data-k="cmd"></pre></div>
          <div class="row" style="margin-top:.6rem">
            <button class="btn" data-act="write-layer">✍️ Write a file inside the container</button>
            <button class="btn" data-act="write-volume">💾 Write a file to the volume</button>
            <button class="btn danger" data-act="recreate">♻️ Delete &amp; recreate container</button>
          </div>
          <div class="log" data-k="log"><div>$ # try writing files, then recreate the container</div></div>
        </div>
      </section>

      <div class="callout tip">
        <span class="callout-title">What just happened?</span>
        Files written <em>inside</em> the container live in a thin writable layer that is thrown away with the container.
        The image underneath never changes. Anything you want to keep must go to a volume. Keep this in mind:
        Kubernetes replaces containers <em>all the time</em>.
      </div>

      <h2>But who runs the containers?</h2>
      <p>One container on one machine is easy: <code>docker run</code> and you're done. Real systems have dozens of
      services, each with several copies, spread over many machines. Now somebody has to answer questions like:</p>
      <ul>
        <li>A container crashed at 3 AM. Who restarts it?</li>
        <li>A whole server died. Where do its containers go?</li>
        <li>Traffic tripled. Who starts more copies, and on which machines?</li>
        <li>We're shipping v2. How do we swap containers without downtime?</li>
      </ul>
      <p>Answering those automatically is called <strong>orchestration</strong>. Plain Docker doesn't do it. Try it:</p>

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

      <h2>Docker Swarm tried</h2>
      <p>Docker's own answer was <strong>Docker Swarm</strong>, later built straight into Docker as <em>swarm mode</em>.
      It's simple and it works for small setups. But teams kept needing more: richer scheduling, pluggable networking and
      storage, fine-grained access control, and a way to teach the system about their <em>own</em> kinds of resources.
      The industry rallied around a different project.</p>

      <h2>So Kubernetes came to life</h2>
      <ol class="timeline">
        <li><b>2013</b>Docker makes containers easy for everyone.</li>
        <li class="k8s"><b>2014</b>Google open-sources <strong>Kubernetes</strong>, built on lessons from Borg, the system that ran Google's own containers for a decade.</li>
        <li><b>2015</b>Kubernetes 1.0 ships and is donated to the brand-new Cloud Native Computing Foundation (CNCF), so no single company owns it.</li>
        <li><b>2016</b>Docker ships swarm mode built into the Docker engine.</li>
        <li class="k8s"><b>2017</b>Docker itself adds Kubernetes support. AWS, Azure and Google all offer managed Kubernetes. It's the standard.</li>
      </ol>

      <div class="callout">
        <span class="callout-title">The one idea to remember</span>
        With Kubernetes you stop saying <em>"run this container on that server"</em>. Instead you describe the
        <strong>desired state</strong>, like <em>"3 copies of my web app should always be running"</em>, and Kubernetes
        works continuously to make reality match it. The name is Greek for <em>helmsman</em>: the one who steers the ship.
        <em>K8s</em> is just shorthand: K + 8 letters + s.
      </div>

      <p>Kubernetes doesn't run containers one by one. It wraps them in something slightly bigger. That's next.</p>
    `

    const cleanups = [containerLab($(root, '#lab-container')), orchestratorLab($(root, '#lab-orch'))]
    return () => cleanups.forEach((c) => c())
  },
}

/* -------------------------------------------------------------------------- */

function containerLab(lab: HTMLElement): () => void {
  const envs: { k: string; v: string }[] = [
    { k: 'APP_ENV', v: 'production' },
    { k: 'LOG_LEVEL', v: 'info' },
  ]
  let layerFiles: string[] = []
  let volumeFiles: string[] = []
  let containerId = shortId(12)

  const image = $<HTMLSelectElement>(lab, '[data-k=image]')
  const hostPort = $<HTMLInputElement>(lab, '[data-k=hostPort]')
  const hostPath = $<HTMLInputElement>(lab, '[data-k=hostPath]')
  const log = $(lab, '[data-k=log]')

  const img = () => IMAGES.find((i) => i.ref === image.value)!

  function renderEnvs() {
    $(lab, '[data-k=envs]').innerHTML = envs
      .map(
        (e, i) => `<div class="row" style="margin-bottom:.35rem">
          <input class="mono" data-env="${i}" data-part="k" value="${esc(e.k)}" style="flex:1" />
          <span>=</span>
          <input class="mono" data-env="${i}" data-part="v" value="${esc(e.v)}" style="flex:1" />
          <button class="btn small ghost" data-act="rm-env" data-i="${i}" aria-label="Remove">✕</button>
        </div>`,
      )
      .join('')
  }

  function render() {
    const i = img()
    const mount = hostPath.value.trim()
    $(lab, '[data-k=ctrPort]').textContent = String(i.port)
    const validEnvs = envs.filter((e) => e.k.trim())
    $(lab, '[data-k=cmd]').textContent = [
      'docker run -d',
      `  -p ${hostPort.value || '?'}:${i.port}`,
      ...validEnvs.map((e) => `  -e ${e.k}=${e.v}`),
      ...(mount ? [`  -v ${mount}:${i.path}`] : []),
      `  ${i.ref}`,
    ].join(' \\\n')

    $(lab, '[data-k=viz]').innerHTML = `
      <div class="card" style="border-color:var(--helm-blue);padding:.9rem">
        <div class="row" style="justify-content:space-between;margin-bottom:.6rem">
          <strong style="font-family:var(--font-display)">📦 container</strong>
          <span class="chip teal"><span class="status"></span>running · ${containerId}</span>
        </div>
        <div style="border:1px dashed var(--border);border-radius:8px;padding:.5rem .6rem;margin-bottom:.4rem;font-size:.85rem">
          <div style="color:var(--text-muted);font-size:.72rem">WRITABLE LAYER (disposable)</div>
          ${layerFiles.length ? layerFiles.map((f) => `<span class="chip amber pop">${f}</span>`).join(' ') : '<span style="color:var(--text-muted)">empty</span>'}
        </div>
        <div style="background:var(--surface-2);border-radius:8px;padding:.5rem .6rem;margin-bottom:.6rem;font-size:.85rem">
          <div style="color:var(--text-muted);font-size:.72rem">IMAGE LAYERS (read-only)</div>
          🔒 <code>${i.ref}</code>
        </div>
        <div class="row" style="margin-bottom:.4rem">${validEnvs.map((e) => `<span class="chip blue">${esc(e.k)}=${esc(e.v)}</span>`).join('') || '<span style="color:var(--text-muted);font-size:.85rem">no env vars</span>'}</div>
        <div class="row" style="font-size:.85rem">🔌 host <code>:${esc(hostPort.value || '?')}</code> → container <code>:${i.port}</code></div>
      </div>
      ${
        mount
          ? `<div class="card" style="margin-top:.6rem;padding:.7rem .9rem;font-size:.85rem">
              💾 <code>${esc(mount)}</code> → <code>${i.path}</code>
              <div style="margin-top:.35rem">${volumeFiles.length ? volumeFiles.map((f) => `<span class="chip teal">${f}</span>`).join(' ') : '<span style="color:var(--text-muted)">volume is empty</span>'}</div>
            </div>`
          : `<div class="card" style="margin-top:.6rem;padding:.7rem .9rem;font-size:.85rem;color:var(--text-muted)">No volume mounted</div>`
      }`
    $<HTMLButtonElement>(lab, '[data-act=write-volume]').disabled = !mount
  }

  const onInput = (e: Event) => {
    const t = e.target as HTMLInputElement
    if (t.dataset.env) {
      envs[Number(t.dataset.env)][t.dataset.part as 'k' | 'v'] = t.value
    }
    render()
  }

  const onClick = (e: Event) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]')
    if (!btn) return
    const n = layerFiles.length + volumeFiles.length + 1
    switch (btn.dataset.act) {
      case 'add-env':
        envs.push({ k: 'NEW_VAR', v: 'value' })
        renderEnvs()
        break
      case 'rm-env':
        envs.splice(Number(btn.dataset.i), 1)
        renderEnvs()
        break
      case 'write-layer':
        layerFiles.push(`notes-${n}.txt`)
        logLine(log, `$ docker exec ${containerId} sh -c 'echo hi > /tmp/notes-${n}.txt'`)
        break
      case 'write-volume':
        volumeFiles.push(`save-${n}.txt`)
        logLine(log, `$ docker exec ${containerId} sh -c 'echo hi > ${img().path}/save-${n}.txt'`)
        break
      case 'recreate': {
        const lost = layerFiles.length
        logLine(log, `$ docker rm -f ${containerId}`)
        containerId = shortId(12)
        logLine(log, `$ docker run ... ${image.value}   # new container ${containerId}`)
        if (lost) logLine(log, `✗ ${lost} file(s) in the writable layer are gone forever`, 'err')
        if (volumeFiles.length) logLine(log, `✓ ${volumeFiles.length} file(s) on the volume survived`, 'ok')
        if (!lost && !volumeFiles.length) logLine(log, 'Fresh container, identical to the last one: same image, same config.', 'ok')
        layerFiles = []
        break
      }
    }
    render()
  }

  lab.addEventListener('input', onInput)
  lab.addEventListener('click', onClick)
  renderEnvs()
  render()
  return () => {
    lab.removeEventListener('input', onInput)
    lab.removeEventListener('click', onClick)
  }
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
