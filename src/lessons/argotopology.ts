import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { packet } from './gitops.ts'

type Pt = { x: number; y: number }
type Box = { x: number; y: number; w: number; h: number }
const mid = (b: Box): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

export const argoTopology: Lesson = {
  id: 'argocd-topologies',
  title: 'Argo CD topologies',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">GitOps</span>
      <h1>Argo CD <span class="grad-text">topologies</span></h1>
      <p class="lead">Argo CD can manage the cluster it runs in, or other clusters too. Where you install it, and how
      many you run, are the first design choice.</p>

      <h2 id="topo-standalone"><span class="step">1</span>Standalone: it manages its own cluster</h2>
      <p>Argo CD runs in the cluster and deploys into that same cluster. Applications point their destination at
      <code>https://kubernetes.default.svc</code>, meaning "here".</p>
      <section class="lab" id="lab-topo-1">
        <div class="lab-head"><span class="badge">WATCH</span><strong>One cluster, Argo CD inside</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 210" role="img" aria-label="Git on the left. One cluster containing Argo CD and the apps it deploys."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>The simplest setup, and where everyone starts.</p>

      <h2 id="topo-hub"><span class="step">2</span>Hub and spoke: one Argo CD, many clusters</h2>
      <p>A <strong>management cluster</strong> runs Argo CD, and the other clusters are <strong>registered</strong> with
      it. Argo CD connects to each one's API server and deploys there.</p>
      <section class="lab" id="lab-topo-2">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A hub managing dev, staging and prod</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 270" role="img" aria-label="Git feeds Argo CD in a management cluster, which connects to and deploys into three other clusters: dev, staging and prod."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>Registering a cluster from the CLI:</p>
      <pre style="font-size:.78rem">$ argocd cluster add prod-context
WARNING: This will create a service account \`argocd-manager\`
on the cluster referenced by context \`prod-context\`
with full cluster level privileges. Do you want to continue [y/N]? y
INFO[0000] ServiceAccount "argocd-manager" created in namespace "kube-system"
INFO[0000] ClusterRole "argocd-manager-role" created
INFO[0000] ClusterRoleBinding "argocd-manager-role-binding" created
Cluster 'https://prod.example.com:6443' added</pre>
      <p>It creates a ServiceAccount in the target cluster, gives it broad permissions with RBAC, and stores the
      connection in the hub as a Secret. You can write that Secret yourself, which is the GitOps way:</p>
      <pre>apiVersion: v1
kind: Secret
metadata:
  name: prod-cluster
  namespace: argocd
  labels:
    <span class="hl">argocd.argoproj.io/secret-type: cluster</span>
type: Opaque
stringData:
  name: prod
  server: https://prod.example.com:6443
  config: |
    {
      "bearerToken": "&lt;a ServiceAccount token from prod&gt;",
      "tlsClientConfig": {
        "caData": "&lt;prod's CA certificate, base64&gt;"
      }
    }</pre>
      <p>Applications then target it by name, with <code>destination.name: prod</code>.</p>

      <h2 id="topo-each"><span class="step">3</span>One per cluster</h2>
      <p>Every cluster runs its own Argo CD, standalone, all reading from the same Git repository.</p>
      <section class="lab" id="lab-topo-3">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Each cluster syncs itself</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 270" role="img" aria-label="Git feeds three clusters, each running its own Argo CD that deploys only into its own cluster."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="topo-choose"><span class="step">4</span>Choosing</h2>
      <table class="simple">
        <thead><tr><th></th><th>Hub and spoke</th><th>One per cluster</th></tr></thead>
        <tbody>
          <tr><td>Dashboard</td><td>One place to see every cluster.</td><td>One per cluster.</td></tr>
          <tr><td>Keys</td><td>The hub holds admin access to every cluster: protect it well.</td><td>No cluster can
          change another.</td></tr>
          <tr><td>If it goes down</td><td>Syncing stops everywhere (apps keep running).</td><td>Only that cluster stops
          syncing.</td></tr>
          <tr><td>Networking</td><td>The hub must reach every cluster's API server.</td><td>Each cluster only needs to
          reach Git.</td></tr>
          <tr><td>Upkeep</td><td>One Argo CD to upgrade.</td><td>Many to upgrade, ideally by GitOps too.</td></tr>
        </tbody>
      </table>
      <p>Many teams start standalone, then move to a hub as clusters multiply. With many clusters, an
      <strong>ApplicationSet</strong> can stamp out the same Application for each one automatically. See
      <a href="https://argo-cd.readthedocs.io/en/stable/operator-manual/declarative-setup/" target="_blank" rel="noopener">declarative
      setup</a> in the Argo CD docs.</p>
      <p>Next: advanced topics, starting with resource requests and limits.</p>
    `
    const a = standalone($(root, '#lab-topo-1'))
    const b = hub($(root, '#lab-topo-2'))
    const c = perCluster($(root, '#lab-topo-3'))
    return () => {
      a()
      b()
      c()
    }
  },
}

