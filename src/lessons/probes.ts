import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const K8S = (path: string, text: string) =>
  `<a href="https://kubernetes.io/docs/${path}" target="_blank" rel="noopener">${text}</a>`

/* ---------- Probes ---------- */

export const probes: Lesson = {
  id: 'probes',
  title: 'Probes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1>Health <span class="grad-text">probes</span></h1>
      <p class="lead">"Running" only means the process hasn't exited. It might be frozen, still starting, or not ready
      for traffic. <strong>Probes</strong> let Kubernetes ask the container how it's really doing, and act on the
      answer.</p>

      <h2 id="pr-three"><span class="step">1</span>Three questions</h2>
      <table class="simple">
        <thead><tr><th>Probe</th><th>Asks</th><th>If it fails</th></tr></thead>
        <tbody>
          <tr><td>startup</td><td>Has it finished starting?</td><td>Keeps waiting, up to a limit, then restarts the
          container. The other two probes don't run until it passes.</td></tr>
          <tr><td>liveness</td><td>Is it still working, or stuck?</td><td><strong>Restarts</strong> the container.</td></tr>
          <tr><td>readiness</td><td>Can it take traffic right now?</td><td>Takes it <strong>out of its Services</strong>,
          without restarting it. Back in when it passes again.</td></tr>
        </tbody>
      </table>
      <p>Each probe can call an HTTP endpoint (<code>httpGet</code>), open a TCP connection (<code>tcpSocket</code>),
      run a command in the container (<code>exec</code>), or make a gRPC health check. It runs every
      <code>periodSeconds</code>, and counts as failed after <code>failureThreshold</code> misses in a row.</p>

      <h2 id="pr-slow"><span class="step">2</span>Why the startup probe exists</h2>
      <p>Picture a <strong>blockchain node</strong>. Before it can serve anything, it verifies the integrity of its
      database: hundreds of gigabytes, which can take half an hour. A liveness probe set for normal operation, say
      "fail after 30 seconds of no answer", would kill it long before it finishes, again and again, forever.</p>
      <p>The <strong>startup probe</strong> gives it a separate, generous budget for starting. Only once it passes do
      the strict liveness and readiness probes take over:</p>
      <section class="lab" id="lab-probes">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A slow-starting node, without and with a startup probe</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 230" role="img" aria-label="Without a startup probe, the liveness probe kills the node while it is still verifying its database, and it restarts forever. With a startup probe, verification finishes, the startup probe passes, liveness takes over, and the node joins its Service once readiness reports it is synced."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="pr-yaml"><span class="step">3</span>All three, together</h2>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: chain-node
spec:
  containers:
    - name: node
      image: ghcr.io/example/chain-node:2.1
      ports:
        - containerPort: 8545
      <span class="hl">startupProbe:</span>              <span class="cm"># up to 180 × 10s = 30 minutes to start</span>
        httpGet:
          path: /health/started
          port: 8545
        periodSeconds: 10
        failureThreshold: 180
      <span class="hl">livenessProbe:</span>             <span class="cm"># after that: 3 misses in 30s = restart</span>
        httpGet:
          path: /health/live
          port: 8545
        periodSeconds: 10
        failureThreshold: 3
      <span class="hl">readinessProbe:</span>            <span class="cm"># traffic only once it's synced</span>
        httpGet:
          path: /health/synced
          port: 8545
        periodSeconds: 10</pre>
      <p>Readiness is a good fit for "synced with the chain": a node that falls behind stops getting requests until it
      catches up, and nobody restarts it while it does.</p>

      <div class="callout warn">
        <span class="callout-title">Keep liveness simple</span>
        A liveness probe should only ask "is <em>this</em> process stuck?". If it also checks the database, a database
        hiccup makes Kubernetes restart every Pod at once, which makes things worse. Dependencies belong in readiness,
        if anywhere.
      </div>
      <p>See ${K8S('tasks/configure-pod-container/configure-liveness-readiness-startup-probes/', 'configuring probes')}
      in the Kubernetes docs.</p>
      <p>Next: init containers, for work that must happen before the app starts.</p>
    `
    return probeAnim($(root, '#lab-probes'))
  },
}

function probeAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const probeRow = (k: string, y: number, label: string) => `
    <text x="250" y="${y}" class="svg-tiny">${label}</text>
    <text x="340" y="${y}" class="label" data-p="${k}"></text>`
  svg.innerHTML = `
    <g class="box pod" data-k="pod"><rect x="10" y="20" width="420" height="190" rx="16" /></g>
    <text x="28" y="46" class="svg-sub">Pod: chain-node</text>
    <text x="28" y="74" class="svg-tiny">verifying database</text>
    <rect class="bar bar-cap" x="28" y="84" width="200" height="16" rx="4" />
    <rect class="bar bar-pod" data-k="prog" x="28" y="84" width="0" height="16" rx="4" />
    <text x="28" y="124" class="svg-tiny" data-k="restarts"></text>
    <text x="28" y="150" class="label" data-k="state"></text>
    ${probeRow('s', 74, 'startup')}${probeRow('l', 110, 'liveness')}${probeRow('r', 146, 'readiness')}
    <path class="wire" d="M430 115 L480 115" />
    <g class="box svc" data-k="svc"><rect x="480" y="70" width="170" height="90" rx="14" /></g>
    <text x="565" y="100" text-anchor="middle" class="svg-sub">Service: rpc</text>
    <text x="565" y="124" text-anchor="middle" class="svg-tiny" data-k="eps"></text>`
  const q = (s: string) => svg.querySelector(s)!
  const t = (k: string, v: string) => (q(`[data-k=${k}]`).textContent = v)
  const probe = (k: string, v: string, tone: 'ok' | 'bad' | 'off') => {
    const el = q(`[data-p=${k}]`)
    el.textContent = v
    el.classList.toggle('tag-shared', tone === 'ok')
    el.classList.toggle('blocked-text', tone === 'bad')
  }
  const prog = (f: number, ms = 600) => {
    const el = q('[data-k=prog]') as SVGRectElement
    el.style.transition = `width ${ms}ms linear`
    el.setAttribute('width', String(200 * f))
  }
  const svc = (on: boolean) => {
    q('[data-k=svc]').classList.toggle('on', on)
    t('eps', on ? 'endpoints: chain-node ✓' : 'endpoints: none')
  }

  return autoplay(lab, async (pause) => {
    // Without a startup probe
    status(lab, 'no startup probe', 'red')
    svc(false)
    t('state', '')
    probe('s', '(none)', 'off')
    probe('r', 'waiting', 'off')
    for (let restart = 0; restart < 2; restart++) {
      t('restarts', `restarts: ${restart}`)
      prog(0, 0)
      probe('l', 'checking…', 'off')
      caption(lab, restart === 0
        ? 'Without a startup probe: the node starts verifying its database. Liveness is already checking it…'
        : 'It starts over, from zero. And the same thing happens again…')
      prog(0.12, 1600)
      if (!(await pause(1800))) return
      probe('l', 'failed ×3', 'bad')
      t('state', 'killed by liveness')
      caption(lab, '…gets no answer three times, and restarts the container, long before verification could finish.')
      if (!(await pause(2000))) return
      t('state', '')
    }
    t('state', 'CrashLoopBackOff')
    caption(lab, 'It never gets past 12%. Forever.')
    if (!(await pause(2400))) return

    // With a startup probe
    status(lab, 'startup probe', 'teal')
    t('restarts', 'restarts: 0')
    t('state', '')
    prog(0, 0)
    probe('s', 'waiting…', 'off')
    probe('l', 'not yet', 'off')
    probe('r', 'not yet', 'off')
    caption(lab, 'With a startup probe: liveness and readiness wait. The startup probe allows up to 30 minutes.')
    if (!(await pause(1600))) return
    prog(1, 3600)
    caption(lab, 'Verification takes its time: 25 minutes, sped up here…')
    if (!(await pause(3800))) return
    probe('s', 'passed ✓', 'ok')
    probe('l', 'passing', 'ok')
    probe('r', 'syncing…', 'off')
    caption(lab, 'Started! Now the strict liveness probe takes over. Readiness waits for the node to sync…')
    if (!(await pause(2400))) return
    probe('r', 'synced ✓', 'ok')
    svc(true)
    t('state', 'Running, Ready')
    caption(lab, '…and once it\'s synced, readiness passes and the Service starts sending it requests.')
    await pause(3600)
  })
}

/* ---------- Init containers ---------- */

export const initContainers: Lesson = {
  id: 'init-containers',
  title: 'Init containers',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1><span class="grad-text">Init</span> containers</h1>
      <p class="lead">Some work has to happen <em>before</em> the app starts: wait for a database, run migrations,
      download files. <strong>Init containers</strong> do exactly that. They run first, one after another, and each
      must finish successfully before the next one starts.</p>

      <h2 id="ic-yaml"><span class="step">1</span>Before the app</h2>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: api
spec:
  <span class="hl">initContainers:</span>
    - name: wait-for-db                   <span class="cm"># 1. wait until the database answers</span>
      image: busybox:1.36
      command: ["sh", "-c", "until nc -z db 5432; do sleep 2; done"]
    - name: migrate                       <span class="cm"># 2. then update its tables</span>
      image: ghcr.io/example/api:1.5.0
      args: ["migrate", "--up"]
  containers:
    - name: api                           <span class="cm"># 3. only then, the app</span>
      image: ghcr.io/example/api:1.5.0</pre>
      <section class="lab" id="lab-init">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A Pod starting, step by step</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 170" role="img" aria-label="The wait-for-db init container retries until the database answers, then migrate runs and completes, and only then does the api container start. kubectl shows Init:0/2, Init:1/2, PodInitializing, then Running."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>While it starts, <code>kubectl get pods</code> shows the progress: <code>Init:0/2</code>, <code>Init:1/2</code>,
      <code>PodInitializing</code>, then <code>Running</code>. If an init container fails, you'll see
      <code>Init:Error</code> or <code>Init:CrashLoopBackOff</code>, and <code>kubectl logs api -c migrate</code> tells
      you why.</p>

      <h2 id="ic-uses"><span class="step">2</span>Good uses</h2>
      <div class="cards">
        <div class="card"><h4>Wait for a dependency</h4><p>Hold the app back until a database or another service answers.</p></div>
        <div class="card"><h4>Prepare the data</h4><p>Run migrations, or download and unpack files into a shared
        <code>emptyDir</code> volume the app reads.</p></div>
        <div class="card"><h4>Use other tools</h4><p>An init container can use a different image with tools the app's
        image doesn't have, like <code>git</code> or <code>yq</code>.</p></div>
      </div>
      <p>Init containers share the Pod's volumes, so whatever they write to a shared volume, the app finds there.</p>

      <h2 id="ic-sidecar"><span class="step">3</span>Native sidecars</h2>
      <p>Give an init container <code>restartPolicy: Always</code>, and it becomes a <strong>sidecar</strong>: it starts
      before the app like any init container, but keeps running next to it, and stops after it. This is now the
      recommended way to run helpers like log shippers or proxies:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: api
spec:
  initContainers:
    - name: log-shipper
      image: cr.fluentbit.io/fluent/fluent-bit:3.2
      <span class="hl">restartPolicy: Always</span>               <span class="cm"># a sidecar, not a one-off step</span>
  containers:
    - name: api
      image: ghcr.io/example/api:1.5.0</pre>
      <p>It fixes an old annoyance: a Job with a plain sidecar container never finished, because the sidecar never
      exited. Native sidecars stop on their own once the main container is done.</p>
      <p>See ${K8S('concepts/workloads/pods/init-containers/', 'init containers')} and
      ${K8S('concepts/workloads/pods/sidecar-containers/', 'sidecar containers')} in the Kubernetes docs.</p>
      <p>Next: taints and tolerations, keeping Pods off a node.</p>
    `
    return initAnim($(root, '#lab-init'))
  },
}

function initAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const steps = ['wait-for-db', 'migrate', 'api']
  const X = (i: number) => 20 + i * 215
  svg.innerHTML = `
    ${[0, 1].map((i) => `<path class="wire" d="M${X(i) + 190} 70 L${X(i + 1)} 70" />`).join('')}
    ${steps
      .map(
        (s, i) => `<g class="box ${i < 2 ? 'cp' : 'pod'}" data-s="${i}"><rect x="${X(i)}" y="30" width="190" height="80" rx="12" /></g>
        <text x="${X(i) + 95}" y="58" text-anchor="middle" class="svg-sub">${i < 2 ? 'init: ' : ''}${s}</text>
        <text x="${X(i) + 95}" y="84" text-anchor="middle" class="label" data-t="${i}"></text>`,
      )
      .join('')}
    <text x="20" y="150" class="svg-tiny">kubectl get pods  →</text>
    <text x="150" y="150" class="label" data-k="phase"></text>`
  const q = (s: string) => svg.querySelector(s)!
  const set = (i: number, text: string, state: 'wait' | 'run' | 'done') => {
    q(`[data-t="${i}"]`).textContent = text
    q(`[data-s="${i}"]`).classList.toggle('on', state === 'run')
    q(`[data-t="${i}"]`).classList.toggle('tag-shared', state === 'done')
  }
  const phase = (p: string) => (q('[data-k=phase]').textContent = p)

  return autoplay(lab, async (pause) => {
    set(0, 'waiting', 'wait')
    set(1, 'waiting', 'wait')
    set(2, 'waiting', 'wait')
    phase('Init:0/2')
    status(lab, 'initializing', 'amber')
    caption(lab, 'First, wait-for-db runs. The database isn\'t up yet, so it keeps trying…')
    for (const n of [1, 2, 3]) {
      set(0, `db? no… (${n})`, 'run')
      if (!(await pause(700))) return
    }
    set(0, 'db answered ✓', 'done')
    phase('Init:1/2')
    caption(lab, '…the database answers, and it exits successfully. Next: migrate.')
    if (!(await pause(1400))) return
    set(1, 'migrating…', 'run')
    if (!(await pause(1600))) return
    set(1, 'done ✓', 'done')
    phase('PodInitializing')
    caption(lab, 'Migrations applied. Every init container has succeeded…')
    if (!(await pause(1400))) return
    set(2, 'running', 'run')
    phase('Running')
    status(lab, 'running', 'teal')
    caption(lab, '…so the app starts, with its database ready and up to date.')
    await pause(3200)
  })
}
