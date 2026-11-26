/**
 * A tiny in-browser "cluster" used by the labs. It is not Kubernetes, just enough
 * behaviour to make the concepts tangible: nodes, scheduling, bare pods.
 */

export interface SimContainer {
  name: string
  image: string
  env: Record<string, string>
  port?: number
}

export interface SimPod {
  name: string
  node: string | null
  status: 'Pending' | 'ContainerCreating' | 'Running' | 'Terminating'
  containers: SimContainer[]
  createdAt: number
  /** true when created with `kubectl apply` (has the last-applied annotation) */
  applied: boolean
  ip: string
}

export interface SimNode {
  name: string
  ready: boolean
}

export type Listener = () => void

export class SimCluster {
  nodes: SimNode[] = []
  pods: SimPod[] = []
  private listeners = new Set<Listener>()
  private timers = new Set<number>()
  private ipCounter = 4

  constructor(nodeCount = 2) {
    for (let i = 1; i <= nodeCount; i++) this.nodes.push({ name: `worker-${i}`, ready: true })
  }

  on(fn: Listener): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  private emit() {
    this.listeners.forEach((l) => l())
  }
  private later(ms: number, fn: () => void) {
    const t = window.setTimeout(() => {
      this.timers.delete(t)
      fn()
      this.emit()
    }, ms)
    this.timers.add(t)
  }
  dispose() {
    this.timers.forEach(clearTimeout)
    this.timers.clear()
    this.listeners.clear()
  }

  getPod(name: string) {
    return this.pods.find((p) => p.name === name)
  }

  /** The scheduler: pick the ready node with the fewest pods. */
  private pickNode(): string | null {
    const ready = this.nodes.filter((n) => n.ready)
    if (!ready.length) return null
    const load = (n: SimNode) => this.pods.filter((p) => p.node === n.name).length
    return ready.sort((a, b) => load(a) - load(b))[0].name
  }

  createPod(name: string, containers: SimContainer[], applied: boolean): SimPod {
    const pod: SimPod = {
      name,
      node: null,
      status: 'Pending',
      containers,
      createdAt: Date.now(),
      applied,
      ip: `10.244.${(this.ipCounter % 3) + 1}.${this.ipCounter++}`,
    }
    this.pods.push(pod)
    this.emit()
    this.later(400, () => {
      pod.node = this.pickNode()
      if (pod.node) pod.status = 'ContainerCreating'
    })
    this.later(1500, () => {
      if (pod.node && pod.status === 'ContainerCreating') pod.status = 'Running'
    })
    return pod
  }

  deletePod(name: string) {
    const pod = this.getPod(name)
    if (!pod) return
    pod.status = 'Terminating'
    this.emit()
    this.later(1000, () => {
      this.pods = this.pods.filter((p) => p !== pod)
    })
  }

  addNode(): SimNode {
    const n = { name: `worker-${this.nodes.length + 1}`, ready: true }
    this.nodes.push(n)
    this.emit()
    // pending pods get scheduled once capacity appears
    for (const p of this.pods.filter((p) => !p.node)) {
      this.later(300, () => {
        p.node = n.name
        p.status = 'ContainerCreating'
      })
      this.later(1300, () => (p.status = 'Running'))
    }
    return n
  }

  /** Node dies: bare pods on it are simply lost. Returns the lost pod names. */
  failNode(name: string): string[] {
    const node = this.nodes.find((n) => n.name === name)
    if (!node) return []
    node.ready = false
    const lost = this.pods.filter((p) => p.node === name).map((p) => p.name)
    this.pods = this.pods.filter((p) => p.node !== name)
    this.emit()
    return lost
  }

  age(p: SimPod): string {
    const s = Math.floor((Date.now() - p.createdAt) / 1000)
    return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m${s % 60}s`
  }
}
