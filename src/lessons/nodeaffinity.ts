import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'
import { board } from '../ui/board.ts'

export const nodeAffinity: Lesson = {
  id: 'nodeaffinity',
  title: 'Node affinity',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Where Pods run</span>
      <h1><span class="grad-text">Node</span> affinity</h1>
      <p class="lead">A nodeSelector can only say "this label must equal that". <strong>Node affinity</strong> can say
      more: "one of these zones", "anything but spot nodes", or "SSD if you can, but don't wait for it".</p>

      <h2 id="na-kinds"><span class="step">1</span>Required and preferred</h2>
      <div class="cards">
        <div class="card">
          <h4>required…</h4>
          <p>A hard rule, like a nodeSelector. No matching node, no scheduling: the Pod stays Pending.</p>
        </div>
        <div class="card">
          <h4>preferred…</h4>
          <p>A wish, with a <code>weight</code> from 1 to 100. The scheduler favors matching nodes, but uses
          another one rather than wait.</p>
        </div>
      </div>
      <p>The full names are a mouthful: <code>requiredDuringSchedulingIgnoredDuringExecution</code> and
      <code>preferredDuringSchedulingIgnoredDuringExecution</code>. The "ignored during execution" part means the rule
      is only checked when the Pod is placed: if a node's labels change later, running Pods stay put.</p>

      <h2 id="na-anti"><span class="step">2</span>"Anywhere but there"</h2>
      <p>There's no separate "node anti-affinity". You write it as node affinity with a negative operator:</p>
      <table class="simple">
        <thead><tr><th>Operator</th><th>Matches nodes where the label…</th></tr></thead>
        <tbody>
          <tr><td>In</td><td>has one of the listed values</td></tr>
          <tr><td>NotIn</td><td>has none of the listed values (or is missing)</td></tr>
          <tr><td>Exists</td><td>is set, to anything</td></tr>
          <tr><td>DoesNotExist</td><td>isn't set at all</td></tr>
          <tr><td>Gt, Lt</td><td>is a number greater or lower than the value</td></tr>
        </tbody>
      </table>

      <h2 id="na-yaml"><span class="step">3</span>All three in one Pod</h2>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  affinity:
    nodeAffinity:
      <span class="hl">requiredDuringSchedulingIgnoredDuringExecution:</span>
        nodeSelectorTerms:
          - matchExpressions:
              - key: topology.kubernetes.io/zone
                operator: In                <span class="cm"># zone a or zone b…</span>
                values: ["zone-a", "zone-b"]
              - key: lifecycle
                operator: NotIn             <span class="cm"># …and never a spot node</span>
                values: ["spot"]
      <span class="hl">preferredDuringSchedulingIgnoredDuringExecution:</span>
        - weight: 50
          preference:
            matchExpressions:
              - key: disktype
                operator: In                <span class="cm"># SSD if possible</span>
                values: ["ssd"]
  containers:
    - name: web
      image: nginx:1.27</pre>
      <p>Expressions in the same term must <strong>all</strong> match. If you list several terms under
      <code>nodeSelectorTerms</code>, matching <strong>any one</strong> of them is enough.</p>

      <section class="lab" id="lab-na">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Required, "not", and preferred</strong></div>
        <div class="lab-body">
          <svg class="viz" role="img" aria-label="A required zone rule allows workers 1 and 2. A NotIn spot rule excludes worker 1. A preferred SSD rule picks worker 3, and when worker 3 is full the Pod goes elsewhere instead of waiting"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>Next: rules about other <em>Pods</em> instead of nodes.</p>
    `
    return naAnim($(root, '#lab-na'))
  },
}

function naAnim(lab: HTMLElement): () => void {
  const b = board($<SVGSVGElement>(lab, 'svg'), [
    { name: 'worker-1', labels: ['zone=zone-a', 'lifecycle=spot'] },
    { name: 'worker-2', labels: ['zone=zone-b'] },
    { name: 'worker-3', labels: ['zone=zone-c', 'disktype=ssd'] },
  ])
  return autoplay(lab, async (pause) => {
    b.reset()
    b.pod('pod A', 'required: zone In a,b')
    b.allow([0, 1])
    caption(lab, 'Required: zone must be zone-a or zone-b. Worker 3 is out.')
    if (!(await pause(1600))) return
    await b.place(0)
    if (!(await pause(1400))) return
    b.pod('pod B', 'required: NotIn spot')
    b.allow([1, 2])
    caption(lab, '"Anything but spot nodes": NotIn rules worker 1 out. That\'s node anti-affinity.')
    if (!(await pause(1800))) return
    await b.place(1)
    if (!(await pause(1400))) return
    b.pod('pod C', 'preferred: ssd')
    b.allow([2])
    caption(lab, 'Preferred: SSD if possible. Worker 3 has room, so it goes there.')
    if (!(await pause(1600))) return
    await b.place(2)
    if (!(await pause(1200))) return
    b.fill(2, 4)
    b.full(2, true)
    b.pod('pod D', 'preferred: ssd')
    b.allow([2])
    caption(lab, 'Now worker 3 is full. The next Pod still prefers SSD…')
    if (!(await pause(1800))) return
    b.allow([0, 1])
    caption(lab, '…but a preference is only a wish: it goes to another node instead of waiting.')
    await b.place(1)
    await pause(3000)
  })
}
