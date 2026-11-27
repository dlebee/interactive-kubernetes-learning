import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'
import { oidcAnim } from './oidc.ts'

const MS = (path: string, text: string) =>
  `<a href="https://learn.microsoft.com/en-us/azure/${path}" target="_blank" rel="noopener">${text}</a>`

/* ------------------------------------------------------------------ */
/* Availability zones, LRS and ZRS                                     */
/* ------------------------------------------------------------------ */

export const aksZones: Lesson = {
  id: 'aks-zones',
  title: 'AKS: zones & disks',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Cloud providers · AKS</span>
      <h1>Availability zones & <span class="grad-text">disks</span></h1>
      <p class="lead">An Azure region is split into <strong>availability zones</strong>: separate datacenters with their
      own power, cooling and network. A zone can go down on its own. Real high availability on AKS needs two things:
      nodes in more than one zone, and storage that doesn't trap your Pod in one of them.</p>

      <h2 id="az-nodes"><span class="step">1</span>Spread the nodes</h2>
      <p>You pick zones when you create a node pool. You can't add zones to an existing pool, so decide up front.</p>
      <pre>$ az aks nodepool add --cluster-name prod --resource-group prod-rg \\
    --name apps --node-count 3 --zones 1 2 3

$ kubectl get nodes -L topology.kubernetes.io/zone
NAME                    STATUS   ROLES    AGE   VERSION   ZONE
aks-apps-12345-vmss0    Ready    &lt;none&gt;   4m    v1.35.2   eastus-1
aks-apps-12345-vmss1    Ready    &lt;none&gt;   4m    v1.35.2   eastus-2
aks-apps-12345-vmss2    Ready    &lt;none&gt;   4m    v1.35.2   eastus-3</pre>
      <p>Nodes in three zones don't help if all your replicas land in one. Spread them with
      <a href="#/podaffinity#pa-ha">anti-affinity on <code>topology.kubernetes.io/zone</code></a>.</p>

      <h2 id="az-lrs-zrs"><span class="step">2</span>LRS vs. ZRS disks</h2>
      <p>A PersistentVolumeClaim on AKS becomes an <strong>Azure managed disk</strong>. Its redundancy decides where it
      can be attached:</p>
      <table class="simple">
        <thead><tr><th>Redundancy</th><th>Copies</th><th>Attaches to</th></tr></thead>
        <tbody>
          <tr><td>LRS (locally redundant)</td><td>3 copies, all in one zone.</td><td>Only nodes in that same zone.</td></tr>
          <tr><td>ZRS (zone-redundant)</td><td>3 copies, one in each zone, written at the same time.</td><td>A node in any
          zone.</td></tr>
        </tbody>
      </table>
      <section class="lab" id="lab-zrs">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A zone goes down</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 266" role="img" aria-label="A database Pod in zone 1 uses a disk. Zone 1 fails. With an LRS disk, the Pod moves to zone 2 but can't attach the disk, so it stays Pending. With a ZRS disk, which has a copy in every zone, the Pod moves to zone 2 and attaches the copy there."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>ZRS costs more, and only works with <strong>Premium SSD</strong> and <strong>Standard SSD</strong> disks. Premium
      SSD v2 and Ultra Disks are always LRS.</p>
      <div class="callout warn">
        <span class="callout-title">ZRS isn't available in every region</span>
        ZRS disks only exist in regions that have availability zones, and not every Azure region does. Before choosing
        a region for a cluster that needs it, check ${MS('virtual-machines/disks-redundancy#zrs-regional-availability', 'ZRS regional availability')}
        and the ${MS('reliability/regions-list', 'list of regions with availability zones')}.
      </div>

      <h2 id="az-classes"><span class="step">3</span>Which one you get</h2>
      <p>Since Kubernetes 1.29, in a cluster that uses availability zones, the built-in StorageClasses create ZRS disks.
      Without zones, they create LRS.</p>
      <table class="simple">
        <thead><tr><th>StorageClass</th><th>Disk, in a zonal cluster</th></tr></thead>
        <tbody>
          <tr><td>managed-csi (default)</td><td>Standard SSD, ZRS</td></tr>
          <tr><td>managed-csi-premium</td><td>Premium SSD, ZRS</td></tr>
          <tr><td>managed-csi-premium-v2</td><td>Premium SSD v2, always LRS</td></tr>
        </tbody>
      </table>
      <p>To be explicit, or to choose the cheaper LRS on purpose, write your own class:</p>
      <pre>apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: premium-zrs
provisioner: disk.csi.azure.com
parameters:
  <span class="hl">skuName: Premium_ZRS</span>      <span class="cm"># or Premium_LRS, StandardSSD_ZRS…</span>
reclaimPolicy: Retain
allowVolumeExpansion: true
volumeBindingMode: WaitForFirstConsumer</pre>
      <div class="callout tip">
        <span class="callout-title">LRS is fine when the app replicates itself</span>
        A database running 3 replicas, one per zone, each with its own LRS disk, survives a zone outage: the other two
        replicas still have the data. ZRS matters most for something with a single copy of its data, like a
        one-replica StatefulSet.
      </div>
      <p>See ${MS('aks/reliability-availability-zones-configure', 'availability zones in AKS')} and
      ${MS('virtual-machines/disks-redundancy', 'redundancy options for managed disks')}.</p>
      <p>Next: how fast those disks are, and how the node size limits them.</p>
    `
    return zrsAnim($(root, '#lab-zrs'))
  },
}

function zrsAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const X = [10, 230, 450]
  svg.innerHTML = `
    <text x="10" y="16" class="svg-title" data-k="mode"></text>
    ${X.map(
      (x, i) => `
      <g class="zone"><rect x="${x}" y="30" width="200" height="226" rx="14" /></g>
      <text x="${x + 14}" y="52" class="svg-tiny">zone ${i + 1}</text>
      <g class="box host" data-node="${i}"><rect x="${x + 16}" y="64" width="168" height="62" rx="10" /></g>
      <text x="${x + 28}" y="100" class="svg-sub">node-${i + 1}</text>
      <path class="mount" data-mount="${i}" d="M${x + 136} 108 L${x + 100} 180" opacity="0" />
      <g class="entry disk" data-disk="${i}"><rect x="${x + 20}" y="180" width="160" height="58" rx="10" /></g>
      <text x="${x + 34}" y="205" class="svg-sub" data-dlabel="${i}"></text>
      <text x="${x + 34}" y="224" class="svg-tiny" data-dstate="${i}"></text>`,
    ).join('')}
    <g class="box pod mover" data-k="pod">
      <rect x="106" y="80" width="72" height="28" rx="7" />
      <text x="122" y="99" class="label">db-0</text>
    </g>`
  const q = (s: string) => svg.querySelector(s)!
  const pod = q('[data-k=pod]') as SVGGElement
  const mount = (zone: number | null) =>
    X.forEach((_, i) => q(`[data-mount="${i}"]`).setAttribute('opacity', i === zone ? '1' : '0'))

  const setup = (mode: 'LRS' | 'ZRS') => {
    q('[data-k=mode]').textContent = mode === 'LRS' ? 'LRS disk' : 'ZRS disk'
    pod.style.transform = 'translate(0px, 0px)'
    pod.classList.remove('pending')
    X.forEach((_, i) => {
      q(`[data-node="${i}"]`).classList.remove('dead')
      const disk = q(`[data-disk="${i}"]`)
      disk.classList.remove('mounted', 'stuck')
      disk.classList.toggle('show', mode === 'ZRS' || i === 0)
      q(`[data-dlabel="${i}"]`).textContent = mode === 'ZRS' || i === 0 ? `${mode} disk${mode === 'ZRS' ? ' copy' : ''}` : ''
      q(`[data-dstate="${i}"]`).textContent = mode === 'ZRS' || i === 0 ? 'data: 3 tables' : ''
    })
    q('[data-disk="0"]').classList.add('mounted')
    q('[data-dstate="0"]').textContent = 'attached'
    mount(0)
  }

  return autoplay(lab, async (pause) => {
    setup('LRS')
    status(lab, 'running', 'teal')
    caption(lab, 'db-0 runs in zone 1 with an LRS disk. All three copies of the disk are in zone 1.')
    if (!(await pause(2800))) return
    q('[data-node="0"]').classList.add('dead')
    mount(null)
    q('[data-disk="0"]').classList.remove('mounted')
    q('[data-dstate="0"]').textContent = 'unreachable'
    status(lab, 'zone 1 down', 'red')
    caption(lab, 'Zone 1 goes down, and node-1 with it.')
    if (!(await pause(1800))) return
    pod.style.transform = 'translate(220px, 0px)'
    pod.classList.add('pending')
    q('[data-disk="0"]').classList.add('stuck')
    status(lab, 'Pending', 'amber')
    caption(lab, "Kubernetes moves db-0 to zone 2, but an LRS disk can't attach outside its zone. db-0 waits, Pending, until zone 1 is back.")
    if (!(await pause(4200))) return

    setup('ZRS')
    status(lab, 'running', 'teal')
    caption(lab, 'Now the same with a ZRS disk: every write goes to a copy in each of the three zones.')
    if (!(await pause(2800))) return
    q('[data-node="0"]').classList.add('dead')
    mount(null)
    q('[data-disk="0"]').classList.remove('mounted')
    q('[data-dstate="0"]').textContent = 'unreachable'
    status(lab, 'zone 1 down', 'red')
    caption(lab, 'Zone 1 goes down again.')
    if (!(await pause(1800))) return
    pod.style.transform = 'translate(220px, 0px)'
    if (!(await pause(900))) return
    q('[data-disk="1"]').classList.add('mounted')
    q('[data-dstate="1"]').textContent = 'attached'
    mount(1)
    status(lab, 'running', 'teal')
    caption(lab, 'db-0 moves to zone 2 and attaches the same disk there, with all its data. No waiting for zone 1.')
    await pause(4200)
  })
}

/* ------------------------------------------------------------------ */
/* Disk performance and node sizes                                     */
/* ------------------------------------------------------------------ */

export const aksDisks: Lesson = {
  id: 'aks-disks',
  title: 'AKS: disk speed & node sizes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Cloud providers · AKS</span>
      <h1>Disk speed & <span class="grad-text">node sizes</span></h1>
      <p class="lead">A database is often slow for one reason: the disk. On Azure, two things cap how fast a disk can
      go: the <strong>disk</strong> itself, and the <strong>VM</strong> (the node) it's attached to. You get whichever
      is lower.</p>

      <h2 id="ad-iops"><span class="step">1</span>IOPS and throughput</h2>
      <p><strong>IOPS</strong> is how many reads and writes a disk can do per second: what a database with lots of small
      queries needs. <strong>Throughput</strong> (MB/s) is how much data per second: what backups and big scans need.</p>
      <p>On Premium SSD, a bigger disk is a faster disk. A small database on a tiny disk is slow even if it only needs
      a few gigabytes:</p>
      <table class="simple">
        <thead><tr><th>Premium SSD</th><th>Size</th><th>IOPS</th><th>Throughput</th></tr></thead>
        <tbody>
          <tr><td>P10</td><td>128 GiB</td><td>500</td><td>100 MB/s</td></tr>
          <tr><td>P15</td><td>256 GiB</td><td>1,100</td><td>125 MB/s</td></tr>
          <tr><td>P20</td><td>512 GiB</td><td>2,300</td><td>150 MB/s</td></tr>
          <tr><td>P30</td><td>1 TiB</td><td>5,000</td><td>200 MB/s</td></tr>
        </tbody>
      </table>
      <p>Disks up to P20 can burst to 3,500 IOPS for up to 30 minutes, which hides the problem in testing. <strong>Premium
      SSD v2</strong> breaks the link with size: every disk starts at 3,000 IOPS and 125 MB/s, and you pay to set
      more. It's available as the <code>managed-csi-premium-v2</code> StorageClass, but is LRS only.</p>

      <h2 id="ad-vm"><span class="step">2</span>The node has a limit too</h2>
      <p>Every VM size has a maximum disk speed for <em>all</em> its disks together. Put a fast disk on a small node and
      the node is the bottleneck:</p>
      <section class="lab" id="lab-iops">
        <div class="lab-head"><span class="badge">WATCH</span><strong>The lower limit wins</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 190" role="img" aria-label="A P30 disk can do 5,000 IOPS. On a Standard_D2s_v5 node, limited to 3,750 IOPS, the app gets 3,750. On a Standard_D4s_v5, limited to 6,400, it gets the full 5,000."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="ad-count"><span class="step">3</span>How many disks fit on a node</h2>
      <p>Each VM size can also attach only so many data disks. Every PVC is one disk, so that's the most Pods with a
      disk that a node can run, however much CPU and memory are left:</p>
      <section class="lab" id="lab-slots">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A Standard_D2s_v5 takes 4 data disks</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 150" role="img" aria-label="Pods with a disk are scheduled on a node that takes 4 data disks. The fifth one can't be placed there."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>The scheduler knows this limit. Check a node's with:</p>
      <pre>$ kubectl describe csinode aks-apps-12345-vmss0
Name:     aks-apps-12345-vmss0
Spec:
  Drivers:
    disk.csi.azure.com:
      Node ID:  aks-apps-12345-vmss0
      Allocatables:
        <span class="hl">Count:  4</span>      <span class="cm"># data disks this node can take</span></pre>
      <table class="simple">
        <thead><tr><th>VM size</th><th>vCPUs</th><th>Max data disks</th><th>Max IOPS</th><th>Max MB/s</th></tr></thead>
        <tbody>
          <tr><td>Standard_D2s_v5</td><td>2</td><td>4</td><td>3,750</td><td>85</td></tr>
          <tr><td>Standard_D4s_v5</td><td>4</td><td>8</td><td>6,400</td><td>145</td></tr>
          <tr><td>Standard_D8s_v5</td><td>8</td><td>16</td><td>12,800</td><td>290</td></tr>
        </tbody>
      </table>
      <p>The IOPS and MB/s are the uncached limits; short bursts above them are allowed.</p>

      <h2 id="ad-pick"><span class="step">4</span>Picking a node size</h2>
      <ul>
        <li><strong>Look for the "s"</strong> in the name: <code>D4<strong>s</strong>_v5</code> can use Premium SSD,
        <code>D4_v5</code> can't.</li>
        <li><strong>Count your disks.</strong> Many small Pods with a PVC each run out of disk slots on small nodes long
        before CPU. Fewer, bigger nodes hold more.</li>
        <li><strong>Add up the speed.</strong> Every disk on the node shares its IOPS limit. A busy database next to
        others on a 2-vCPU node will fight for it.</li>
        <li><strong>A "d" means a local disk</strong>, as in <code>D4<strong>d</strong>s_v5</code>. AKS then puts the
        node's OS on it (an <em>ephemeral OS disk</em>) for faster nodes, quicker scaling and upgrades. Sizes without one,
        like the Dsv5 series, can't.</li>
        <li><strong>Disk-heavy work gets its own node pool</strong>, kept for it with
        <a href="#/taints">taints</a> and a <a href="#/nodeselector">nodeSelector</a>.</li>
      </ul>
      <p>See ${MS('virtual-machines/disks-types', 'Azure managed disk types')} and the
      ${MS('virtual-machines/sizes/general-purpose/dsv5-series', 'Dsv5 sizes')}.</p>
      <p>Next: public IPs, DNS names, and how many IP addresses your network needs.</p>
    `
    const stopA = iopsAnim($(root, '#lab-iops'))
    const stopB = slotsAnim($(root, '#lab-slots'), {
      node: 'Standard_D2s_v5',
      max: 4,
      first: 'Each Pod with a PVC needs one of the node\'s data disk slots.',
      full: 'Four disks: the node is full for disks, with CPU and memory to spare. The fifth Pod has to go to another node, or wait Pending if there is none.',
    })
    return () => {
      stopA()
      stopB()
    }
  },
}

function iopsAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const scale = (v: number) => v / 7000
  const row = (y: number, k: string, label: string) => `
    <text x="10" y="${y + 17}" class="svg-sub" data-l="${k}">${label}</text>
    <rect x="180" y="${y}" width="440" height="24" rx="6" class="slot" />
    <rect x="180" y="${y}" width="440" height="24" rx="6" class="slot used mover" data-bar="${k}"
      style="transform-box:fill-box;transform-origin:left;transform:scaleX(0)" />
    <text x="186" y="${y + 17}" class="label" data-v="${k}"></text>`
  svg.innerHTML = `
    ${row(20, 'disk', 'Disk: P30')}
    ${row(70, 'vm', 'Node: D2s_v5')}
    <path class="wire" d="M10 116 L640 116" />
    ${row(136, 'app', 'Your app gets')}`
  const q = (s: string) => svg.querySelector(s) as SVGElement
  const set = (k: string, v: number, bad = false) => {
    q(`[data-bar="${k}"]`).style.transform = `scaleX(${scale(v)})`
    q(`[data-bar="${k}"]`).classList.toggle('full', bad)
    q(`[data-v="${k}"]`).textContent = v ? `${v.toLocaleString('en-US')} IOPS` : ''
  }
  return autoplay(lab, async (pause) => {
    set('disk', 0)
    set('vm', 0)
    set('app', 0)
    q('[data-l="vm"]').textContent = 'Node: D2s_v5'
    if (!(await pause(500))) return
    set('disk', 5000)
    caption(lab, 'A 1 TiB P30 disk can do 5,000 IOPS.')
    if (!(await pause(1800))) return
    set('vm', 3750)
    caption(lab, 'But it\'s attached to a Standard_D2s_v5, which allows 3,750 IOPS for all its disks together.')
    if (!(await pause(2200))) return
    set('app', 3750, true)
    caption(lab, 'So the app gets 3,750. You pay for a P30 and get less than you bought.')
    if (!(await pause(3200))) return
    q('[data-l="vm"]').textContent = 'Node: D4s_v5'
    set('vm', 6400)
    set('app', 0)
    caption(lab, 'Move the Pod to a Standard_D4s_v5 node, which allows 6,400…')
    if (!(await pause(2000))) return
    set('app', 5000)
    caption(lab, '…and now the disk is the limit: the app gets the full 5,000.')
    await pause(3600)
  })
}

