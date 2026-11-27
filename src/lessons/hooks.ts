import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'
import { packet } from './gitops.ts'

type Pt = { x: number; y: number }
type B = { x: number; y: number; w: number; h: number }
const mid = (b: B): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })
const K8S = (path: string, text: string) =>
  `<a href="https://kubernetes.io/docs/${path}" target="_blank" rel="noopener">${text}</a>`

/* ---------- Finalizers ---------- */

export const finalizers: Lesson = {
  id: 'finalizers',
  title: 'Finalizers',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1><span class="grad-text">Finalizers</span></h1>
      <p class="lead">Normally, deleting an object removes it right away. A <strong>finalizer</strong> is a note on the
      object that says "not yet": Kubernetes keeps it around until every finalizer is removed.</p>

      <h2 id="fin-what"><span class="step">1</span>How deletion works with finalizers</h2>
      <p>A finalizer is just a name in the object's <code>metadata.finalizers</code> list. Any object can have one. When
      you delete an object that has finalizers, Kubernetes:</p>
      <ol>
        <li>sets <code>metadata.deletionTimestamp</code>: the object is now <strong>Terminating</strong>;</li>
        <li>keeps it, readable but on its way out, while the list isn't empty;</li>
        <li>deletes it for real the moment the list is <strong>empty</strong>.</li>
      </ol>
      <pre>apiVersion: v1
kind: ConfigMap
metadata:
  name: demo
  <span class="hl">finalizers:
    - example.com/hold</span>          <span class="cm"># any name; use your domain</span>
data:
  greeting: hello</pre>

      <h2 id="fin-try"><span class="step">2</span>Try it by hand</h2>
      <p>No controller needed: add a finalizer yourself, delete the object, and see it wait. Removing the finalizer
      is what lets it go.</p>
      <section class="lab" id="lab-fin-cli">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A ConfigMap that won't go away</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term code" data-k="term" style="min-height:24em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="fin-builtin"><span class="step">3</span>Kubernetes uses them too</h2>
      <table class="simple">
        <thead><tr><th>Finalizer</th><th>Keeps…</th></tr></thead>
        <tbody>
          <tr><td><code>kubernetes.io/pvc-protection</code></td><td>a PVC from disappearing while a Pod still uses it.</td></tr>
          <tr><td><code>kubernetes.io/pv-protection</code></td><td>a PersistentVolume while a claim is still bound to it.</td></tr>
          <tr><td><code>kubernetes</code> (on namespaces)</td><td>a namespace Terminating until everything inside is deleted.</td></tr>
          <tr><td><code>foregroundDeletion</code></td><td>an owner until its dependents are gone, with
          <code>kubectl delete --cascade=foreground</code>.</td></tr>
          <tr><td><code>service.kubernetes.io/load-balancer-cleanup</code></td><td>a
          <a href="#/loadbalancer">LoadBalancer Service</a> until the cloud has deleted its load balancer or public IP.
          If the IP can't be freed, the Service stays Terminating, instead of leaving an orphaned IP behind in your
          cloud account.</td></tr>
        </tbody>
      </table>
      <pre class="code">$ kubectl delete pvc data --wait=false
persistentvolumeclaim "data" deleted
$ kubectl get pvc data
NAME   STATUS        VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   AGE
data   Terminating   pvc-3f1c2a9e-7b4d-4e8a-9c61-2d5b8f0a7e14   1Gi        RWO            standard       3d</pre>

      <h2 id="fin-who"><span class="step">4</span>Whoever adds it, removes it</h2>
      <p>A finalizer is a promise: "I'll clean up, then remove my name". Usually the one making that promise is a
      controller, cleaning up something outside the cluster. That's covered in
      <a href="#/controller-finalizers">Finalizers in a controller</a>.</p>

      <div class="callout warn">
        <span class="callout-title">Stuck in Terminating?</span>
        Usually whatever owns the finalizer is gone or failing, so nobody removes it. You'll find tips online to strip
        it with <code>kubectl patch</code>, as in the demo above. That works, but it <strong>skips the cleanup</strong>
        it was waiting for. Fix whatever owns it first; remove it by hand only when you've done the cleanup yourself.
      </div>
      <p>See ${K8S('concepts/overview/working-with-objects/finalizers/', 'finalizers')} in the Kubernetes docs.</p>
      <p>Next: writing a controller, the thing that usually adds and removes finalizers.</p>
    `
    return finCliAnim($(root, '#lab-fin-cli'))
  },
}

/** Add a finalizer by hand, delete, see it wait, remove the finalizer, gone. */
function finCliAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }
  return autoplay(lab, async (pause) => {
    lines.length = 0
    show('$ kubectl create configmap demo --from-literal=greeting=hello', 'configmap/demo created')
    show('', `$ kubectl patch configmap demo --type=merge -p '{"metadata":{"finalizers":["example.com/hold"]}}'`, 'configmap/demo patched')
    status(lab, 'finalizer added', 'teal')
    caption(lab, 'Create a ConfigMap, and put a finalizer on it by hand.')
    if (!(await pause(2600))) return
    show('', '$ kubectl delete configmap demo --wait=false', 'configmap "demo" deleted')
    caption(lab, 'Delete it. kubectl says "deleted"…')
    if (!(await pause(1800))) return
    show('', "$ kubectl get configmap demo -o jsonpath='{.metadata.deletionTimestamp}'", '2026-11-27T10:00:00Z')
    status(lab, 'Terminating', 'amber')
    caption(lab, '…but it\'s still there, marked for deletion and waiting on the finalizer.')
    if (!(await pause(2800))) return
    show('', `$ kubectl patch configmap demo --type=merge -p '{"metadata":{"finalizers":null}}'`, 'configmap/demo patched')
    caption(lab, 'Remove the finalizer…')
    if (!(await pause(1600))) return
    show('', '$ kubectl get configmap demo', 'Error from server (NotFound): configmaps "demo" not found')
    status(lab, 'deleted', 'teal')
    caption(lab, '…and Kubernetes finishes the deletion right away.')
    await pause(3400)
  })
}

/* ---------- Finalizers in a controller ---------- */

export const controllerFinalizers: Lesson = {
  id: 'controller-finalizers',
  title: 'Finalizers in a controller',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Writing a controller</span>
      <h1>Finalizers in a <span class="grad-text">controller</span></h1>
      <p class="lead">Owner references clean up objects <em>inside</em> the cluster. But our Backup controller also
      stores backup files in cloud storage, <em>outside</em> it. A <a href="#/finalizers">finalizer</a> lets the
      controller clean those up before the Backup is allowed to disappear.</p>

      <h2 id="cfin-flow"><span class="step">1</span>The flow</h2>
      <ol>
        <li>While a Backup is alive, the controller makes sure it carries its finalizer.</li>
        <li>When someone deletes it, it turns Terminating, and the controller gets told, like any other change.</li>
        <li>The controller deletes the stored files, then removes its finalizer, and the Backup is gone.</li>
      </ol>
      <section class="lab" id="lab-fin">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Cleaning up outside the cluster</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 220" role="img" aria-label="You delete a Backup. It turns Terminating instead of disappearing. The controller deletes the stored backup files in cloud storage, removes its finalizer, and only then is the Backup gone."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="cfin-go"><span class="step">2</span>In Go</h2>
      <p>Added at the top of the <a href="#/controller-go">Go controller</a>'s reconcile function:</p>
      <pre class="code">const cleanup = "example.com/delete-stored-backups"

if backup.DeletionTimestamp.IsZero() {
	<span class="cm">// Alive: make sure our finalizer is on it.</span>
	if controllerutil.AddFinalizer(&backup, cleanup) {
		return ctrl.Result{}, r.Update(ctx, &backup)
	}
} else {
	<span class="cm">// Being deleted: clean up outside the cluster, then let go.</span>
	if err := r.Storage.DeleteBackups(ctx, backup.Name); err != nil {
		return ctrl.Result{}, err <span class="cm">// try again later</span>
	}
	controllerutil.RemoveFinalizer(&backup, cleanup)
	return ctrl.Result{}, r.Update(ctx, &backup)
}</pre>
      <p>The cleanup must be safe to retry: if it fails, the error makes the controller try again later, and the Backup
      simply stays Terminating until it succeeds.</p>

      <h2 id="cfin-mc"><span class="step">3</span>With Metacontroller</h2>
      <p><a href="#/metacontroller">Metacontroller</a> handles the finalizer for you: add a <code>finalize</code> hook
      next to <code>sync</code> in the CompositeController, and it calls your service when a Backup is being deleted,
      until you answer that you're done.</p>
      <p>Next: admission webhooks, which act <em>before</em> an object is saved.</p>
    `
    return finAnim($(root, '#lab-fin'))
  },
}

function finAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const YOU: B = { x: 10, y: 20, w: 130, h: 56 }
  const OBJ: B = { x: 200, y: 70, w: 200, h: 90 }
  const CTL: B = { x: 200, y: 175, w: 200, h: 40 }
  const ST: B = { x: 470, y: 70, w: 180, h: 90 }
  svg.innerHTML = `
    <path class="wire" d="M${YOU.x + YOU.w} ${mid(YOU).y} L${OBJ.x} ${OBJ.y + 20}" />
    <path class="wire" d="M${OBJ.x + OBJ.w} ${mid(OBJ).y} L${ST.x} ${mid(ST).y}" />
    <g class="box you"><rect x="${YOU.x}" y="${YOU.y}" width="${YOU.w}" height="${YOU.h}" rx="12" /></g>
    <text x="${mid(YOU).x}" y="${YOU.y + 24}" text-anchor="middle" class="svg-sub">you</text>
    <text x="${mid(YOU).x}" y="${YOU.y + 42}" text-anchor="middle" class="svg-tiny">kubectl delete backup</text>
    <g class="entry show" data-k="obj">
      <g class="box svc" data-k="objbox"><rect x="${OBJ.x}" y="${OBJ.y}" width="${OBJ.w}" height="${OBJ.h}" rx="12" /></g>
      <text x="${OBJ.x + 14}" y="${OBJ.y + 24}" class="svg-sub">Backup: nightly</text>
      <text x="${OBJ.x + 14}" y="${OBJ.y + 46}" class="svg-tiny" data-k="phase"></text>
      <text x="${OBJ.x + 14}" y="${OBJ.y + 68}" class="svg-tiny" data-k="fin"></text>
    </g>
    <g class="box cp"><rect x="${CTL.x}" y="${CTL.y}" width="${CTL.w}" height="${CTL.h}" rx="10" /></g>
    <text x="${mid(CTL).x}" y="${CTL.y + 25}" text-anchor="middle" class="label">Backup controller</text>
    <g class="host cluster-edge"><rect x="${ST.x}" y="${ST.y}" width="${ST.w}" height="${ST.h}" rx="12" /></g>
    <text x="${ST.x + 14}" y="${ST.y + 24}" class="svg-sub">cloud storage</text>
    <text x="${ST.x + 14}" y="${ST.y + 46}" class="svg-tiny">outside the cluster</text>
    <text x="${ST.x + 14}" y="${ST.y + 70}" class="label" data-k="files"></text>`
  const q = (s: string) => svg.querySelector(s)!
  const t = (k: string, v: string) => (q(`[data-k=${k}]`).textContent = v)

  return autoplay(lab, async (pause) => {
    t('phase', 'Active')
    t('fin', 'finalizers: [delete-stored-backups]')
    t('files', 'nightly/ · 30 backups')
    q('[data-k=obj]').classList.add('show')
    q('[data-k=objbox]').classList.remove('dim')
    status(lab, 'Active', 'teal')
    caption(lab, 'A Backup, with our finalizer, and 30 stored backups in cloud storage.')
    if (!(await pause(2400))) return
    caption(lab, 'You delete it…')
    await packet(svg, [{ x: YOU.x + YOU.w, y: mid(YOU).y }, { x: OBJ.x, y: OBJ.y + 20 }], 900)
    t('phase', 'Terminating (deletionTimestamp set)')
    status(lab, 'Terminating', 'amber')
    caption(lab, '…but it doesn\'t vanish. The finalizer holds it in Terminating.')
    if (!(await pause(2400))) return
    caption(lab, 'The controller sees that, and deletes the stored backups outside the cluster…')
    await packet(svg, [mid(CTL), { x: OBJ.x + OBJ.w, y: mid(OBJ).y }, { x: ST.x, y: mid(ST).y }], 1300)
    t('files', 'nightly/ · empty')
    if (!(await pause(1400))) return
    t('fin', 'finalizers: []')
    caption(lab, '…then removes its finalizer. The list is empty…')
    if (!(await pause(1600))) return
    q('[data-k=obj]').classList.remove('show')
    status(lab, 'deleted', 'teal')
    caption(lab, '…so Kubernetes deletes the Backup for real. Nothing left behind, inside or out.')
    await pause(3000)
  })
}

