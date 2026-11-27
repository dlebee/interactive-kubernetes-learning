import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { board } from '../ui/board.ts'

export const taints: Lesson = {
  id: 'taints',
  title: 'Taints & tolerations',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1>Taints & <span class="grad-text">tolerations</span></h1>
      <p class="lead">A <a href="#/nodeselector">nodeSelector</a> pulls a Pod <em>towards</em> some nodes. A
      <strong>taint</strong> does the opposite: it pushes Pods <em>away</em> from a node, unless they carry a matching
      <strong>toleration</strong>. It's how you keep a GPU node for GPU work only.</p>

      <h2 id="tt-taint"><span class="step">1</span>Taint the node</h2>
      <pre>$ kubectl taint nodes gpu-1 gpu=true:NoSchedule
node/gpu-1 tainted</pre>
      <p>A taint is a key, a value, and an <strong>effect</strong>:</p>
      <table class="simple">
        <thead><tr><th>Effect</th><th>Pods without a matching toleration…</th></tr></thead>
        <tbody>
          <tr><td>NoSchedule</td><td>are never scheduled there. Pods already running stay.</td></tr>
          <tr><td>PreferNoSchedule</td><td>are kept away if possible, but not at all costs.</td></tr>
          <tr><td>NoExecute</td><td>are not scheduled there, <em>and</em> evicted if already running.</td></tr>
        </tbody>
      </table>

      <h2 id="tt-tolerate"><span class="step">2</span>Tolerate it, and choose it</h2>
      <p>A toleration only <em>allows</em> a Pod onto the tainted node; it doesn't send it there. To keep a node for GPU
      work, combine both: the taint keeps everyone else out, the nodeSelector brings GPU Pods in.</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: train
spec:
  <span class="hl">tolerations:</span>                   <span class="cm"># "I'm allowed on gpu nodes"…</span>
    - key: gpu
      operator: Equal
      value: "true"
      effect: NoSchedule
  <span class="hl">nodeSelector:</span>                  <span class="cm"># …"and that's where I want to be"</span>
    gpu: "true"
  containers:
    - name: train
      image: ghcr.io/example/trainer:1.0</pre>
      <section class="lab" id="lab-taint">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A node kept for GPU work</strong></div>
        <div class="lab-body">
          <svg class="viz" role="img" aria-label="worker-1 is tainted gpu=true:NoSchedule. A regular web Pod is kept off it and lands elsewhere. A training Pod with the toleration and a nodeSelector goes to worker-1."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="tt-builtin"><span class="step">3</span>Kubernetes taints nodes itself</h2>
      <ul>
        <li><strong>Control plane nodes</strong> carry <code>node-role.kubernetes.io/control-plane:NoSchedule</code>, so your
        apps never land there.</li>
        <li><strong>A node that stops answering</strong> gets <code>node.kubernetes.io/unreachable:NoExecute</code> (or
        <code>not-ready</code>). Pods tolerate it for 5 minutes by default, then they're evicted and recreated elsewhere.
        That's the delay in the <a href="#/resources#cas-how">cascade</a> story.</li>
        <li><strong>On AKS</strong>, you can taint the system node pool with <code>CriticalAddonsOnly=true:NoSchedule</code>
        so only the cluster's own components run there, and your apps stay on user pools.</li>
        <li><strong>DaemonSets</strong> tolerate most of these on purpose: a log collector should run on every node.</li>
      </ul>
      <p>Remove a taint with the same command and a <code>-</code> at the end:
      <code>kubectl taint nodes gpu-1 gpu=true:NoSchedule-</code>.</p>
      <p>Next: custom resources, teaching Kubernetes new kinds of objects.</p>
    `
    return taintAnim($(root, '#lab-taint'))
  },
}

function taintAnim(lab: HTMLElement): () => void {
  const b = board($<SVGSVGElement>(lab, 'svg'), [
    { name: 'worker-1', labels: ['taint gpu=true:NoSchedule', 'label gpu=true'] },
    { name: 'worker-2', labels: [] },
    { name: 'worker-3', labels: [] },
  ])
  return autoplay(lab, async (pause) => {
    b.reset()
    b.pod('web', 'no toleration')
    b.allow([1, 2])
    caption(lab, 'A regular Pod has no toleration, so worker-1\'s taint keeps it out…')
    if (!(await pause(1800))) return
    await b.place(1)
    caption(lab, '…and it lands on another node.')
    if (!(await pause(1600))) return
    b.pod('train', 'toleration + selector')
    b.allow([0])
    caption(lab, 'A training Pod tolerates the taint, and its nodeSelector asks for gpu=true…')
    if (!(await pause(1800))) return
    await b.place(0, 'v2')
    caption(lab, '…so it goes to worker-1. The GPU node only ever runs GPU work.')
    await pause(3200)
  })
}
