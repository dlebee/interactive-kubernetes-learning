import type { Lesson } from './types.ts'
import { intro } from './intro.ts'
import { cluster } from './cluster.ts'
import { kubectl } from './kubectl.ts'
import { pod } from './pod.ts'
import { labels } from './labels.ts'
import { deployment } from './deployment.ts'
import { service } from './service.ts'
import { namespace } from './namespace.ts'
import { configMap } from './configmap.ts'
import { secret } from './secret.ts'
import { daemonSet } from './daemonset.ts'
import { statefulSet } from './statefulset.ts'
import { jobs } from './jobs.ts'
import { traffic } from './traffic.ts'
import { nodePort } from './nodeport.ts'
import { loadBalancer } from './loadbalancer.ts'
import { ingress } from './ingress.ts'
import { gateway } from './gateway.ts'
import { externalDns } from './externaldns.ts'
import { pvc } from './pvc.ts'
import { storageClass } from './storageclass.ts'
import { nodeSelector } from './nodeselector.ts'
import { nodeAffinity } from './nodeaffinity.ts'
import { podAffinity } from './podaffinity.ts'
import { taints } from './taints.ts'
import { helm } from './helm.ts'
import { gitops } from './gitops.ts'
import { argocd } from './argocd.ts'
import { serviceAccount } from './serviceaccount.ts'
import { rbac } from './rbac.ts'
import { networkPolicy } from './networkpolicy.ts'
import { securityContext } from './seccontext.ts'
import { oidcIssuer } from './oidc.ts'
import { probes } from './probes.ts'
import { resources } from './resources.ts'
import { hpa, vpa } from './autoscaling.ts'
import { monitoring } from './monitoring.ts'
import { crd } from './crd.ts'
import { controllers } from './controllers.ts'
import { webhooks } from './hooks.ts'
import { addons } from './addons.ts'
import { cliLook, cliTroubleshoot } from './cli.ts'
import { upgrades } from './maintenance.ts'
import { aksZones } from './aks.ts'
import { doks } from './doks.ts'
import { tools } from './tools.ts'

const to = (l: Lesson) => `#/${l.id}`

/** A link around part of the picture, with a tooltip-style title. */
const link = (l: Lesson, inner: string) => `<a href="${to(l)}"><title>${l.title}</title>${inner}</a>`

/** One worker node with three Pods. */
function node(x: number, n: number, pods: [Lesson, string, string][]): string {
  return `
    <rect class="node" x="${x}" y="214" width="168" height="86" rx="12" />
    <text class="xs" x="${x + 12}" y="233">node ${n}</text>
    ${link(resources, `<rect class="bar" x="${x + 96}" y="226" width="60" height="7" rx="3.5" /><rect class="bar-fill" x="${x + 96}" y="226" width="${[38, 46, 30][n - 1]}" height="7" rx="3.5" />`)}
    ${pods
      .map(([l, cls, label], i) =>
        link(
          l,
          `<rect class="pod ${cls}" x="${x + 12 + i * 50}" y="244" width="44" height="34" rx="8" />
           <text class="m c" x="${x + 34 + i * 50}" y="265">${label}</text>`,
        ),
      )
      .join('')}`
}

