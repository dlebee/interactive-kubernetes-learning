import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { SimCluster, type SimContainer, type SimPod } from '../sim/cluster.ts'
import { parse as parseYaml } from 'yaml'

const DEFAULT_YAML = `apiVersion: v1
kind: Pod
metadata:
  name: web
  labels:
    app: web
spec:
  containers:
    - name: web
      image: nginx:1.27
      ports:
        - containerPort: 80
      env:
        - name: APP_ENV
          value: production
`

const MISSIONS = [
  { id: 'run', text: 'Create a Pod <strong>imperatively</strong>: <code>kubectl run api --image=redis:7</code>' },
  { id: 'get', text: 'List your Pods: <code>kubectl get pods</code>' },
  { id: 'apply', text: 'Create a Pod <strong>declaratively</strong> from the file: <code>kubectl apply -f pod.yaml</code>' },
  { id: 'unchanged', text: 'Run the same <code>apply</code> again. Nothing changes: it\'s <em>idempotent</em>' },
  { id: 'configured', text: 'Edit the image in <code>pod.yaml</code> (try <code>nginx:1.28</code>) and <code>apply</code> again' },
  { id: 'delete', text: 'Delete a Pod: <code>kubectl delete pod api</code>' },
]

export const kubectl: Lesson = {
  id: 'kubectl',
  title: 'kubectl: talking to the cluster',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Core concepts</span>
      <h1><span class="grad-text">kubectl</span>: talking to the cluster</h1>
      <p class="lead">To interact with a cluster you need a CLI. It's called <code>kubectl</code> (say "kube-control",
      "kube-C-T-L" or "kube-cuddle", all are fine). Every <code>kubectl</code> command is a request to the control
      plane's API.</p>

      <div class="callout">
        <span class="callout-title">You'll see the word "Pod" here</span>
        For now, read <strong>Pod</strong> as "a container running in the cluster". The next lesson explains
        exactly what a Pod is.
      </div>

      <h2>Two ways to use it</h2>
      <div class="cards">
        <div class="card" style="border-color:var(--signal-amber)"><span class="icon">🗣️</span><h4>Imperative</h4>
          <p>You give <strong>commands</strong>: "create this", "delete that". Fast for experiments and one-offs.</p>
          <pre style="margin-top:.6rem;font-size:.78rem">kubectl run web --image=nginx:1.27
