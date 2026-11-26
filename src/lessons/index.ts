import type { Lesson } from './types.ts'
import { intro } from './intro.ts'
import { pod } from './pod.ts'
import { cluster } from './cluster.ts'
import { kubectl } from './kubectl.ts'
import { brand } from './brand.ts'

/** Ordered lesson list. Add new lessons here; `soon` ones appear greyed-out in the nav. */
export const lessons: Lesson[] = [
  intro,
  pod,
  cluster,
  kubectl,
  { id: 'deployments', title: 'Deployments & ReplicaSets', section: 'Keeping things alive', num: '05', soon: true },
  { id: 'services', title: 'Services & networking', section: 'Keeping things alive', num: '06', soon: true },
  { id: 'config', title: 'ConfigMaps & Secrets', section: 'Keeping things alive', num: '07', soon: true },
]

export const brandPage: Lesson = brand