/** The hero picture: one cluster, with every part of the course in its place. */
function picture(): string {
  const web: [Lesson, string, string] = [deployment, 'web', 'web']
  const agent: [Lesson, string, string] = [daemonSet, 'agent', 'agent']
  return `
  <svg class="hm" viewBox="0 0 760 446" role="img" aria-label="A map of the course: you send desired state with kubectl, Helm or Git to the control plane. It places Pods on worker nodes. Users reach them through a load balancer, an ingress or gateway, and a Service. Pods use ConfigMaps, Secrets and disks, and are watched by monitoring and an autoscaler. RBAC, network policies and ServiceAccounts secure it, on any cloud.">
    <defs>
      <marker id="hm-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" class="head" />
      </marker>
    </defs>

    <!-- you -->
    <rect class="card" x="16" y="24" width="152" height="100" rx="12" />
    <circle class="ink" cx="36" cy="46" r="8" />
    <path class="ink" d="M24 70q12-15 24 0" />
    <text class="t" x="58" y="56">You</text>
    ${link(kubectl, `<text class="m" x="28" y="90">$ kubectl apply</text>`)}
    ${link(helm, `<text class="m" x="28" y="106">$ helm upgrade</text>`)}
    ${link(gitops, `<text class="m" x="28" y="122">$ git push</text>`)}

    <path class="arrow" d="M172 72H244" marker-end="url(#hm-arr)" />
    <text class="xs c" x="208" y="64">desired state</text>
    <text class="xs c" x="208" y="88">(YAML)</text>

    <!-- control plane -->
    ${link(cluster, `<rect class="cp" x="250" y="16" width="300" height="114" rx="14" /><text class="t" x="266" y="40">Control plane</text>`)}
    ${[
      [cluster, 'API server'],
      [cluster, 'etcd'],
      [nodeSelector, 'scheduler'],
      [controllers, 'controllers'],
    ]
      .map(([l, name], i) =>
        link(
          l as Lesson,
          `<rect class="mini" x="${262 + i * 70}" y="54" width="66" height="30" rx="7" /><text class="xs c ink-t" x="${295 + i * 70}" y="73">${name}</text>`,
        ),
      )
      .join('')}
    <text class="xs" x="266" y="112">stores what you want, and keeps making it true</text>

    <!-- users and the way in -->
    ${link(traffic, `<rect class="card" x="600" y="24" width="144" height="100" rx="12" />
      <circle class="ink" cx="672" cy="56" r="17" /><ellipse class="ink" cx="672" cy="56" rx="7" ry="17" /><path class="ink" d="M655 56h34" />
      <text class="t c" x="672" y="98">Users</text><text class="xs c" x="672" y="114">from the internet</text>`)}
    <path class="arrow" d="M672 126V146" marker-end="url(#hm-arr)" />
    ${link(loadBalancer, `<rect class="card" x="600" y="150" width="144" height="32" rx="9" /><text class="s c ink-t" x="672" y="171">Load balancer</text>`)}
    <path class="arrow" d="M672 184V202" marker-end="url(#hm-arr)" />
    ${link(ingress, `<rect class="card" x="600" y="206" width="144" height="32" rx="9" /><text class="s c ink-t" x="672" y="227">Ingress</text>`)}
    ${link(gateway, `<text class="xs c" x="672" y="256">or Gateway API ›</text>`)}
    ${link(externalDns, `<text class="xs c" x="672" y="272">+ DNS records ›</text>`)}

    <!-- the cluster -->
    <rect class="cluster" x="16" y="146" width="564" height="240" rx="16" />
    <text class="xs" x="30" y="166">cluster · namespace <tspan class="mono">shop</tspan></text>
    <path class="arrow" d="M262 132V208" marker-end="url(#hm-arr)" />
    <text class="xs" x="254" y="190" text-anchor="end">places Pods</text>

    ${link(service, `<rect class="svc" x="280" y="158" width="140" height="28" rx="14" /><text class="s c ink-t" x="350" y="177">Service: web</text>`)}
    <path class="wire" d="M598 222C540 222 480 172 424 172" marker-end="url(#hm-arr)" />

    ${node(30, 1, [web, web, agent])}
    ${node(212, 2, [web, [statefulSet, 'db', 'db'], agent])}
    ${node(394, 3, [web, [jobs, 'job', 'job'], agent])}
    ${[64, 114, 246, 428].map((x) => `<path class="wire thin" d="M350 188L${x} 243" />`).join('')}

    <!-- what Pods use -->
    ${link(configMap, `<rect class="chip" x="30" y="322" width="92" height="26" rx="7" /><text class="m c" x="76" y="339">ConfigMap</text>`)}
    ${link(secret, `<rect class="chip" x="128" y="322" width="66" height="26" rx="7" /><text class="m c" x="161" y="339">Secret</text>`)}
    <text class="xs" x="30" y="370">settings as env vars or files</text>

    <path class="arrow" d="M296 280V318" />
    ${link(pvc, `<path class="disk" d="M276 324v22a20 6 0 0 0 40 0v-22" /><ellipse class="disk" cx="296" cy="324" rx="20" ry="6" />
      <text class="s ink-t" x="324" y="333">PVC → disk</text><text class="xs" x="324" y="349">outlives the Pod</text>`)}

    ${link(hpa, `<rect class="chip" x="420" y="322" width="138" height="26" rx="7" /><text class="m c" x="489" y="339">web: 3 → 5 ⇡</text>`)}
    <text class="xs c" x="489" y="370">autoscaler adds replicas</text>

    <!-- watching it -->
    <path class="wire" d="M562 268C590 268 588 318 598 318" marker-end="url(#hm-arr)" />
    ${link(monitoring, `<rect class="card" x="600" y="290" width="144" height="96" rx="12" />
      <text class="t" x="614" y="314">Monitoring</text>
      <path class="spark" d="M614 360l14-12 12 6 14-20 12 10 14-16 14 8 14-8" />
      <text class="xs" x="614" y="376">metrics · logs · traces</text>`)}

    <!-- around it all -->
    ${link(rbac, `<path class="shield" d="M30 404l10-4 10 4v8c0 7-5 11-10 13-5-2-10-6-10-13z" /><text class="s ink-t" x="58" y="420">RBAC</text>`)}
    ${link(networkPolicy, `<text class="s ink-t" x="104" y="420">Network policies</text>`)}
    ${link(serviceAccount, `<text class="s ink-t" x="222" y="420">ServiceAccounts</text>`)}
    ${link(oidcIssuer, `<text class="s ink-t" x="332" y="420">OAuth2 issuer</text>`)}
    ${link(aksZones, `<path class="cloud" d="M560 422h-8a8 8 0 0 1 1-16 11 11 0 0 1 21 3 7 7 0 0 1 0 13z" /><text class="s ink-t" x="584" y="420">AKS</text>`)}
    ${link(doks, `<text class="s ink-t" x="620" y="420">DigitalOcean</text>`)}
  </svg>`
}

