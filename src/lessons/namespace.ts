import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const namespace: Lesson = {
  id: 'namespace',
  title: 'Namespaces',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Core concepts</span>
      <h1>The <span class="grad-text">Namespace</span></h1>
      <p class="lead">A <strong>namespace</strong> splits one cluster into smaller, named spaces, a bit like
      <strong>virtual clusters</strong>. Each team, app or environment gets its own, without needing its own
      cluster.</p>

      <h2 id="ns-names"><span class="step">1</span>A naming boundary</h2>
      <p>Names only have to be unique <em>inside</em> a namespace. Two teams can both have a Deployment and a Service
      called <code>web</code>, as long as they live in different namespaces:</p>

      <section class="lab" id="lab-ns">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Two namespaces, one cluster</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 290" role="img" aria-label="Namespaces team-a and team-b each have a Service called web. A Pod in team-b calling http://web reaches its own namespace's web. Calling http://web.team-a reaches the other one. Below, the Pods of both namespaces run on the same shared nodes"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <p>Inside a namespace, a Service is just <code>web</code>. From another namespace, add the namespace:
      <code>web.team-a</code>. (The full name is <code>web.team-a.svc.cluster.local</code>.)</p>

      <h2 id="ns-create"><span class="step">2</span>Creating one</h2>
      <p>Imperatively:</p>
      <pre>$ kubectl create namespace team-a
namespace/team-a created</pre>
      <p>Or declaratively, with <code>kubectl apply -f</code>:</p>
      <pre>apiVersion: v1
kind: Namespace
metadata:
  name: team-a</pre>
      <p>Then put things in it with <code>metadata.namespace</code>, or with <code>-n</code> on the command line:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web
  <span class="hl">namespace: team-a</span>
spec:
  containers:
    - name: web
      image: nginx:1.27</pre>
      <pre>$ kubectl get pods -n team-a
NAME   READY   STATUS    RESTARTS   AGE
web    1/1     Running   0          10s</pre>
      <p>Without <code>-n</code>, kubectl uses the <code>default</code> namespace. Tired of typing it? Make another one
      your default: <code>kubectl config set-context --current --namespace=team-a</code>.</p>

      <h2 id="ns-builtin"><span class="step">3</span>The ones already there</h2>
      <pre>$ kubectl get namespaces
NAME              STATUS   AGE
default           Active   30d
kube-node-lease   Active   30d
kube-public       Active   30d
kube-system       Active   30d</pre>
      <p><code>default</code> is where things go when you don't say. <code>kube-system</code> holds the cluster's own
      components: leave it alone. The other two are internal plumbing.</p>

      <h2 id="ns-not"><span class="step">4</span>Not everything has a namespace</h2>
      <p>Namespaces divide the <em>logical</em> side of the cluster. The physical, cluster-wide things belong to no
      namespace: <strong>nodes</strong>, <strong>PersistentVolumes</strong> (the disks), StorageClasses, and namespaces
      themselves. You can list both kinds:</p>
      <pre>$ kubectl api-resources --namespaced=false</pre>

      <div class="callout warn">
        <span class="callout-title">A namespace is not a wall</span>
        By default, Pods in different namespaces can still talk to each other over the network. What namespaces do
        give you is a place to hang <strong>security</strong> (who can do what, in the Security section),
        <strong>quotas</strong>, and network rules.
      </div>
      <p>Next: giving your Pods their settings and passwords, with ConfigMaps and Secrets.</p>
    `
    return nsAnim($(root, '#lab-ns'))
  },
}

async function packet(svg: SVGSVGElement, path: Pt[], ms: number, cls = '') {
  const c = document.createElementNS(SVG_NS, 'circle')
  c.setAttribute('r', '6')
  c.setAttribute('class', `packet ${cls}`)
  svg.append(c)
  await c
    .animate(
      path.map((p) => ({ transform: `translate(${p.x}px, ${p.y}px)` })),
      { duration: ms, easing: 'ease-in-out', fill: 'forwards' },
    )
    .finished.catch(() => {})
  c.remove()
}

/** team-a and team-b both have "web"; DNS inside vs. across namespaces; both share the same nodes. */
function nsAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const NS = (i: number) => ({ x: 10 + i * 330, y: 10, w: 310, h: 170 })
  const svcBox = (i: number) => ({ x: NS(i).x + 20, y: NS(i).y + 50, w: 120, h: 50 })
  const svcC = (i: number): Pt => ({ x: svcBox(i).x + 60, y: svcBox(i).y + 25 })
  const CLIENT = { x: NS(1).x + 150, y: NS(1).y + 44, w: 150, h: 58 }
  const clientC: Pt = { x: CLIENT.x + 60, y: CLIENT.y + 25 }
  const NODE = (i: number) => ({ x: 10 + i * 220, y: 210, w: 200, h: 70 })

  svg.innerHTML = `
    ${[0, 1]
      .map(
        (i) => `<g class="box pod" data-ns="${i}"><rect x="${NS(i).x}" y="${NS(i).y}" width="${NS(i).w}" height="${NS(i).h}" rx="16" /></g>
        <text x="${NS(i).x + 18}" y="${NS(i).y + 28}" class="svg-sub">namespace: team-${'ab'[i]}</text>
        <g class="box svc on"><rect x="${svcBox(i).x}" y="${svcBox(i).y}" width="${svcBox(i).w}" height="${svcBox(i).h}" rx="10" /></g>
        <text x="${svcC(i).x}" y="${svcC(i).y + 5}" text-anchor="middle" class="label">Service: web</text>
        ${[0, 1].map((k) => `<g class="ctr${i ? ' v2' : ''}" style="transform:translate(${svcBox(i).x + 20 + k * 40}px,${svcBox(i).y + 72}px)"><rect width="26" height="26" rx="7" /></g>`).join('')}
        <text x="${svcBox(i).x + 100}" y="${svcBox(i).y + 90}" class="svg-tiny">web Pods</text>`,
      )
      .join('')}
    <g class="box you"><rect x="${CLIENT.x}" y="${CLIENT.y}" width="${CLIENT.w}" height="${CLIENT.h}" rx="10" /></g>
    <text x="${clientC.x}" y="${CLIENT.y + 22}" text-anchor="middle" class="svg-tiny">a Pod in team-b</text>
    <text x="${clientC.x}" y="${CLIENT.y + 42}" text-anchor="middle" class="svg-tiny tag-shared" data-k="url"></text>
    <text x="10" y="200" class="svg-tiny">the same nodes run both namespaces</text>
    ${[0, 1, 2]
      .map(
        (i) => `<g class="host"><rect x="${NODE(i).x}" y="${NODE(i).y}" width="${NODE(i).w}" height="${NODE(i).h}" rx="12" /></g>
        <text x="${NODE(i).x + 14}" y="${NODE(i).y + 24}" class="svg-tiny">worker-${i + 1}</text>
        <g class="ctr" style="transform:translate(${NODE(i).x + 100}px,${NODE(i).y + 30}px)"><rect width="22" height="22" rx="6" /></g>
        <g class="ctr v2" style="transform:translate(${NODE(i).x + 130}px,${NODE(i).y + 30}px)"><rect width="22" height="22" rx="6" /></g>`,
      )
      .join('')}`

  const url = svg.querySelector('[data-k=url]')!
  const ns = (i: number, on: boolean) => svg.querySelector(`[data-ns="${i}"]`)!.classList.toggle('match', on)

  return autoplay(lab, async (pause) => {
    url.textContent = ''
    ns(0, false)
    ns(1, false)
    caption(lab, 'Two namespaces, each with its own Service named web. No conflict.')
    if (!(await pause(2400))) return
    url.textContent = 'http://web'
    ns(1, true)
    caption(lab, 'A Pod in team-b calls http://web, and reaches its own namespace\'s web.')
    await packet(svg, [clientC, svcC(1)], 1000)
    if (!(await pause(1800))) return
    ns(1, false)
    url.textContent = 'http://web.team-a'
    ns(0, true)
    caption(lab, 'Add the namespace, http://web.team-a, and it reaches the other team\'s web.')
    await packet(svg, [clientC, { x: NS(1).x - 10, y: clientC.y }, svcC(0)], 1400, 'down-packet')
    if (!(await pause(1800))) return
    ns(0, false)
    caption(lab, 'Underneath, both namespaces share the same nodes. The split is logical, not physical.')
    await pause(3200)
  })
}
