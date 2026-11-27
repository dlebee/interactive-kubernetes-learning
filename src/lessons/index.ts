import type { Lesson, NavItem, NavSection } from './types.ts'
import { home } from './home.ts'
import { intro } from './intro.ts'
import { pod } from './pod.ts'
import { cluster } from './cluster.ts'
import { kubectl } from './kubectl.ts'
import { styleGuide } from './styleguide.ts'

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
        title: 'The Cluster',
        lesson: cluster,
        blurb: 'Nodes, the control plane, and desired state.',
      },
      {
        title: 'kubectl',
        lesson: kubectl,
        blurb: 'Talk to the cluster, imperatively and declaratively.',
      },
      {
        title: 'Pods',
        lesson: pod,
        blurb: 'The smallest thing Kubernetes runs: one or more containers sharing a network.',
      },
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
