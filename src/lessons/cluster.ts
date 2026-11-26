import type { Lesson } from './types.ts'
import { $, logLine, clock } from '../ui/dom.ts'
import { SimCluster } from '../sim/cluster.ts'

const POD_NAMES = ['web', 'api', 'cache', 'worker', 'auth', 'search', 'billing', 'mailer', 'cron', 'chat']

export const cluster: Lesson = {
  id: 'cluster',
  title: 'The Cluster',
  section: 'Foundations',
  num: '03',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Lesson 03 · Foundations</span>
      <h1>The <span class="grad-text">Cluster</span></h1>
      <p class="lead">Pods have to run somewhere. In Kubernetes that "somewhere" is a <strong>cluster</strong>: a group
      of machines that Kubernetes treats as one big pool of compute.</p>

      <h2>Two kinds of machines</h2>
      <div class="cards">
        <div class="card" style="border-color:var(--nebula-violet)"><span class="icon">🧠</span><h4>Control plane (system nodes)</h4>
          <p>The brain. It stores the desired state, decides where Pods go, and watches that everything matches. You talk to it; it talks to the workers.</p></div>
        <div class="card" style="border-color:var(--helm-blue)"><span class="icon">🖥️</span><h4>Worker nodes</h4>
          <p>The muscle. Each worker runs an agent (the <em>kubelet</em>) plus a container runtime, and actually runs your Pods.</p></div>
      </div>

      <div class="callout">
        <span class="callout-title">Keep the control plane a black box for now</span>
        What happens inside the control plane falls a bit outside the scope for newcomers, and on managed
        Kubernetes (EKS, GKE, AKS) you never even see those machines. For now, treat it as <em>"the API you send
        requests to"</em>.
        <details style="margin-top:.5rem"><summary style="cursor:pointer">Curious anyway? Peek inside</summary>
          <ul style="margin:.5rem 0 0">
            <li><strong>kube-apiserver</strong>: the front door. Every request, from you or from inside the cluster, goes through it.</li>
            <li><strong>etcd</strong>: a database holding the cluster's desired and current state.</li>
            <li><strong>kube-scheduler</strong>: picks a worker node for each new Pod.</li>
            <li><strong>kube-controller-manager</strong>: runs the control loops that keep reality matching the desired state.</li>
          </ul>
        </details>
      </div>

      <section class="lab" id="lab-cluster">
        <div class="lab-head"><span class="badge">LAB</span><strong>Run Pods on a cluster</strong>
          <span class="chip" style="margin-left:auto" data-k="summary"></span>
        </div>
        <div class="lab-body">
          <div class="row" style="margin-bottom:1rem">
            <button class="btn primary" data-act="pod">＋ Create a Pod</button>
            <button class="btn" data-act="node">＋ Add worker node</button>
            <button class="btn danger" data-act="fail">🔥 A node fails</button>
            <button class="btn ghost" data-act="reset">↺ Reset</button>
          </div>
          <div data-k="diagram"></div>
          <div class="log" data-k="log"><div>Click "Create a Pod" and watch the scheduler place it.</div></div>
        </div>
      </section>

      <h3>What to notice</h3>
      <ul>
        <li>You never pick the node. You ask the control plane for a Pod and the <strong>scheduler</strong> chooses a worker with room.</li>
        <li>Adding a worker adds capacity. That's how clusters grow from 3 nodes to 3,000.</li>
        <li>When a node fails, its <strong>bare Pods are lost</strong>. Same lesson as before: something has to recreate them.</li>
      </ul>

      <p>One question left: <em>how</em> do you send requests to the control plane? With a command-line tool.</p>
    `
    return clusterLab($(root, '#lab-cluster'))
  },
}

function clusterLab(lab: HTMLElement): () => void {
  let sim = new SimCluster(3)
  let off = sim.on(render)
  const log = $(lab, '[data-k=log]')
  let n = 0

  function render() {
    const ready = sim.nodes.filter((x) => x.ready).length
    $(lab, '[data-k=summary]').textContent = `${ready} node${ready === 1 ? '' : 's'} · ${sim.pods.length} pod${sim.pods.length === 1 ? '' : 's'}`
    const pending = sim.pods.filter((p) => !p.node)
    $(lab, '[data-k=diagram]').innerHTML = `
      <div class="row" style="align-items:stretch;margin-bottom:.8rem;flex-wrap:nowrap">
        <div class="card" style="padding:.7rem .9rem;flex:none;display:grid;place-items:center;text-align:center">
          <div style="font-size:1.4rem">🧑‍💻</div><div style="font-size:.8rem">you<br/><code>kubectl</code></div>
        </div>
        <div style="display:grid;place-items:center;color:var(--text-muted);font-family:var(--font-mono);font-size:.75rem;padding:0 .3rem">──▶<br/>HTTPS</div>
        <div class="card" style="flex:1;border:2px dashed var(--nebula-violet);padding:.7rem .9rem;background:color-mix(in srgb,var(--nebula-violet) 7%,var(--surface))">
          <div class="row" style="justify-content:space-between">
            <strong style="font-family:var(--font-display)">🧠 Control plane</strong>
            <span class="chip">API server</span>
          </div>
          <div style="font-size:.8rem;color:var(--text-muted);margin-top:.3rem">Black box for now. Stores desired state, schedules Pods.</div>
          ${pending.length ? `<div class="row" style="margin-top:.4rem">${pending.map((p) => `<span class="chip amber pop">⏳ ${p.name}: Pending</span>`).join('')}</div>` : ''}
        </div>
      </div>
      <div style="text-align:center;color:var(--text-muted);font-size:.75rem;font-family:var(--font-mono);margin-bottom:.4rem">▼ schedules Pods onto ▼</div>
      <div class="cards" style="margin:0">
        ${sim.nodes
          .map((node) => {
            const pods = sim.pods.filter((p) => p.node === node.name)
            return `<div class="card" style="padding:.8rem;${node.ready ? '' : 'opacity:.45;border-style:dashed'}">
              <div class="row" style="justify-content:space-between;margin-bottom:.2rem">
                <strong style="font-family:var(--font-display);font-size:.95rem">🖥️ ${node.name}</strong>
                <span class="status ${node.ready ? '' : 'red'}"></span>
              </div>
              <div style="font-size:.72rem;color:var(--text-muted);margin-bottom:.5rem">${node.ready ? 'kubelet · containerd' : 'NotReady'}</div>
              <div class="row">${
                pods
                  .map(
                    (p) =>
                      `<span class="chip ${p.status === 'Running' ? 'teal' : p.status === 'Terminating' ? 'red' : 'amber'} pop">⬡ ${p.name}</span>`,
                  )
                  .join('') || `<span style="font-size:.8rem;color:var(--text-muted)">${node.ready ? 'no pods' : ''}</span>`
              }</div>
            </div>`
          })
          .join('')}
      </div>`
  }

  const onClick = (e: Event) => {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act
    switch (act) {
      case 'pod': {
        const base = POD_NAMES[n % POD_NAMES.length]
        const name = n < POD_NAMES.length ? base : `${base}-${Math.floor(n / POD_NAMES.length) + 1}`
        n++
        const p = sim.createPod(name, [{ name, image: 'nginx:1.27', env: {} }], true)
        logLine(log, `[${clock()}] API server: stored Pod "${name}" (Pending)`)
        window.setTimeout(() => {
          if (p.node) logLine(log, `[${clock()}] scheduler: ${name} → ${p.node}`, 'ok')
          else logLine(log, `[${clock()}] scheduler: no ready node for ${name}. It stays Pending.`, 'warn')
        }, 450)
        break
      }
      case 'node': {
        const node = sim.addNode()
        logLine(log, `[${clock()}] ${node.name} joined the cluster`, 'ok')
        break
      }
      case 'fail': {
        const ready = sim.nodes.filter((x) => x.ready)
        if (!ready.length) return logLine(log, 'All nodes are already down. Add one!', 'warn')
        const busiest = ready.sort(
          (a, b) => sim.pods.filter((p) => p.node === b.name).length - sim.pods.filter((p) => p.node === a.name).length,
        )[0]
        const lost = sim.failNode(busiest.name)
        logLine(log, `[${clock()}] 🔥 ${busiest.name} is NotReady`, 'err')
        if (lost.length) logLine(log, `    bare Pods lost forever: ${lost.join(', ')}`, 'err')
        break
      }
      case 'reset':
        off()
        sim.dispose()
        sim = new SimCluster(3)
        off = sim.on(render)
        n = 0
        logLine(log, '— reset —')
        break
    }
    render()
  }

  lab.addEventListener('click', onClick)
  render()
  return () => {
    sim.dispose()
    lab.removeEventListener('click', onClick)
  }
}