const GIT: Box = { x: 10, y: 0, w: 110, h: 60 }
const gitBox = (y: number) => {
  GIT.y = y
  return `<g class="box svc"><rect x="${GIT.x}" y="${y}" width="${GIT.w}" height="${GIT.h}" rx="12" /></g>
    <text x="${GIT.x + 55}" y="${y + 36}" text-anchor="middle" class="svg-sub">Git</text>`
}
const cluster = (b: Box, label: string, argo: Box | null, apps: number) => `
  <g class="host cluster-edge"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="14" /></g>
  <text x="${b.x + 14}" y="${b.y + 20}" class="svg-tiny">${label}</text>
  ${argo ? `<g class="box cp"><rect x="${argo.x}" y="${argo.y}" width="${argo.w}" height="${argo.h}" rx="10" /></g>
    <text x="${argo.x + argo.w / 2}" y="${argo.y + argo.h / 2 + 5}" text-anchor="middle" class="label">Argo CD</text>` : ''}
  ${Array.from({ length: apps }, (_, i) => `<g class="ctr" style="transform:translate(${b.x + b.w - 40 - i * 32}px,${b.y + b.h / 2 - 8}px)"><rect width="24" height="24" rx="6" /></g>`).join('')}`

function standalone(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const CL: Box = { x: 180, y: 20, w: 470, h: 170 }
  const ARGO: Box = { x: 210, y: 75, w: 120, h: 50 }
  const APPS: Pt = { x: CL.x + CL.w - 70, y: mid(CL).y + 4 }
  svg.innerHTML = `${gitBox(75)}<path class="wire" d="M${GIT.x + GIT.w} 105 L${ARGO.x} 100" />
    <path class="wire" d="M${ARGO.x + ARGO.w} 100 L${APPS.x} 100" />
    ${cluster(CL, 'cluster', ARGO, 3)}`
  return autoplay(lab, async (pause) => {
    caption(lab, 'Argo CD pulls from Git…')
    await packet(svg, [{ x: GIT.x + GIT.w, y: 105 }, mid(ARGO)], 900, 'down-packet')
    caption(lab, '…and deploys into the very cluster it runs in.')
    await packet(svg, [mid(ARGO), APPS], 900)
    await pause(2600)
  })
}

function hub(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const HUB: Box = { x: 150, y: 80, w: 190, h: 110 }
  const ARGO: Box = { x: 175, y: 115, w: 120, h: 50 }
  const SPOKE = (i: number): Box => ({ x: 420, y: 6 + i * 88, w: 230, h: 78 })
  const names = ['dev', 'staging', 'prod']
  svg.innerHTML = `${gitBox(110)}<path class="wire" d="M${GIT.x + GIT.w} 140 L${ARGO.x} 140" />
    ${[0, 1, 2].map((i) => `<path class="wire" d="M${ARGO.x + ARGO.w} 140 L${SPOKE(i).x} ${mid(SPOKE(i)).y}" />`).join('')}
    ${cluster(HUB, 'management cluster', ARGO, 0)}
    ${[0, 1, 2].map((i) => cluster(SPOKE(i), `${names[i]} cluster`, null, 3)).join('')}`
  return autoplay(lab, async (pause) => {
    caption(lab, 'One Argo CD, in a management cluster, pulls from Git…')
    await packet(svg, [{ x: GIT.x + GIT.w, y: 140 }, mid(ARGO)], 900, 'down-packet')
    caption(lab, '…and deploys into every registered cluster, through each one\'s API server.')
    await Promise.all([0, 1, 2].map((i) => packet(svg, [mid(ARGO), { x: SPOKE(i).x, y: mid(SPOKE(i)).y }, { x: SPOKE(i).x + SPOKE(i).w - 70, y: mid(SPOKE(i)).y + 4 }], 1300)))
    await pause(2800)
  })
}

function perCluster(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const CL = (i: number): Box => ({ x: 200, y: 6 + i * 88, w: 450, h: 78 })
  const ARGO = (i: number): Box => ({ x: 230, y: CL(i).y + 22, w: 110, h: 40 })
  const names = ['dev', 'staging', 'prod']
  svg.innerHTML = `${gitBox(105)}
    ${[0, 1, 2].map((i) => `<path class="wire" d="M${GIT.x + GIT.w} 135 L${ARGO(i).x} ${mid(ARGO(i)).y}" />`).join('')}
    ${[0, 1, 2].map((i) => cluster(CL(i), `${names[i]} cluster`, ARGO(i), 3)).join('')}`
  return autoplay(lab, async (pause) => {
    caption(lab, 'Each cluster\'s own Argo CD pulls from the same Git repo…')
    await Promise.all([0, 1, 2].map((i) => packet(svg, [{ x: GIT.x + GIT.w, y: 135 }, mid(ARGO(i))], 1000, 'down-packet')))
    caption(lab, '…and only ever deploys into its own cluster.')
    await Promise.all([0, 1, 2].map((i) => packet(svg, [mid(ARGO(i)), { x: CL(i).x + CL(i).w - 70, y: mid(CL(i)).y + 4 }], 1000)))
    await pause(2800)
  })
}
