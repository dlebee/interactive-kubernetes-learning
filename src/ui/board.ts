/**
 * A small "scheduler places Pods on nodes" diagram, shared by the scheduling lessons.
 * Nodes are stacked on the right with their labels; Pods fly in from the scheduler on the left.
 */
const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export type BoardNode = { name: string; labels: string[] }

const SCHED = { x: 8, y: 92, w: 184, h: 96 }
const NODE = (i: number) => ({ x: 220, y: 8 + i * 92, w: 430, h: 80 })
const SLOT = (i: number, k: number): Pt => ({ x: NODE(i).x + 250 + k * 34, y: NODE(i).y + 26 })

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

export function board(svg: SVGSVGElement, nodes: BoardNode[]) {
  svg.setAttribute('viewBox', `0 0 660 ${nodes.length * 92 + 8}`)
  const counts = nodes.map(() => 0)
  const schedOut: Pt = { x: SCHED.x + SCHED.w, y: SCHED.y + SCHED.h / 2 }

  svg.innerHTML = `
    ${nodes.map((_, i) => `<path class="wire" d="M${schedOut.x} ${schedOut.y} L${NODE(i).x} ${NODE(i).y + 40}" />`).join('')}
    <g class="box cp"><rect x="${SCHED.x}" y="${SCHED.y}" width="${SCHED.w}" height="${SCHED.h}" rx="12" /></g>
    <text x="${SCHED.x + 16}" y="${SCHED.y + 26}" class="svg-sub">scheduler</text>
    <text x="${SCHED.x + 16}" y="${SCHED.y + 50}" class="label" data-k="pod"></text>
    <text x="${SCHED.x + 16}" y="${SCHED.y + 70}" class="svg-tiny" data-k="rule"></text>
    <text x="${SCHED.x + 16}" y="${SCHED.y + 86}" class="svg-tiny blocked-text" data-k="pending"></text>
    ${nodes
      .map(
        (n, i) => `<g class="box sel" data-node="${i}"><rect x="${NODE(i).x}" y="${NODE(i).y}" width="${NODE(i).w}" height="${NODE(i).h}" rx="14" /></g>
        <text x="${NODE(i).x + 16}" y="${NODE(i).y + 28}" class="svg-sub">${n.name}</text>
        ${n.labels.map((l, k) => `<text x="${NODE(i).x + 16}" y="${NODE(i).y + 48 + k * 16}" class="svg-tiny tag-shared">${l}</text>`).join('')}
        <text x="${NODE(i).x + NODE(i).w - 14}" y="${NODE(i).y + 70}" text-anchor="end" class="svg-tiny" data-full="${i}"></text>
        <g data-slots="${i}"></g>`,
      )
      .join('')}`

  const q = (s: string) => svg.querySelector(s)!

  return {
    /** Show which Pod the scheduler is placing, and the rule it carries. */
    pod(name: string, rule = '') {
      q('[data-k=pod]').textContent = name
      q('[data-k=rule]').textContent = rule
      q('[data-k=pending]').textContent = ''
    },
    /** Highlight nodes the rule allows; dim the rest. Pass null to clear. */
    allow(ok: number[] | null) {
      nodes.forEach((_, i) => {
        const el = q(`[data-node="${i}"]`)
        el.classList.toggle('match', !!ok && ok.includes(i))
        el.classList.toggle('dim', !!ok && !ok.includes(i))
      })
    },
    /** Fly a Pod to node i and add a square there. */
    async place(i: number, cls = '') {
      const k = counts[i]++
      const slot = SLOT(i, k)
      await packet(svg, [schedOut, { x: NODE(i).x, y: NODE(i).y + 40 }, { x: slot.x + 13, y: slot.y + 13 }], 1100)
      const g = document.createElementNS(SVG_NS, 'g')
      g.setAttribute('class', `ctr pop ${cls}`)
      g.setAttribute('style', `transform:translate(${slot.x}px,${slot.y}px)`)
      g.innerHTML = '<rect width="26" height="26" rx="7" />'
      q(`[data-slots="${i}"]`).append(g)
    },
    /** Pre-fill node i with n Pods, without animation. */
    fill(i: number, n: number, cls = '') {
      for (let j = 0; j < n; j++) {
        const slot = SLOT(i, counts[i]++)
        const g = document.createElementNS(SVG_NS, 'g')
        g.setAttribute('class', `ctr ${cls}`)
        g.setAttribute('style', `transform:translate(${slot.x}px,${slot.y}px)`)
        g.innerHTML = '<rect width="26" height="26" rx="7" />'
        q(`[data-slots="${i}"]`).append(g)
      }
    },
    full(i: number, on: boolean) {
      q(`[data-full="${i}"]`).textContent = on ? 'full' : ''
    },
    /** The Pod can't go anywhere. */
    pending() {
      q('[data-k=pending]').textContent = 'Pending: no node fits'
    },
    reset() {
      counts.fill(0)
      nodes.forEach((_, i) => {
        q(`[data-slots="${i}"]`).innerHTML = ''
        q(`[data-full="${i}"]`).textContent = ''
      })
      this.pod('')
      this.allow(null)
    },
  }
}
