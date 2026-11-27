import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const A = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`

/* ---------- Horizontal Pod Autoscaler ---------- */

export const hpa: Lesson = {
  id: 'hpa',
  title: 'Horizontal Pod Autoscaler',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Autoscaling</span>
      <h1>Horizontal Pod <span class="grad-text">Autoscaler</span></h1>
      <p class="lead">Traffic isn't flat. The <strong>Horizontal Pod Autoscaler</strong> (HPA) adds replicas when your
      Pods get busy, and removes them when things calm down. "Horizontal" means more copies, not bigger ones.</p>

      <h2 id="hpa-how"><span class="step">1</span>How it decides</h2>
      <p>Every few seconds, the HPA reads the Pods' CPU use from <a href="#/metrics-server">metrics-server</a>, and
      compares it with their <a href="#/resources">CPU request</a>. If the average is above your target, it adds Pods;
      well below, it removes some:</p>
      <section class="lab" id="lab-hpa">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Scaling with the traffic</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 200" role="img" aria-label="Traffic rises, average CPU climbs above the 70 percent target, and the HPA adds replicas until it's back under. Traffic falls, and after a five minute wait the HPA removes the extra replicas."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="hpa-yaml"><span class="step">2</span>The YAML</h2>
      <pre>apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web
spec:
  <span class="hl">scaleTargetRef:</span>                <span class="cm"># what to scale</span>
    apiVersion: apps/v1
    kind: Deployment
    name: web
  <span class="hl">minReplicas: 2
  maxReplicas: 10</span>
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          <span class="hl">averageUtilization: 70</span>   <span class="cm"># % of each Pod's CPU request</span></pre>
      <pre class="code">$ kubectl get hpa web
NAME   REFERENCE        TARGETS        MINPODS   MAXPODS   REPLICAS   AGE
web    Deployment/web   cpu: 85%/70%   2         10        4          3d</pre>

      <div class="callout warn">
        <span class="callout-title">Two things it needs</span>
        <strong>CPU requests</strong> on the Pods, since "70%" means 70% of the request, and
        <strong>metrics-server</strong>. Without either, the HPA shows <code>&lt;unknown&gt;</code> and does nothing.
      </div>

      <h2 id="hpa-tips"><span class="step">3</span>Good to know</h2>
      <ul>
        <li><strong>It's quick to grow and slow to shrink.</strong> It scales down only after load has stayed low for
        5 minutes, so a short dip doesn't remove Pods you'll need again in a moment.</li>
        <li><strong>Don't also set <code>replicas</code> in Git</strong> for a Deployment the HPA manages, or every
        sync fights it. Leave the number to the HPA.</li>
        <li><strong>Not enough room?</strong> New Pods stay Pending. The <strong>cluster autoscaler</strong> (built into
        AKS, GKE and others) or <strong>Karpenter</strong> then adds nodes.</li>
        <li><strong>Scaling on other things,</strong> like queue length or messages waiting, is what
        ${A('https://keda.sh/', 'KEDA')} adds. It can even scale to zero.</li>
      </ul>
      <p>Next: the vertical version, making Pods bigger instead.</p>
    `
    return hpaAnim($(root, '#lab-hpa'))
  },
}

function hpaAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const BAR = { x: 20, y: 40, w: 260, h: 22 }
  svg.innerHTML = `
    <text x="20" y="28" class="svg-sub">average CPU</text>
    <rect class="bar bar-cap" x="${BAR.x}" y="${BAR.y}" width="${BAR.w}" height="${BAR.h}" rx="5" />
    <rect class="bar bar-pod" data-k="cpu" x="${BAR.x}" y="${BAR.y}" width="0" height="${BAR.h}" rx="5" />
    <path class="gauge-mark limit" d="M${BAR.x + BAR.w * 0.7} ${BAR.y - 6} L${BAR.x + BAR.w * 0.7} ${BAR.y + BAR.h + 6}" />
    <text x="${BAR.x + BAR.w * 0.7}" y="${BAR.y + BAR.h + 20}" text-anchor="middle" class="svg-tiny">target 70%</text>
    <text x="${BAR.x + 4}" y="${BAR.y + BAR.h + 20}" class="label" data-k="pct"></text>
    <text x="20" y="130" class="svg-sub">traffic</text>
    <text x="20" y="152" class="label" data-k="traffic"></text>
    <g class="box pod"><rect x="320" y="20" width="330" height="160" rx="16" /></g>
    <text x="338" y="46" class="svg-sub">Deployment: web</text>
    <text x="634" y="46" text-anchor="end" class="label" data-k="reps"></text>
    <g data-k="pods"></g>`
  const q = (s: string) => svg.querySelector(s)!
  const cpu = (pct: number) => {
    const el = q('[data-k=cpu]') as SVGRectElement
    el.style.transition = 'width .8s ease'
    el.setAttribute('width', String((BAR.w * Math.min(pct, 100)) / 100))
    el.classList.toggle('bar-bad', pct > 70)
    q('[data-k=pct]').textContent = `${pct}%`
  }
  const pods = (n: number) => {
    q('[data-k=reps]').textContent = `${n} replicas`
    q('[data-k=pods]').innerHTML = Array.from(
      { length: n },
      (_, i) => `<g class="ctr pop tint-deploy" style="transform:translate(${338 + (i % 5) * 60}px,${70 + Math.floor(i / 5) * 54}px)"><rect width="46" height="40" rx="8" /></g>`,
    ).join('')
  }
  const traffic = (t: string) => (q('[data-k=traffic]').textContent = t)

  return autoplay(lab, async (pause) => {
    pods(2)
    cpu(40)
    traffic('normal')
    status(lab, 'steady', 'teal')
    caption(lab, 'Two replicas, about 40% CPU. Below the 70% target: nothing to do.')
    if (!(await pause(2400))) return
    traffic('rising ↑')
    cpu(88)
    status(lab, 'scaling up', 'amber')
    caption(lab, 'Traffic rises. Average CPU climbs to 88%, above the target…')
    if (!(await pause(1800))) return
    pods(3)
    cpu(76)
    caption(lab, '…so the HPA adds a replica. Still above 70%…')
    if (!(await pause(1600))) return
    pods(5)
    cpu(58)
    status(lab, 'on target', 'teal')
    caption(lab, '…and two more. The load is shared, and the average is back under the target.')
    if (!(await pause(2800))) return
    traffic('falling ↓')
    cpu(22)
    caption(lab, 'Traffic drops. The HPA waits 5 minutes, in case it comes back…')
    if (!(await pause(2400))) return
    pods(2)
    cpu(45)
    caption(lab, '…then scales back down to 2, its minimum.')
    await pause(3000)
  })
}

/* ---------- Vertical Pod Autoscaler ---------- */

export const vpa: Lesson = {
  id: 'vpa',
  title: 'Vertical Pod Autoscaler',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Autoscaling</span>
      <h1>Vertical Pod <span class="grad-text">Autoscaler</span></h1>
      <p class="lead">Picking the right <a href="#/resources">requests</a> is guesswork: too low and Pods get throttled
      or OOMKilled, too high and you waste nodes. The <strong>Vertical Pod Autoscaler</strong> (VPA) watches what Pods
      really use, and suggests, or sets, better requests. "Vertical" means bigger Pods, not more of them.</p>

      <h2 id="vpa-install"><span class="step">1</span>An add-on</h2>
      <p>Unlike the HPA, the VPA isn't built into Kubernetes. It comes from the Kubernetes autoscaler project, and some
      managed clusters offer it as an option, AKS among them. See the
      ${A('https://github.com/kubernetes/autoscaler/tree/master/vertical-pod-autoscaler', 'VPA project')}.</p>

      <h2 id="vpa-yaml"><span class="step">2</span>Start by just asking</h2>
      <p>With <code>updateMode: "Off"</code>, it only recommends. A safe way to find good numbers:</p>
      <pre>apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: web
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web
  updatePolicy:
    <span class="hl">updateMode: "Off"</span>          <span class="cm"># recommend only, change nothing</span></pre>
      <pre class="code">$ kubectl describe vpa web
<span class="cm">…</span>
  Recommendation:
    Container Recommendations:
      Container Name:  web
      Lower Bound:     cpu: 50m,  memory: 180Mi
      <span class="hl">Target:          cpu: 120m, memory: 260Mi</span>
      Upper Bound:     cpu: 400m, memory: 600Mi</pre>
      <p>Copy the <strong>Target</strong> into your Deployment's requests, and you're no longer guessing.</p>

      <h2 id="vpa-modes"><span class="step">3</span>Letting it act</h2>
      <table class="simple">
        <thead><tr><th>updateMode</th><th>What it does</th></tr></thead>
        <tbody>
          <tr><td>Off</td><td>Recommends only.</td></tr>
          <tr><td>Initial</td><td>Sets requests on new Pods as they're created; never touches running ones.</td></tr>
          <tr><td>Recreate</td><td>Also fixes running Pods, by evicting them so they come back with new requests.</td></tr>
          <tr><td>InPlaceOrRecreate</td><td>Resizes running Pods without restarting them when the cluster supports it,
          and falls back to evicting them.</td></tr>
        </tbody>
      </table>

      <div class="callout warn">
        <span class="callout-title">HPA and VPA on the same thing fight</span>
        If the HPA scales on CPU and the VPA also changes CPU requests, each undoes the other's work. Use the VPA for
        memory, or in "Off" mode for advice, alongside an HPA on CPU.
      </div>
      <p>Next: monitoring, seeing everything over time.</p>
    `
  },
}
