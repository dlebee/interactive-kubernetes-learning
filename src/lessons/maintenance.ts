import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const A = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`

/* ---------- Kubernetes versions & upgrades ---------- */

export const upgrades: Lesson = {
  id: 'upgrades',
  title: 'Kubernetes upgrades',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Maintenance</span>
      <h1>Kubernetes <span class="grad-text">upgrades</span></h1>
      <p class="lead">Kubernetes moves fast, and old versions stop getting fixes. Upgrading isn't a one-off project:
      it's part of running a cluster.</p>

      <h2 id="up-versions"><span class="step">1</span>How versions work</h2>
      <ul>
        <li>Versions look like <code>1.36.4</code>: <strong>1.36</strong> is the minor version, <strong>.4</strong> the
        patch.</li>
        <li>A new minor version comes out about <strong>three times a year</strong>.</li>
        <li>The project patches only the <strong>three most recent</strong> minor versions, each for about a year. After
        that, no more security fixes.</li>
      </ul>
      <p>So a cluster you never upgrade is out of support in about a year. See the
      ${A('https://kubernetes.io/releases/', 'Kubernetes releases page')}.</p>

      <h2 id="up-clouds"><span class="step">2</span>What clouds offer</h2>
      <p>Managed clouds add their own support windows on top. Most are a little cautious about brand-new versions;
      Google, one of Kubernetes' biggest contributors, ships them fastest:</p>
      <table class="simple">
        <thead><tr><th>Cloud</th><th>New versions</th></tr></thead>
        <tbody>
          <tr><td>AKS</td><td>Supports the latest three minor versions (N-2). A new cluster defaults to
          <strong>N-1</strong>, one behind the newest, unless you pick otherwise. A long-term support option exists
          for those who need to stay longer.</td></tr>
          <tr><td>GKE</td><td>Clusters follow a <strong>release channel</strong>. <em>Rapid</em> gets a new version
          one to two weeks after it's released upstream. <em>Regular</em>, the default, and <em>Stable</em> follow
          after more validation, and GKE upgrades clusters automatically within their channel.</td></tr>
        </tbody>
      </table>
      <p>See ${A('https://learn.microsoft.com/en-us/azure/aks/supported-kubernetes-versions', 'AKS supported versions')} and
      ${A('https://cloud.google.com/kubernetes-engine/docs/concepts/release-channels', 'GKE release channels')}.</p>

      <h2 id="up-order"><span class="step">3</span>The upgrade order</h2>
      <ol>
        <li><strong>Control plane first</strong>, one minor version at a time: 1.35 → 1.36 → 1.37. You can't skip.</li>
        <li><strong>Then the nodes.</strong> Each node is <em>drained</em> (its Pods move elsewhere) and replaced by a node
        on the new version.</li>
      </ol>
      <p>Nodes may run up to three minor versions behind the control plane, but never ahead of it. And keep
      <code>kubectl</code> within one minor version of the cluster. See the
      ${A('https://kubernetes.io/releases/version-skew-policy/', 'version skew policy')}.</p>
      <section class="lab" id="lab-up">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Upgrading 1.35 → 1.36</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 250" role="img" aria-label="The control plane is upgraded from 1.35 to 1.36 first. Then each node in turn is drained, its Pods move to the other nodes, and it's replaced by a 1.36 node."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout tip">
        <span class="callout-title">Make draining painless</span>
        Run at least two replicas of anything important, spread across nodes (<a href="#/podaffinity#pa-ha">anti-affinity</a>).
        Add a ${A('https://kubernetes.io/docs/tasks/run-application/configure-pdb/', 'PodDisruptionBudget')} to say how many
        may be down at once, and drains will respect it.
      </div>
      <p>Next: making sure your add-ons survive the upgrade.</p>
    `
    return upAnim($(root, '#lab-up'))
  },
}

function upAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const CP = { x: 200, y: 10, w: 260, h: 60 }
  const N = (i: number) => ({ x: 10 + i * 220, y: 110, w: 200, h: 120 })
  svg.innerHTML = `
    ${[0, 1, 2].map((i) => `<path class="wire" d="M${CP.x + CP.w / 2} ${CP.y + CP.h} L${N(i).x + 100} ${N(i).y}" />`).join('')}
    <g class="box cp" data-k="cp"><rect x="${CP.x}" y="${CP.y}" width="${CP.w}" height="${CP.h}" rx="12" /></g>
    <text x="${CP.x + 130}" y="${CP.y + 26}" text-anchor="middle" class="svg-sub">control plane</text>
    <text x="${CP.x + 130}" y="${CP.y + 46}" text-anchor="middle" class="label" data-k="cpv"></text>
    ${[0, 1, 2]
      .map(
        (i) => `<g class="host" data-n="${i}"><rect x="${N(i).x}" y="${N(i).y}" width="${N(i).w}" height="${N(i).h}" rx="14" /></g>
        <text x="${N(i).x + 14}" y="${N(i).y + 24}" class="svg-sub">worker-${i + 1}</text>
        <text x="${N(i).x + N(i).w - 14}" y="${N(i).y + 24}" text-anchor="end" class="label" data-v="${i}"></text>
        <text x="${N(i).x + 14}" y="${N(i).y + 108}" class="svg-tiny" data-s="${i}"></text>
        <g data-p="${i}"></g>`,
      )
      .join('')}`
  const q = (s: string) => svg.querySelector(s)!
  const pods = (i: number, n: number) =>
    (q(`[data-p="${i}"]`).innerHTML = Array.from(
      { length: n },
      (_, k) => `<g class="ctr pop" style="transform:translate(${N(i).x + 14 + k * 30}px,${N(i).y + 46}px)"><rect width="22" height="22" rx="6" /></g>`,
    ).join(''))
  const node = (i: number, v: string, s: string, draining = false) => {
    q(`[data-v="${i}"]`).textContent = v
    q(`[data-s="${i}"]`).textContent = s
    q(`[data-n="${i}"]`).classList.toggle('dead', draining)
  }

  return autoplay(lab, async (pause) => {
    q('[data-k=cpv]').textContent = 'v1.35'
    q('[data-k=cp]').classList.remove('on')
    const count = [2, 2, 2]
    ;[0, 1, 2].forEach((i) => {
      node(i, 'v1.35', '')
      pods(i, count[i])
    })
    status(lab, 'all on 1.35', 'teal')
    caption(lab, 'A cluster on 1.35.')
    if (!(await pause(1800))) return
    q('[data-k=cpv]').textContent = 'v1.36'
    q('[data-k=cp]').classList.add('on')
    status(lab, 'control plane 1.36', 'amber')
    caption(lab, 'First, the control plane moves to 1.36. Nodes on 1.35 keep working: they\'re allowed to be behind.')
    if (!(await pause(2600))) return
    for (const i of [0, 1, 2]) {
      node(i, 'v1.35', 'draining…', true)
      const others = [0, 1, 2].filter((k) => k !== i)
      count[others[0]] += count[i] - 1
      count[others[1]] += 1
      count[i] = 0
      others.forEach((k) => pods(k, Math.min(count[k], 5)))
      pods(i, 0)
      caption(lab, `worker-${i + 1} is drained: its Pods move to the other nodes…`)
      if (!(await pause(1600))) return
      node(i, 'v1.36', 'new node')
      caption(lab, `…and it's replaced by a node on 1.36.`)
      if (!(await pause(1400))) return
    }
    ;[0, 1, 2].forEach((i) => {
      node(i, 'v1.36', '')
      pods(i, 2)
    })
    status(lab, 'all on 1.36', 'teal')
    caption(lab, 'Every node is on 1.36, and the app never fully stopped.')
    await pause(3000)
  })
}

/* ---------- Keeping add-ons compatible ---------- */

export const addonVersions: Lesson = {
  id: 'addon-versions',
  title: 'Keeping add-ons compatible',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Maintenance</span>
      <h1>Keeping <span class="grad-text">add-ons</span> compatible</h1>
      <p class="lead">Your cluster isn't just Kubernetes: it's Kubernetes plus cert-manager, an Ingress controller,
      Argo CD, storage drivers… Each one supports a <strong>range</strong> of Kubernetes versions, and an upgrade can
      leave one behind.</p>

      <h2 id="av-matrix"><span class="step">1</span>Every add-on has a compatibility range</h2>
      <p>Add-ons talk to the Kubernetes API, so each release is tested against certain Kubernetes versions. Their docs
      publish a table, like ${A('https://cert-manager.io/docs/releases/', "cert-manager's supported releases")}. Before an
      upgrade, check every add-on against the version you're moving to:</p>
      <table class="simple">
        <thead><tr><th>cert-manager</th><th>Supports Kubernetes</th><th>Moving a cluster to 1.36?</th></tr></thead>
        <tbody>
          <tr><td>v1.20</td><td>1.32 to 1.35</td><td><strong>Not supported: upgrade cert-manager first</strong></td></tr>
          <tr><td>v1.21</td><td>1.33 to 1.36</td><td>Supported</td></tr>
        </tbody>
      </table>
      <p>So with cert-manager v1.20 on a 1.35 cluster, the order matters: move cert-manager to v1.21 (which supports
      both 1.35 and 1.36), <em>then</em> upgrade Kubernetes. Do the same check for every add-on.</p>

      <h2 id="av-apis"><span class="step">2</span>Removed APIs</h2>
      <p>Kubernetes retires old API versions on a schedule: first deprecated, then removed a few releases later. A chart
      or manifest still using a removed version simply fails to apply after the upgrade. Some well-known ones:</p>
      <ul>
        <li><code>extensions/v1beta1</code> Ingress, removed in 1.22, replaced by <code>networking.k8s.io/v1</code>.</li>
        <li>PodSecurityPolicy, removed entirely in 1.25.</li>
      </ul>
      <p>Find them <em>before</em> upgrading with tools like
      ${A('https://github.com/doitintl/kube-no-trouble', 'kube-no-trouble (kubent)')} or
      ${A('https://github.com/FairwindsOps/pluto', 'Pluto')}, and read the
      ${A('https://kubernetes.io/docs/reference/using-api/deprecation-guide/', 'deprecated API migration guide')}. Some
      clouds check too: AKS can stop an upgrade when it sees the cluster recently used an API the new version removes.</p>

      <h2 id="av-order"><span class="step">3</span>A safe order</h2>
      <ol>
        <li>Check every add-on's compatibility table, and scan for removed APIs.</li>
        <li>Upgrade add-ons that don't support the target version yet, to a release that supports <em>both</em> the
        current and the next Kubernetes version.</li>
        <li>Upgrade the control plane, then the nodes.</li>
        <li>Bring add-ons up to date for the new version.</li>
        <li>Do all of it on a test cluster first.</li>
      </ol>

      <div class="callout tip">
        <span class="callout-title">GitOps makes this boring, in a good way</span>
        With add-ons installed by Argo CD, every version bump is a one-line pull request:
        <code>targetRevision: v1.21.3</code>. You can review it, test it in a staging cluster first, and revert it if
        something breaks. (<a href="#/argocd#argo-app">Argo CD</a>)
      </div>
      <p>Next: what's specific to each cloud, starting with Azure.</p>
    `
  },
}
