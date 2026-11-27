import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

export const secret: Lesson = {
  id: 'secret',
  title: 'Secrets',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Configuration & secrets</span>
      <h1>The <span class="grad-text">Secret</span></h1>
      <p class="lead">A <strong>Secret</strong> works like a ConfigMap, but it's meant for sensitive values: passwords,
      tokens, keys. Kubernetes keeps them apart so you can control who sees them.</p>

      <h2 id="sec-what"><span class="step">1</span>A Secret</h2>
      <pre>apiVersion: v1
kind: Secret
metadata:
  name: db-credentials
type: Opaque
<span class="hl">stringData:</span>               <span class="cm"># plain text; stored base64-encoded</span>
  username: app
  password: s3cr3t-passw0rd</pre>

      <h2 id="sec-types"><span class="step">2</span>Kinds of Secrets</h2>
      <p>The <code>type</code> field says what a Secret holds. <code>Opaque</code> means "anything", and it's the one
      you'll use most. The other types expect specific keys, so tools know how to read them:</p>
      <table class="simple">
        <thead><tr><th>Type</th><th>Holds</th></tr></thead>
        <tbody>
          <tr><td><a href="https://kubernetes.io/docs/concepts/configuration/secret/#opaque-secrets" target="_blank" rel="noopener">Opaque</a></td><td>Any keys and values you like. The default.</td></tr>
          <tr><td><a href="https://kubernetes.io/docs/concepts/configuration/secret/#docker-config-secrets" target="_blank" rel="noopener">kubernetes.io/dockerconfigjson</a></td><td>A login for a private image
          registry, used as an image pull secret.</td></tr>
          <tr><td><a href="https://kubernetes.io/docs/concepts/configuration/secret/#tls-secrets" target="_blank" rel="noopener">kubernetes.io/tls</a></td><td>A TLS certificate and its key
          (<code>tls.crt</code>, <code>tls.key</code>), for example for HTTPS on an Ingress.</td></tr>
          <tr><td><a href="https://kubernetes.io/docs/concepts/configuration/secret/#basic-authentication-secret" target="_blank" rel="noopener">kubernetes.io/basic-auth</a></td><td>A
          <code>username</code> and a <code>password</code>.</td></tr>
          <tr><td><a href="https://kubernetes.io/docs/concepts/configuration/secret/#ssh-authentication-secrets" target="_blank" rel="noopener">kubernetes.io/ssh-auth</a></td><td>An SSH private key.</td></tr>
          <tr><td><a href="https://kubernetes.io/docs/concepts/configuration/secret/#bootstrap-token-secrets" target="_blank" rel="noopener">bootstrap.kubernetes.io/token</a></td><td>Tokens used when new nodes join
          the cluster. You'll rarely touch these.</td></tr>
        </tbody>
      </table>
      <h3 id="sec-registry">Example: a registry login</h3>
      <p>To pull images from a private registry, store its login as a <code>kubernetes.io/dockerconfigjson</code>
      Secret. kubectl builds it for you:</p>
      <pre>$ kubectl create secret docker-registry registry-login -n team-a \\
    --docker-server=ghcr.io \\
    --docker-username=my-bot \\
    --docker-password=&lt;token&gt;
secret/registry-login created</pre>
      <p>Then a Pod names it under <code>imagePullSecrets</code>:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: api
  namespace: team-a
spec:
  <span class="hl">imagePullSecrets:
    - name: registry-login</span>       <span class="cm"># log in with this before pulling</span>
  containers:
    - name: api
      image: ghcr.io/example/api:1.0</pre>
      <p>Rather than adding it to every Pod, you can attach it to a ServiceAccount once:
      see <a href="#/serviceaccount#sa-pull">Pulling private images</a> in the ServiceAccounts lesson.</p>
      <blockquote>
        On AKS, attaching an Azure Container Registry to the cluster lets nodes pull from it with their own
        identity, so you don't need a pull secret at all for that registry.
      </blockquote>
      <p>See <a href="https://kubernetes.io/docs/concepts/configuration/secret/#secret-types" target="_blank" rel="noopener">all Secret types</a> in the Kubernetes documentation.</p>

      <h2 id="sec-env"><span class="step">3</span>As environment variables</h2>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: api
spec:
  containers:
    - name: api
      image: ghcr.io/example/api:1.0
      env:
        - name: DB_USERNAME
          valueFrom:
            <span class="hl">secretKeyRef:
              name: db-credentials
              key: username</span>
        - name: DB_PASSWORD
          valueFrom:
            <span class="hl">secretKeyRef:
              name: db-credentials
              key: password</span></pre>

      <h2 id="sec-files"><span class="step">4</span>As files</h2>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: api
spec:
  containers:
    - name: api
      image: ghcr.io/example/api:1.0
      volumeMounts:
        - name: creds
          <span class="hl">mountPath: /etc/db</span>       <span class="cm"># /etc/db/username, /etc/db/password</span>
          readOnly: true
  volumes:
    - name: creds
      <span class="hl">secret:
        secretName: db-credentials</span>   <span class="cm"># note: secretName, not name</span></pre>
      <p>Files are often the safer choice for secrets: environment variables tend to leak into logs, error reports
      and child processes.</p>

      <h2 id="sec-base64"><span class="step">5</span>Base64 is not encryption</h2>
      <p>Kubernetes stores Secret values in <strong>base64</strong>. That only makes them safe to store as text. It
      doesn't hide them:</p>

      <section class="lab" id="lab-sec">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Reading a Secret back</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term" data-k="term" style="min-height:22em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <div class="callout warn">
        <span class="callout-title">So protect who can read them</span>
        Anyone allowed to read a Secret can read the password. Keep that list short, turn on encryption at rest for
        the cluster's database, and for anything serious, consider an external secret manager (like HashiCorp Vault
        or your cloud's) that syncs into Kubernetes.
      </div>
      <p>Next: more workloads: DaemonSets, StatefulSets and Jobs.</p>
    `
    return secAnim($(root, '#lab-sec'))
  },
}

/** kubectl get secret -o yaml, then decode the password with base64. */
function secAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }

  return autoplay(lab, async (pause) => {
    lines.length = 0
    show('$ kubectl get secret db-credentials -o yaml')
    status(lab, 'reading', 'teal')
    caption(lab, 'Ask Kubernetes for the Secret…')
    if (!(await pause(1200))) return
    show(
      'apiVersion: v1',
      'data:',
      '  password: czNjcjN0LXBhc3N3MHJk',
      '  username: YXBw',
      'kind: Secret',
      'metadata:',
      '  creationTimestamp: "2026-11-26T10:00:00Z"',
      '  name: db-credentials',
      '  namespace: default',
      '  resourceVersion: "48213"',
      '  uid: 3f1c2a9e-7b4d-4e8a-9c61-2d5b8f0a7e14',
      'type: Opaque',
    )
    caption(lab, '…and the values look scrambled. They aren\'t: that\'s just base64.')
    if (!(await pause(3000))) return
    show('', '$ echo czNjcjN0LXBhc3N3MHJk | base64 --decode', 's3cr3t-passw0rd')
    status(lab, 'password visible', 'red')
    caption(lab, 'One command decodes it. No key needed.')
    await pause(4000)
  })
}
