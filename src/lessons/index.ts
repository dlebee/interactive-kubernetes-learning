import type { Lesson, NavItem, NavSection } from './types.ts'
import { home } from './home.ts'
import { intro } from './intro.ts'
import { pod } from './pod.ts'
import { cluster } from './cluster.ts'
import { kubectl } from './kubectl.ts'
import { brand } from './brand.ts'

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
      {
        title: 'Why Kubernetes?',
        lesson: intro,
        blurb: 'Containers are great. Running hundreds of them by hand is not.',
      },
    ],
  },
  {
    title: 'Core concepts',
    items: [
      {
        title: 'Pods',
        lesson: pod,
        blurb: 'The smallest thing Kubernetes runs: one or more containers sharing a network.',
        children: [{ title: 'Init containers' }, { title: 'Probes & health checks' }, { title: 'Resources & limits' }],
      },
      {
        title: 'The Cluster',
        lesson: cluster,
        blurb: 'Worker nodes, the control plane, and how Pods get scheduled.',
        children: [{ title: 'Namespaces' }, { title: 'Labels & selectors' }],
      },
      {
        title: 'kubectl',
        lesson: kubectl,
        blurb: 'Talk to the cluster, imperatively and declaratively.',
      },
    ],
  },
  {
    title: 'Workloads',
    items: [
      { title: 'ReplicaSets' },
      { title: 'Deployments', children: [{ title: 'Rolling updates' }, { title: 'Rollbacks' }] },
      { title: 'StatefulSets' },
      { title: 'DaemonSets' },
      { title: 'Jobs & CronJobs' },
    ],
  },
  {
    title: 'Networking',
    items: [{ title: 'Services' }, { title: 'DNS & service discovery' }, { title: 'Ingress' }],
  },
  {
    title: 'Configuration',
    items: [{ title: 'ConfigMaps' }, { title: 'Secrets' }],
  },
  {
    title: 'Storage',
    items: [{ title: 'Volumes' }, { title: 'PersistentVolumes & claims' }],
  },
  {
    title: 'Scaling & operations',
    items: [{ title: 'Autoscaling' }, { title: 'RBAC' }, { title: 'Helm' }],
  },
]

export const brandPage: Lesson = brand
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
