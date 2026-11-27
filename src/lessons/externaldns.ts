import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }
const GH = (path: string, text: string) =>
  `<a href="https://github.com/kubernetes-sigs/external-dns${path}" target="_blank" rel="noopener">${text}</a>`
const DOCS = (path: string, text: string) =>
  `<a href="https://kubernetes-sigs.github.io/external-dns/latest/${path}" target="_blank" rel="noopener">${text}</a>`

export const externalDns: Lesson = {
  id: 'external-dns',
  title: 'ExternalDNS',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Getting traffic in</span>
      <h1><span class="grad-text">ExternalDNS</span></h1>
      <p class="lead">A LoadBalancer gets a public IP, and an Ingress or Gateway lists the host names it serves. But
      nothing tells the internet that <code>shop.example.com</code> means that IP. Usually someone adds the DNS record
      by hand, and updates it when the IP changes, if they remember. <strong>ExternalDNS</strong> is a controller that
      writes those records for you, from what's already in the cluster.</p>

      <div class="callout warn">
        <span class="callout-title">Still new territory</span>
        ExternalDNS isn't young: it's a Kubernetes SIGs project from 2017, used in production by many companies. But it
        is still <strong>pre-1.0</strong> (v0.24.0 in October 2026), and its maintainers say 1.0 will come only once its
        flags, annotations and APIs can be declared stable. That shows: in 2026 alone, its annotations changed name, the
        <code>--policy</code> flag became required, and several DNS providers moved out of the project into separately
        maintained plugins, DigitalOcean among them. Pin the version, read the release notes before upgrading, and try
        changes with <code>--dry-run</code> first.
      </div>

      <h2 id="edns-how"><span class="step">1</span>How it works</h2>
      <p>ExternalDNS runs as one Pod in your cluster. It watches <strong>sources</strong> (LoadBalancer Services,
      Ingresses, Gateway API routes and more), works out which DNS records they need, and makes your DNS
      <strong>provider</strong> match: Azure DNS, Route 53, Google Cloud DNS, Cloudflare, and many others.</p>
      <section class="lab" id="lab-edns">
        <div class="lab-head"><span class="badge">WATCH</span><strong>An Ingress gets a DNS record, and keeps it right</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 236" role="img" aria-label="An Ingress for shop.example.com gets a public IP. ExternalDNS sees it and creates an A record and a TXT ownership record in the DNS zone. When the IP changes, it updates the A record. When the Ingress is deleted, it removes both records."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="edns-names"><span class="step">2</span>Which names it creates</h2>
      <p>For an <strong>Ingress</strong>, or a Gateway API <strong>HTTPRoute</strong>, there's nothing to add: it uses
      the host names already in the rules, and the address the controller gave it.</p>
      <pre>apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
  namespace: shop
spec:
  ingressClassName: nginx
  rules:
    - <span class="hl">host: shop.example.com</span>    <span class="cm"># becomes the DNS record</span>
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: shop
                port:
                  number: 80</pre>
      <p>A <strong>LoadBalancer Service</strong> has no host name of its own, so you give it one with an annotation:</p>
      <pre>apiVersion: v1
kind: Service
metadata:
  name: game-server
  namespace: games
  annotations:
    <span class="hl">external-dns.kubernetes.io/hostname: play.example.com</span>
    external-dns.kubernetes.io/ttl: "60"   <span class="cm"># seconds</span>
spec:
  type: LoadBalancer
  selector:
    app: game-server
  ports:
    - port: 7777
      protocol: UDP</pre>
      <div class="callout tip">
        <span class="callout-title">Older guides say "alpha"</span>
        Before v0.22, the annotations started with <code>external-dns.alpha.kubernetes.io/</code>. Most blog posts and
        many Helm charts still use that prefix, and newer versions ignore it unless you turn on
        <code>--enable-legacy-annotation-prefix</code> while you migrate.
      </div>

      <h2 id="edns-safety"><span class="step">3</span>It only touches its own records</h2>
      <p>Your DNS zone probably has records ExternalDNS should never touch: email, verification records, a website
      hosted elsewhere. Next to every record it creates, ExternalDNS writes a <strong>TXT record</strong> saying which
      cluster owns it. It only ever updates or deletes records it owns.</p>
      <p>A few settings decide how far it goes. You'll usually set them in its Helm chart's values:</p>
      <table class="simple">
        <thead><tr><th>Setting</th><th>What it does</th></tr></thead>
        <tbody>
          <tr><td>--txt-owner-id</td><td>This cluster's name in the TXT records. Two clusters sharing a zone need
          different ones, or they'll fight over records.</td></tr>
          <tr><td>--domain-filter</td><td>Only manage these domains, like <code>example.com</code>.</td></tr>
          <tr><td>--policy=sync</td><td>Create, update and delete records to match the cluster.</td></tr>
          <tr><td>--policy=upsert-only</td><td>Create and update, but never delete. A safe way to start.</td></tr>
          <tr><td>--policy=create-only</td><td>Only create records that don't exist yet.</td></tr>
          <tr><td>--dry-run</td><td>Log what it would change, and change nothing.</td></tr>
        </tbody>
      </table>
      <p>There's no default policy any more: you have to choose one. ExternalDNS also needs permission to edit your
      zone, for example an Azure managed identity with the DNS Zone Contributor role. Setup is different for each
      provider: follow the ${DOCS('docs/tutorials/azure/', 'Azure DNS tutorial')} or the one for yours in the
      ${GH('#in-tree-providers', 'provider list')}.</p>

      <h2 id="edns-fit"><span class="step">4</span>How it fits with the rest</h2>
      <ul>
        <li><strong><a href="#/aks-network#an-label">AKS DNS labels</a></strong> give the IP a stable Azure name, and
        you point your domain at it once, by hand. ExternalDNS writes the records in <em>your own</em> zone, for every
        app, and works on any cloud. It can also manage the root of a domain, where a CNAME isn't allowed.</li>
        <li><strong><a href="#/cert-manager">cert-manager</a></strong> needs the name to resolve before Let's Encrypt
        can check it. With both installed, one Ingress gets its DNS record and then its certificate, with nobody
        touching either.</li>
        <li><strong><a href="#/gateway">Gateway API</a></strong> routes work as sources too: HTTPRoute, GRPCRoute and
        TLSRoute host names become records.</li>
        <li><strong>DigitalOcean DNS</strong> is no longer built in. Since v0.21 it's a separate webhook provider,
        maintained outside the project, as new providers now must be.</li>
      </ul>
      <p>See the ${GH('', 'ExternalDNS repository')}, its ${DOCS('', 'documentation')}, and the
      ${GH('/blob/master/docs/faq.md', 'FAQ')}, which explains what 1.0 is waiting for.</p>
      <p>Next: storage that outlives your Pods.</p>
    `
    return ednsAnim($(root, '#lab-edns'))
  },
}

async function packet(svg: SVGSVGElement, path: Pt[], ms: number) {
  const c = document.createElementNS(SVG_NS, 'circle')
  c.setAttribute('r', '6')
  c.setAttribute('class', 'packet')
  svg.append(c)
  await c
    .animate(
      path.map((p) => ({ transform: `translate(${p.x}px, ${p.y}px)` })),
      { duration: ms, easing: 'ease-in-out', fill: 'forwards' },
    )
    .finished.catch(() => {})
  c.remove()
}

function ednsAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  svg.innerHTML = `
    <g class="box cluster-edge"><rect x="10" y="20" width="380" height="206" rx="14" /></g>
    <text x="24" y="40" class="svg-tiny">your cluster</text>
    <g class="entry show" data-k="ing">
      <g class="box svc on"><rect x="24" y="52" width="196" height="88" rx="12" /></g>
      <text x="38" y="76" class="svg-sub">Ingress: shop</text>
      <text x="38" y="98" class="svg-tiny">host: shop.example.com</text>
      <text x="38" y="118" class="svg-tiny" data-k="addr"></text>
    </g>
    <g class="box cp"><rect x="200" y="160" width="176" height="52" rx="12" /></g>
    <text x="214" y="184" class="svg-sub">ExternalDNS</text>
    <text x="214" y="201" class="svg-tiny">--policy=sync</text>
    <path class="wire" d="M220 96 L288 160" />
    <path class="wire" d="M376 186 L410 140" />
    <g class="box"><rect x="410" y="20" width="240" height="206" rx="14" /></g>
    <text x="424" y="44" class="svg-sub">DNS zone: example.com</text>
    <text x="424" y="62" class="svg-tiny">at your DNS provider</text>
    <text x="424" y="96" class="svg-tiny pre rec">www    A    51.140.2.9</text>
    <text x="424" y="112" class="svg-tiny pre">       (yours, not touched)</text>
    <text x="424" y="142" class="svg-tiny pre rec cm-line" data-r="a"></text>
    <text x="424" y="164" class="svg-tiny pre rec cm-line" data-r="txt">a-shop TXT  owner=prod</text>`
  const q = (s: string) => svg.querySelector(s) as SVGElement
  const rec = (k: string) => q(`[data-r="${k}"]`)
  const toDns = () => packet(svg, [{ x: 220, y: 96 }, { x: 288, y: 186 }, { x: 376, y: 186 }], 1000)
  const toZone = () => packet(svg, [{ x: 376, y: 186 }, { x: 424, y: 150 }], 700)
  const aRecord = (ip: string) => (rec('a').textContent = `shop   A    ${ip}`)

  return autoplay(lab, async (pause) => {
    q('[data-k=ing]').classList.add('show')
    q('[data-k=addr]').textContent = 'address: <pending>'
    for (const k of ['a', 'txt']) rec(k).classList.remove('show', 'gone', 'new')
    status(lab, 'no record', 'amber')
    caption(lab, 'You apply an Ingress for shop.example.com. Nobody has created a DNS record for it.')
    if (!(await pause(2200))) return
    q('[data-k=addr]').textContent = 'address: 20.81.4.17'
    caption(lab, "The ingress controller's load balancer gives it a public address.")
    if (!(await pause(1800))) return
    caption(lab, 'ExternalDNS, watching Ingresses, sees a host name with an address and no record for it in the zone…')
    await toDns()
    if (!(await pause(400))) return
    await toZone()
    aRecord('20.81.4.17')
    rec('a').classList.add('show', 'new')
    rec('txt').classList.add('show', 'new')
    status(lab, 'record created', 'teal')
    caption(lab, '…so it creates the A record, plus a TXT record saying this cluster owns it. Your www record is left alone.')
    if (!(await pause(3600))) return

    rec('a').classList.remove('new')
    rec('txt').classList.remove('new')
    q('[data-k=addr]').textContent = 'address: 20.62.9.140'
    status(lab, 'out of date', 'amber')
    caption(lab, 'The load balancer is recreated and gets a new IP. The record is now wrong…')
    if (!(await pause(2200))) return
    await toDns()
    await toZone()
    aRecord('20.62.9.140')
    rec('a').classList.add('new')
    status(lab, 'record updated', 'teal')
    caption(lab, '…until ExternalDNS checks again, within a minute by default, and updates it. No ticket, no forgotten DNS change.')
    if (!(await pause(3600))) return

    rec('a').classList.remove('new')
    q('[data-k=ing]').classList.remove('show')
    caption(lab, 'Delete the Ingress…')
    if (!(await pause(1400))) return
    await packet(svg, [{ x: 288, y: 186 }, { x: 376, y: 186 }, { x: 424, y: 150 }], 900)
    rec('a').classList.add('gone')
    rec('txt').classList.add('gone')
    status(lab, 'record removed', 'teal')
    caption(lab, '…and with --policy=sync, its records go too. With upsert-only, they would stay.')
    await pause(3800)
  })
}
