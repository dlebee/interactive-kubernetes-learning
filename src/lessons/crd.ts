import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

export const crd: Lesson = {
  id: 'crd',
  title: 'Custom resources (CRDs)',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1>Custom <span class="grad-text">resources</span></h1>
      <p class="lead">Pods, Deployments and Services are built in. But you can teach Kubernetes brand-new kinds of
      objects. A <strong>CustomResourceDefinition</strong> (CRD) adds one, and from then on you use it like any
      other: write YAML, <code>kubectl apply</code> it, <code>kubectl get</code> it.</p>

      <h2 id="crd-api"><span class="step">1</span>Everything is an API resource</h2>
      <p>Every kind of object in Kubernetes, built-in or not, is an <strong>API resource</strong>: a name, inside an
      <strong>API group</strong>, at a <strong>version</strong>. That's what the <code>apiVersion</code> line at the top
      of every YAML file says:</p>
      <table class="simple">
        <thead><tr><th>Kind</th><th>apiVersion</th><th>Group</th></tr></thead>
        <tbody>
          <tr><td>Pod, Service</td><td><code>v1</code></td><td>the core group (no name)</td></tr>
          <tr><td>Deployment</td><td><code>apps/v1</code></td><td><code>apps</code></td></tr>
          <tr><td>Role</td><td><code>rbac.authorization.k8s.io/v1</code></td><td><code>rbac.authorization.k8s.io</code></td></tr>
          <tr><td>Backup (ours)</td><td><code>example.com/v1</code></td><td><code>example.com</code></td></tr>
        </tbody>
      </table>
      <p>Built-in kinds like Pods and Deployments aren't CRDs: they're compiled into the API server. But a CRD
      plugs into the <em>same</em> API, the same way, so once installed you can't tell the difference. kubectl lists
      them side by side:</p>
      <pre>$ kubectl api-resources
NAME          SHORTNAMES   APIVERSION                     NAMESPACED   KIND
pods          po           v1                             true         Pod
nodes         no           v1                             false        Node
deployments   deploy       apps/v1                        true         Deployment
roles                      rbac.authorization.k8s.io/v1   true         Role
backups                    example.com/v1                 true         Backup
<span class="cm">(trimmed: the real list is much longer)</span></pre>
      <p>Read more in the Kubernetes docs: <a href="https://kubernetes.io/docs/reference/using-api/api-concepts/" target="_blank" rel="noopener">API concepts</a> and
      <a href="https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/" target="_blank" rel="noopener">custom resources</a>.</p>

      <h2 id="crd-def"><span class="step">2</span>Defining a new kind</h2>
      <p>Say your team wants to describe database backups the Kubernetes way. This CRD adds a kind called
      <code>Backup</code>, with a schedule and the database to back up:</p>
      <pre>apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: backups.example.com            <span class="cm"># plural + group</span>
spec:
  <span class="hl">group: example.com
  names:
    kind: Backup
    plural: backups</span>
  scope: Namespaced
  versions:
    - name: v1
      served: true
      storage: true
      schema:
        openAPIV3Schema:               <span class="cm"># what a Backup may contain</span>
          type: object
          properties:
            spec:
              type: object
              properties:
                schedule:
                  type: string
                database:
                  type: string</pre>

      <h2 id="crd-use"><span class="step">3</span>Using it</h2>
      <pre>apiVersion: example.com/v1
<span class="hl">kind: Backup</span>
metadata:
  name: nightly
  namespace: team-a
spec:
  schedule: "0 2 * * *"                <span class="cm"># every night at 2:00</span>
  database: db</pre>
      <section class="lab" id="lab-crd">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Before and after the CRD</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term" data-k="term" style="min-height:17em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="crd-operator"><span class="step">4</span>A CRD alone does nothing</h2>
      <p>Just like an Ingress needs an Ingress controller, a Backup is only saved data until something acts on it.
      That something is a <strong>controller</strong>: a program, usually running in the cluster, that watches
      Backups and makes them real, for example by creating a job every night at 2:00. It's the same desired-state
      loop Kubernetes uses for Deployments, applied to your own kind.</p>
      <p>A CRD plus a controller that knows how to run some software well is called an <strong>operator</strong>.
      It's how much of the ecosystem plugs into Kubernetes:</p>
      <ul>
        <li><strong>Gateway API</strong> itself: <code>Gateway</code> and <code>HTTPRoute</code> are CRDs, which is why
        they're installed separately.</li>
        <li><strong>cert-manager</strong>: a <code>Certificate</code> kind that gets and renews TLS certificates.</li>
        <li><strong>Database operators</strong>, like CloudNativePG: one <code>Cluster</code> object, and the operator
        runs a replicated PostgreSQL behind it, the part a StatefulSet alone doesn't do.</li>
      </ul>

      <h2 id="crd-rbac"><span class="step">5</span>Same API, same RBAC</h2>
      <p>Because RBAC rules are written in terms of API groups and resources, they cover custom kinds exactly like
      built-in ones. The <code>apiGroups</code> and <code>resources</code> are the same names <code>kubectl
      api-resources</code> shows:</p>
      <pre>apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: backup-manager
  namespace: team-a
rules:
  - <span class="hl">apiGroups: ["example.com"]</span>        <span class="cm"># our CRD's group</span>
    <span class="hl">resources: ["backups"]</span>
    verbs: ["get", "list", "create", "delete"]
  - apiGroups: ["apps"]                <span class="cm"># a built-in group, written the same way</span>
    resources: ["deployments"]
    verbs: ["get", "list"]</pre>
      <p>Labels, namespaces and <code>kubectl explain backup</code> work too. To Kubernetes, custom kinds are
      first-class objects. See <a href="https://kubernetes.io/docs/reference/access-authn-authz/rbac/#referring-to-resources" target="_blank" rel="noopener">referring to resources</a>
      in the RBAC docs.</p>
      <p>Next: finalizers, a way to make deletion wait.</p>
    `
    return crdAnim($(root, '#lab-crd'))
  },
}

/** Applying a Backup fails, the CRD is installed, then it works. */
function crdAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }

  return autoplay(lab, async (pause) => {
    lines.length = 0
    show(
      '$ kubectl apply -f nightly-backup.yaml',
      'error: resource mapping not found for name: "nightly" namespace: "team-a"',
      'from "nightly-backup.yaml": no matches for kind "Backup" in version "example.com/v1"',
      'ensure CRDs are installed first',
    )
    status(lab, 'unknown kind', 'red')
    caption(lab, 'Without the CRD, Kubernetes has never heard of a Backup.')
    if (!(await pause(3200))) return
    show('', '$ kubectl apply -f backup-crd.yaml', 'customresourcedefinition.apiextensions.k8s.io/backups.example.com created')
    status(lab, 'CRD installed', 'amber')
    caption(lab, 'Install the CRD…')
    if (!(await pause(2000))) return
    show('', '$ kubectl apply -f nightly-backup.yaml', 'backup.example.com/nightly created')
    status(lab, 'Backup created', 'teal')
    caption(lab, '…and the same file now works.')
    if (!(await pause(2000))) return
    show('', '$ kubectl get backups -n team-a', 'NAME      AGE', 'nightly   5s')
    caption(lab, 'kubectl treats it like any built-in kind.')
    await pause(3600)
  })
}
