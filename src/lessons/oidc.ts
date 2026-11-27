import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'
import { packet } from './gitops.ts'

const A = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`

export const oidcIssuer: Lesson = {
  id: 'oidc-issuer',
  title: 'Cluster as an OAuth2 issuer',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1>Your cluster as an <span class="grad-text">OAuth2 issuer</span></h1>
      <p class="lead">Kubernetes already hands out signed tokens: every Pod gets one for its ServiceAccount. Publish
      the cluster's public keys, and it becomes an <strong>OAuth 2.0 / OpenID Connect issuer</strong>, just like
      Google or GitHub when you "sign in with" them. Any service that supports OIDC can then <strong>federate</strong>
      with your cluster: trust its tokens, and swap them for its own.</p>
      <p>The big win: a Pod that reads from a cloud secret store or bucket no longer needs a password, a <em>client
      secret</em> or access key, stored in a Kubernetes Secret. It signs in with the token it already has. Nothing to
      store, leak or rotate. This is often called <strong>workload identity federation</strong>.</p>

      <h2 id="oidc-token"><span class="step">1</span>A ServiceAccount token is already an ID card</h2>
      <p>The token Kubernetes mounts into a Pod (see <a href="#/serviceaccount">ServiceAccounts</a>) is a
      <strong>JWT</strong>: a small JSON document, signed with the cluster's private key. Decoded, it says:</p>
      <pre class="code">{
  "iss": "https://oidc.example.com/prod",              <span class="cm"># who issued it: the cluster</span>
  "sub": "system:serviceaccount:team-a:billing",       <span class="cm"># who it's about</span>
  "aud": ["sts.example.com"],                          <span class="cm"># who it's meant for</span>
  "exp": 1795800000,                                   <span class="cm"># short-lived: about an hour</span>
  "kubernetes.io": {
    "namespace": "team-a",
    "serviceaccount": { "name": "billing" },
    "pod": { "name": "billing-7c9d5-k2x8p" }
  }
}</pre>
      <p>Inside the cluster, only the API server checks these tokens. The trick is letting <em>someone else</em> check
      them too.</p>

      <h2 id="oidc-issuer"><span class="step">2</span>Becoming an issuer</h2>
      <p>The API server can act as an <strong>OpenID Connect (OIDC) issuer</strong>. OIDC is the identity layer of
      OAuth 2.0: OAuth 2.0 says how tokens are handed out, OIDC adds a standard way to say <em>who</em> a token is
      about, and to check it. An issuer publishes two small public documents under its URL:</p>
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
      your cluster, without asking it. The one requirement: the outside service has to <strong>reach that URL from
      the internet</strong>. Managed clusters host it for you. On your own cluster, set these API server flags and
      put the two files on any public static host:</p>
      <pre class="code">--service-account-issuer=https://oidc.example.com/prod
--service-account-jwks-uri=https://oidc.example.com/prod/openid/v1/jwks
--service-account-signing-key-file=/etc/kubernetes/pki/sa.key
--service-account-key-file=/etc/kubernetes/pki/sa.pub</pre>

      <h2 id="oidc-flow"><span class="step">3</span>Trading the token in</h2>
      <p>On the outside service's side, you set up a <strong>trust</strong>: "accept tokens from this issuer, for this
      exact ServiceAccount, with this audience, and treat them as this identity of mine." From then on, it's the
      standard OAuth 2.0 <em>token exchange</em>:</p>
      <section class="lab" id="lab-oidc">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A Pod signs in with no stored secret</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 270" role="img" aria-label="The billing Pod sends its ServiceAccount token to the identity provider. The provider fetches the public keys from the cluster's issuer URL, checks the signature, issuer, subject and audience, and returns its own access token. The Pod then reads a secret from the secret store."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>The access token is short-lived too, and the Pod repeats the exchange whenever it needs a new one. The cloud
      SDKs do all of this for you.</p>

      <h2 id="oidc-pod"><span class="step">4</span>Giving the Pod the right token</h2>
      <p>The default token's audience is the API server itself. For an outside service, ask Kubernetes for a second
      token, with that service as its audience. A <strong>projected volume</strong> does it, and the kubelet renews
      the file before it expires:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: billing
  namespace: team-a
spec:
  serviceAccountName: billing           <span class="cm"># the "sub" the trust expects</span>
  containers:
    - name: billing
      image: ghcr.io/example/billing:2.1.0
      volumeMounts:
        - name: cloud-token
          mountPath: /var/run/secrets/cloud
          readOnly: true
  volumes:
    - name: cloud-token
      projected:
        sources:
          - <span class="hl">serviceAccountToken:</span>
              path: token
              <span class="hl">audience: sts.example.com</span>   <span class="cm"># the "aud" the trust expects</span>
              expirationSeconds: 3600</pre>
      <p>On managed clusters, an add-on usually adds this volume and a few environment variables for you, so the SDK
      finds the token on its own.</p>
      <div class="callout warn">
        <span class="callout-title">Things that catch people</span>
        <ul>
          <li><strong>The subject is exact.</strong> Another namespace or ServiceAccount name is a different subject,
          and the sign-in fails.</li>
          <li><strong>The issuer URL is per cluster.</strong> A new cluster means new trusts, which is worth
          automating with your infrastructure code.</li>
          <li><strong>Rotating the signing key</strong> breaks sign-ins unless the old public key stays in the JWKS
          until tokens signed with it have expired.</li>
        </ul>
      </div>

      <h2 id="oidc-elsewhere"><span class="step">5</span>Where you'll meet it</h2>
      <table class="simple">
        <thead><tr><th>Where</th><th>Called</th><th>How</th></tr></thead>
        <tbody>
          <tr><td>Azure (AKS)</td><td>Microsoft Entra Workload ID</td><td>OIDC issuer + federated credential. See
          <a href="#/aks-workload-id">the AKS page</a>.</td></tr>
          <tr><td>AWS (EKS)</td><td>EKS Pod Identity, or IRSA</td><td>Pod Identity uses an agent on each node, with no
          OIDC setup. IRSA ("IAM roles for service accounts") uses the cluster's OIDC issuer.</td></tr>
          <tr><td>Google Cloud (GKE)</td><td>Workload Identity Federation for GKE</td><td>Built in: a ServiceAccount
          maps to Google Cloud permissions.</td></tr>
          <tr><td>Any cluster</td><td>Workload identity federation</td><td>Publish the issuer, and add it as a
          trusted identity provider in Azure, AWS or Google Cloud like any other.</td></tr>
          <tr><td>Vault / OpenBao</td><td>JWT auth method</td><td>Any environment: see <a href="#/oidc-vault">the Vault example</a>.</td></tr>
        </tbody>
      </table>
      <p>And the reverse works too: your cluster can trust <em>other</em> issuers, so a
      <a href="#/oidc-github">GitHub Actions workflow can deploy with no stored kubeconfig</a>.</p>
      <p>See ${A('https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/#service-account-issuer-discovery', 'ServiceAccount issuer discovery')},
      ${A('https://kubernetes.io/docs/concepts/storage/projected-volumes/#serviceaccounttoken', 'projected ServiceAccount tokens')} and
      ${A('https://openid.net/developers/how-connect-works/', 'how OpenID Connect works')}.</p>
      <p>Next: a worked example that runs anywhere, with Vault.</p>
    `
    return oidcAnim($(root, '#lab-oidc'), GENERIC)
  },
}

