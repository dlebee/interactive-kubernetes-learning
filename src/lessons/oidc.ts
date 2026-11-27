import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'
import { packet } from './gitops.ts'

const A = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`

export const oidcIssuer: Lesson = {
  id: 'oidc-issuer',
  title: 'Workload identity federation',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1>Your cluster as an <span class="grad-text">identity provider</span></h1>
      <p class="lead">A Pod that reads from Azure Key Vault, an S3 bucket or Google Cloud Storage has to prove who it
      is. The old way is a password, a <em>client secret</em>, stored in a Kubernetes Secret. The better way: let the
      cloud <strong>trust your cluster</strong>, so the Pod signs in with the ServiceAccount token it already has. No
      secret to store, leak or rotate.</p>

      <h2 id="oidc-token"><span class="step">1</span>A ServiceAccount token is already an ID card</h2>
      <p>The token Kubernetes mounts into a Pod (see <a href="#/serviceaccount">ServiceAccounts</a>) is a
      <strong>JWT</strong>: a small JSON document, signed with the cluster's private key. Decoded, it says:</p>
      <pre class="code">{
  "iss": "https://oidc.example.com/prod",              <span class="cm"># who issued it: the cluster</span>
  "sub": "system:serviceaccount:team-a:billing",       <span class="cm"># who it's about</span>
  "aud": ["api://AzureADTokenExchange"],               <span class="cm"># who it's meant for</span>
  "exp": 1795800000,                                   <span class="cm"># short-lived: about an hour</span>
  "kubernetes.io": {
    "namespace": "team-a",
    "serviceaccount": { "name": "billing" },
    "pod": { "name": "billing-7c9d5-k2x8p" }
  }
}</pre>
      <p>Inside the cluster, only the API server checks these tokens. The trick is letting <em>someone else</em> check
      them too.</p>

      <h2 id="oidc-issuer"><span class="step">2</span>Publishing the issuer</h2>
      <p>The API server can act as an <strong>OpenID Connect (OIDC) issuer</strong>. OIDC is the sign-in layer built
      on top of OAuth 2.0, the same thing behind "Sign in with Google". An issuer publishes two small public
      documents under its URL:</p>
      <table class="simple">
        <thead><tr><th>Document</th><th>What it says</th></tr></thead>
        <tbody>
          <tr><td><code>/.well-known/openid-configuration</code></td><td>"I'm this issuer, and my keys are over there."</td></tr>
          <tr><td><code>/openid/v1/jwks</code></td><td>The cluster's <strong>public</strong> keys, to check token signatures.</td></tr>
        </tbody>
      </table>
      <pre class="code">$ curl https://oidc.example.com/prod/.well-known/openid-configuration
{
  "issuer": "https://oidc.example.com/prod",
  "jwks_uri": "https://oidc.example.com/prod/openid/v1/jwks",
  "response_types_supported": ["id_token"],
  "subject_types_supported": ["public"],
  "id_token_signing_alg_values_supported": ["RS256"]
}</pre>
      <p>Only public keys are shared, so publishing them is safe. Anyone can now check that a token really came from
      your cluster, without asking it. The one requirement: the cloud's identity service has to <strong>reach that
      URL from the internet</strong>. Managed clusters host it for you; on your own cluster you put the two files on
      any public static host.</p>

      <h2 id="oidc-flow"><span class="step">3</span>Trading the token in</h2>
      <p>You tell the cloud: "trust tokens from this issuer, for this exact ServiceAccount, and treat them as this
      cloud identity." That's a <strong>federated credential</strong>. From then on:</p>
      <section class="lab" id="lab-oidc">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A Pod signs in to Azure with no secret</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 270" role="img" aria-label="The billing Pod sends its ServiceAccount token to Entra ID. Entra ID fetches the public keys from the cluster's issuer URL, checks the signature, issuer, subject and audience, and returns an Azure access token. The Pod then reads a secret from Key Vault."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>The Azure token is short-lived too, and the Pod repeats the exchange whenever it needs a new one. The cloud
      SDKs do all of this for you.</p>

      <h2 id="oidc-aks"><span class="step">4</span>On AKS: Microsoft Entra Workload ID</h2>
      <p>Turn on the issuer, and the <a href="#/webhooks">mutating webhook</a> that wires Pods up:</p>
      <pre class="code">$ az aks update -g rg-prod -n prod --enable-oidc-issuer --enable-workload-identity

$ az aks show -g rg-prod -n prod --query oidcIssuerProfile.issuerUrl -o tsv
https://eastus.oic.prod-aks.azure.com/&lt;tenant-id&gt;/&lt;guid&gt;/</pre>
      <p>Create an Azure identity, give it access to what the Pod needs, and add the federated credential. The
      <code>--subject</code> must match the ServiceAccount exactly:</p>
      <pre class="code">$ az identity create -g rg-prod -n billing-id
$ az identity federated-credential create -g rg-prod --identity-name billing-id --name prod-team-a-billing \\
    --issuer "$ISSUER_URL" \\
    <span class="hl">--subject system:serviceaccount:team-a:billing</span> \\
    --audience api://AzureADTokenExchange</pre>
      <p>Then, in the cluster, point the ServiceAccount at that identity, and label the Pods that use it:</p>
      <pre>apiVersion: v1
kind: ServiceAccount
metadata:
  name: billing
  namespace: team-a
  annotations:
    <span class="hl">azure.workload.identity/client-id: "00000000-0000-0000-0000-000000000000"</span>  <span class="cm"># billing-id's client ID</span>
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: billing
  namespace: team-a
spec:
  replicas: 2
  selector:
    matchLabels:
      app: billing
  template:
    metadata:
      labels:
        app: billing
        <span class="hl">azure.workload.identity/use: "true"</span>   <span class="cm"># the webhook only touches labelled Pods</span>
    spec:
      serviceAccountName: billing
      containers:
        - name: billing
          image: ghcr.io/example/billing:2.1.0</pre>
      <p>The webhook adds a token meant for Entra ID at <code>/var/run/secrets/azure/tokens/azure-identity-token</code>,
      plus <code>AZURE_CLIENT_ID</code>, <code>AZURE_TENANT_ID</code>, <code>AZURE_FEDERATED_TOKEN_FILE</code> and
      <code>AZURE_AUTHORITY_HOST</code>. The Azure SDKs' <code>DefaultAzureCredential</code> finds them on its own, so
      the app's code has no secret and no special setup.</p>
      <div class="callout warn">
        <span class="callout-title">Things that catch people</span>
        <ul>
          <li><strong>The subject is exact.</strong> Another namespace or ServiceAccount name means a different
          subject, and the sign-in fails. One identity holds at most 20 federated credentials.</li>
          <li><strong>The issuer URL is per cluster.</strong> A new cluster needs new federated credentials, which is
          worth automating with your infrastructure code.</li>
          <li><strong>On AKS, the OIDC issuer can't be turned off</strong> once it's on.</li>
          <li>A new federated credential can take a few seconds to work. Restart the Pod if it started too early.</li>
        </ul>
      </div>

      <h2 id="oidc-elsewhere"><span class="step">5</span>Everywhere else</h2>
      <p>The idea is the same on every cloud, and beyond:</p>
      <table class="simple">
        <thead><tr><th>Where</th><th>Called</th><th>How</th></tr></thead>
        <tbody>
          <tr><td>AKS</td><td>Microsoft Entra Workload ID</td><td>OIDC issuer + federated credential, as above.</td></tr>
          <tr><td>EKS</td><td>EKS Pod Identity, or IRSA</td><td>Pod Identity uses an agent on each node, with no
          OIDC setup. IRSA ("IAM roles for service accounts") uses the cluster's OIDC issuer.</td></tr>
          <tr><td>GKE</td><td>Workload Identity Federation for GKE</td><td>Built in: a ServiceAccount maps to Google
          Cloud permissions.</td></tr>
          <tr><td>Your own cluster</td><td>Any of the above</td><td>Publish the issuer's two documents on a public
          static host, and federate with Entra ID, AWS or Google like any other issuer.</td></tr>
          <tr><td>HashiCorp Vault</td><td>JWT/OIDC auth method</td><td>Vault checks ServiceAccount tokens against the
          issuer, then hands out secrets.</td></tr>
        </tbody>
      </table>
      <p>On a self-managed cluster, these API server flags set the issuer up:</p>
      <pre class="code">--service-account-issuer=https://oidc.example.com/prod
--service-account-jwks-uri=https://oidc.example.com/prod/openid/v1/jwks
--service-account-signing-key-file=/etc/kubernetes/pki/sa.key
--service-account-key-file=/etc/kubernetes/pki/sa.pub</pre>
      <div class="callout tip">
        <span class="callout-title">Same idea as CI</span>
        GitHub Actions signs in to clouds the same way: GitHub is the issuer, and the workflow's token is traded for a
        cloud token. Once you know the pattern, you'll see it everywhere.
      </div>
      <p>See ${A('https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/#service-account-issuer-discovery', 'ServiceAccount issuer discovery')},
      ${A('https://learn.microsoft.com/azure/aks/workload-identity-overview', 'Microsoft Entra Workload ID on AKS')},
      ${A('https://docs.aws.amazon.com/eks/latest/userguide/pod-identities.html', 'EKS Pod Identity')} and
      ${A('https://cloud.google.com/kubernetes-engine/docs/concepts/workload-identity', 'Workload Identity Federation for GKE')}.</p>
      <p>Next: add-ons.</p>
    `
    return oidcAnim($(root, '#lab-oidc'))
  },
}

function oidcAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const POD = { x: 10, y: 96, w: 160, h: 76 }
  const ENTRA = { x: 235, y: 20, w: 210, h: 170 }
  const ISS = { x: 490, y: 20, w: 160, h: 76 }
  const KV = { x: 490, y: 180, w: 160, h: 76 }
  const checks = ['signature', 'issuer', 'subject', 'audience']
  const podR = { x: POD.x + POD.w, y: POD.y + 30 }
  const entraL = { x: ENTRA.x, y: podR.y }
  const entraR = { x: ENTRA.x + ENTRA.w, y: ISS.y + 38 }
  const issL = { x: ISS.x, y: ISS.y + 38 }
  const kvPath = [
    { x: POD.x + 80, y: POD.y + POD.h },
    { x: POD.x + 80, y: KV.y + 38 },
    { x: KV.x, y: KV.y + 38 },
  ]
  svg.innerHTML = `
    <path class="wire" d="M${podR.x} ${podR.y} L${entraL.x} ${entraL.y}" />
    <path class="wire" d="M${entraR.x} ${entraR.y} L${issL.x} ${issL.y}" />
    <path class="wire" d="M${kvPath.map((p) => `${p.x} ${p.y}`).join(' L')}" />
    <g class="box pod"><rect x="${POD.x}" y="${POD.y}" width="${POD.w}" height="${POD.h}" rx="12" /></g>
    <text x="${POD.x + 14}" y="${POD.y + 26}" class="svg-sub">Pod: billing</text>
    <text x="${POD.x + 14}" y="${POD.y + 46}" class="svg-tiny">sa: team-a:billing</text>
    <text x="${POD.x + 14}" y="${POD.y + 64}" class="svg-tiny" data-k="has">token from the cluster</text>
    <g class="box cp"><rect x="${ENTRA.x}" y="${ENTRA.y}" width="${ENTRA.w}" height="${ENTRA.h}" rx="14" /></g>
    <text x="${ENTRA.x + 16}" y="${ENTRA.y + 28}" class="svg-sub">Microsoft Entra ID</text>
    ${checks
      .map(
        (c, i) =>
          `<text x="${ENTRA.x + 16}" y="${ENTRA.y + 62 + i * 26}" class="label" data-c="${i}">· ${c}</text>`,
      )
      .join('')}
    <g class="box svc" data-k="iss"><rect x="${ISS.x}" y="${ISS.y}" width="${ISS.w}" height="${ISS.h}" rx="12" /></g>
    <text x="${ISS.x + 14}" y="${ISS.y + 26}" class="svg-sub">Issuer URL</text>
    <text x="${ISS.x + 14}" y="${ISS.y + 46}" class="svg-tiny">the cluster's</text>
    <text x="${ISS.x + 14}" y="${ISS.y + 62}" class="svg-tiny">public keys</text>
    <g class="box svc" data-k="kv"><rect x="${KV.x}" y="${KV.y}" width="${KV.w}" height="${KV.h}" rx="12" /></g>
    <text x="${KV.x + 14}" y="${KV.y + 26}" class="svg-sub">Key Vault</text>
    <text x="${KV.x + 14}" y="${KV.y + 50}" class="svg-tiny" data-k="kvres">db-password</text>`
  const q = (s: string) => svg.querySelector(s) as SVGElement
  const check = (i: number, ok: boolean | null) => {
    const t = q(`[data-c="${i}"]`)
    t.textContent = `${ok ? '✓' : '·'} ${checks[i]}`
    t.classList.toggle('tag-shared', !!ok)
  }
  return autoplay(lab, async (pause) => {
    checks.forEach((_, i) => check(i, null))
    q('[data-k=iss]').classList.remove('on')
    q('[data-k=kv]').classList.remove('on')
    q('[data-k=has]').textContent = 'token from the cluster'
    q('[data-k=kvres]').textContent = 'db-password'
    status(lab, 'no secret', 'amber')
    caption(lab, 'The Pod has no Azure password. It only has its ServiceAccount token, signed by the cluster.')
    if (!(await pause(2400))) return
    caption(lab, 'It sends that token to Entra ID: "I\'m team-a:billing, please give me an Azure token."')
    await packet(svg, [podR, entraL], 1000)
    if (!(await pause(500))) return
    caption(lab, 'Entra ID has never seen this cluster\'s keys. It fetches them from the issuer URL.')
    q('[data-k=iss]').classList.add('on')
    await packet(svg, [entraR, issL], 800)
    await packet(svg, [issL, entraR], 800, 'down-packet')
    for (let i = 0; i < checks.length; i++) {
      check(i, true)
      caption(
        lab,
        [
          'The signature matches the cluster\'s public key: the token is genuine.',
          'The issuer is the one in the federated credential.',
          'The subject is exactly system:serviceaccount:team-a:billing.',
          'And the token was meant for Entra ID: audience api://AzureADTokenExchange.',
        ][i],
      )
      if (!(await pause(1300))) return
    }
    caption(lab, 'Everything matches, so Entra ID returns a short-lived Azure token for the billing-id identity.')
    await packet(svg, [entraL, podR], 1000, 'down-packet')
    q('[data-k=has]').textContent = '+ an Azure token'
    status(lab, 'signed in', 'teal')
    if (!(await pause(1200))) return
    caption(lab, 'With it, the Pod reads its secret from Key Vault. No password was ever stored in the cluster.')
    await packet(svg, kvPath, 1200)
    q('[data-k=kv]').classList.add('on')
    q('[data-k=kvres]').textContent = 'db-password ✓ read'
    await pause(4200)
  })
}
