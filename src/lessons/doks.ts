import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'
import { slotsAnim } from './aks.ts'

const DO = (path: string, text: string) =>
  `<a href="https://docs.digitalocean.com/products/${path}" target="_blank" rel="noopener">${text}</a>`

export const doks: Lesson = {
  id: 'doks',
  title: 'DigitalOcean (DOKS)',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Cloud providers · DigitalOcean</span>
      <h1>DigitalOcean <span class="grad-text">Kubernetes</span></h1>
      <p class="lead">DigitalOcean Kubernetes (DOKS) is simpler than the big clouds: no availability zones, one kind of
      disk, and fewer knobs. Still, a few numbers and one upgrade setting are worth knowing.</p>

      <h2 id="do-volumes"><span class="step">1</span>Volumes: 15 per node</h2>
      <p>A PVC becomes a DigitalOcean <strong>Volume</strong>, through the default <code>do-block-storage</code>
      StorageClass (or <code>do-block-storage-retain</code> to keep it after the claim is deleted).</p>
      <ul>
        <li><strong>15 volumes per node</strong>, whatever the Droplet size. That's the most Pods with a disk one node
        can run.</li>
        <li><strong>ReadWriteOnce only</strong>: one node at a time. For shared files, use DigitalOcean's Network File
        Storage.</li>
        <li><strong>No zones to worry about.</strong> A volume can attach to any node in the same region, so the
        LRS/ZRS question from <a href="#/aks-zones">AKS</a> doesn't come up.</li>
        <li><strong>1 GiB up to 16 TiB</strong> per volume.</li>
      </ul>
      <section class="lab" id="lab-do-slots">
        <div class="lab-head"><span class="badge">WATCH</span><strong>15 volumes, then the node is full</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 150" role="img" aria-label="Pods with a volume fill a DOKS node's 15 volume slots. The sixteenth can't be placed there."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>Unlike Azure, a bigger volume isn't faster. Speed depends on the <strong>Droplet</strong> the node runs on:</p>
      <table class="simple">
        <thead><tr><th>Droplet type</th><th>IOPS</th><th>Throughput</th></tr></thead>
        <tbody>
          <tr><td>Shared CPU</td><td>7,500 (bursts to 10,000)</td><td>300 MB/s (bursts to 450)</td></tr>
          <tr><td>Dedicated CPU</td><td>10,000 (bursts to 15,000)</td><td>450 MB/s (bursts to 525)</td></tr>
        </tbody>
      </table>
      <p>So for a busy database, pick a node pool with dedicated CPU Droplets rather than a bigger volume.</p>

      <h2 id="do-pods"><span class="step">2</span>Pods: 110 per node</h2>
      <ul>
        <li><strong>110 Pods per node</strong> at most, the Kubernetes default. Lots of tiny Pods can hit this before CPU or
        memory run out.</li>
        <li><strong>Each node gets a /25</strong> of Pod addresses from the cluster's Pod network, a /16 by default.
        That's room for about 512 nodes, also the cluster maximum.</li>
        <li><strong>Choose the Pod and Service networks at creation.</strong> They can't be changed or grown later. Keep
        the Pod network /20 or larger.</li>
      </ul>

      <h2 id="do-surge"><span class="step">3</span>Upgrades: turn on surge</h2>
      <p>DOKS never upgrades a node in place: it <strong>replaces</strong> it with a new Droplet, with a new IP. The
      question is whether the replacement exists before the old node is drained.</p>
      <p>With <strong>surge upgrades</strong>, DigitalOcean first creates the new, upgraded nodes (up to 10 per node pool
      at a time), moves the Pods over, then removes the old ones. Your capacity never drops. It's on by default for new
      clusters and costs nothing extra, but check older ones:</p>
      <section class="lab" id="lab-surge">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A surge upgrade</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 236" role="img" aria-label="Three nodes on 1.35 run Pods. Three new nodes on 1.36 are created next to them. The Pods move to the new nodes, and the old nodes are removed."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <pre>$ doctl kubernetes cluster get prod --format Name,Version,SurgeUpgrade,AutoUpgrade
Name    Version        Surge Upgrade    Auto Upgrade
prod    1.35.4-do.0    false            false

$ doctl kubernetes cluster update prod --surge-upgrade=true --auto-upgrade=true
Name    Version        Surge Upgrade    Auto Upgrade
prod    1.35.4-do.0    true             true</pre>
      <ul>
        <li><strong>Auto-upgrade</strong> installs <em>patch</em> versions (1.35.4 to 1.35.5) during your 4-hour upgrade
        window, which you set in the cluster's settings. Minor versions are up to you…</li>
        <li><strong>…until end of support.</strong> DOKS supports the three latest minor versions. 30 days after a version
        reaches end of support, clusters still on it are upgraded to the next one anyway, in the upgrade window.</li>
        <li><strong>Surge needs room under your Droplet limit</strong> for the extra nodes. If it runs out midway, the rest
        of the upgrade continues without surge.</li>
      </ul>

      <h2 id="do-lb"><span class="step">4</span>Load balancers: one per Service</h2>
      <p>On AKS, every <a href="#/loadbalancer">LoadBalancer Service</a> shares one Azure load balancer. On DigitalOcean,
      each one creates <strong>its own</strong> DigitalOcean Load Balancer, billed separately. That's one more reason to
      put a single <a href="#/ingress">ingress controller</a> or <a href="#/gateway">gateway</a> in front of your apps.</p>
      <pre>apiVersion: v1
kind: Service
metadata:
  name: ingress
  namespace: ingress
  annotations:
    <span class="cm"># how many load balancer nodes (1 to 200)</span>
    service.beta.kubernetes.io/do-loadbalancer-size-unit: "2"
    <span class="cm"># needed for Pods to reach it through its public address</span>
    <span class="hl">service.beta.kubernetes.io/do-loadbalancer-hostname: "shop.example.com"</span>
spec:
  type: LoadBalancer
  selector:
    app: ingress
  ports:
    - port: 443
      targetPort: 8443</pre>
      <div class="callout tip">
        <span class="callout-title">Why the hostname?</span>
        Pods inside the cluster can't reach the load balancer by its IP. Point a DNS record for
        <code>shop.example.com</code> at the load balancer and set the annotation, and the Service reports the name
        instead of the IP. That matters for things like cert-manager, which checks your site from inside the cluster.
      </div>
      <p>See ${DO('kubernetes/how-to/upgrade-cluster/', 'upgrading DOKS clusters')},
      ${DO('volumes/details/limits/', 'Volumes limits')} and
      ${DO('kubernetes/how-to/configure-load-balancers/', 'configuring load balancers')}.</p>
    `
    const stopA = slotsAnim($(root, '#lab-do-slots'), {
      node: 'DOKS node',
      max: 15,
      first: 'Each Pod with a PVC attaches one Volume to its node.',
      full: 'Fifteen Volumes: the node is full for disks, whatever its size. The next Pod with a volume has to go to another node.',
    })
    const stopB = surgeAnim($(root, '#lab-surge'))
    return () => {
      stopA()
      stopB()
    }
  },
}

function surgeAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const X = [10, 230, 450]
  const node = (x: number, y: number, k: string, name: string, v: string) => `
    <g class="entry show" data-n="${k}">
      <g class="box host"><rect x="${x}" y="${y}" width="200" height="74" rx="12" /></g>
      <text x="${x + 14}" y="${y + 24}" class="svg-sub">${name}</text>
      <text x="${x + 14}" y="${y + 42}" class="svg-tiny">${v}</text>
    </g>`
  svg.innerHTML = `
    <text x="10" y="16" class="svg-tiny">current nodes</text>
    ${X.map((x, i) => node(x, 24, `old${i}`, `pool-a${i + 1}`, 'v1.35')).join('')}
    <text x="10" y="138" class="svg-tiny" data-k="newlabel" opacity="0">surge nodes</text>
    ${X.map((x, i) => node(x, 146, `new${i}`, `pool-b${i + 1}`, 'v1.36')).join('')}
    ${X.map((x, i) =>
      [0, 1]
        .map(
          (j) => `<g class="ctr mover" data-p="${i}-${j}">
            <rect x="${x + 104 + j * 46}" y="${24 + 22}" width="38" height="24" rx="6" />
          </g>`,
        )
        .join(''),
    ).join('')}`
  const q = (s: string) => svg.querySelector(s) as SVGElement
  return autoplay(lab, async (pause) => {
    X.forEach((_, i) => {
      q(`[data-n="old${i}"]`).classList.add('show')
      q(`[data-n="new${i}"]`).classList.remove('show')
      ;[0, 1].forEach((j) => (q(`[data-p="${i}-${j}"]`).style.transform = 'translate(0px, 0px)'))
    })
    q('[data-k=newlabel]').setAttribute('opacity', '0')
    status(lab, 'v1.35', 'teal')
    caption(lab, 'Three nodes on 1.35, running six Pods. You start an upgrade to 1.36.')
    if (!(await pause(2400))) return
    X.forEach((_, i) => q(`[data-n="new${i}"]`).classList.add('show'))
    q('[data-k=newlabel]').setAttribute('opacity', '1')
    status(lab, 'surging', 'amber')
    caption(lab, 'Surge first creates three new nodes, already on 1.36. For a moment there are six.')
    if (!(await pause(2600))) return
    for (let i = 0; i < 3; i++) {
      ;[0, 1].forEach((j) => (q(`[data-p="${i}-${j}"]`).style.transform = 'translate(0px, 122px)'))
      caption(lab, `pool-a${i + 1} is drained: its Pods start again on pool-b${i + 1}, which is already there.`)
      if (!(await pause(1400))) return
    }
    X.forEach((_, i) => q(`[data-n="old${i}"]`).classList.remove('show'))
    status(lab, 'v1.36', 'teal')
    caption(lab, 'The old nodes are removed. Without surge, each node is drained before its replacement exists, so for a while you run on fewer nodes.')
    await pause(4400)
  })
}