export const oidcVault: Lesson = {
  id: 'oidc-vault',
  title: 'Example: Vault / OpenBao',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Cluster as an OAuth2 issuer</span>
      <h1>Secret-less <span class="grad-text">Vault</span> login</h1>
      <p class="lead">No cloud needed. <strong>HashiCorp Vault</strong>, or its open-source fork <strong>OpenBao</strong>,
      is a secret store you can run on any cloud, on-prem or on a laptop. Its <code>jwt</code> auth method trusts an
      <a href="#/oidc-issuer">OIDC issuer</a>, so your Pods log in with their ServiceAccount token, and Vault hands out
      the database password. The one secret a Pod would normally need, the one to open Vault, simply doesn't exist.</p>

      <h2 id="vault-trust"><span class="step">1</span>Vault trusts the cluster</h2>
      <p>Point Vault at the cluster's issuer, and say which ServiceAccount may read what:</p>
      <pre class="code">$ vault auth enable jwt
$ vault write auth/jwt/config \\
    <span class="hl">oidc_discovery_url=https://oidc.example.com/prod</span> \\
    bound_issuer=https://oidc.example.com/prod
$ vault write auth/jwt/role/billing \\
    role_type=jwt \\
    user_claim=sub \\
    bound_audiences=vault.example.com \\
    <span class="hl">bound_subject=system:serviceaccount:team-a:billing</span> \\
    token_policies=billing-read \\
    token_ttl=1h</pre>

      <h2 id="vault-pod"><span class="step">2</span>The Pod gets a token for Vault</h2>
      <p>A projected token, with Vault as its audience:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: billing
  namespace: team-a
spec:
  serviceAccountName: billing           <span class="cm"># matches bound_subject</span>
  containers:
    - name: billing
      image: ghcr.io/example/billing:2.1.0
      volumeMounts:
        - name: vault-token
          mountPath: /var/run/secrets/vault
          readOnly: true
  volumes:
    - name: vault-token
      projected:
        sources:
          - serviceAccountToken:
              path: token
              <span class="hl">audience: vault.example.com</span>   <span class="cm"># matches bound_audiences</span>
              expirationSeconds: 3600</pre>

      <h2 id="vault-login"><span class="step">3</span>Trade it in</h2>
      <p>From inside the Pod:</p>
      <pre class="code">$ vault write auth/jwt/login role=billing jwt=@/var/run/secrets/vault/token
Key                  Value
---                  -----
token                hvs.CAESIJ...
token_policies       ["billing-read" "default"]
$ vault kv get -field=password secret/billing/db
s3cr3t-from-vault</pre>
      <p>Same four checks as in <a href="#/oidc-issuer#oidc-flow">the animation</a>: Vault fetches the cluster's keys from the issuer URL, then checks
      signature, issuer, subject and audience. Move the cluster to another cloud, and nothing changes but the issuer
      URL.</p>
      <div class="callout tip">
        <span class="callout-title">In real apps</span>
        Nobody types these commands in production: the Vault Agent sidecar, the Vault Secrets Operator, or a Vault
        client library does the login and renewal for you, using the same token file.
      </div>
      <p>See ${A('https://developer.hashicorp.com/vault/docs/auth/jwt/oidc-providers/kubernetes', 'Vault with Kubernetes as the OIDC provider')}
      and ${A('https://openbao.org/docs/auth/jwt/', 'OpenBao\'s JWT auth')}.</p>
      <p>Next: the other way round, with your cluster trusting GitHub.</p>
    `
  },
}

export const oidcGithub: Lesson = {
  id: 'oidc-github',
  title: 'Example: GitHub Actions',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Cluster as an OAuth2 issuer</span>
      <h1>Deploying from <span class="grad-text">GitHub</span>, no kubeconfig</h1>
      <p class="lead">Could a Pod sign in to GitHub with its token? No: GitHub is an issuer, but it doesn't accept other
      issuers' tokens. The <strong>mirror image</strong> works, though, and it's very useful. GitHub Actions is an OIDC
      issuer too, and since Kubernetes 1.34 the API server can trust outside issuers. So a workflow can deploy to
      your cluster with <strong>no kubeconfig stored in GitHub</strong>.</p>

      <h2 id="gh-trust"><span class="step">1</span>The cluster trusts GitHub</h2>
      <p>Tell the API server to accept GitHub's tokens, but only from one repository's main branch. It reads this file,
      passed with <code>--authentication-config</code>:</p>
      <pre>apiVersion: apiserver.config.k8s.io/v1
kind: AuthenticationConfiguration
jwt:
  - issuer:
      <span class="hl">url: https://token.actions.githubusercontent.com</span>
      audiences:
        - k8s.example.com                  <span class="cm"># the "aud" the workflow must ask for</span>
    claimValidationRules:
      - expression: 'claims.repository == "example/shop" &amp;&amp; claims.ref == "refs/heads/main"'
        message: only the main branch of example/shop may sign in
    claimMappings:
      username:
        <span class="hl">expression: '"github:" + claims.repository'</span>   <span class="cm"># becomes "github:example/shop"</span></pre>
      <p>The cluster checks GitHub's tokens exactly as a cloud checks <a href="#/oidc-issuer#oidc-flow">yours</a>:
      it fetches GitHub's public keys and checks signature, issuer, audience, and your rules.</p>

      <h2 id="gh-rbac"><span class="step">2</span>Permissions for the workflow</h2>
      <p>The signed-in user gets permissions through <a href="#/rbac">RBAC</a>, like anyone else:</p>
      <pre>apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: github-deploy
  namespace: shop
subjects:
  - kind: User
    name: github:example/shop
    apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: ClusterRole
  name: edit                              <span class="cm"># built-in: manage most things in one namespace</span>
  apiGroup: rbac.authorization.k8s.io</pre>

      <h2 id="gh-workflow"><span class="step">3</span>The workflow</h2>
      <p>In the workflow, <code>id-token: write</code> lets the job ask GitHub for a token, with the cluster as its
      audience:</p>
      <pre>name: deploy
on:
  push:
    branches: [main]
permissions:
  <span class="hl">id-token: write</span>                         <span class="cm"># allowed to ask for an OIDC token</span>
  contents: read
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy
        run: |
          TOKEN=$(curl -sS -H "Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" \\
            "$ACTIONS_ID_TOKEN_REQUEST_URL&amp;audience=k8s.example.com" | jq -r .value)
          echo "::add-mask::$TOKEN"
          <span class="cm"># the cluster's CA certificate is public, so it can live in the repo</span>
          kubectl --server=https://k8s.example.com --certificate-authority=k8s/ca.crt \\
            --token="$TOKEN" apply -n shop -f k8s/</pre>
      <p>The token lasts minutes and only works from that branch, so there's nothing long-lived to steal. On a managed
      cluster, check whether you can add an outside identity provider: EKS and AKS both offer it, for example.</p>
      <p>See ${A('https://kubernetes.io/docs/reference/access-authn-authz/authentication/#using-authentication-configuration', 'trusting an outside issuer')}
      and ${A('https://docs.github.com/actions/security-for-github-actions/security-hardening-your-deployments/about-security-hardening-with-openid-connect', 'GitHub Actions OIDC')}.</p>
      <p>Next: add-ons.</p>
    `
  },
}