/** A node with `max` disk slots, filled by Pods with PVCs until one doesn't fit. Shared with the DigitalOcean page. */
export function slotsAnim(lab: HTMLElement, o: { node: string; max: number; first: string; full: string }): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const w = Math.min(40, Math.floor(440 / o.max) - 6)
  svg.innerHTML = `
    <g class="box host"><rect x="10" y="20" width="640" height="78" rx="12" /></g>
    <text x="26" y="48" class="svg-sub">${o.node}</text>
    <text x="26" y="70" class="svg-tiny" data-k="count"></text>
    ${Array.from(
      { length: o.max },
      (_, i) => `<rect x="${190 + i * (w + 6)}" y="40" width="${w}" height="38" rx="6" class="slot" data-slot="${i}" />`,
    ).join('')}
    <g class="entry" data-k="extra">
      <g class="box pod pending"><rect x="190" y="108" width="150" height="30" rx="8" /></g>
      <text x="204" y="128" class="svg-tiny">Pod + PVC #${o.max + 1}</text>
    </g>`
  const q = (s: string) => svg.querySelector(s)!
  const count = (n: number) => (q('[data-k=count]').textContent = `data disks: ${n} / ${o.max}`)
  return autoplay(lab, async (pause) => {
    for (let i = 0; i < o.max; i++) q(`[data-slot="${i}"]`).classList.remove('used', 'full')
    q('[data-k=extra]').classList.remove('show')
    count(0)
    status(lab, 'room', 'teal')
    caption(lab, o.first)
    if (!(await pause(1600))) return
    const step = Math.max(180, Math.min(700, 2800 / o.max))
    for (let i = 0; i < o.max; i++) {
      q(`[data-slot="${i}"]`).classList.add('used')
      count(i + 1)
      if (!(await pause(step))) return
    }
    if (!(await pause(800))) return
    q('[data-k=extra]').classList.add('show')
    for (let i = 0; i < o.max; i++) q(`[data-slot="${i}"]`).classList.add('full')
    status(lab, 'full', 'red')
    caption(lab, o.full)
    await pause(4600)
  })
}

