import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'
import { packet } from './gitops.ts'

type Pt = { x: number; y: number }
const ARGO = (path: string, text: string) =>
  `<a href="https://argo-cd.readthedocs.io/en/stable/${path}" target="_blank" rel="noopener">${text}</a>`

export const argocd: Lesson = {
  id: 'argocd',
  title: 'Argo CD',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">GitOps</span>
      <h1><span class="grad-text">Argo CD</span></h1>
      <p class="lead">Argo CD is a GitOps tool that runs in your cluster. You tell it "this Git repo, or this Helm
      chart, belongs in that cluster and namespace", and it keeps them in sync, with a web UI to watch it happen.</p>

      <h2 id="argo-install"><span class="step">1</span>Installing it</h2>
      <p>Argo CD is itself an add-on, and it ships as a Helm chart:</p>
      <pre>$ helm repo add argo https://argoproj.github.io/argo-helm
$ helm install argocd argo/argo-cd \\
    --namespace argocd --create-namespace</pre>
      <p>That's a handful of Deployments and one StatefulSet, each with a job:</p>
      <pre>$ kubectl get pods -n argocd -o name
pod/argocd-application-controller-0
pod/argocd-applicationset-controller-6b8f9c7d4-x2k4p
pod/argocd-dex-server-5d9c8b7f6-m8q7z
pod/argocd-notifications-controller-7c6d5b9f8-c4n9t
pod/argocd-redis-6f7b8c9d5-r5w2h
pod/argocd-repo-server-8d7c6b5f9-k9p3w
pod/argocd-server-5f6d7c8b9-t7h2q</pre>
      <p>The project also publishes plain manifests if you'd rather not use Helm: see
      ${ARGO('getting_started/', 'Getting started')}.</p>

      <h2 id="argo-parts"><span class="step">2</span>The parts</h2>
      <div class="cards">
        <div class="card">
          <h4>argocd-server</h4>
          <p>The front door: the web UI, the API, and what the <code>argocd</code> CLI talks to. Where you log in.</p>
        </div>
        <div class="card">
          <h4>argocd-repo-server</h4>
          <p>Fetches your Git repos and Helm charts, and <strong>renders</strong> them into plain manifests: it runs
          Helm and Kustomize for you. Never touches the cluster.</p>
        </div>
        <div class="card">
          <h4>argocd-application-controller</h4>
          <p>The brain. Compares what the repo-server rendered with what's live in the cluster, reports
          <em>Synced</em> or <em>OutOfSync</em>, and applies changes.</p>
        </div>
        <div class="card">
          <h4>argocd-redis</h4>
          <p>A cache, so rendered manifests and cluster state aren't recomputed every time.</p>
        </div>
        <div class="card">
          <h4>argocd-applicationset-controller</h4>
          <p>Generates many Applications from one template: one per cluster, or one per folder in a repo.</p>
        </div>
        <div class="card">
          <h4>dex and notifications</h4>
          <p><code>dex-server</code> connects logins to your company's single sign-on. The notifications controller
          posts to Slack, email and others when apps sync or break.</p>
        </div>
      </div>

      <section class="lab" id="lab-argo">
        <div class="lab-head"><span class="badge">WATCH</span><strong>How the parts work together</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 280" role="img" aria-label="The application controller asks the repo server for manifests. The repo server fetches Git and renders the Helm chart. The controller compares them with the live cluster, finds it out of sync, and applies them. You see the result in the UI through argocd-server"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>See the ${ARGO('operator-manual/architecture/', 'architecture overview')} in the Argo CD docs.</p>

      <h2 id="argo-app"><span class="step">3</span>An Application</h2>
      <p>You describe what to sync with an <code>Application</code>, one of Argo CD's CRDs. This one installs
      cert-manager from its Helm chart, and keeps it there:</p>
      <pre>apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: cert-manager
  namespace: argocd          <span class="cm"># where Argo CD lives</span>
spec:
  project: default
  <span class="hl">source:</span>                              <span class="cm"># what…</span>
    repoURL: https://charts.jetstack.io
    chart: cert-manager
    targetRevision: v1.21.3
    helm:
      valuesObject:
        crds:
          enabled: true
  <span class="hl">destination:</span>                         <span class="cm"># …goes where</span>
    server: https://kubernetes.default.svc   <span class="cm"># here</span>
    namespace: cert-manager
  <span class="hl">syncPolicy:</span>
    automated:
      prune: true            <span class="cm"># delete what left Git</span>
      selfHeal: true         <span class="cm"># undo manual changes</span>
    syncOptions:
      - CreateNamespace=true</pre>
      <p>For your own apps, <code>source</code> points at a Git repo and a folder instead: <code>repoURL</code>,
      <code>path</code>, and the branch or tag in <code>targetRevision</code>. Upgrading cert-manager is now a
      one-line change to <code>targetRevision</code>, in a pull request.</p>

      <div class="callout tip">
        <span class="callout-title">Two statuses to read</span>
        <strong>Sync</strong> says whether the cluster matches Git: Synced or OutOfSync. <strong>Health</strong> says
        whether what's running actually works: Healthy, Progressing or Degraded. An app can be Synced and still
        Degraded, for example when the new image crashes.
      </div>
      <p>Next: where Argo CD runs, and how many clusters it manages.</p>
    `
    return argoAnim($(root, '#lab-argo'))
  },
}

function argoAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const B = {
    you: { x: 10, y: 20, w: 120, h: 56 },
    git: { x: 10, y: 200, w: 120, h: 60 },
    server: { x: 170, y: 30, w: 140, h: 56 },
    redis: { x: 330, y: 30, w: 110, h: 56 },
    repo: { x: 170, y: 200, w: 140, h: 56 },
    ctrl: { x: 300, y: 115, w: 150, h: 60 },
    api: { x: 500, y: 110, w: 150, h: 70 },
  }
  type K = keyof typeof B
  const c = (k: K): Pt => ({ x: B[k].x + B[k].w / 2, y: B[k].y + B[k].h / 2 })
  const box = (k: K, cls: string, title: string, sub: string) => `
    <g class="box ${cls}" data-b="${k}"><rect x="${B[k].x}" y="${B[k].y}" width="${B[k].w}" height="${B[k].h}" rx="12" /></g>
    <text x="${c(k).x}" y="${B[k].y + 24}" text-anchor="middle" class="svg-sub">${title}</text>
    <text x="${c(k).x}" y="${B[k].y + 42}" text-anchor="middle" class="svg-tiny" data-s="${k}">${sub}</text>`
  const wire = (a: K, b: K) => `<path class="wire" d="M${c(a).x} ${c(a).y} L${c(b).x} ${c(b).y}" />`

  svg.innerHTML = `
    <g class="host cluster-edge"><rect x="155" y="10" width="310" height="262" rx="16" /></g>
    <text x="300" y="268" text-anchor="middle" class="svg-tiny">namespace: argocd</text>
    ${wire('you', 'server')}${wire('server', 'redis')}${wire('server', 'ctrl')}${wire('git', 'repo')}${wire('repo', 'ctrl')}${wire('ctrl', 'api')}
    ${box('you', 'you', 'you', 'UI or CLI')}
    ${box('git', 'svc', 'Git / Helm repo', 'cert-manager v1.21.3')}
    ${box('server', 'cp', 'argocd-server', 'UI + API')}
    ${box('redis', '', 'redis', 'cache')}
    ${box('repo', 'cp', 'repo-server', '')}
    ${box('ctrl', 'cp', 'app-controller', '')}
    ${box('api', 'pod', 'Kubernetes API', 'live: nothing yet')}`

  const sub = (k: K, t: string) => (svg.querySelector(`[data-s="${k}"]`)!.textContent = t)
  const on = (k: K, v: boolean) => svg.querySelector(`[data-b="${k}"]`)!.classList.toggle('on', v)
  const go = (a: K, b: K, cls = '', ms = 900) => packet(svg, [c(a), c(b)], ms, cls)

  return autoplay(lab, async (pause) => {
    sub('repo', '')
    sub('ctrl', '')
    sub('api', 'live: nothing yet')
    on('api', false)
    status(lab, 'new Application', 'amber')
    caption(lab, 'A new Application appears. The controller asks the repo-server: "what should be running?"')
    await go('ctrl', 'repo')
    sub('repo', 'fetching…')
    caption(lab, 'The repo-server fetches the chart…')
    await go('repo', 'git')
    await go('git', 'repo', 'down-packet')
    sub('repo', 'helm template ✓')
    caption(lab, '…and renders it with Helm into plain manifests.')
    if (!(await pause(1200))) return
    await go('repo', 'ctrl', 'down-packet')
    caption(lab, 'The controller compares them with what\'s live in the cluster…')
    await go('ctrl', 'api')
    sub('ctrl', 'OutOfSync')
    status(lab, 'OutOfSync', 'amber')
    if (!(await pause(1400))) return
    caption(lab, '…finds it out of sync, and applies the difference.')
    await go('ctrl', 'api', '', 1100)
    sub('api', 'live: cert-manager ✓')
    on('api', true)
    sub('ctrl', 'Synced · Healthy')
    status(lab, 'Synced', 'teal')
    if (!(await pause(1600))) return
    caption(lab, 'You open the UI. argocd-server shows you the controller\'s view: Synced and Healthy.')
    await go('you', 'server')
    await go('server', 'ctrl')
    await go('ctrl', 'server', 'down-packet')
    await pause(3000)
  })
}
