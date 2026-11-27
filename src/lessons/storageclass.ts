import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

export const storageClass: Lesson = {
  id: 'storageclass',
  title: 'StorageClasses',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Storage</span>
      <h1>The <span class="grad-text">StorageClass</span></h1>
      <p class="lead">A claim says how much storage you need. A <strong>StorageClass</strong> says what kind of disk
      to create, and who creates it.</p>

      <h2 id="sc-list"><span class="step">1</span>Your cluster already has one</h2>
      <p>Most clusters come with a default StorageClass, used by every claim that doesn't name one. On minikube:</p>
      <pre>$ kubectl get storageclass
NAME                 PROVISIONER                RECLAIMPOLICY   VOLUMEBINDINGMODE   ALLOWVOLUMEEXPANSION   AGE
standard (default)   k8s.io/minikube-hostpath   Delete          Immediate           false                  3d</pre>
      <p>The <strong>provisioner</strong> is the program that actually creates disks. On minikube it's a folder on
      the node; in a cloud, it creates the cloud's disks.</p>

      <h2 id="sc-yaml"><span class="step">2</span>Writing your own</h2>
      <p>Here's a class for fast SSD disks on Google Cloud:</p>
      <pre>apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fast-ssd
<span class="hl">provisioner: pd.csi.storage.gke.io</span>   <span class="cm"># who creates the disks</span>
parameters:
  type: pd-ssd                        <span class="cm"># passed to the provisioner</span>
reclaimPolicy: Retain
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true</pre>
      <p>A claim picks it by name, with <code>storageClassName: fast-ssd</code>. The <code>parameters</code> depend on
      the provisioner: each cloud has its own.</p>

      <h2 id="sc-settings"><span class="step">3</span>The three settings that matter</h2>
      <div class="cards">
        <div class="card">
          <h4>reclaimPolicy</h4>
          <p>What happens to the disk when its claim is deleted. <code>Delete</code> (the default) removes it.
          <code>Retain</code> keeps it, data and all.</p>
        </div>
        <div class="card">
          <h4>volumeBindingMode</h4>
          <p><code>WaitForFirstConsumer</code> waits until a Pod uses the claim, so the disk is created in the same zone
          as that Pod's node. <code>Immediate</code> creates it right away.</p>
        </div>
        <div class="card">
          <h4>allowVolumeExpansion</h4>
          <p>Whether you can grow a claim later, by raising its <code>storage</code> request.</p>
        </div>
      </div>

      <section class="lab" id="lab-reclaim">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Deleting a claim: Delete vs. Retain</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 210" role="img" aria-label="Two claims are deleted. With reclaimPolicy Delete, the disk is removed with its data. With Retain, the disk stays, Released, with its data"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout warn">
        <span class="callout-title">The default is Delete</span>
        With the default policy, deleting a claim deletes the disk and everything on it. For data you can't lose,
        use a class with <code>Retain</code>, and keep backups anyway.
      </div>
      <p>Next: choosing where Pods run.</p>
    `
    return reclaimAnim($(root, '#lab-reclaim'))
  },
}

/** Two lanes: deleting a claim with reclaimPolicy Delete vs. Retain. */
function reclaimAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const lane = (y: number, policy: string, k: string) => `
    <text x="10" y="${y - 12}" class="svg-tiny">reclaimPolicy: ${policy}</text>
    <path class="wire" d="M170 ${y + 35} L230 ${y + 35}" />
    <g class="entry show" data-claim="${k}">
      <g class="box svc on"><rect x="10" y="${y}" width="160" height="70" rx="12" /></g>
      <text x="26" y="${y + 30}" class="svg-sub">PVC: data</text>
      <text x="26" y="${y + 50}" class="svg-tiny">Bound</text>
    </g>
    <g class="entry show" data-disk="${k}">
      <g class="box"><rect x="230" y="${y}" width="200" height="70" rx="12" /></g>
      <text x="246" y="${y + 30}" class="svg-sub">disk (PV)</text>
      <text x="246" y="${y + 50}" class="svg-tiny" data-state="${k}">Bound · data: 3 tables</text>
    </g>
    <text x="460" y="${y + 40}" class="label" data-result="${k}"></text>`

  svg.innerHTML = lane(28, 'Delete', 'd') + lane(130, 'Retain', 'r')
  const q = (s: string) => svg.querySelector(s)!

  return autoplay(lab, async (pause) => {
    for (const k of ['d', 'r']) {
      q(`[data-claim="${k}"]`).classList.add('show')
      q(`[data-disk="${k}"]`).classList.add('show')
      q(`[data-state="${k}"]`).textContent = 'Bound · data: 3 tables'
      q(`[data-result="${k}"]`).textContent = ''
    }
    caption(lab, 'Two claims, each bound to a disk with data on it. Only their StorageClass\'s reclaimPolicy differs.')
    if (!(await pause(2800))) return
    q('[data-claim="d"]').classList.remove('show')
    q('[data-claim="r"]').classList.remove('show')
    caption(lab, 'Both claims are deleted…')
    if (!(await pause(1600))) return
    q('[data-disk="d"]').classList.remove('show')
    q('[data-result="d"]').textContent = 'disk and data deleted'
    q('[data-state="r"]').textContent = 'Released · data: 3 tables'
    q('[data-result="r"]').textContent = 'disk kept, data safe'
    caption(lab, 'With Delete, the disk goes too. With Retain, it stays, Released, and an admin can recover it.')
    await pause(4000)
  })
}
