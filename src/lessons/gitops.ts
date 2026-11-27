import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export async function packet(svg: SVGSVGElement, path: Pt[], ms: number, cls = '') {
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

export const gitops: Lesson = {
  id: 'gitops',
  title: 'GitOps',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">GitOps</span>
      <h1><span class="grad-text">GitOps</span></h1>
      <p class="lead">So far, changes reached the cluster because someone ran <code>kubectl apply</code> or
      <code>helm upgrade</code>. <strong>GitOps</strong> flips that around: Git holds the desired state, and an agent
      inside the cluster keeps the cluster matching it.</p>

      <h2 id="go-idea"><span class="step">1</span>Git is the source of truth</h2>
      <ul>
        <li><strong>Every change is a commit.</strong> You review it in a pull request, and you get history, blame and
        rollback for free: <code>git revert</code>.</li>
        <li><strong>The cluster pulls.</strong> An agent running in the cluster watches the repository and applies
        what it finds. Your CI pipeline no longer needs credentials to the cluster.</li>
        <li><strong>Drift gets fixed.</strong> If someone changes the cluster by hand, the agent notices it no longer
        matches Git, and can put it back.</li>
      </ul>
      <p>It's the same desired-state idea Kubernetes uses everywhere, one level up: Git is the desired state, the
      cluster is reality.</p>

      <section class="lab" id="lab-gitops">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Commit, sync, and undo a manual change</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 230" role="img" aria-label="A developer commits replicas 3 to Git. The GitOps agent in the cluster pulls it and the cluster runs 3 Pods. Someone scales to 5 by hand; the agent sees the drift and puts it back to 3"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="go-tools"><span class="step">2</span>The tools</h2>
      <p>The two best-known GitOps tools are <strong>Argo CD</strong> and <strong>Flux</strong>. Both are add-ons:
      CRDs plus controllers, running in the cluster. Both understand plain YAML, Kustomize and Helm charts. The rest of
      this section uses Argo CD.</p>
      <p>Next: Argo CD and its parts.</p>
    `
    return gitopsAnim($(root, '#lab-gitops'))
  },
}

/** dev → git → agent pulls → cluster; manual drift → agent reverts. */
function gitopsAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const DEV = { x: 10, y: 20, w: 120, h: 56 }
  const GIT = { x: 10, y: 140, w: 120, h: 70 }
  const AGENT = { x: 220, y: 140, w: 130, h: 70 }
  const CL = { x: 200, y: 10, w: 450, h: 215 }
  const APP = { x: 400, y: 90, w: 230, h: 110 }
  const HAND = { x: 400, y: 20, w: 230, h: 50 }
  const mid = (b: typeof DEV): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

  svg.innerHTML = `
    <g class="host cluster-edge"><rect x="${CL.x}" y="${CL.y}" width="${CL.w}" height="${CL.h}" rx="16" /></g>
    <text x="${CL.x + 16}" y="${CL.y + 22}" class="svg-tiny">cluster</text>
    <path class="wire" d="M${mid(DEV).x} ${DEV.y + DEV.h} L${mid(GIT).x} ${GIT.y}" />
    <path class="wire" d="M${GIT.x + GIT.w} ${mid(GIT).y} L${AGENT.x} ${mid(AGENT).y}" />
    <path class="wire" d="M${AGENT.x + AGENT.w} ${mid(AGENT).y} L${APP.x} ${mid(AGENT).y}" />
    <g class="box you"><rect x="${DEV.x}" y="${DEV.y}" width="${DEV.w}" height="${DEV.h}" rx="12" /></g>
    <text x="${mid(DEV).x}" y="${mid(DEV).y + 5}" text-anchor="middle" class="svg-sub">developer</text>
    <g class="box svc" data-b="git"><rect x="${GIT.x}" y="${GIT.y}" width="${GIT.w}" height="${GIT.h}" rx="12" /></g>
    <text x="${mid(GIT).x}" y="${GIT.y + 28}" text-anchor="middle" class="svg-sub">Git</text>
    <text x="${mid(GIT).x}" y="${GIT.y + 48}" text-anchor="middle" class="label" data-k="git"></text>
    <g class="box cp" data-b="agent"><rect x="${AGENT.x}" y="${AGENT.y}" width="${AGENT.w}" height="${AGENT.h}" rx="12" /></g>
    <text x="${mid(AGENT).x}" y="${AGENT.y + 28}" text-anchor="middle" class="svg-sub">GitOps agent</text>
    <text x="${mid(AGENT).x}" y="${AGENT.y + 48}" text-anchor="middle" class="svg-tiny" data-k="agent"></text>
    <g class="box pod"><rect x="${APP.x}" y="${APP.y}" width="${APP.w}" height="${APP.h}" rx="14" /></g>
    <text x="${APP.x + 16}" y="${APP.y + 24}" class="svg-sub">Deployment: web</text>
    <g data-k="pods"></g>
    <g class="entry" data-k="hand">
      <g class="box you"><rect x="${HAND.x}" y="${HAND.y}" width="${HAND.w}" height="${HAND.h}" rx="10" /></g>
      <text x="${HAND.x + HAND.w / 2}" y="${HAND.y + 30}" text-anchor="middle" class="label">kubectl scale --replicas=5</text>
    </g>`

  const q = (s: string) => svg.querySelector(s)!
  const pods = (n: number, drift = false) => {
    q('[data-k=pods]').innerHTML = Array.from(
      { length: n },
      (_, i) => `<g class="ctr${drift && i >= 3 ? ' down' : ''}" style="transform:translate(${APP.x + 16 + i * 40}px,${APP.y + 50}px)"><rect width="28" height="28" rx="7" /></g>`,
    ).join('')
  }

  return autoplay(lab, async (pause) => {
    q('[data-k=git]').textContent = 'replicas: 1'
    q('[data-k=agent]').textContent = 'Synced'
    q('[data-k=hand]').classList.remove('show')
    pods(1)
    status(lab, 'Synced', 'teal')
    caption(lab, 'Git says replicas: 1, and the cluster matches.')
    if (!(await pause(2000))) return
    caption(lab, 'A developer changes it to 3, in a commit that gets reviewed and merged.')
    await packet(svg, [mid(DEV), mid(GIT)], 900)
    q('[data-k=git]').textContent = 'replicas: 3'
    q('[data-k=agent]').textContent = 'OutOfSync'
    status(lab, 'OutOfSync', 'amber')
    if (!(await pause(1200))) return
    caption(lab, 'The agent in the cluster pulls the change, and applies it.')
    await packet(svg, [mid(GIT), mid(AGENT)], 900, 'down-packet')
    await packet(svg, [mid(AGENT), { x: APP.x, y: mid(AGENT).y }], 700)
    pods(3)
    q('[data-k=agent]').textContent = 'Synced'
    status(lab, 'Synced', 'teal')
    if (!(await pause(2200))) return
    q('[data-k=hand]').classList.add('show')
    caption(lab, 'Someone scales it to 5 by hand. Now the cluster doesn\'t match Git: that\'s drift.')
    pods(5, true)
    q('[data-k=agent]').textContent = 'OutOfSync'
    status(lab, 'drift', 'red')
    if (!(await pause(2400))) return
    caption(lab, 'The agent notices, and puts it back to what Git says: 3.')
    await packet(svg, [mid(AGENT), { x: APP.x, y: mid(AGENT).y }], 800)
    q('[data-k=hand]').classList.remove('show')
    pods(3)
    q('[data-k=agent]').textContent = 'Synced'
    status(lab, 'Synced', 'teal')
    await pause(3000)
  })
}