type Panel = { title: string; icon: string; color: string; text: string; links: [string, Lesson][] }

const ICONS = {
  cluster: '<rect x="11" y="4" width="14" height="9" rx="2"/><path d="M18 13v4M7 17h22"/><rect x="3" y="21" width="9" height="10" rx="2"/><rect x="14" y="21" width="9" height="10" rx="2"/><rect x="25" y="21" width="8" height="10" rx="2"/>',
  pod: '<rect x="5" y="5" width="26" height="26" rx="6"/><rect x="10" y="11" width="7" height="14" rx="2"/><rect x="19" y="11" width="7" height="14" rx="2"/>',
  key: '<circle cx="12" cy="18" r="6"/><path d="M18 18h13M26 18v5M30 18v4"/>',
  stack: '<rect x="4" y="13" width="22" height="16" rx="3"/><path d="M9 9h19a3 3 0 0 1 3 3v13M14 5h17"/>',
  door: '<path d="M4 18h16M14 12l6 6-6 6"/><rect x="22" y="5" width="10" height="26" rx="2"/>',
  disk: '<ellipse cx="18" cy="9" rx="12" ry="4"/><path d="M6 9v18c0 2.2 5.4 4 12 4s12-1.8 12-4V9M6 18c0 2.2 5.4 4 12 4s12-1.8 12-4"/>',
  pin: '<path d="M18 32s-9-9-9-16a9 9 0 0 1 18 0c0 7-9 16-9 16z"/><circle cx="18" cy="16" r="3.5"/>',
  git: '<circle cx="9" cy="8" r="3.5"/><circle cx="9" cy="28" r="3.5"/><circle cx="27" cy="14" r="3.5"/><path d="M9 11.5v13M27 17.5c0 6-8 5-15 9"/>',
  shield: '<path d="M18 4l12 4v9c0 8-6 13-12 15-6-2-12-7-12-15V8z"/><path d="M13 18l4 4 7-8"/>',
  pulse: '<path d="M3 19h7l3-8 5 15 4-11 3 4h8"/>',
  puzzle: '<path d="M6 12h6a3 3 0 1 1 6 0h6v6a3 3 0 1 1 0 6v6H6V24a3 3 0 1 0 0-6z"/>',
  term: '<rect x="3" y="6" width="30" height="24" rx="4"/><path d="M9 14l5 4-5 4M17 23h9"/>',
}

