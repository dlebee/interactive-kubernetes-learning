import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const K8S = (path: string, text: string) =>
  `<a href="https://kubernetes.io/docs/${path}" target="_blank" rel="noopener">${text}</a>`

export const securityContext: Lesson = {
  id: 'security-context',
  title: 'Security context',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Security</span>
      <h1>Security <span class="grad-text">context</span></h1>
      <p class="lead">RBAC decides what <em>people and ServiceAccounts</em> may do through the API. The
      <strong>security context</strong> decides what a <em>container</em> may do on its node. By default, many
      images run as root, with more power than they need. If one is ever compromised, that power is the attacker's.</p>

      <h2 id="sc-fields"><span class="step">1</span>Take the power away</h2>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  <span class="hl">securityContext:</span>        <span class="cm"># the whole Pod</span>
    runAsNonRoot: true    <span class="cm"># never as root</span>
    runAsUser: 101
    seccompProfile:
      type: RuntimeDefault  <span class="cm"># block risky calls</span>
  containers:
    - name: web
      image: nginxinc/nginx-unprivileged:1.27   <span class="cm"># non-root nginx</span>
      ports:
        - containerPort: 8080
      <span class="hl">securityContext:</span>    <span class="cm"># this container</span>
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true  <span class="cm"># no writing</span>
        capabilities:
          drop: ["ALL"]         <span class="cm"># no special powers</span>
      volumeMounts:
        - name: tmp
          mountPath: /tmp       <span class="cm"># except here</span>
  volumes:
    - name: tmp
      emptyDir: {}</pre>
      <table class="simple">
        <thead><tr><th>Setting</th><th>Stops…</th></tr></thead>
        <tbody>
          <tr><td>runAsNonRoot</td><td>a container running as the all-powerful root user.</td></tr>
          <tr><td>allowPrivilegeEscalation: false</td><td>a process giving itself more rights than it started with.</td></tr>
          <tr><td>readOnlyRootFilesystem</td><td>an attacker writing tools or changing files inside the container.</td></tr>
          <tr><td>capabilities: drop ALL</td><td>special powers like changing the network or the clock.</td></tr>
          <tr><td>seccompProfile: RuntimeDefault</td><td>rarely-needed, risky calls into the node's kernel.</td></tr>
        </tbody>
      </table>
      <p>Not every image copes with all of these: some insist on root, or write to their own folders. That's why
      unprivileged variants exist, like <code>nginx-unprivileged</code>, and why an <code>emptyDir</code> gives the app
      somewhere to write.</p>

      <h2 id="sc-pss"><span class="step">2</span>Enforce it: Pod Security Standards</h2>
      <p>Rather than trusting every team to remember, Kubernetes can enforce it per namespace. There are three built-in
      levels:</p>
      <div class="cards">
        <div class="card"><h4>privileged</h4><p>No restrictions. For system components that truly need them.</p></div>
        <div class="card"><h4>baseline</h4><p>Blocks the known-dangerous things, like privileged containers or
        sharing the node's network. A sensible minimum.</p></div>
        <div class="card"><h4>restricted</h4><p>Everything above, and requires the hardened settings from step 1.
        The goal for your own apps.</p></div>
      </div>
      <p>One label on the namespace turns it on:</p>
      <pre>apiVersion: v1
kind: Namespace
metadata:
  name: team-a
  labels:
    <span class="hl">pod-security.kubernetes.io/enforce: restricted</span>
    pod-security.kubernetes.io/warn: restricted</pre>
      <section class="lab" id="lab-psa">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A restricted namespace at work</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term code" data-k="term" style="min-height:16em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <div class="callout tip">
        <span class="callout-title">Roll it out gently</span>
        Start with <code>warn</code> and <code>audit</code> on existing namespaces: nothing is blocked, but you see what
        would be. Switch to <code>enforce</code> once the warnings are gone.
      </div>
      <p>See ${K8S('concepts/security/pod-security-standards/', 'Pod Security Standards')} and
      ${K8S('tasks/configure-pod-container/security-context/', 'configuring a security context')}.</p>
      <p>Next: autoscaling, adding Pods when they get busy.</p>
    `
    return psaAnim($(root, '#lab-psa'))
  },
}

function psaAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }
  return autoplay(lab, async (pause) => {
    lines.length = 0
    show(
      '$ kubectl apply -f web-plain.yaml -n team-a',
      'Error from server (Forbidden): error when creating "web-plain.yaml": pods "web" is forbidden:',
      'violates PodSecurity "restricted:latest": allowPrivilegeEscalation != false (container "web"',
      'must set securityContext.allowPrivilegeEscalation=false), unrestricted capabilities (container',
      '"web" must set securityContext.capabilities.drop=["ALL"]), runAsNonRoot != true (pod or',
      'container "web" must set securityContext.runAsNonRoot=true), seccompProfile (pod or container',
      '"web" must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")',
    )
    status(lab, 'refused', 'red')
    caption(lab, 'A Pod with no security context is refused, with exactly what it\'s missing.')
    if (!(await pause(4200))) return
    show('', '$ kubectl apply -f web-hardened.yaml -n team-a', 'pod/web created')
    status(lab, 'admitted', 'teal')
    caption(lab, 'The hardened Pod from step 1 is accepted.')
    await pause(3600)
  })
}
