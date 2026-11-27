import type { Lesson, NavItem, NavSection } from './types.ts'
import { home } from './home.ts'
import { intro } from './intro.ts'
import { pod } from './pod.ts'
import { cluster } from './cluster.ts'
import { kubectl } from './kubectl.ts'
import { deployment } from './deployment.ts'
import { labels } from './labels.ts'
import { service } from './service.ts'
import { traffic } from './traffic.ts'
import { configMap } from './configmap.ts'
import { secret } from './secret.ts'
import { pvc } from './pvc.ts'
import { storageClass } from './storageclass.ts'
import { daemonSet } from './daemonset.ts'
import { statefulSet } from './statefulset.ts'
import { nodeSelector } from './nodeselector.ts'
import { nodeAffinity } from './nodeaffinity.ts'
import { podAffinity } from './podaffinity.ts'
import { resources } from './resources.ts'
import { namespace } from './namespace.ts'
import { serviceAccount } from './serviceaccount.ts'
import { rbac } from './rbac.ts'
import { networkPolicy } from './networkpolicy.ts'
import { crd } from './crd.ts'
import { addons, metricsServer, ingressControllers, gatewayImpls, sidecarAddons } from './addons.ts'
import { certManager } from './certmanager.ts'
import { helm, helmDiff } from './helm.ts'
import { gitops } from './gitops.ts'
import { argocd } from './argocd.ts'
import { argoTopology } from './argotopology.ts'
import { upgrades, addonVersions } from './maintenance.ts'
import { controllers, controllerGo, controllerTs, metacontroller } from './controllers.ts'
import { cliLook, cliChange, cliInside, cliNodes, cliContexts, cliTroubleshoot } from './cli.ts'
import { jobs } from './jobs.ts'
import { tools } from './tools.ts'
import { monitoring, monitoringTools } from './monitoring.ts'
import { probes, initContainers } from './probes.ts'
import { finalizers, controllerFinalizers, webhooks } from './hooks.ts'
import { ingress } from './ingress.ts'
import { loadBalancer } from './loadbalancer.ts'
import { nodePort } from './nodeport.ts'
import { gateway } from './gateway.ts'
import { externalDns } from './externaldns.ts'
import { styleGuide } from './styleguide.ts'
import { securityContext } from './seccontext.ts'
import { hpa, vpa } from './autoscaling.ts'
import { taints } from './taints.ts'
import { aksZones, aksDisks, aksNetwork, aksWorkloadId } from './aks.ts'
import { doks } from './doks.ts'
import { oidcIssuer, oidcVault, oidcGithub } from './oidc.ts'

/**
 * The sidebar, and the order of the course. To add a lesson: write it in
 * src/lessons/, then set `lesson` on its entry here. Entries without a
 * `lesson` are planned topics and show up muted in the nav.
 */