/** Labels for the token-exchange diagram, so a cloud page can reuse it with its own names. */
export type OidcLabels = { idp: string; store: string; secret: string; aud: string; intro: string }

const GENERIC: OidcLabels = {
  idp: 'Identity provider',
  store: 'Secret store',
  secret: 'db-password',
  aud: 'sts.example.com',
  intro: 'The Pod has no stored password. It only has its ServiceAccount token, signed by the cluster.',
}

export function oidcAnim(lab: HTMLElement, L: OidcLabels): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const POD = { x: 10, y: 96, w: 160, h: 76 }
  const IDP = { x: 235, y: 20, w: 210, h: 170 }
  const ISS = { x: 490, y: 20, w: 160, h: 76 }
  const STORE = { x: 490, y: 180, w: 160, h: 76 }
  const checks = ['signature', 'issuer', 'subject', 'audience']
  const podR = { x: POD.x + POD.w, y: POD.y + 30 }
  const idpL = { x: IDP.x, y: podR.y }
  const idpR = { x: IDP.x + IDP.w, y: ISS.y + 38 }
  const issL = { x: ISS.x, y: ISS.y + 38 }
  const storePath = [
    { x: POD.x + 80, y: POD.y + POD.h },
    { x: POD.x + 80, y: STORE.y + 38 },
    { x: STORE.x, y: STORE.y + 38 },
  ]
  svg.innerHTML = `
    <path class="wire" d="M${podR.x} ${podR.y} L${idpL.x} ${idpL.y}" />
    <path class="wire" d="M${idpR.x} ${idpR.y} L${issL.x} ${issL.y}" />
    <path class="wire" d="M${storePath.map((p) => `${p.x} ${p.y}`).join(' L')}" />
    <g class="box pod"><rect x="${POD.x}" y="${POD.y}" width="${POD.w}" height="${POD.h}" rx="12" /></g>
    <text x="${POD.x + 14}" y="${POD.y + 26}" class="svg-sub">Pod: billing</text>
    <text x="${POD.x + 14}" y="${POD.y + 46}" class="svg-tiny">sa: team-a:billing</text>
    <text x="${POD.x + 14}" y="${POD.y + 64}" class="svg-tiny" data-k="has">token from the cluster</text>
    <g class="box cp"><rect x="${IDP.x}" y="${IDP.y}" width="${IDP.w}" height="${IDP.h}" rx="14" /></g>
    <text x="${IDP.x + 16}" y="${IDP.y + 28}" class="svg-sub">${L.idp}</text>
    ${checks
      .map((c, i) => `<text x="${IDP.x + 16}" y="${IDP.y + 62 + i * 26}" class="label" data-c="${i}">· ${c}</text>`)
      .join('')}
    <g class="box svc" data-k="iss"><rect x="${ISS.x}" y="${ISS.y}" width="${ISS.w}" height="${ISS.h}" rx="12" /></g>
    <text x="${ISS.x + 14}" y="${ISS.y + 26}" class="svg-sub">Issuer URL</text>
    <text x="${ISS.x + 14}" y="${ISS.y + 46}" class="svg-tiny">the cluster's</text>
    <text x="${ISS.x + 14}" y="${ISS.y + 62}" class="svg-tiny">public keys</text>
    <g class="box svc" data-k="store"><rect x="${STORE.x}" y="${STORE.y}" width="${STORE.w}" height="${STORE.h}" rx="12" /></g>
    <text x="${STORE.x + 14}" y="${STORE.y + 26}" class="svg-sub">${L.store}</text>
    <text x="${STORE.x + 14}" y="${STORE.y + 50}" class="svg-tiny" data-k="res">${L.secret}</text>`
  const q = (s: string) => svg.querySelector(s) as SVGElement
  const check = (i: number, ok: boolean) => {
    const t = q(`[data-c="${i}"]`)
    t.textContent = `${ok ? '✓' : '·'} ${checks[i]}`
    t.classList.toggle('tag-shared', ok)
  }
  return autoplay(lab, async (pause) => {
    checks.forEach((_, i) => check(i, false))
    q('[data-k=iss]').classList.remove('on')
    q('[data-k=store]').classList.remove('on')
    q('[data-k=has]').textContent = 'token from the cluster'
    q('[data-k=res]').textContent = L.secret
    status(lab, 'no secret', 'amber')
    caption(lab, L.intro)
    if (!(await pause(2400))) return
    caption(lab, `It sends that token to ${L.idp}: "I'm team-a:billing, please give me an access token."`)
    await packet(svg, [podR, idpL], 1000)
    if (!(await pause(500))) return
    caption(lab, `${L.idp} has never seen this cluster's keys. It fetches them from the issuer URL.`)
    q('[data-k=iss]').classList.add('on')
    await packet(svg, [idpR, issL], 800)
    await packet(svg, [issL, idpR], 800, 'down-packet')
    const why = [
      "The signature matches the cluster's public key: the token is genuine.",
      'The issuer is the one in the trust.',
      'The subject is exactly system:serviceaccount:team-a:billing.',
      `And the token was meant for it: audience ${L.aud}.`,
    ]
    for (let i = 0; i < checks.length; i++) {
      check(i, true)
      caption(lab, why[i])
      if (!(await pause(1300))) return
    }
    caption(lab, `Everything matches, so ${L.idp} returns its own short-lived access token.`)
    await packet(svg, [idpL, podR], 1000, 'down-packet')
    q('[data-k=has]').textContent = '+ an access token'
    status(lab, 'signed in', 'teal')
    if (!(await pause(1200))) return
    caption(lab, `With it, the Pod reads its secret from ${L.store}. No password was ever stored in the cluster.`)
    await packet(svg, storePath, 1200)
    q('[data-k=store]').classList.add('on')
    q('[data-k=res]').textContent = `${L.secret} ✓ read`
    await pause(4200)
  })
}
