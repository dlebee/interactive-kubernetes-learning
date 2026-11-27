import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const pvc: Lesson = {
  id: 'pvc',
  title: 'PersistentVolumeClaims',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Storage</span>
      <h1>The <span class="grad-text">PersistentVolumeClaim</span></h1>
      <p class="lead">Files a container writes are lost when it's replaced. For a database, that's a problem. A
      <strong>PersistentVolumeClaim</strong> (PVC) asks the cluster for storage that outlives your Pods.</p>

      <h2 id="pvc-claim"><span class="step">1</span>Ask for storage</h2>
      <p>A claim says how much space you need, and how it will be used. It doesn't say <em>where</em> the disk comes
      from: that's the StorageClass's job, in the next lesson.</p>
      <pre>apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: data
spec:
  <span class="hl">accessModes:
    - ReadWriteOnce</span>              <span class="cm"># one node at a time</span>
  <span class="hl">resources:
    requests:
      storage: 1Gi</span>
  <span class="cm"># storageClassName: fast-ssd  (leave it out to use the default)</span></pre>

      <h2 id="pvc-flow"><span class="step">2</span>From claim to disk</h2>
      <section class="lab" id="lab-pvc">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A claim, a disk, and a Pod that comes and goes</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 250" role="img" aria-label="A PVC is created and is Pending. The StorageClass creates a disk and a PersistentVolume, and the claim becomes Bound. A Pod mounts it and writes data. The Pod is replaced, and the new Pod mounts the same claim with the data still there"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>Behind every claim is a <strong>PersistentVolume</strong> (PV): the object that stands for the actual disk.
      The StorageClass creates it for you, so you'll rarely touch it. You can see it next to the claim:</p>
      <pre>$ kubectl get pvc data
NAME   STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE
data   Bound    pvc-3f1c2a9e-7b4d-4e8a-9c61-2d5b8f0a7e14   1Gi        RWO            standard       &lt;unset&gt;                 20s</pre>

      <h2 id="pvc-modes"><span class="step">3</span>Access modes</h2>
      <div class="cards">
        <div class="card">
          <h4>ReadWriteOnce (RWO)</h4>
          <p>Mounted by one node at a time. What most disks support, and what you'll use most.</p>
        </div>
        <div class="card">
          <h4>ReadOnlyMany (ROX)</h4>
          <p>Mounted by many nodes at once, but only for reading. Handy for shared content that never changes.</p>
        </div>
        <div class="card">
          <h4>ReadWriteMany (RWX)</h4>
          <p>Mounted by many nodes at once, for reading and writing. Needs shared storage, like NFS or a cloud file
          service.</p>
        </div>
        <div class="card">
          <h4>ReadWriteOncePod (RWOP)</h4>
          <p>Like ReadWriteOnce, but stricter: only one <em>Pod</em> in the whole cluster can use it, even on the same
          node.</p>
        </div>
      </div>
      <p>Not every kind of storage supports every mode. Most cloud disks only do ReadWriteOnce (and
      ReadWriteOncePod).</p>

      <h2 id="pvc-deploy"><span class="step">4</span>A single replica with a PVC</h2>
      <p>Here's a PostgreSQL database keeping its data on the claim. Its password comes from the Secret in the
      Secrets lesson:</p>
      <pre>apiVersion: apps/v1
kind: Deployment
metadata:
  name: db
spec:
  <span class="hl">replicas: 1</span>
  <span class="hl">strategy:
    type: Recreate</span>               <span class="cm"># stop the old Pod before starting the new one</span>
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
              value: /var/lib/postgresql/data/pgdata   <span class="cm"># a folder inside the volume</span>
          volumeMounts:
            - name: data
              mountPath: /var/lib/postgresql/data
      volumes:
        - name: data
          <span class="hl">persistentVolumeClaim:
            claimName: data</span>       <span class="cm"># the claim from step 1</span></pre>

      <div class="callout warn">
        <span class="callout-title">Why one replica, and why Recreate?</span>
        A ReadWriteOnce disk can only be attached to one node. With the default rolling update, the new Pod could
        start on another node and wait forever for a disk the old Pod still holds. <code>Recreate</code> lets go of
        the disk first. Running several copies, each with its own disk, is a job for a <strong>StatefulSet</strong>,
        which comes later.
      </div>
      <p>Next: where the disks come from, the StorageClass.</p>
    `
    return pvcAnim($(root, '#lab-pvc'))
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

const suffix = () => Array.from({ length: 5 }, () => 'bcdfghjklmnpqrstvwxz2456789'[Math.floor(Math.random() * 27)]).join('')

/** PVC Pending → StorageClass creates a disk → Bound → Pod writes → Pod replaced → data still there. */
function pvcAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const POD = { x: 10, y: 120, w: 160, h: 80 }
  const CLAIM = { x: 230, y: 120, w: 160, h: 80 }
  const SC = { x: 450, y: 14, w: 200, h: 52 }
  const DISK = { x: 450, y: 110, w: 200, h: 100 }
  const mid = (b: typeof POD): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

  function build() {
    svg.innerHTML = `
      <path class="wire" d="M${POD.x + POD.w} ${mid(POD).y} L${CLAIM.x} ${mid(CLAIM).y}" />
      <path class="wire" d="M${CLAIM.x + CLAIM.w} ${mid(CLAIM).y} L${DISK.x} ${mid(DISK).y}" />
      <path class="wire" d="M${mid(CLAIM).x} ${CLAIM.y} L${mid(CLAIM).x} ${mid(SC).y} L${SC.x} ${mid(SC).y}" />
      <g class="entry" data-k="pod">
        <g class="box pod"><rect x="${POD.x}" y="${POD.y}" width="${POD.w}" height="${POD.h}" rx="14" /></g>
        <text x="${POD.x + 16}" y="${POD.y + 28}" class="svg-sub">Pod</text>
        <text x="${POD.x + 16}" y="${POD.y + 46}" class="svg-tiny" data-k="podname"></text>
        <text x="${POD.x + 16}" y="${POD.y + 66}" class="svg-tiny">mounts the claim</text>
      </g>
      <g class="box svc" data-k="claim"><rect x="${CLAIM.x}" y="${CLAIM.y}" width="${CLAIM.w}" height="${CLAIM.h}" rx="14" /></g>
      <text x="${CLAIM.x + 16}" y="${CLAIM.y + 28}" class="svg-sub">PVC: data</text>
      <text x="${CLAIM.x + 16}" y="${CLAIM.y + 46}" class="svg-tiny">1Gi · RWO</text>
      <text x="${CLAIM.x + 16}" y="${CLAIM.y + 66}" class="label" data-k="phase">Pending</text>
      <g class="box cp"><rect x="${SC.x}" y="${SC.y}" width="${SC.w}" height="${SC.h}" rx="12" /></g>
      <text x="${mid(SC).x}" y="${mid(SC).y + 5}" text-anchor="middle" class="svg-sub">StorageClass: standard</text>
      <g class="entry" data-k="disk">
        <g class="box"><rect x="${DISK.x}" y="${DISK.y}" width="${DISK.w}" height="${DISK.h}" rx="14" /></g>
        <text x="${DISK.x + 16}" y="${DISK.y + 28}" class="svg-sub">disk (PV)</text>
        <text x="${DISK.x + 16}" y="${DISK.y + 46}" class="svg-tiny">pvc-3f1c2a9e… · 1Gi</text>
        <text x="${DISK.x + 16}" y="${DISK.y + 74}" class="label cm-line" data-k="data">data: 3 tables</text>
      </g>`
  }

  const el = (k: string) => svg.querySelector(`[data-k=${k}]`)!

  return autoplay(lab, async (pause) => {
    build()
    caption(lab, 'You create a PVC: "I need 1Gi of storage". For now, it\'s Pending.')
    if (!(await pause(2400))) return
    caption(lab, 'The StorageClass sees the claim and creates a real disk, with a PersistentVolume for it…')
    await packet(svg, [{ x: mid(CLAIM).x, y: CLAIM.y }, { x: mid(CLAIM).x, y: mid(SC).y }, { x: SC.x, y: mid(SC).y }], 900)
    await packet(svg, [{ x: mid(SC).x, y: SC.y + SC.h }, { x: mid(SC).x, y: DISK.y }], 600, 'down-packet')
    el('disk').classList.add('show')
    if (!(await pause(1000))) return
    el('phase').textContent = 'Bound'
    el('claim').classList.add('on')
    caption(lab, '…and the claim is Bound to it.')
    if (!(await pause(2000))) return
    el('podname').textContent = `db-7d9f8c6b5-${suffix()}`
    el('pod').classList.add('show')
    caption(lab, 'The database Pod mounts the claim and writes its data.')
    if (!(await pause(800))) return
    await packet(svg, [{ x: POD.x + POD.w, y: mid(POD).y }, { x: DISK.x, y: mid(DISK).y }], 1200)
    el('data').classList.add('show')
    if (!(await pause(2000))) return
    el('pod').classList.remove('show')
    caption(lab, 'The Pod is deleted. Its container\'s own files are gone…')
    if (!(await pause(1800))) return
    el('podname').textContent = `db-7d9f8c6b5-${suffix()}`
    el('pod').classList.add('show')
    caption(lab, '…but the Deployment\'s new Pod mounts the same claim, and the data is still there.')
    await packet(svg, [{ x: DISK.x, y: mid(DISK).y }, { x: POD.x + POD.w, y: mid(POD).y }], 1200, 'down-packet')
    await pause(3000)
  })
}