export const nav: NavSection[] = [
  {
    title: 'Getting started',
    items: [
      { title: 'Introduction', lesson: home },
      { title: 'Why Kubernetes?', lesson: intro, blurb: 'Containers are great. Running hundreds of them by hand is not.' },
    ],
  },
  {
    title: 'Core concepts',
    items: [
      { title: 'The Cluster', lesson: cluster, blurb: 'Nodes, the control plane, and desired state.' },
      { title: 'kubectl', lesson: kubectl, blurb: 'Talk to the cluster, imperatively and declaratively.' },
      { title: 'Pods', lesson: pod, blurb: 'The smallest thing Kubernetes runs: one or more containers sharing a network.' },
      { title: 'Labels & annotations', lesson: labels, blurb: 'Tag things so you can find them, and leave notes.' },
      { title: 'Deployments', lesson: deployment, blurb: 'Keep Pods running, and update them without downtime.' },
      { title: 'Services', lesson: service, blurb: 'A stable internal name that finds Pods by label.' },
      { title: 'Namespaces', lesson: namespace, blurb: 'Split one cluster into smaller, named spaces.' },
    ],
  },
  {
    title: 'Configuration & secrets',
    items: [
      { title: 'ConfigMaps', lesson: configMap, blurb: 'Settings in their own object, used as env vars or files.' },
      { title: 'Secrets', lesson: secret, blurb: 'Like ConfigMaps, for passwords and keys. Base64 is not encryption.' },
    ],
  },
  {
    title: 'Workloads',
    items: [
      { title: 'Deployments', lesson: deployment, blurb: 'Keep Pods running, and update them without downtime.' },
      { title: 'DaemonSets', lesson: daemonSet, blurb: 'One Pod on every node, for agents like log collectors.' },
      { title: 'StatefulSets', lesson: statefulSet, blurb: 'Stable names and a disk per Pod, for databases.' },
      { title: 'Jobs & CronJobs', lesson: jobs, blurb: 'Work that finishes, once or on a schedule.' },
    ],
  },
  {
    title: 'CLI',
    items: [
      { title: 'Looking around', lesson: cliLook, blurb: 'get, -o wide, label selectors, top, describe, logs, events.' },
      { title: 'Changing things', lesson: cliChange, blurb: 'scale, rollout, set image, diff and dry runs.' },
      { title: 'Getting inside a Pod', lesson: cliInside, blurb: 'exec, port-forward, cp and debug.' },
      { title: 'Working with nodes', lesson: cliNodes, blurb: 'top, cordon, drain and uncordon.' },
      { title: 'Switching clusters', lesson: cliContexts, blurb: 'kubeconfig contexts, kubectx and kubens.' },
      { title: 'Troubleshooting', lesson: cliTroubleshoot, blurb: 'Pending, ImagePullBackOff, CrashLoopBackOff, OOMKilled and more.' },
    ],
  },
  {
    title: 'Getting traffic in',
    items: [
      { title: 'Introduction', lesson: traffic, blurb: 'Services are internal. NodePort, LoadBalancer, Ingress and Gateway API let users in.' },
      { title: 'NodePort Service', lesson: nodePort, blurb: 'The same port on every worker node.' },
      { title: 'LoadBalancer Service', lesson: loadBalancer, blurb: 'One line in a Service, and your cloud gives it a public address.' },
      { title: 'Ingress', lesson: ingress, blurb: 'Rules, a controller that follows them, and the path of a request.' },
      { title: 'Gateway API', lesson: gateway, blurb: 'The successor to Ingress, split into pieces different teams can own.' },
      { title: 'ExternalDNS', lesson: externalDns, blurb: 'DNS records written for you from Services, Ingresses and routes.' },
    ],
  },
  {
    title: 'Storage',
    items: [
      { title: 'PersistentVolumeClaims', lesson: pvc, blurb: 'Storage that outlives your Pods, and a database that keeps its data.' },
      { title: 'StorageClasses', lesson: storageClass, blurb: 'What kind of disk, who creates it, and what happens when you delete it.' },
    ],
  },
  {
    title: 'Where Pods run',
    items: [
      { title: 'Node selectors', lesson: nodeSelector, blurb: 'Label your nodes, and say "only on nodes with a GPU".' },
      { title: 'Node affinity', lesson: nodeAffinity, blurb: 'Required and preferred rules, and "anywhere but there".' },
      { title: 'Pod affinity & anti-affinity', lesson: podAffinity, blurb: 'Keep replicas apart, or keep related Pods together.' },
    ],
  },
  {
    title: 'Helm',
    items: [
      {
        title: 'Helm charts',
        lesson: helm,
        blurb: 'Charts as classes, values as constructor arguments, releases as instances.',
        children: [{ title: 'helm diff (what-if)', lesson: helmDiff }],
      },
    ],
  },
  {
    title: 'GitOps',
    items: [
      { title: 'GitOps', lesson: gitops, blurb: 'Git holds the desired state; an agent in the cluster keeps it true.' },
      {
        title: 'Argo CD',
        lesson: argocd,
        blurb: 'Installing it, its parts, and an Application.',
        children: [{ title: 'Topologies', lesson: argoTopology, blurb: 'Standalone, hub and spoke, or one per cluster.' }],
      },
    ],
  },
  {
    title: 'Advanced topics',
    items: [
      { title: 'Requests & limits', lesson: resources, blurb: 'Allocatable, overcommitting, OOMKilled vs. throttled, and the cascade without limits.' },
      { title: 'Probes', lesson: probes, blurb: 'Startup, liveness and readiness, and slow starters.' },
      { title: 'Init containers', lesson: initContainers, blurb: 'Work before the app starts, and native sidecars.' },
      { title: 'Taints & tolerations', lesson: taints, blurb: 'Keep Pods away from a node, unless they tolerate it.' },
      { title: 'Custom resources (CRDs)', lesson: crd, blurb: 'Teach Kubernetes new kinds of objects, and the operators behind them.' },
      { title: 'Finalizers', lesson: finalizers, blurb: 'Making deletion wait until something says "done".' },
      {
        title: 'Writing a controller',
        lesson: controllers,
        blurb: 'The reconcile loop, and the same controller built three ways.',
        children: [
          { title: 'In Go (Kubebuilder)', lesson: controllerGo },
          { title: 'In TypeScript', lesson: controllerTs },
          { title: 'With Metacontroller', lesson: metacontroller },
          { title: 'Finalizers in a controller', lesson: controllerFinalizers },
        ],
      },
      { title: 'Admission webhooks', lesson: webhooks, blurb: 'Changing or refusing objects before they are saved.' },
      {
        title: 'Cluster as an OAuth2 issuer',
        lesson: oidcIssuer,
        blurb: 'OIDC federation: clouds and other services trust your cluster\'s tokens, so Pods need no stored secret.',
        children: [
          { title: 'Example: Vault / OpenBao', lesson: oidcVault, blurb: 'Pods log in to Vault with their token, in any environment.' },
          { title: 'Example: GitHub Actions', lesson: oidcGithub, blurb: 'The other way round: deploy from GitHub with no stored kubeconfig.' },
        ],
      },
      {
        title: 'Add-ons',
        lesson: addons,
        blurb: 'Software you install into the cluster to give it new abilities.',
        children: [
          { title: 'Ingress controllers', lesson: ingressControllers, blurb: 'Installable vs. managed by your cloud.' },
          { title: 'Gateway API implementations', lesson: gatewayImpls, blurb: 'Installable vs. managed by your cloud.' },
          { title: 'Sidecar add-ons', lesson: sidecarAddons, blurb: 'Dapr, service meshes, Vault and more, injected next to your app.' },
          { title: 'cert-manager', lesson: certManager, blurb: "HTTPS certificates from Let's Encrypt, ordered and renewed for you." },
          { title: 'metrics-server', lesson: metricsServer, blurb: 'Live CPU and memory usage, for kubectl top and autoscaling.' },
        ],
      },
    ],
  },
  {
    title: 'Security',
    items: [
      { title: 'ServiceAccounts', lesson: serviceAccount, blurb: 'The identity a Pod uses to talk to the API server.' },
      { title: 'RBAC', lesson: rbac, blurb: 'Role, ClusterRole, RoleBinding and ClusterRoleBinding, and cluster vs. namespace admins.' },
      { title: 'Network policies', lesson: networkPolicy, blurb: 'Who may talk to whom, once a cluster is shared.' },
      { title: 'Security context', lesson: securityContext, blurb: 'What a container may do on its node, and Pod Security Standards.' },
    ],
  },
  {
    title: 'Autoscaling',
    items: [
      { title: 'Horizontal Pod Autoscaler', lesson: hpa, blurb: 'More replicas when busy, fewer when quiet.' },
      { title: 'Vertical Pod Autoscaler', lesson: vpa, blurb: 'Right-sized requests, recommended or applied.' },
    ],
  },
  {
    title: 'Monitoring',
    items: [
      { title: 'Metrics, logs and traces', lesson: monitoring, blurb: 'The three kinds of data, and how they flow.' },
      { title: 'Monitoring tools', lesson: monitoringTools, blurb: 'Prometheus, Grafana, Loki, Alloy, OpenTelemetry, Datadog and more.' },
    ],
  },
  {
    title: 'Useful tools',
    items: [{ title: 'Known tools', lesson: tools, blurb: 'k8s-buddy, k9s, Freelens, Lens and Aptakube, free and paid.' }],
  },
  {
    title: 'Maintenance',
    items: [
      { title: 'Kubernetes upgrades', lesson: upgrades, blurb: 'Versions, cloud support windows, and the upgrade order.' },
      { title: 'Keeping add-ons compatible', lesson: addonVersions, blurb: 'Compatibility ranges, removed APIs, and a safe order.' },
    ],
  },
  {
    title: 'Cloud providers',
    items: [
      {
        title: 'Azure (AKS)',
        children: [
          { title: 'Zones & disks', lesson: aksZones, blurb: 'Availability zones, and LRS vs. ZRS disks.' },
          { title: 'Disk speed & node sizes', lesson: aksDisks, blurb: 'IOPS, VM limits, disks per node, and picking a size.' },
          { title: 'IPs & DNS', lesson: aksNetwork, blurb: 'DNS labels for public IPs, and running out of addresses.' },
          { title: 'Workload ID', lesson: aksWorkloadId, blurb: 'Pods signing in to Azure with no stored secret, through Entra ID.' },
        ],
      },
      { title: 'DigitalOcean (DOKS)', lesson: doks, blurb: 'Volumes and Pods per node, surge upgrades, and load balancers.' },
    ],
  },
]

export const styleGuidePage: Lesson = styleGuide
export const homePage: Lesson = home

/** Depth-first list of every nav entry, with its nesting depth. */
export function flatNav(): { item: NavItem; depth: number; section: string }[] {
  const out: { item: NavItem; depth: number; section: string }[] = []
  const walk = (items: NavItem[], depth: number, section: string) => {
    for (const item of items) {
      out.push({ item, depth, section })
      if (item.children) walk(item.children, depth + 1, section)
    }
  }
  for (const s of nav) walk(s.items, 0, s.title)
  return out
}

/** Written lessons in course order, used for prev/next and routing. */
export const lessons: Lesson[] = flatNav()
  .map((e) => e.item.lesson)
  .filter((l): l is Lesson => !!l)
  .filter((l, i, all) => all.indexOf(l) === i) // a lesson listed twice keeps its first place