/* ------------------------------------------------------------------ */
/* Public IPs, DNS labels and IP address limits                        */
/* ------------------------------------------------------------------ */

export const aksNetwork: Lesson = {
  id: 'aks-network',
  title: 'AKS: IPs & DNS',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Cloud providers · AKS</span>
      <h1>Public IPs, DNS & <span class="grad-text">IP limits</span></h1>
      <p class="lead">On AKS, every <a href="#/loadbalancer">LoadBalancer Service</a> gets its own public IP on the
      cluster's one shared Azure load balancer, named <code>kubernetes</code>. Two things about IPs are worth knowing
      before they bite: public IPs can change, and private IPs can run out.</p>

      <h2 id="an-label"><span class="step">1</span>A DNS label survives an IP change</h2>
      <p>Delete and recreate the Service (a reinstall, a rebuilt cluster, a bad day) and Azure hands out a new public
      IP. A DNS A record pointing at the old one now leads nowhere, or to someone else's server.</p>
      <p>One annotation gives the IP a name from Azure, <code>&lt;label&gt;.&lt;region&gt;.cloudapp.azure.com</code>,
      that Azure keeps pointing at whatever the IP is:</p>
      <pre>apiVersion: v1
kind: Service
metadata:
  name: ingress
  namespace: ingress
  annotations:
    <span class="hl">service.beta.kubernetes.io/azure-dns-label-name: myshop</span>
spec:
  type: LoadBalancer
  selector:
    app: ingress
  ports:
    - port: 443
      targetPort: 8443</pre>
      <p>Then point your own domain at that name with a <strong>CNAME</strong> record instead of an A record:</p>
      <section class="lab" id="lab-dns">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A record vs. CNAME, when the IP changes</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term code" data-k="term" style="min-height:15em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <div class="callout tip">
        <span class="callout-title">Two things to know</span>
        <ul>
          <li>The label must be unique in the whole Azure region, not just your subscription.</li>
          <li>A CNAME can't sit on the root of a domain (<code>myshop.com</code> itself), only on names like
          <code>www.myshop.com</code>. Azure DNS alias records, or a static IP you create and keep with the
          <code>azure-pip-name</code> annotation, cover that case.</li>
        </ul>
      </div>

      <h2 id="an-cni"><span class="step">2</span>Running out of IP addresses</h2>
      <p>Every node and every Pod needs an IP. Where they come from depends on the network plugin you chose when
      creating the cluster, and it can't be changed easily later:</p>
      <table class="simple">
        <thead><tr><th>Network plugin</th><th>Pod IPs come from</th><th>Default max Pods per node</th></tr></thead>
        <tbody>
          <tr><td>Azure CNI Overlay (default)</td><td>A private range outside your network, 10.244.0.0/16 by
          default.</td><td>250</td></tr>
          <tr><td>Azure CNI (node subnet)</td><td>Your VNet subnet, reserved up front for every possible Pod.</td><td>30</td></tr>
          <tr><td>kubenet</td><td>A private range. Retired on March 31, 2028: move to Overlay.</td><td>110</td></tr>
        </tbody>
      </table>
      <p>With the older Azure CNI, each node takes <strong>max Pods + 1</strong> addresses from your subnet the moment it
      joins, used or not. A /24 subnet has 251 usable addresses (Azure keeps 5):</p>
      <section class="lab" id="lab-ips">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Filling a /24 subnet</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 150" role="img" aria-label="With Azure CNI node subnet and 30 Pods per node, each node takes 31 of the subnet's 251 addresses: only 8 nodes fit. With Azure CNI Overlay, each node takes one address."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <ul>
        <li><strong>Leave room for upgrades.</strong> An upgrade adds extra nodes first (the surge), and they need their addresses too.</li>
        <li><strong>Max Pods is set per node pool, at creation.</strong> To change it, create a new pool and move the
        workloads. It can go from 10 to 250.</li>
        <li><strong>New clusters</strong> get Azure CNI Overlay by default, which avoids most of this: only nodes use
        VNet addresses.</li>
      </ul>
      <p>See ${MS('aks/static-ip', 'static IPs and DNS labels')} and
      ${MS('aks/concepts-network-ip-address-planning', 'IP address planning')}.</p>
      <p>Next: letting Pods sign in to Azure with no stored secret.</p>
    `
    const stopA = dnsAnim($(root, '#lab-dns'))
    const stopB = ipAnim($(root, '#lab-ips'))
    return () => {
      stopA()
      stopB()
    }
  },
}

function dnsAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }
  return autoplay(lab, async (pause) => {
    lines.length = 0
    show(
      '$ dig +short shop.myshop.com      # A record',
      '20.81.4.17',
      '$ dig +short www.myshop.com       # CNAME',
      'myshop.eastus.cloudapp.azure.com.',
      '20.81.4.17',
    )
    status(lab, 'both work', 'teal')
    caption(lab, 'Two names for the same Service: one A record with the IP typed in, one CNAME to the Azure DNS label.')
    if (!(await pause(3600))) return
    show('', '$ helm uninstall ingress && helm install ingress ./ingress', '…', '$ kubectl get svc ingress -n ingress', 'NAME      TYPE           EXTERNAL-IP    PORT(S)', 'ingress   LoadBalancer   20.62.9.140    443:31877/TCP')
    status(lab, 'new IP', 'amber')
    caption(lab, 'The Service is recreated, and Azure gives it a new public IP.')
    if (!(await pause(3200))) return
    show(
      '',
      '$ curl https://shop.myshop.com    # still 20.81.4.17',
      'curl: (28) Failed to connect: Connection timed out',
      '$ curl -s -o /dev/null -w "%{http_code}\\n" https://www.myshop.com',
      '200',
    )
    status(lab, 'CNAME wins', 'teal')
    caption(lab, 'The A record still points at the old IP. The CNAME follows the label, which Azure moved to the new IP.')
    await pause(4400)
  })
}

function ipAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const cols = 42
  const total = 251
  svg.innerHTML = `
    <text x="10" y="16" class="svg-tiny" data-k="mode"></text>
    ${Array.from({ length: total }, (_, i) => {
      const x = 10 + (i % cols) * 15
      const y = 26 + Math.floor(i / cols) * 15
      return `<rect x="${x}" y="${y}" width="12" height="12" rx="2" class="slot" data-ip="${i}" />`
    }).join('')}
    <text x="10" y="135" class="label" data-k="count"></text>`
  const q = (s: string) => svg.querySelector(s)!
  const cells = Array.from({ length: total }, (_, i) => q(`[data-ip="${i}"]`))
  const reset = () => cells.forEach((c) => c.classList.remove('used', 'full'))
  return autoplay(lab, async (pause) => {
    reset()
    q('[data-k=mode]').textContent = 'Azure CNI (node subnet), max 30 Pods per node · one square = one address'
    q('[data-k=count]').textContent = 'nodes: 0 · addresses used: 0 / 251'
    status(lab, 'room', 'teal')
    caption(lab, 'Each node joining reserves 31 addresses: one for itself, 30 for Pods it might run.')
    if (!(await pause(1600))) return
    let used = 0
    for (let n = 1; n <= 8; n++) {
      for (let i = 0; i < 31; i++) cells[used + i].classList.add('used')
      used += 31
      q('[data-k=count]').textContent = `nodes: ${n} · addresses used: ${used} / 251`
      if (!(await pause(550))) return
    }
    cells.slice(used).forEach((c) => c.classList.add('full'))
    status(lab, 'subnet full', 'red')
    caption(lab, 'Eight nodes, and only 3 addresses left. A ninth node, or the extra node an upgrade needs, has nowhere to go.')
    if (!(await pause(4000))) return
    reset()
    q('[data-k=mode]').textContent = 'Azure CNI Overlay, max 250 Pods per node · one square = one address'
    q('[data-k=count]').textContent = 'nodes: 0 · addresses used: 0 / 251'
    status(lab, 'room', 'teal')
    caption(lab, 'With Overlay, a node takes one address from the subnet. Its Pods get theirs from 10.244.0.0/16.')
    if (!(await pause(1400))) return
    for (let n = 1; n <= 20; n++) {
      cells[n - 1].classList.add('used')
      q('[data-k=count]').textContent = `nodes: ${n} · addresses used: ${n} / 251`
      if (!(await pause(160))) return
    }
    caption(lab, 'Twenty nodes, each able to run 250 Pods, and the subnet is still mostly empty.')
    await pause(3600)
  })
}

/* ------------------------------------------------------------------ */
/* Microsoft Entra Workload ID                                         */
/* ------------------------------------------------------------------ */

export const aksWorkloadId: Lesson = {
  id: 'aks-workload-id',
  title: 'AKS: Workload ID',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Cloud providers · Azure</span>
      <h1>Workload ID on <span class="grad-text">AKS</span></h1>
      <p class="lead"><strong>Microsoft Entra Workload ID</strong> is Azure's take on
      federation with <a href="#/oidc-issuer">the cluster as an OAuth2 issuer</a>: AKS publishes the cluster's OIDC issuer, Entra ID
      trusts it, and a Pod trades its ServiceAccount token for an Azure token. No client secret anywhere.</p>

      <h2 id="wi-flow"><span class="step">1</span>The exchange, with Azure names</h2>
      <section class="lab" id="lab-wi">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A Pod signs in to Entra ID</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 270" role="img" aria-label="The billing Pod sends its ServiceAccount token to Microsoft Entra ID. Entra ID fetches the cluster's public keys from the AKS issuer URL, checks the token, and returns an Azure access token. The Pod then reads a secret from Key Vault."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="wi-enable"><span class="step">2</span>Turn it on</h2>
      <p>Two features: the OIDC issuer, and a <a href="#/webhooks">mutating webhook</a> that wires labelled Pods up.</p>
      <pre class="code">$ az aks update -g rg-prod -n prod --enable-oidc-issuer --enable-workload-identity

$ az aks show -g rg-prod -n prod --query oidcIssuerProfile.issuerUrl -o tsv
https://eastus.oic.prod-aks.azure.com/&lt;tenant-id&gt;/&lt;guid&gt;/</pre>

      <h2 id="wi-trust"><span class="step">3</span>An identity, and the trust</h2>
      <p>Create a user-assigned managed identity, give it access to what the Pod needs (here, reading Key Vault
      secrets), and add a <strong>federated credential</strong>: the trust. Its subject must match the ServiceAccount
      exactly, and its audience is always <code>api://AzureADTokenExchange</code>:</p>
      <pre class="code">$ az identity create -g rg-prod -n billing-id
$ az role assignment create --assignee "$BILLING_ID_PRINCIPAL_ID" \\
    --role "Key Vault Secrets User" --scope "$KEY_VAULT_ID"
$ az identity federated-credential create -g rg-prod --identity-name billing-id --name prod-team-a-billing \\
    --issuer "$ISSUER_URL" \\
    <span class="hl">--subject system:serviceaccount:team-a:billing</span> \\
    --audience api://AzureADTokenExchange</pre>

      <h2 id="wi-pod"><span class="step">4</span>The ServiceAccount and the Pods</h2>
      <p>Point the ServiceAccount at the identity's <strong>client ID</strong>, and label the Pods that should use it:</p>
      <pre>apiVersion: v1
kind: ServiceAccount
metadata:
  name: billing
  namespace: team-a
  annotations:
    <span class="hl">azure.workload.identity/client-id: "00000000-0000-0000-0000-000000000000"</span>  <span class="cm"># billing-id's client ID</span>
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: billing
  namespace: team-a
spec:
  replicas: 2
  selector:
    matchLabels:
      app: billing
  template:
    metadata:
      labels:
        app: billing
        <span class="hl">azure.workload.identity/use: "true"</span>   <span class="cm"># the webhook only touches labelled Pods</span>
    spec:
      serviceAccountName: billing
      containers:
        - name: billing
          image: ghcr.io/example/billing:2.1.0</pre>
      <p>The webhook then adds, to each labelled Pod:</p>
      <table class="simple">
        <thead><tr><th>Added</th><th>For</th></tr></thead>
        <tbody>
          <tr><td>A projected token at <code>/var/run/secrets/azure/tokens/azure-identity-token</code></td><td>The token to trade in, with audience <code>api://AzureADTokenExchange</code>.</td></tr>
          <tr><td><code>AZURE_FEDERATED_TOKEN_FILE</code></td><td>Where that token is.</td></tr>
          <tr><td><code>AZURE_CLIENT_ID</code>, <code>AZURE_TENANT_ID</code></td><td>Which identity to become, in which tenant.</td></tr>
          <tr><td><code>AZURE_AUTHORITY_HOST</code></td><td>Where Entra ID is.</td></tr>
        </tbody>
      </table>
      <p>The Azure SDKs' <code>DefaultAzureCredential</code> reads those on its own, so the app's code needs no
      secret and no special setup.</p>

      <div class="callout warn">
        <span class="callout-title">Things that catch people</span>
        <ul>
          <li><strong>One identity holds at most 20 federated credentials.</strong> Many clusters or namespaces
          sharing one identity can hit it.</li>
          <li><strong>The OIDC issuer can't be turned off</strong> once it's on.</li>
          <li><strong>A new cluster has a new issuer URL,</strong> so it needs its own federated credentials.</li>
          <li><strong>A new federated credential takes a few seconds to work.</strong> Restart a Pod that started too
          early.</li>
          <li><strong>The label goes on the Pod</strong> (the template), not on the Deployment. Without it, nothing is
          injected.</li>
        </ul>
      </div>
      <p>See ${MS('aks/workload-identity-overview', 'Workload ID on AKS')} and
      ${MS('aks/workload-identity-deploy-cluster', 'deploying it step by step')}.</p>
      <p>Next: the same questions on DigitalOcean.</p>
    `
    return oidcAnim($(root, '#lab-wi'), {
      idp: 'Microsoft Entra ID',
      store: 'Key Vault',
      secret: 'db-password',
      aud: 'api://AzureADTokenExchange',
      intro: 'The Pod has no Azure password. It only has its ServiceAccount token, signed by the AKS cluster.',
    })
  },
}
