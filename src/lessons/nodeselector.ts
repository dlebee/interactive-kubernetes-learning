import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { board } from '../ui/board.ts'

export const nodeSelector: Lesson = {
  id: 'nodeselector',
  title: 'Node selectors',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Where Pods run</span>
      <h1><span class="grad-text">Node</span> selectors</h1>
      <p class="lead">By default, the <strong>scheduler</strong> puts a Pod on any node with room. But nodes aren't
      always alike: some have a GPU, some have fast disks, some are in another zone. A <strong>nodeSelector</strong>
      says "only on nodes like this".</p>

      <h2 id="ns-label"><span class="step">1</span>Label the nodes</h2>
      <p>Nodes have labels, just like Pods. Say only <code>worker-1</code> has a GPU:</p>
      <pre>$ kubectl label nodes worker-1 gpu=true
node/worker-1 labeled

$ kubectl get nodes -L gpu
NAME       STATUS   ROLES    AGE   VERSION   GPU
worker-1   Ready    &lt;none&gt;   12d   v1.34.2   true
worker-2   Ready    &lt;none&gt;   12d   v1.34.2
worker-3   Ready    &lt;none&gt;   12d   v1.34.2</pre>
      <p>Nodes also come with labels already: their name (<code>kubernetes.io/hostname</code>), their zone
      (<code>topology.kubernetes.io/zone</code>), their machine type (<code>node.kubernetes.io/instance-type</code>).
      Cloud GPU node pools often add their own GPU labels too.</p>

      <h2 id="ns-pod"><span class="step">2</span>"My Pod needs a GPU"</h2>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: train
spec:
  <span class="hl">nodeSelector:
    gpu: "true"</span>              <span class="cm"># only nodes with this label</span>
  containers:
    - name: train
      image: ghcr.io/example/trainer:1.0</pre>

      <section class="lab" id="lab-ns">
        <div class="lab-head"><span class="badge">WATCH</span><strong>The scheduler follows the selector</strong></div>
        <div class="lab-body">
          <svg class="viz" role="img" aria-label="A regular Pod goes to any node. A training Pod with nodeSelector gpu true only goes to worker-1, the GPU node. A Pod asking for a label no node has stays Pending"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout tip">
        <span class="callout-title">Two things a selector doesn't do</span>
        <ul>
          <li>It pulls GPU Pods <em>onto</em> GPU nodes, but doesn't keep other Pods <em>off</em> them. That's done
          with <strong><a href="#/taints">taints</a></strong>.</li>
          <li>It doesn't reserve the GPU itself. Real GPU Pods also request it as a resource
          (<code>nvidia.com/gpu: 1</code>), which comes with resource requests and limits.</li>
        </ul>
      </div>
      <p>Next: node affinity, for rules a simple selector can't say.</p>
    `
    return nsAnim($(root, '#lab-ns'))
  },
}

function nsAnim(lab: HTMLElement): () => void {
  const b = board($<SVGSVGElement>(lab, 'svg'), [
    { name: 'worker-1', labels: ['gpu=true'] },
    { name: 'worker-2', labels: [] },
    { name: 'worker-3', labels: [] },
  ])
  return autoplay(lab, async (pause) => {
    b.reset()
    b.pod('web', 'no nodeSelector')
    b.allow([0, 1, 2])
    caption(lab, 'A regular Pod, with no nodeSelector: any node will do.')
    if (!(await pause(1400))) return
    await b.place(1)
    if (!(await pause(1400))) return
    b.pod('train', 'nodeSelector: gpu=true')
    b.allow([0])
    caption(lab, 'A training Pod with nodeSelector gpu: "true". Only worker-1 has that label…')
    if (!(await pause(1600))) return
    await b.place(0, 'v2')
    caption(lab, '…so that\'s where it goes. A second one would go there too.')
    if (!(await pause(1000))) return
    await b.place(0, 'v2')
    if (!(await pause(1400))) return
    b.pod('db', 'nodeSelector: disk=ssd')
    b.allow([])
    caption(lab, 'Ask for a label no node has, and the Pod waits, Pending, until a node with it joins.')
    if (!(await pause(1200))) return
    b.pending()
    await pause(3200)
  })
}