const PANELS: Panel[] = [
  { title: 'Why and how', icon: ICONS.cluster, color: 'var(--helm-blue)', text: 'Hundreds of containers, many machines: you say what you want, the cluster makes it so.', links: [['Why Kubernetes?', intro], ['The cluster', cluster], ['kubectl', kubectl]] },
  { title: 'The building blocks', icon: ICONS.pod, color: 'var(--pod-teal)', text: 'Pods run your containers, Deployments keep them going, Services give them a name.', links: [['Pods', pod], ['Deployments', deployment], ['Services', service], ['Labels', labels], ['Namespaces', namespace]] },
  { title: 'Settings & secrets', icon: ICONS.key, color: 'var(--signal-amber)', text: 'Keep config out of the image and hand it to Pods as env vars or files.', links: [['ConfigMaps', configMap], ['Secrets', secret]] },
  { title: 'Kinds of workloads', icon: ICONS.stack, color: 'var(--nebula-violet)', text: 'Stateless apps, one agent per node, databases, and work that finishes.', links: [['Deployments', deployment], ['DaemonSets', daemonSet], ['StatefulSets', statefulSet], ['Jobs', jobs]] },
  { title: 'Getting traffic in', icon: ICONS.door, color: 'var(--helm-blue)', text: 'From a port on every node to one address with rules for every app.', links: [['Overview', traffic], ['NodePort', nodePort], ['LoadBalancer', loadBalancer], ['Ingress', ingress], ['Gateway API', gateway], ['ExternalDNS', externalDns]] },
  { title: 'Storage', icon: ICONS.disk, color: 'var(--pod-teal)', text: 'Disks that outlive Pods, and who creates them.', links: [['PVCs', pvc], ['StorageClasses', storageClass]] },
  { title: 'Where Pods run', icon: ICONS.pin, color: 'var(--signal-amber)', text: 'Steer Pods to the right nodes, keep them apart, or keep them away.', links: [['Node selectors', nodeSelector], ['Node affinity', nodeAffinity], ['Pod affinity', podAffinity], ['Taints', taints]] },
  { title: 'Shipping it', icon: ICONS.git, color: 'var(--nebula-violet)', text: 'Package apps as charts, and let Git be the source of truth.', links: [['Helm', helm], ['GitOps', gitops], ['Argo CD', argocd]] },
  { title: 'Security', icon: ICONS.shield, color: 'var(--crash-red)', text: 'Who may do what, who may talk to whom, and Pods with no stored secrets.', links: [['ServiceAccounts', serviceAccount], ['RBAC', rbac], ['Network policies', networkPolicy], ['Security context', securityContext], ['OAuth2 issuer', oidcIssuer]] },
  { title: 'Healthy & right-sized', icon: ICONS.pulse, color: 'var(--pod-teal)', text: 'Probes, requests and limits, autoscaling, and seeing what happens.', links: [['Probes', probes], ['Requests & limits', resources], ['HPA', hpa], ['VPA', vpa], ['Monitoring', monitoring]] },
  { title: 'Extending it', icon: ICONS.puzzle, color: 'var(--helm-blue)', text: 'New kinds of objects, your own controllers, and add-ons.', links: [['CRDs', crd], ['Controllers', controllers], ['Webhooks', webhooks], ['Add-ons', addons]] },
  { title: 'Day-to-day', icon: ICONS.term, color: 'var(--nebula-violet)', text: 'The commands you run, fixing what breaks, upgrades and clouds.', links: [['CLI', cliLook], ['Troubleshooting', cliTroubleshoot], ['Upgrades', upgrades], ['Tools', tools], ['AKS', aksZones], ['DOKS', doks]] },
]

function panels(): string {
  return PANELS.map(
    (p, i) => `
    <section class="hm-panel" style="--c:${p.color}">
      <div class="hm-panel-head">
        <span class="hm-num">${i + 1}</span>
        <svg viewBox="0 0 36 36" width="30" height="30" aria-hidden="true">${p.icon}</svg>
        <h3>${p.title}</h3>
      </div>
      <p>${p.text}</p>
      <div class="hm-links">${p.links.map(([t, l]) => `<a href="${to(l)}">${t}</a>`).join('')}</div>
    </section>`,
  ).join('')
}

/** The poster at the top of the home page. */
export function heroMap(): string {
  return `
  <figure class="hero-map">
    <figcaption class="hero-map-head">
      <span class="eyebrow">The whole course on one page</span>
      <strong>Kubernetes, <span class="grad-text">explained visually</span></strong>
      <span class="hero-map-hint">Click any part to jump to its lesson.</span>
    </figcaption>
    <div class="hero-map-scroll">${picture()}</div>
    <div class="hm-panels">${panels()}</div>
  </figure>`
}
