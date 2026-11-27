import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

export const statefulSet: Lesson = {
  id: 'statefulset',
  title: 'StatefulSets',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Workloads</span>
      <h1>The <span class="grad-text">StatefulSet</span></h1>
      <p class="lead">A Deployment's Pods are interchangeable: random names, shared storage at most. A
      <strong>StatefulSet</strong> is for apps where every copy is its own thing, with its own name and its own
      data. Databases, mostly.</p>

      <h2 id="sts-diff"><span class="step">1</span>What's different</h2>
      <div class="cards">
        <div class="card">
          <h4>Stable names</h4>
          <p>Pods are numbered: <code>db-0</code>, <code>db-1</code>, <code>db-2</code>. A replacement gets the same
          name back.</p>
        </div>
        <div class="card">
          <h4>Its own disk</h4>
          <p>Each Pod gets its own PVC, <code>data-db-0</code>, <code>data-db-1</code>…, and always gets the same one
          back.</p>
        </div>
        <div class="card">
          <h4>In order</h4>
          <p>By default, <code>db-1</code> starts only once <code>db-0</code> is ready, and scaling down removes the
          highest number first. You can change that (step 4).</p>
        </div>
        <div class="card">
          <h4>Its own address</h4>
          <p>Each Pod gets a DNS name, like <code>db-0.db</code>, so the others can find a specific one.</p>
        </div>
      </div>

      <section class="lab" id="lab-sts">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Ordered Pods, each with its own disk</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 250" role="img" aria-label="A StatefulSet starts db-0, db-1 and db-2 in order, each with its own claim. db-1 is deleted and comes back with the same name and the same disk"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="sts-yaml"><span class="step">2</span>The YAML</h2>
      <p>First, a <strong>headless</strong> Service. With <code>clusterIP: None</code> it doesn't balance traffic; it
      just gives each Pod its own DNS name:</p>
      <pre>apiVersion: v1
kind: Service
metadata:
  name: db
spec:
  <span class="hl">clusterIP: None</span>          <span class="cm"># headless: one DNS name per Pod</span>
  selector:
    app: db
  ports:
    - port: 5432</pre>
      <p>Then the StatefulSet. Instead of naming one claim, it has a <strong>template</strong> for claims, and each
      Pod gets its own:</p>
      <pre>apiVersion: apps/v1
<span class="hl">kind: StatefulSet</span>
metadata:
  name: db
spec:
  <span class="hl">serviceName: db</span>          <span class="cm"># the headless Service above</span>
  replicas: 3
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
        - name: postgres
          image: postgres:17
          env:
            - name: POSTGRES_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: db-credentials
                  key: password
            - name: PGDATA
              value: /var/lib/postgresql/data/pgdata
          ports:
            - containerPort: 5432
          volumeMounts:
            - name: data
              mountPath: /var/lib/postgresql/data
  <span class="hl">volumeClaimTemplates:</span>    <span class="cm"># one PVC per Pod</span>
    - metadata:
        name: data
      spec:
        accessModes:
          - ReadWriteOnce
        resources:
          requests:
            storage: 1Gi</pre>

      <h2 id="sts-headless"><span class="step">3</span>Is the headless Service required?</h2>
      <p>Not strictly. <code>serviceName</code> only points at it by name: Kubernetes doesn't create that Service for
      you, and doesn't check that it exists.</p>
      <ul>
        <li><strong>Without it</strong>, the Pods still run, with their stable names, their order and their own
        disks. You only lose the per-Pod DNS names: <code>db-0.db</code> won't resolve.</li>
        <li><strong>You need it</strong> when the Pods must find each other, like a replica connecting to the primary
        at <code>db-0.db</code>. That's most databases, which is why almost every StatefulSet has one.</li>
        <li><strong>You'll often add a second, normal Service</strong> as well, to spread clients across all the
        Pods, for example for read-only queries:</li>
      </ul>
      <pre>apiVersion: v1
kind: Service
metadata:
  name: db-read             <span class="cm"># clients call db-read:5432</span>
spec:
  selector:
    app: db                 <span class="cm"># the same Pods, load-balanced</span>
  ports:
    - port: 5432</pre>
      <p>Same Pods, two Services: <code>db</code> to reach one specific Pod, <code>db-read</code> to reach any of
      them.</p>

      <h2 id="sts-order"><span class="step">4</span>Ordered or parallel, and how updates roll</h2>
      <p>Two settings control the order things happen in.</p>
      <div class="cards">
        <div class="card">
          <h4>podManagementPolicy</h4>
          <p><code>OrderedReady</code> (the default): create and remove Pods one at a time, in order.
          <code>Parallel</code>: all at once, for apps whose Pods don't depend on each other, like P2P nodes. This only
          affects creating and scaling, not updates.</p>
        </div>
        <div class="card">
          <h4>updateStrategy</h4>
          <p><code>RollingUpdate</code> (the default): replace Pods one at a time, <strong>highest number
          first</strong>, each one ready before the next. <code>OnDelete</code>: nothing changes until you delete a
          Pod yourself.</p>
        </div>
      </div>

      <section class="lab" id="lab-sts-roll">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A StatefulSet rolling update</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 130" role="img" aria-label="The image changes from postgres 17.5 to 17.6. db-2 is updated first, then db-1, then db-0, each waiting for the previous one to be ready"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <p>A rolling update can also stop partway. With <code>partition: 2</code>, only Pods numbered 2 and up are
      updated, so you can try a new version on <code>db-2</code> first, then lower the number to roll it further:</p>
      <pre>apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db
  replicas: 3
  <span class="hl">podManagementPolicy: OrderedReady</span>   <span class="cm"># or Parallel</span>
  <span class="hl">updateStrategy:
    type: RollingUpdate</span>                <span class="cm"># or OnDelete</span>
    <span class="hl">rollingUpdate:
      partition: 2</span>                     <span class="cm"># only update db-2 and up</span>
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
        - name: postgres
          image: postgres:17.6
          env:
            - name: POSTGRES_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: db-credentials
                  key: password
            - name: PGDATA
              value: /var/lib/postgresql/data/pgdata
          volumeMounts:
            - name: data
              mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
    - metadata:
        name: data
      spec:
        accessModes:
          - ReadWriteOnce
        resources:
          requests:
            storage: 1Gi</pre>

      <div class="callout warn">
        <span class="callout-title">A StatefulSet doesn't make a cluster</span>
        These are three <em>separate</em> databases. The StatefulSet gives them stable names and disks, but making
        them copy each other is the database's job: you configure its replication, or use an
        <strong>operator</strong> that does it for you.
      </div>

      <div class="callout tip">
        <span class="callout-title">Deleting a StatefulSet keeps the data</span>
        The PVCs it created stay behind, on purpose. Delete them yourself when you're sure.
      </div>
      <p>Next: Jobs and CronJobs, for work that finishes.</p>
    `
    const a = stsAnim($(root, '#lab-sts'))
    const b = rollAnim($(root, '#lab-sts-roll'))
    return () => {
      a()
      b()
    }
  },
}

/** db-0, db-1, db-2 start in order with their own disks; db-1 is replaced with the same name and disk. */
function stsAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const COL = (i: number) => 220 + i * 148
  svg.innerHTML = `
    <g class="box cp"><rect x="10" y="14" width="170" height="64" rx="12" /></g>
    <text x="26" y="42" class="svg-sub">StatefulSet: db</text>
    <text x="26" y="60" class="svg-tiny">replicas: 3</text>
    ${[0, 1, 2]
      .map(
        (i) => `<path class="wire entry" data-w="${i}" d="M180 46 L${COL(i)} 46" />
        <g class="entry" data-pod="${i}">
          <g class="box pod"><rect x="${COL(i)}" y="18" width="128" height="56" rx="12" /></g>
          <text x="${COL(i) + 64}" y="44" text-anchor="middle" class="svg-sub">Pod db-${i}</text>
          <text x="${COL(i) + 64}" y="62" text-anchor="middle" class="svg-tiny" data-st="${i}"></text>
        </g>
        <g class="entry" data-disk="${i}">
          <path class="wire" d="M${COL(i) + 64} 74 L${COL(i) + 64} 120" />
          <g class="box svc on"><rect x="${COL(i)}" y="120" width="128" height="56" rx="12" /></g>
          <text x="${COL(i) + 64}" y="146" text-anchor="middle" class="svg-sub">PVC</text>
          <text x="${COL(i) + 64}" y="164" text-anchor="middle" class="svg-tiny">data-db-${i}</text>
          <text x="${COL(i) + 64}" y="204" text-anchor="middle" class="svg-tiny">db-${i}.db</text>
        </g>`,
      )
      .join('')}`

  const q = (s: string) => svg.querySelector(s)!
  const set = (s: string, on: boolean) => q(s).classList.toggle('show', on)
  const st = (i: number, t: string) => (q(`[data-st="${i}"]`).textContent = t)

  return autoplay(lab, async (pause) => {
    for (const i of [0, 1, 2]) {
      set(`[data-pod="${i}"]`, false)
      set(`[data-disk="${i}"]`, false)
      set(`[data-w="${i}"]`, false)
    }
    for (const i of [0, 1, 2]) {
      set(`[data-w="${i}"]`, true)
      set(`[data-pod="${i}"]`, true)
      set(`[data-disk="${i}"]`, true)
      st(i, 'starting…')
      caption(lab, i === 0 ? 'The StatefulSet starts db-0 first, with its own claim, data-db-0.' : `Only once db-${i - 1} is ready does db-${i} start, with data-db-${i}.`)
      if (!(await pause(1500))) return
      st(i, 'ready')
      if (!(await pause(700))) return
    }
    caption(lab, 'Three Pods, three disks, three stable names: db-0.db, db-1.db, db-2.db.')
    if (!(await pause(2400))) return
    set('[data-pod="1"]', false)
    caption(lab, 'db-1 is deleted. Its disk stays…')
    if (!(await pause(2000))) return
    set('[data-pod="1"]', true)
    st(1, 'starting…')
    caption(lab, '…and it comes back with the same name, db-1, attached to the same disk.')
    if (!(await pause(1400))) return
    st(1, 'ready')
    await pause(2800)
  })
}

/** RollingUpdate: db-2, then db-1, then db-0, each ready before the next. */
function rollAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const X = (i: number) => 20 + i * 215
  svg.innerHTML = [0, 1, 2]
    .map(
      (i) => `<g class="box pod" data-p="${i}"><rect x="${X(i)}" y="20" width="190" height="86" rx="14" /></g>
      <text x="${X(i) + 95}" y="50" text-anchor="middle" class="svg-sub">db-${i}</text>
      <text x="${X(i) + 95}" y="72" text-anchor="middle" class="label" data-v="${i}"></text>
      <text x="${X(i) + 95}" y="92" text-anchor="middle" class="svg-tiny" data-s="${i}"></text>`,
    )
    .join('')
  const q = (s: string) => svg.querySelector(s)!
  const setPod = (i: number, version: string, state: string, updated: boolean) => {
    q(`[data-v="${i}"]`).textContent = `postgres:${version}`
    q(`[data-s="${i}"]`).textContent = state
    q(`[data-p="${i}"]`).classList.toggle('v2', updated)
    q(`[data-p="${i}"]`).classList.toggle('dim', state === 'updating…')
  }

  return autoplay(lab, async (pause) => {
    ;[0, 1, 2].forEach((i) => setPod(i, '17.5', 'ready', false))
    caption(lab, 'Three Pods on postgres:17.5. You change the image to 17.6.')
    if (!(await pause(2400))) return
    for (const i of [2, 1, 0]) {
      setPod(i, '17.5', 'updating…', false)
      caption(lab, i === 2 ? 'The highest number goes first: db-2 is replaced…' : `…then db-${i}…`)
      if (!(await pause(1500))) return
      setPod(i, '17.6', 'ready', true)
      if (!(await pause(900))) return
    }
    caption(lab, '…each one ready before the next. db-0, often the primary, is updated last.')
    await pause(3000)
  })
}