kubectl delete pod web</pre></div>
        <div class="card" style="border-color:var(--pod-teal)"><span class="icon">📜</span><h4>Declarative</h4>
          <p>You write the <strong>desired state</strong> in a YAML file and tell Kubernetes "make it so". It figures out create vs. update.</p>
          <pre style="margin-top:.6rem;font-size:.78rem">kubectl apply -f pod.yaml</pre></div>
      </div>

      <div class="callout tip">
        <span class="callout-title">Which one should I use?</span>
        Imperative is great for learning and quick debugging. Declarative is how real teams work: the YAML files live in
        git, get reviewed in pull requests, and can recreate your whole setup from scratch. Strictly speaking the
        Kubernetes docs list a third style in between, <em>imperative object configuration</em> (<code>kubectl create -f</code>,
        <code>kubectl replace -f</code>): a file, but you still say which action to take. <code>create -f</code> fails if
        the object already exists; <code>apply -f</code> doesn't care.
      </div>

      <section class="lab" id="lab-kubectl">
        <div class="lab-head"><span class="badge">LAB</span><strong>Your first kubectl session</strong>
          <span class="chip" style="margin-left:auto" data-k="score"></span>
        </div>
        <div class="lab-body">
          <ol data-k="missions" style="margin:0 0 1rem;padding-left:1.2rem"></ol>
          <div class="lab-grid">
            <div class="field" style="margin:0"><span>pod.yaml (edit me)</span>
              <textarea class="mono" data-k="yaml" rows="18" spellcheck="false" style="width:100%;height:100%;min-height:330px;resize:vertical"></textarea>
            </div>
            <div class="field" style="margin:0"><span>terminal</span>
              <div data-k="term" style="background:var(--code-bg);border-radius:var(--radius);padding:.7rem .8rem;font-family:var(--font-mono);font-size:.8rem;color:#d6def5;height:330px;overflow-y:auto;cursor:text">
                <div data-k="out" style="white-space:pre-wrap"></div>
                <div style="display:flex;gap:.4rem"><span style="color:#5eead4">$</span>
                  <input data-k="cmd" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="command"
                    style="flex:1;background:transparent;border:0;outline:0;color:inherit;font:inherit;padding:0" />
                </div>
              </div>
            </div>
          </div>
          <div class="row" style="margin-top:.7rem;font-size:.82rem;color:var(--text-muted)">
            Try: <code>help</code> · <code>kubectl get pods -o wide</code> · <code>kubectl describe pod web</code> · <code>kubectl get nodes</code> · ↑ for history
          </div>
        </div>
      </section>

      <h2>What you learned</h2>
      <ul>
        <li><code>kubectl</code> sends requests to the control plane. It never talks to nodes directly.</li>
        <li><strong>Imperative</strong>: you say what <em>to do</em>. <strong>Declarative</strong>: you say what you <em>want</em>.</li>
        <li><code>apply</code> is idempotent: run it once or ten times, you get the same result.</li>
        <li>Most of a Pod can't be changed after it's created (the image is an exception). Pods are meant to be
          <em>replaced</em>, not edited.</li>
      </ul>
      <p>Next: what is a Pod, exactly?</p>
    `
    return kubectlLab($(root, '#lab-kubectl'))
  },
}

/* -------------------------------------------------------------------------- */

function kubectlLab(lab: HTMLElement): () => void {
  const sim = new SimCluster(2)
  const done = new Set<string>()
  const history: string[] = []
  let hIdx = 0

  const yamlEl = $<HTMLTextAreaElement>(lab, '[data-k=yaml]')
  const out = $(lab, '[data-k=out]')
  const input = $<HTMLInputElement>(lab, '[data-k=cmd]')
  const term = $(lab, '[data-k=term]')
  yamlEl.value = DEFAULT_YAML

  const print = (text: string, color = '') => {
    const d = document.createElement('div')
    d.textContent = text
    if (color) d.style.color = color
    out.append(d)
    term.scrollTop = term.scrollHeight
  }
  const err = (t: string) => print(t, '#ff8a95')
  const ok = (t: string) => print(t, '#5eead4')

  function renderMissions() {
    $(lab, '[data-k=missions]').innerHTML = MISSIONS.map(
      (m) => `<li style="margin-bottom:.2rem;${done.has(m.id) ? 'color:var(--text-muted);text-decoration:line-through' : ''}">
        ${done.has(m.id) ? '✅ ' : ''}${m.text}</li>`,
    ).join('')
    const s = $(lab, '[data-k=score]')
    s.textContent = `${done.size}/${MISSIONS.length} missions`
    s.className = `chip ${done.size === MISSIONS.length ? 'teal' : ''}`
  }
  const complete = (id: string) => {
    if (!done.has(id)) {
      done.add(id)
      renderMissions()
      if (done.size === MISSIONS.length) ok('\n🎉 All missions complete! You can drive a cluster now.')
    }
  }

  /** Parse pod.yaml into a name + containers, or throw a kubectl-style error. */
  function readManifest(): { name: string; containers: SimContainer[] } {
    let doc: any
    try {
      doc = parseYaml(yamlEl.value)
    } catch (e) {
      throw new Error(`error: error parsing pod.yaml: ${(e as Error).message.split('\n')[0]}`)
    }
    if (!doc || typeof doc !== 'object') throw new Error('error: no objects passed to apply')
    if (doc.kind !== 'Pod') throw new Error(`error: this lab only knows kind "Pod" (got "${doc.kind ?? ''}")`)
    const name = doc.metadata?.name
    if (!name) throw new Error('error: resource name may not be empty (metadata.name)')
    const cs = doc.spec?.containers
    if (!Array.isArray(cs) || !cs.length) throw new Error(`The Pod "${name}" is invalid: spec.containers: Required value`)
    const containers = cs.map((c: any, i: number): SimContainer => {
      if (!c?.name) throw new Error(`The Pod "${name}" is invalid: spec.containers[${i}].name: Required value`)
      if (!c?.image) throw new Error(`The Pod "${name}" is invalid: spec.containers[${i}].image: Required value`)
      const env: Record<string, string> = {}
      for (const e of c.env ?? []) if (e?.name) env[e.name] = String(e.value ?? '')
      return { name: String(c.name), image: String(c.image), env, port: c.ports?.[0]?.containerPort }
    })
    return { name: String(name), containers }
  }

  const sameExceptImage = (a: SimContainer[], b: SimContainer[]) =>
    a.length === b.length &&
    a.every((c, i) => c.name === b[i].name && c.port === b[i].port && JSON.stringify(c.env) === JSON.stringify(b[i].env))
  const identical = (a: SimContainer[], b: SimContainer[]) =>
    sameExceptImage(a, b) && a.every((c, i) => c.image === b[i].image)

  function podTable(pods: SimPod[], wide: boolean) {
    if (!pods.length) return print('No resources found in default namespace.')
    const rows = pods.map((p) => {
      const ready = `${p.status === 'Running' ? p.containers.length : 0}/${p.containers.length}`
      const base = [p.name, ready, p.status, '0', sim.age(p)]
      return wide ? [...base, p.node ? p.ip : '<none>', p.node ?? '<none>'] : base
    })
    const head = ['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE', ...(wide ? ['IP', 'NODE'] : [])]
    const all = [head, ...rows]
    const widths = head.map((_, i) => Math.max(...all.map((r) => r[i].length)) + 3)
    print(all.map((r) => r.map((c, i) => c.padEnd(widths[i])).join('').trimEnd()).join('\n'))
  }

  function exec(line: string) {
    print(`$ ${line}`, '#9aa4c4')
    const args = line.trim().split(/\s+/).filter(Boolean)
    if (!args.length) return
    if (args[0] === 'clear') return void (out.innerHTML = '')
    if (args[0] === 'help') {
      return print(`Commands this lab understands:
  kubectl run NAME --image=IMAGE [--env=K=V] [--port=N]
  kubectl get pods [-o wide]        kubectl get pod NAME
  kubectl get nodes
  kubectl describe pod NAME
  kubectl apply -f pod.yaml         kubectl create -f pod.yaml
  kubectl delete pod NAME           kubectl delete -f pod.yaml
  clear`)
    }
    if (args[0] !== 'kubectl' && args[0] !== 'k') {
      return err(`zsh: command not found: ${args[0]}`)
    }
    const [verb, ...rest] = args.slice(1)
    const flag = (name: string) => {
      const hit = rest.find((a) => a.startsWith(`--${name}=`))
      return hit?.slice(name.length + 3)
    }
    const fileArg = () => {
      const i = rest.indexOf('-f')
      return i >= 0 ? rest[i + 1] : rest.find((a) => a.startsWith('--filename='))?.slice(11)
    }

    switch (verb) {
      case 'run': {
        const name = rest.find((a) => !a.startsWith('-'))
        const image = flag('image')
        if (!name) return err('error: NAME is required for run')
        if (!image) return err('error: required flag(s) "image" not set')
        if (sim.getPod(name)) return err(`Error from server (AlreadyExists): pods "${name}" already exists`)
        const env: Record<string, string> = {}
        for (const a of rest.filter((a) => a.startsWith('--env='))) {
          const kv = a.slice(6)
          env[kv.split('=')[0]] = kv.split('=').slice(1).join('=')
        }
        const port = flag('port')
        sim.createPod(name, [{ name, image, env, port: port ? Number(port) : undefined }], false)
        print(`pod/${name} created`)
        return complete('run')
      }

      case 'get': {
        const [kind, name] = rest.filter((a) => !a.startsWith('-') && a !== 'wide' && a !== 'yaml')
        const wide = rest.includes('wide') || rest.includes('-owide')
        if (['nodes', 'node', 'no'].includes(kind)) {
          return print(
            ['NAME       STATUS   ROLES    AGE   VERSION', ...sim.nodes.map((n) => `${n.name.padEnd(11)}${(n.ready ? 'Ready' : 'NotReady').padEnd(9)}<none>   12d   v1.34.1`)].join('\n'),
          )
        }
        if (['pods', 'pod', 'po'].includes(kind)) {
          if (name) {
            const p = sim.getPod(name)
            if (!p) return err(`Error from server (NotFound): pods "${name}" not found`)
            podTable([p], wide)
          } else podTable(sim.pods, wide)
          return complete('get')
        }
        return err(kind ? `error: the server doesn't have a resource type "${kind}"` : 'error: You must specify the type of resource to get.')
      }

      case 'describe': {
        const name = rest.find((a) => !['pod', 'pods', 'po'].includes(a))
        const p = name ? sim.getPod(name) : undefined
        if (!p) return err(`Error from server (NotFound): pods "${name ?? ''}" not found`)
        return print(
          [
            `Name:         ${p.name}`,
            `Namespace:    default`,
            `Node:         ${p.node ?? '<none>'}`,
            `Status:       ${p.status}`,
            `IP:           ${p.node ? p.ip : '<none>'}`,
            `Controlled By: <none>    ← a bare Pod: nothing will recreate it`,
            `Containers:`,
            ...p.containers.flatMap((c) => [
              `  ${c.name}:`,
              `    Image:      ${c.image}`,
              `    Port:       ${c.port ?? '<none>'}`,
              `    Environment:${Object.keys(c.env).length ? '' : ' <none>'}`,
              ...Object.entries(c.env).map(([k, v]) => `      ${k}: ${v}`),
            ]),
            p.applied ? `Annotations:  kubectl.kubernetes.io/last-applied-configuration: {...}` : `Annotations:  <none>`,
          ].join('\n'),
        )
      }

      case 'apply':
      case 'create': {
        const f = fileArg()
        if (!f) return err(`error: must specify one of -f and -k`)
        if (f !== 'pod.yaml') return err(`error: the path "${f}" does not exist`)
        let m
        try {
          m = readManifest()
        } catch (e) {
          return err((e as Error).message)
        }
        const existing = sim.getPod(m.name)
        if (verb === 'create') {
          if (existing) return err(`Error from server (AlreadyExists): error when creating "pod.yaml": pods "${m.name}" already exists`)
          sim.createPod(m.name, m.containers, false)
          return print(`pod/${m.name} created`)
        }
        if (!existing) {
          sim.createPod(m.name, m.containers, true)
          print(`pod/${m.name} created`)
          return complete('apply')
        }
        if (existing.status === 'Terminating') return err(`Error from server (Conflict): pod "${m.name}" is being deleted, try again in a second`)
        if (!existing.applied) {
          print(
            `Warning: resource pods/${m.name} is missing the kubectl.kubernetes.io/last-applied-configuration annotation which is required by kubectl apply. It will be patched automatically.`,
            '#f8c96a',
          )
          existing.applied = true
        }
        if (identical(existing.containers, m.containers)) {
          print(`pod/${m.name} unchanged`)
          return complete('unchanged')
        }
        if (sameExceptImage(existing.containers, m.containers)) {
          existing.containers = m.containers
          print(`pod/${m.name} configured`)
          return complete('configured')
        }
        return err(
          `The Pod "${m.name}" is invalid: spec: Forbidden: pod updates may not change fields other than spec.containers[*].image, spec.initContainers[*].image, spec.activeDeadlineSeconds, spec.tolerations (only additions to existing tolerations) or spec.terminationGracePeriodSeconds\n\n→ Tip: delete the Pod and apply again. Pods are meant to be replaced, not edited.`,
        )
      }

      case 'delete': {
        let name: string | undefined
        const f = fileArg()
        if (f) {
          if (f !== 'pod.yaml') return err(`error: the path "${f}" does not exist`)
          try {
            name = readManifest().name
          } catch (e) {
            return err((e as Error).message)
          }
        } else {
          name = rest.find((a) => !['pod', 'pods', 'po'].includes(a) && !a.startsWith('-'))
          if (!name) return err('error: resource(s) were provided, but no name was specified')
        }
        if (!sim.getPod(name)) return err(`Error from server (NotFound): pods "${name}" not found`)
        sim.deletePod(name)
        print(`pod "${name}" deleted`)
        return complete('delete')
      }

      case undefined:
        return print('kubectl controls the Kubernetes cluster manager.\nType "help" to see what this lab supports.')
      default:
        return err(`error: unknown command "${verb}" for "kubectl" (this lab supports: run, get, describe, apply, create, delete)`)
    }
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      const line = input.value
      input.value = ''
      if (line.trim()) history.push(line)
      hIdx = history.length
      exec(line)
    } else if (e.key === 'ArrowUp') {
      if (hIdx > 0) input.value = history[--hIdx]
      e.preventDefault()
    } else if (e.key === 'ArrowDown') {
      hIdx = Math.min(history.length, hIdx + 1)
      input.value = history[hIdx] ?? ''
      e.preventDefault()
    }
  }
  const focus = () => {
    if (!window.getSelection()?.toString()) input.focus({ preventScroll: true })
  }

  input.addEventListener('keydown', onKey)
  term.addEventListener('click', focus)
  print('Connected to cluster "learning-lab" (2 worker nodes). Type help to get started.', '#9aa4c4')
  renderMissions()
  return () => {
    sim.dispose()
    input.removeEventListener('keydown', onKey)
    term.removeEventListener('click', focus)
  }
}