/* ---------- Admission webhooks ---------- */

export const webhooks: Lesson = {
  id: 'webhooks',
  title: 'Admission webhooks',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1>Admission <span class="grad-text">webhooks</span></h1>
      <p class="lead">Every create or update goes through a few checkpoints inside the API server before it's saved.
      <strong>Admission webhooks</strong> let you add your own: change the object on its way in, or refuse it.</p>

      <h2 id="wh-path"><span class="step">1</span>The path of a request</h2>
      <ol>
        <li><strong>Who are you?</strong> Authentication.</li>
        <li><strong>Are you allowed?</strong> Authorization, with <a href="#/rbac">RBAC</a>.</li>
        <li><strong>Mutating admission</strong>: webhooks may <em>change</em> the object.</li>
        <li><strong>Schema check</strong>: is it a valid object of its kind?</li>
        <li><strong>Validating admission</strong>: webhooks may <em>refuse</em> it, but not change it.</li>
        <li>Saved to the cluster's database. Controllers take it from there.</li>
      </ol>
      <section class="lab" id="lab-wh">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A Pod through admission</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 240" role="img" aria-label="A Pod request passes authentication and RBAC. A mutating webhook adds a sidecar container. A validating webhook checks the image tags: a Pod using the latest tag is refused, a Pod using a fixed tag is stored."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="wh-kinds"><span class="step">2</span>Mutating vs. validating</h2>
      <div class="cards">
        <div class="card">
          <h4>Mutating</h4>
          <p>Changes objects on the way in: injects a sidecar container (how service meshes like Istio add their proxy),
          adds default labels or resource limits.</p>
        </div>
        <div class="card">
          <h4>Validating</h4>
          <p>Says yes or no: "every image needs a fixed tag", "every Pod needs limits", "no privileged containers".
          Policy tools like Kyverno and OPA Gatekeeper are built on this.</p>
        </div>
      </div>

      <h2 id="wh-config"><span class="step">3</span>Registering a webhook</h2>
      <p>A webhook is an HTTPS service you run, usually in the cluster. This tells the API server to call it for every
      Pod created or updated:</p>
      <pre>apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingWebhookConfiguration
metadata:
  name: no-latest-tag
webhooks:
  - name: no-latest-tag.example.com
    <span class="hl">rules:</span>
      - apiGroups: [""]
        apiVersions: ["v1"]
        operations: ["CREATE", "UPDATE"]
        resources: ["pods"]
    <span class="hl">clientConfig:</span>
      service:
        namespace: policy
        name: image-policy
        path: /validate
      caBundle: &lt;base64 CA certificate&gt;   <span class="cm"># webhooks must use HTTPS</span>
    admissionReviewVersions: ["v1"]
    sideEffects: None
    <span class="hl">failurePolicy: Fail</span>                     <span class="cm"># if it's down, refuse</span></pre>
      <p>The API server POSTs an <code>AdmissionReview</code> describing the request, and your service answers with
      its verdict:</p>
      <pre>{
  "apiVersion": "admission.k8s.io/v1",
  "kind": "AdmissionReview",
  "response": {
    "uid": "&lt;the request's uid&gt;",
    <span class="hl">"allowed": false,</span>
    "status": { "message": "image nginx:latest: use a fixed tag" }
  }
}</pre>
      <p>Webhooks need a TLS certificate the API server trusts. <a href="#/cert-manager">cert-manager</a> can issue it,
      and fill in <code>caBundle</code> for you.</p>

      <h2 id="wh-cel"><span class="step">4</span>No webhook needed: ValidatingAdmissionPolicy</h2>
      <p>For simple rules, you don't have to run a service at all. A <strong>ValidatingAdmissionPolicy</strong> is checked
      inside the API server, written as a short expression in <strong>CEL</strong>, a small expression language. The
      same rule:</p>
      <pre>apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: no-latest-tag
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
      - apiGroups: [""]
        apiVersions: ["v1"]
        operations: ["CREATE", "UPDATE"]
        resources: ["pods"]
  validations:
    - <span class="hl">expression: >-
        object.spec.containers.all(c,
          !c.image.endsWith(':latest'))</span>
      message: "Use a fixed image tag, not :latest."</pre>
      <p>A policy does nothing until it's bound:</p>
      <pre>apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: no-latest-tag
spec:
  policyName: no-latest-tag
  validationActions: ["Deny"]</pre>

      <div class="callout warn">
        <span class="callout-title">A broken webhook can stop the cluster</span>
        With <code>failurePolicy: Fail</code>, if the webhook is down, every request it covers is refused, including the
        Pods that would bring it back. Run it with several replicas, keep it out of <code>kube-system</code> with a
        <code>namespaceSelector</code>, and keep its rules as narrow as possible.
      </div>
      <p>See ${K8S('reference/access-authn-authz/extensible-admission-controllers/', 'dynamic admission control')} and
      ${K8S('reference/access-authn-authz/validating-admission-policy/', 'validating admission policy')}.</p>
      <p>Next: letting Pods sign in to your cloud with no stored secret. A webhook plays a part there too.</p>
    `
    return whAnim($(root, '#lab-wh'))
  },
}

function whAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const YOU: B = { x: 10, y: 92, w: 110, h: 56 }
  const API: B = { x: 140, y: 10, w: 510, h: 220 }
  const STEP = (i: number): B => ({ x: 156 + i * 120, y: 70, w: 108, h: 70 })
  const DB: B = { x: 516, y: 160, w: 120, h: 56 }
  const steps = [
    ['who?', 'authentication'],
    ['allowed?', 'RBAC'],
    ['mutating', 'webhook'],
    ['validating', 'webhook'],
  ]
  svg.innerHTML = `
    <path class="wire" d="M${YOU.x + YOU.w} ${mid(YOU).y} L${STEP(0).x} ${mid(STEP(0)).y}" />
    ${[0, 1, 2].map((i) => `<path class="wire" d="M${STEP(i).x + STEP(i).w} ${mid(STEP(i)).y} L${STEP(i + 1).x} ${mid(STEP(i + 1)).y}" />`).join('')}
    <path class="wire" d="M${mid(STEP(3)).x} ${STEP(3).y + STEP(3).h} L${mid(STEP(3)).x} ${mid(DB).y} L${DB.x} ${mid(DB).y}" />
    <g class="box you"><rect x="${YOU.x}" y="${YOU.y}" width="${YOU.w}" height="${YOU.h}" rx="12" /></g>
    <text x="${mid(YOU).x}" y="${YOU.y + 24}" text-anchor="middle" class="svg-sub">kubectl</text>
    <text x="${mid(YOU).x}" y="${YOU.y + 42}" text-anchor="middle" class="svg-tiny">apply a Pod</text>
    <g class="box cp"><rect x="${API.x}" y="${API.y}" width="${API.w}" height="${API.h}" rx="16" /></g>
    <text x="${API.x + 16}" y="${API.y + 24}" class="svg-sub">API server</text>
    <text x="${API.x + 16}" y="${API.y + 44}" class="label" data-k="pod"></text>
    ${steps
      .map(
        ([a, b], i) => `<g class="box sel" data-s="${i}"><rect x="${STEP(i).x}" y="${STEP(i).y}" width="${STEP(i).w}" height="${STEP(i).h}" rx="10" /></g>
        <text x="${mid(STEP(i)).x}" y="${STEP(i).y + 28}" text-anchor="middle" class="svg-sub">${a}</text>
        <text x="${mid(STEP(i)).x}" y="${STEP(i).y + 48}" text-anchor="middle" class="svg-tiny">${b}</text>`,
      )
      .join('')}
    <text x="${mid(STEP(3)).x}" y="${STEP(3).y - 10}" text-anchor="middle" class="svg-big blocked" data-k="x">✕</text>
    <g class="box svc" data-k="db"><rect x="${DB.x}" y="${DB.y}" width="${DB.w}" height="${DB.h}" rx="12" /></g>
    <text x="${mid(DB).x}" y="${DB.y + 24}" text-anchor="middle" class="svg-sub">saved</text>
    <text x="${mid(DB).x}" y="${DB.y + 42}" text-anchor="middle" class="svg-tiny">database</text>`
  const q = (s: string) => svg.querySelector(s)!
  const pass = (i: number, on: boolean) => q(`[data-s="${i}"]`).classList.toggle('match', on)
  const reset = () => {
    ;[0, 1, 2, 3].forEach((i) => pass(i, false))
    q('[data-k=x]').classList.remove('show')
    q('[data-k=db]').classList.remove('on')
  }
  const through = async (from: number, to: number) => {
    for (let i = from; i <= to; i++) {
      const a = i === 0 ? { x: YOU.x + YOU.w, y: mid(YOU).y } : mid(STEP(i - 1))
      await packet(svg, [a, mid(STEP(i))], 600)
      pass(i, true)
    }
  }

  return autoplay(lab, async (pause) => {
    for (const tag of ['latest', '1.28']) {
      reset()
      q('[data-k=pod]').textContent = `Pod: web, image nginx:${tag}`
      status(lab, `nginx:${tag}`, 'amber')
      caption(lab, `A Pod using nginx:${tag}. First: who's asking, and are they allowed?`)
      await through(0, 1)
      if (!(await pause(600))) return
      caption(lab, 'The mutating webhook adds a log sidecar container to the Pod…')
      await through(2, 2)
      q('[data-k=pod]').textContent = `Pod: web, image nginx:${tag} + log sidecar`
      if (!(await pause(1400))) return
      caption(lab, '…then the validating webhook checks every image tag.')
      await through(3, 3)
      if (tag === 'latest') {
        pass(3, false)
        q('[data-k=x]').classList.add('show')
        status(lab, 'refused', 'red')
        caption(lab, 'nginx:latest: refused. "Use a fixed tag." Nothing is saved.')
      } else {
        await packet(svg, [mid(STEP(3)), { x: mid(STEP(3)).x, y: mid(DB).y }, mid(DB)], 800)
        q('[data-k=db]').classList.add('on')
        status(lab, 'saved', 'teal')
        caption(lab, 'nginx:1.28 passes. The Pod, sidecar included, is saved, and gets scheduled.')
      }
      if (!(await pause(3200))) return
    }
  })
}
