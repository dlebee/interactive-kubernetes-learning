import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }
const DOCS = (path: string, text: string) => `<a href="https://cert-manager.io/docs/${path}" target="_blank" rel="noopener">${text}</a>`

export const certManager: Lesson = {
  id: 'cert-manager',
  title: 'cert-manager',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Add-ons</span>
      <h1><span class="grad-text">cert-manager</span></h1>
      <p class="lead">HTTPS needs a certificate, and certificates expire every few months. <strong>cert-manager</strong>
      orders them for you from <strong>Let's Encrypt</strong>, a free certificate authority, stores them in your
      cluster, and renews them before they expire. Nobody has to remember.</p>

      <h2 id="cm-objects"><span class="step">1</span>The pieces</h2>
      <div class="cards">
        <div class="card">
          <h4>Issuer / ClusterIssuer</h4>
          <p><em>Where</em> certificates come from, and how to prove you own the domain. An Issuer works in one
          namespace; a <strong>ClusterIssuer</strong> works in all of them, like Role vs. ClusterRole.</p>
        </div>
        <div class="card">
          <h4>Certificate</h4>
          <p><em>What</em> you want: which domain names, from which issuer, saved into which Secret.</p>
        </div>
        <div class="card">
          <h4>The Secret it fills</h4>
          <p>The result: a <a href="#/secret#sec-types">kubernetes.io/tls Secret</a> with the certificate and its key,
          ready for an Ingress or Gateway to use.</p>
        </div>
      </div>
      <p>Most teams create one ClusterIssuer for the whole cluster, and every namespace orders from it.</p>

      <h2 id="cm-challenges"><span class="step">2</span>Proving you own the domain</h2>
      <p>Before Let's Encrypt signs a certificate for <code>example.com</code>, it needs proof that you control it. It
      sends a <strong>challenge</strong>, and there are two common kinds:</p>
      <div class="cards">
        <div class="card">
          <h4>HTTP-01</h4>
          <p>Let's Encrypt fetches a secret token from
          <code>http://your-domain/.well-known/acme-challenge/…</code>. cert-manager serves it through your Ingress.
          Simple, but your site must be reachable from the internet on port 80, and it can't do wildcards.</p>
        </div>
        <div class="card">
          <h4>DNS-01</h4>
          <p>cert-manager adds a TXT record, <code>_acme-challenge.your-domain</code>, through your DNS provider's API,
          and Let's Encrypt looks it up. Works for <strong>wildcards</strong> (<code>*.example.com</code>) and for
          internal sites nobody can reach. Needs API access to your DNS.</p>
        </div>
      </div>

      <section class="lab" id="lab-cm">
        <div class="lab-head"><span class="badge">WATCH</span><strong>HTTP-01, then DNS-01</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 260" role="img" aria-label="HTTP-01: cert-manager orders a certificate, publishes a token through the Ingress, Let's Encrypt fetches it and issues the certificate into a Secret. DNS-01: cert-manager orders a wildcard, creates a TXT record at Cloudflare, Let's Encrypt looks it up and issues the certificate into a Secret"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="cm-http"><span class="step">3</span>A ClusterIssuer using HTTP-01</h2>
      <pre>apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-http
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: you@example.com             <span class="cm"># expiry warnings go here</span>
    privateKeySecretRef:
      name: letsencrypt-http-account   <span class="cm"># your Let's Encrypt account key</span>
    solvers:
      - <span class="hl">http01:
          ingress:
            ingressClassName: traefik</span></pre>
      <p>Then ask for a certificate right on an Ingress, with one annotation. cert-manager sees it, orders the
      certificate, and fills the <code>docs-tls</code> Secret the Ingress uses:</p>
      <pre>apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: docs
  namespace: team-a
  annotations:
    <span class="hl">cert-manager.io/cluster-issuer: letsencrypt-http</span>
spec:
  ingressClassName: traefik
  tls:
    - hosts:
        - docs.example.com
      <span class="hl">secretName: docs-tls</span>             <span class="cm"># cert-manager fills this</span>
  rules:
    - host: docs.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: docs
                port:
                  number: 80</pre>

      <h2 id="cm-dns"><span class="step">4</span>A ClusterIssuer using DNS-01 and Cloudflare</h2>
      <p>First, a Cloudflare API token allowed to edit DNS (<em>Zone · DNS · Edit</em> and <em>Zone · Zone ·
      Read</em>), stored as a Secret. A ClusterIssuer reads it from the <code>cert-manager</code> namespace:</p>
      <pre>apiVersion: v1
kind: Secret
metadata:
  name: cloudflare-api-token
  namespace: cert-manager
type: Opaque
stringData:
  api-token: &lt;your Cloudflare API token&gt;</pre>
      <pre>apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-dns
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: you@example.com
    privateKeySecretRef:
      name: letsencrypt-dns-account
    solvers:
      - <span class="hl">dns01:
          cloudflare:
            apiTokenSecretRef:
              name: cloudflare-api-token
              key: api-token</span></pre>
      <p>Now a wildcard, which only DNS-01 can do, as a Certificate object:</p>
      <pre>apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: wildcard-example
  namespace: team-a
spec:
  secretName: wildcard-example-tls     <span class="cm"># the Secret to fill</span>
  dnsNames:
    - <span class="hl">"*.example.com"</span>
    - example.com
  issuerRef:
    name: letsencrypt-dns
    kind: ClusterIssuer</pre>
      <p>Cloudflare is one of many: cert-manager supports Route 53, Azure DNS, Google Cloud DNS and others the same
      way. See ${DOCS('configuration/acme/dns01/cloudflare/', 'the Cloudflare guide')} and
      ${DOCS('configuration/acme/http01/', 'the HTTP-01 guide')}.</p>

      <div class="callout tip">
        <span class="callout-title">Test against staging first</span>
        Let's Encrypt limits how many certificates you can order. While you experiment, point
        <code>server</code> at the staging endpoint,
        <code>https://acme-staging-v02.api.letsencrypt.org/directory</code>, and switch to production once it works.
      </div>
      <blockquote>
        To install cert-manager itself, follow ${DOCS('installation/', 'the official installation guide')}.
      </blockquote>
      <p>Next: metrics-server, for live CPU and memory numbers.</p>
    `
    return cmAnim($(root, '#lab-cm'))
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

/** HTTP-01 through the Ingress, then DNS-01 through Cloudflare. */
function cmAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const B = {
    cm: { x: 30, y: 40, w: 150, h: 56 },
    secret: { x: 30, y: 180, w: 150, h: 56 },
    ingress: { x: 210, y: 110, w: 110, h: 56 },
    le: { x: 470, y: 40, w: 170, h: 56 },
    dns: { x: 470, y: 180, w: 170, h: 56 },
  }
  const c = (b: { x: number; y: number; w: number; h: number }): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })
  const box = (k: keyof typeof B, cls: string, title: string, sub: string) => `
    <g class="box ${cls}" data-b="${k}"><rect x="${B[k].x}" y="${B[k].y}" width="${B[k].w}" height="${B[k].h}" rx="12" /></g>
    <text x="${c(B[k]).x}" y="${B[k].y + 24}" text-anchor="middle" class="svg-sub">${title}</text>
    <text x="${c(B[k]).x}" y="${B[k].y + 42}" text-anchor="middle" class="svg-tiny" data-sub="${k}">${sub}</text>`

  svg.innerHTML = `
    <g class="host cluster-edge"><rect x="10" y="14" width="330" height="236" rx="16" /></g>
    <text x="24" y="32" class="svg-tiny">your cluster</text>
    <text x="555" y="32" text-anchor="middle" class="svg-tiny">the internet</text>
    ${box('cm', 'cp', 'cert-manager', '')}
    ${box('secret', 'svc', 'Secret', 'empty')}
    ${box('ingress', '', 'Ingress', ':80')}
    ${box('le', 'you', "Let's Encrypt", '')}
    ${box('dns', '', 'Cloudflare DNS', 'example.com')}`

  const sub = (k: keyof typeof B, t: string) => (svg.querySelector(`[data-sub="${k}"]`)!.textContent = t)
  const on = (k: keyof typeof B, v: boolean) => svg.querySelector(`[data-b="${k}"]`)!.classList.toggle('on', v)
  const go = (a: keyof typeof B, b: keyof typeof B, cls = '', ms = 1000) => packet(svg, [c(B[a]), c(B[b])], ms, cls)

  return autoplay(lab, async (pause) => {
    // HTTP-01
    sub('cm', 'docs.example.com')
    sub('secret', 'docs-tls: empty')
    sub('ingress', ':80')
    sub('dns', 'example.com')
    on('secret', false)
    status(lab, 'HTTP-01', 'teal')
    caption(lab, 'HTTP-01: cert-manager orders a certificate for docs.example.com.')
    await go('cm', 'le')
    caption(lab, 'Let\'s Encrypt answers with a token: "serve this, so I know the domain is yours".')
    await go('le', 'cm', 'down-packet')
    sub('ingress', 'serving token')
    caption(lab, 'cert-manager publishes the token through the Ingress…')
    await go('cm', 'ingress')
    if (!(await pause(800))) return
    caption(lab, '…Let\'s Encrypt fetches it over plain HTTP, from the internet…')
    await go('le', 'ingress', 'down-packet', 1200)
    if (!(await pause(500))) return
    caption(lab, '…and, satisfied, issues the certificate. cert-manager stores it in the Secret.')
    await go('le', 'cm')
    await go('cm', 'secret')
    sub('secret', 'docs-tls: ready ✓')
    on('secret', true)
    sub('ingress', ':80')
    if (!(await pause(2600))) return

    // DNS-01
    sub('cm', '*.example.com')
    sub('secret', 'wildcard-tls: empty')
    on('secret', false)
    status(lab, 'DNS-01', 'amber')
    caption(lab, 'DNS-01: now a wildcard, *.example.com. No web request involved this time.')
    await go('cm', 'le')
    await go('le', 'cm', 'down-packet')
    caption(lab, 'cert-manager uses the Cloudflare API to add a TXT record with the token…')
    await go('cm', 'dns', '', 1300)
    sub('dns', '_acme-challenge TXT ✓')
    if (!(await pause(800))) return
    caption(lab, '…Let\'s Encrypt looks it up in DNS…')
    await go('le', 'dns', 'down-packet')
    if (!(await pause(500))) return
    caption(lab, '…and issues the wildcard certificate. The TXT record is cleaned up afterwards.')
    await go('le', 'cm')
    await go('cm', 'secret')
    sub('secret', 'wildcard-tls: ready ✓')
    on('secret', true)
    sub('dns', 'example.com')
    await pause(3000)
  })
}
