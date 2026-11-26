import type { Lesson } from './types.ts'
import { $, esc, logLine } from '../ui/dom.ts'

interface PodCtr {
  name: string
  image: string
  port: string
  env: string // "KEY=value" per line
  role: 'main' | 'sidecar'
  mountsLogs?: boolean
}

const PRESETS: Record<string, PodCtr> = {
  logs: {
    name: 'log-shipper',
    image: 'fluent/fluent-bit:3.2',
    port: '',
    env: 'OUTPUT=elasticsearch',
    role: 'sidecar',
    mountsLogs: true,
  },
  proxy: { name: 'proxy', image: 'envoyproxy/envoy:v1.32', port: '8443', env: 'UPSTREAM=localhost:80', role: 'sidecar' },
  conflict: { name: 'another-web', image: 'nginx:1.27', port: '80', env: '', role: 'main' },
}

export const pod: Lesson = {
  id: 'pod',
  title: 'The Pod',
  section: 'Foundations',
  num: '02',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Lesson 02 · Foundations</span>
      <h1>The <span class="grad-text">Pod</span></h1>
      <p class="lead">Kubernetes never runs a bare container. The smallest thing it runs is a <strong>Pod</strong>: a
      small wrapper around one or more containers that should live and die together.</p>

      <h2>A Pod is a tiny shared "machine"</h2>
      <p>Think of a Pod as a single logical host. Everything inside it shares:</p>
      <div class="cards">
        <div class="card"><span class="icon">🌐</span><h4>One network</h4><p>The whole Pod gets one IP address. Containers inside talk to each other on <code>localhost</code>.</p></div>
        <div class="card"><span class="icon">📁</span><h4>Shared volumes</h4><p>Containers can mount the same volume to hand files to each other.</p></div>
        <div class="card"><span class="icon">⏱️</span><h4>One lifecycle</h4><p>They're scheduled onto the same node together and removed together.</p></div>
      </div>
      <p>Each container still keeps what you learned in the last lesson: its own <strong>image</strong>, its own
      <strong>environment variables</strong>, its own <strong>ports</strong>.</p>

      <section class="lab" id="lab-pod">
        <div class="lab-head"><span class="badge">LAB</span><strong>Design a Pod</strong>
          <span class="chip" style="margin-left:auto" data-k="count"></span>
        </div>
        <div class="lab-body">
          <div class="row" style="margin-bottom:1rem">
            <button class="btn" data-preset="logs">+ Log-shipper sidecar</button>
            <button class="btn" data-preset="proxy">+ Proxy sidecar</button>
            <button class="btn" data-preset="conflict">+ Second nginx on port 80</button>
          </div>
          <div data-k="viz"></div>
          <div data-k="warn"></div>
          <div class="lab-grid" style="margin-top:1rem">
            <div data-k="editors"></div>
            <div class="field"><span>pod.yaml (generated live)</span><pre data-k="yaml"></pre></div>
          </div>
        </div>
      </section>

      <h2>Why would you ever put two containers in one Pod?</h2>
      <p>Most Pods have exactly <strong>one</strong> container, and that's the right default. You add a second one
      only when it is a <em>helper</em> that must sit right next to the main app. That helper is called a
      <strong>sidecar</strong>.</p>
      <div class="cards">
        <div class="card"><span class="icon">📜</span><h4>Log shipping</h4><p>The app writes logs to a shared volume; a sidecar ships them to your logging system. The app stays simple.</p></div>
        <div class="card"><span class="icon">🛡️</span><h4>Proxy / service mesh</h4><p>A proxy sidecar handles TLS, retries and metrics for all traffic in and out of the app.</p></div>
        <div class="card"><span class="icon">🔄</span><h4>Syncing content</h4><p>A sidecar pulls fresh files from git or a bucket into a shared volume that the web server serves.</p></div>
      </div>
      <div class="callout warn">
        <span class="callout-title">Rule of thumb</span>
        Ask: <em>"Could these two scale separately?"</em> Your web app and your database? Yes, so they go in
        <strong>separate</strong> Pods. Your web app and its log shipper? No: one shipper per app instance,
        so they share a Pod.
      </div>

      <h2>The catch: a bare Pod is fragile</h2>
      <p>A Pod you create directly, with nothing managing it, is called a <strong>bare Pod</strong>. Kubernetes will
      restart its <em>containers</em> if they crash, but if the <em>Pod itself</em> is deleted, or the node it runs on
      dies, nothing brings it back.</p>

      <section class="lab" id="lab-bare">
        <div class="lab-head"><span class="badge">LAB</span><strong>Delete a bare Pod</strong></div>
        <div class="lab-body">
          <pre data-k="table"></pre>
          <div class="row" style="margin-top:.8rem">
            <button class="btn" data-act="crash-ctr">💥 Crash the container</button>
            <button class="btn danger" data-act="delete">🗑️ kubectl delete pod web</button>
            <button class="btn" data-act="create">＋ kubectl apply -f pod.yaml</button>
          </div>
          <div class="log" data-k="log"><div>$ kubectl get pods --watch</div></div>
        </div>
      </section>

      <div class="callout danger">
        <span class="callout-title">A Pod alone is not good enough</span>
        Delete a bare Pod and you end up with <strong>nothing</strong>: no replacement, no alert, just an outage.
        That's not what you want. You want something that keeps saying <em>"there should be a web Pod"</em> and
        recreates it. That something exists (it's called a Deployment), but first we need to see <em>where</em>
        Pods actually run: the cluster.
      </div>
    `
    const a = podDesigner($(root, '#lab-pod'))
    const b = barePodLab($(root, '#lab-bare'))
    return () => {
      a()
      b()
    }
  },
}

/* -------------------------------------------------------------------------- */

function podDesigner(lab: HTMLElement): () => void {
  const ctrs: PodCtr[] = [{ name: 'web', image: 'nginx:1.27', port: '80', env: 'APP_ENV=production', role: 'main' }]

  const envPairs = (c: PodCtr) =>
    c.env
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.includes('='))
      .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)] as const)

  const needsLogs = () => ctrs.some((c) => c.mountsLogs)

  function renderEditors() {
    $(lab, '[data-k=editors]').innerHTML = ctrs
      .map(
        (c, i) => `<div class="card" style="margin-bottom:.7rem;padding:.8rem">
          <div class="row" style="justify-content:space-between;margin-bottom:.5rem">
            <span class="chip ${c.role === 'main' ? 'blue' : 'teal'}">${c.role}</span>
            ${ctrs.length > 1 ? `<button class="btn small ghost" data-rm="${i}">Remove</button>` : ''}
          </div>
          <div class="row" style="margin-bottom:.4rem">
            <input class="mono" data-i="${i}" data-f="name" value="${esc(c.name)}" style="flex:1" aria-label="name" />
            <input class="mono" data-i="${i}" data-f="port" value="${esc(c.port)}" placeholder="port" style="width:5.5rem" aria-label="port" />
          </div>
          <input class="mono" data-i="${i}" data-f="image" value="${esc(c.image)}" style="width:100%;margin-bottom:.4rem" aria-label="image" />
          <textarea class="mono" data-i="${i}" data-f="env" rows="2" style="width:100%" placeholder="KEY=value">${esc(c.env)}</textarea>
        </div>`,
      )
      .join('')
  }

  function render() {
    const ports = ctrs.map((c) => c.port.trim()).filter(Boolean)
    const dupes = [...new Set(ports.filter((p, i) => ports.indexOf(p) !== i))]
    const logs = needsLogs()

    $(lab, '[data-k=count]').textContent = `${ctrs.length} container${ctrs.length > 1 ? 's' : ''}`
    $(lab, '[data-k=viz]').innerHTML = `
      <div style="border:2px solid var(--nebula-violet);border-radius:22px;padding:1rem;background:color-mix(in srgb,var(--nebula-violet) 6%,transparent)">
        <div class="row" style="justify-content:space-between;margin-bottom:.8rem">
          <strong style="font-family:var(--font-display)">⬡ Pod: web</strong>
          <span class="chip">IP 10.244.1.7 · shared by all</span>
        </div>
        <div class="row" style="align-items:stretch">
          ${ctrs
            .map(
              (c) => `<div class="card pop" style="flex:1;min-width:150px;padding:.7rem;border-color:${c.role === 'main' ? 'var(--helm-blue)' : 'var(--pod-teal)'}">
                <div style="font-weight:600">📦 ${esc(c.name) || '?'}</div>
                <div style="font-family:var(--font-mono);font-size:.75rem;color:var(--text-muted);word-break:break-all">${esc(c.image)}</div>
                <div style="margin-top:.4rem" class="row">
                  ${c.port ? `<span class="chip ${dupes.includes(c.port.trim()) ? 'red' : ''}">:${esc(c.port)}</span>` : ''}
                  ${envPairs(c)
                    .map(([k]) => `<span class="chip blue">${esc(k)}</span>`)
                    .join('')}
                </div>
              </div>`,
            )
            .join('')}
        </div>
        ${
          logs
            ? `<div style="margin-top:.7rem;border:1px dashed var(--pod-teal);border-radius:10px;padding:.4rem .7rem;font-size:.85rem">📁 shared volume <code>logs</code>, mounted by <strong>${ctrs[0].name}</strong> (writes) and <strong>log-shipper</strong> (reads)</div>`
            : ''
        }
      </div>`

    $(lab, '[data-k=warn]').innerHTML = dupes.length
      ? `<div class="callout danger"><span class="callout-title">Port clash on ${dupes.map((d) => ':' + esc(d)).join(', ')}</span>
         Containers in a Pod share one network, so two of them can't both listen on the same port. In a real
         cluster the second container would crash with "address already in use". Change one of the ports.</div>`
      : ctrs.length > 1
        ? `<div class="callout tip"><span class="callout-title">They share localhost</span>
           <code>${esc(ctrs[1].name)}</code> can reach <code>${esc(ctrs[0].name)}</code> at
           <code>localhost:${esc(ctrs[0].port || '80')}</code>, no service discovery needed.</div>`
        : ''

    const y: string[] = [
      'apiVersion: v1',
      'kind: Pod',
      'metadata:',
      '  name: web',
      '  labels:',
      '    app: web',
      'spec:',
      '  containers:',
    ]
    for (const [i, c] of ctrs.entries()) {
      y.push(`    - name: ${c.name}`, `      image: ${c.image}`)
      if (c.port.trim()) y.push('      ports:', `        - containerPort: ${c.port.trim()}`)
      const env = envPairs(c)
      if (env.length) {
        y.push('      env:')
        for (const [k, v] of env) y.push(`        - name: ${k}`, `          value: "${v}"`)
      }
      if (logs && (i === 0 || c.mountsLogs)) {
        y.push('      volumeMounts:', '        - name: logs', `          mountPath: /var/log/${i === 0 ? 'nginx' : 'app'}`)
      }
    }
    if (logs) y.push('  volumes:', '    - name: logs', '      emptyDir: {}')
    $(lab, '[data-k=yaml]').textContent = y.join('\n')
  }

  const onInput = (e: Event) => {
    const t = e.target as HTMLInputElement
    if (t.dataset.i === undefined) return
    const c = ctrs[Number(t.dataset.i)]
    ;(c as unknown as Record<string, string>)[t.dataset.f!] = t.value
    render()
  }
  const onClick = (e: Event) => {
    const t = e.target as HTMLElement
    const preset = t.closest<HTMLElement>('[data-preset]')?.dataset.preset
    const rm = t.closest<HTMLElement>('[data-rm]')?.dataset.rm
    if (preset) {
      const p = PRESETS[preset]
      if (ctrs.some((c) => c.name === p.name)) return
      ctrs.push({ ...p })
    } else if (rm !== undefined) {
      ctrs.splice(Number(rm), 1)
    } else return
    renderEditors()
    render()
  }

  lab.addEventListener('input', onInput)
  lab.addEventListener('click', onClick)
  renderEditors()
  render()
  return () => {
    lab.removeEventListener('input', onInput)
    lab.removeEventListener('click', onClick)
  }
}

/* -------------------------------------------------------------------------- */

function barePodLab(lab: HTMLElement): () => void {
  type S = 'Running' | 'Terminating' | 'CrashLoop' | 'ContainerCreating'
  let state: S | null = 'Running'
  let restarts = 0
  let age = 0
  const log = $(lab, '[data-k=log]')
  const timers: number[] = []

  function render() {
    const tbl = $(lab, '[data-k=table]')
    tbl.textContent =
      state === null
        ? '$ kubectl get pods\nNo resources found in default namespace.'
        : `$ kubectl get pods\nNAME   READY   STATUS              RESTARTS   AGE\nweb    ${state === 'Running' ? '1/1' : '0/1'}     ${(state === 'CrashLoop' ? 'Error' : state).padEnd(20)}${String(restarts).padEnd(11)}${age}s`
    $<HTMLButtonElement>(lab, '[data-act=delete]').disabled = state === null || state === 'Terminating'
    $<HTMLButtonElement>(lab, '[data-act=crash-ctr]').disabled = state !== 'Running'
    $<HTMLButtonElement>(lab, '[data-act=create]').disabled = state !== null
  }

  const tick = window.setInterval(() => {
    if (state) {
      age++
      render()
    }
  }, 1000)

  const onClick = (e: Event) => {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act
    if (act === 'crash-ctr') {
      state = 'CrashLoop'
      logLine(log, 'web    0/1   Error     ' + restarts, 'err')
      timers.push(
        window.setTimeout(() => {
          restarts++
          state = 'Running'
          logLine(log, `web    1/1   Running   ${restarts}   ← kubelet restarted the container`, 'ok')
          render()
        }, 1200),
      )
    } else if (act === 'delete') {
      state = 'Terminating'
      logLine(log, '$ kubectl delete pod web')
      logLine(log, 'pod "web" deleted', 'warn')
      timers.push(
        window.setTimeout(() => {
          state = null
          logLine(log, '…waiting for a replacement…', '')
          render()
        }, 1200),
        window.setTimeout(() => {
          if (state === null) logLine(log, '…still nothing. Nobody is going to recreate it. 🫠', 'err')
        }, 4000),
      )
    } else if (act === 'create') {
      state = 'ContainerCreating'
      restarts = 0
      age = 0
      logLine(log, '$ kubectl apply -f pod.yaml\npod/web created', 'ok')
      timers.push(
        window.setTimeout(() => {
          state = 'Running'
          render()
        }, 1000),
      )
    }
    render()
  }

  lab.addEventListener('click', onClick)
  render()
  return () => {
    clearInterval(tick)
    timers.forEach(clearTimeout)
    lab.removeEventListener('click', onClick)
  }
}
