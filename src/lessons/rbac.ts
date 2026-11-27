import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

export const rbac: Lesson = {
  id: 'rbac',
  title: 'RBAC',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Security</span>
      <h1><span class="grad-text">RBAC</span></h1>
      <p class="lead"><strong>Role-Based Access Control</strong> decides what each identity (a person, a group, or a
      ServiceAccount) may do. Kubernetes starts from "nothing is allowed", and you add permissions one rule at a
      time.</p>

      <h2 id="rbac-four"><span class="step">1</span>Four objects, two questions</h2>
      <p>One object says <strong>what</strong> is allowed. Another says <strong>who</strong> gets it. Each comes in a
      namespace version and a cluster-wide version:</p>
      <table class="simple">
        <thead><tr><th></th><th>In one namespace</th><th>Across the cluster</th></tr></thead>
        <tbody>
          <tr><td>What is allowed</td><td><strong>Role</strong></td><td><strong>ClusterRole</strong></td></tr>
          <tr><td>Who gets it</td><td><strong>RoleBinding</strong></td><td><strong>ClusterRoleBinding</strong></td></tr>
        </tbody>
      </table>

      <h2 id="rbac-role"><span class="step">2</span>A Role: what is allowed</h2>
      <p>A Role is a list of rules: which <strong>resources</strong>, and which <strong>verbs</strong> (actions) on
      them. This one may read Pods in <code>team-a</code>:</p>
      <pre>apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
  namespace: team-a
rules:
  - apiGroups: [""]                    <span class="cm"># "" is the core group: Pods, Services…</span>
    <span class="hl">resources: ["pods"]
    verbs: ["get", "list", "watch"]</span>    <span class="cm"># read only</span></pre>
      <p>The verbs match what you'd do with kubectl: <code>get</code>, <code>list</code>, <code>watch</code>,
      <code>create</code>, <code>update</code>, <code>patch</code>, <code>delete</code>.</p>
      <p>Not sure of a resource's group or name? <code>kubectl api-resources</code> lists them all, built-in and custom
      (see <a href="#/crd#crd-api">Everything is an API resource</a>).</p>

      <h2 id="rbac-binding"><span class="step">3</span>A RoleBinding: who gets it</h2>
      <p>On its own, a Role does nothing. A RoleBinding hands it to someone, here the ServiceAccount from the last
      lesson:</p>
      <pre>apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: pod-watcher-reads-pods
  namespace: team-a
<span class="hl">subjects:</span>                            <span class="cm"># who</span>
  - kind: ServiceAccount
    name: pod-watcher
    namespace: team-a
<span class="hl">roleRef:</span>                             <span class="cm"># gets what</span>
  kind: Role
  name: pod-reader
  apiGroup: rbac.authorization.k8s.io</pre>

      <h2 id="rbac-cluster"><span class="step">4</span>Cluster-wide: ClusterRole and ClusterRoleBinding</h2>
      <p>Some things don't live in a namespace, like nodes. Permissions on them need a ClusterRole, granted with a
      ClusterRoleBinding:</p>
      <pre>apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: node-reader                    <span class="cm"># no namespace: cluster-wide</span>
rules:
  - apiGroups: [""]
    resources: ["nodes"]
    verbs: ["get", "list", "watch"]</pre>
      <pre>apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: pod-watcher-reads-nodes
subjects:
  - kind: ServiceAccount
    name: pod-watcher
    namespace: team-a
roleRef:
  kind: ClusterRole
  name: node-reader
  apiGroup: rbac.authorization.k8s.io</pre>

      <div class="callout tip">
        <span class="callout-title">The handy mix: a RoleBinding to a ClusterRole</span>
        A RoleBinding can point at a ClusterRole too. The permissions then only apply <strong>in that
        binding's namespace</strong>. That's how you reuse one definition everywhere, like Kubernetes' built-in
        ClusterRoles: <code>view</code>, <code>edit</code>, <code>admin</code> and <code>cluster-admin</code>.
      </div>

      <h2 id="rbac-admins"><span class="step">5</span>Cluster admin vs. namespace admin</h2>
      <p>When several teams share a cluster, there are usually two levels of admin, both built from Kubernetes'
      built-in ClusterRoles:</p>
      <table class="simple">
        <thead><tr><th></th><th>Cluster admin</th><th>Namespace admin</th></tr></thead>
        <tbody>
          <tr><td>ClusterRole</td><td><code>cluster-admin</code></td><td><code>admin</code></td></tr>
          <tr><td>Granted with</td><td>a ClusterRoleBinding</td><td>a RoleBinding, in one namespace</td></tr>
          <tr><td>Can</td><td>Everything, everywhere: nodes, namespaces, CRDs, all of RBAC.</td><td>Almost everything
          inside their namespace, including giving teammates access to it.</td></tr>
          <tr><td>Can't</td><td>Nothing is off limits.</td><td>Touch other namespaces or nodes, change their own namespace,
          or raise its quota.</td></tr>
        </tbody>
      </table>
      <p>The platform team runs the cluster:</p>
      <pre>apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: platform-team-cluster-admin
subjects:
  - kind: Group
    name: platform-team
    apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: ClusterRole
  <span class="hl">name: cluster-admin</span>                 <span class="cm"># everything, everywhere</span>
  apiGroup: rbac.authorization.k8s.io</pre>
      <p>Each team runs its own namespace:</p>
      <pre>apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: team-a-devs-admin
  <span class="hl">namespace: team-a</span>                  <span class="cm"># only here</span>
subjects:
  - kind: Group
    name: team-a-devs
    apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: ClusterRole
  <span class="hl">name: admin</span>
  apiGroup: rbac.authorization.k8s.io</pre>
      <p>Groups come from wherever your users sign in. On AKS, for example, these can be Microsoft Entra ID
      groups. See the <a href="https://kubernetes.io/docs/reference/access-authn-authz/rbac/#user-facing-roles" target="_blank" rel="noopener">built-in roles</a>
      in the RBAC docs.</p>

      <h2 id="rbac-check"><span class="step">6</span>Checking it</h2>
      <p><code>kubectl auth can-i</code> asks the API server "would this be allowed?", and <code>--as</code> asks it on
      someone else's behalf:</p>
      <section class="lab" id="lab-rbac">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Adding permissions, one binding at a time</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term" data-k="term" style="min-height:21em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout warn">
        <span class="callout-title">Grant as little as possible</span>
        RBAC only adds permissions: there are no "deny" rules, so every grant counts. Prefer Roles over ClusterRoles,
        list the exact verbs, avoid <code>"*"</code>, and keep <code>cluster-admin</code> for the very few who
        truly need everything.
      </div>
      <p>Next: network policies, controlling who can talk to whom.</p>
    `
    return rbacAnim($(root, '#lab-rbac'))
  },
}

/** kubectl auth can-i before and after each binding. */
function rbacAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }
  const AS = '--as=system:serviceaccount:team-a:pod-watcher'
  const can = (what: string, ns: string, answer: string) =>
    show(`$ kubectl auth can-i ${what}${ns ? ` -n ${ns}` : ''} \\`, `    ${AS}`, answer)

  return autoplay(lab, async (pause) => {
    lines.length = 0
    can('list pods', 'team-a', 'no')
    status(lab, 'no permissions', 'red')
    caption(lab, 'A fresh ServiceAccount can\'t do anything.')
    if (!(await pause(2400))) return
    show('', '$ kubectl apply -f pod-reader.yaml -f pod-watcher-reads-pods.yaml', 'role.rbac.authorization.k8s.io/pod-reader created', 'rolebinding.rbac.authorization.k8s.io/pod-watcher-reads-pods created')
    caption(lab, 'Apply the Role and the RoleBinding…')
    if (!(await pause(2000))) return
    show('')
    can('list pods', 'team-a', 'yes')
    status(lab, 'pods in team-a', 'teal')
    caption(lab, '…and it can list Pods in team-a.')
    if (!(await pause(2200))) return
    show('')
    can('list pods', 'team-b', 'no')
    caption(lab, 'Only in team-a, though: a RoleBinding stops at its namespace.')
    if (!(await pause(2600))) return
    show('')
    can('delete pods', 'team-a', 'no')
    caption(lab, 'And only reading: the Role never listed "delete".')
    await pause(3600)
  })
}
