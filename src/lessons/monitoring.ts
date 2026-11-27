import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'
import { packet } from './gitops.ts'

type Pt = { x: number; y: number }
type B = { x: number; y: number; w: number; h: number }
const mid = (b: B): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })
const link = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`

/* ---------- Monitoring basics ---------- */

export const monitoring: Lesson = {
  id: 'monitoring',
  title: 'Metrics, logs and traces',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Monitoring</span>
      <h1>Metrics, logs and <span class="grad-text">traces</span></h1>
      <p class="lead"><code>kubectl top</code> and <code>kubectl logs</code> show what's happening <em>now</em>, one
      Pod at a time. Monitoring keeps the history, for every Pod at once, so you can see trends, search old logs, and
      get alerted before users notice.</p>

      <h2 id="mon-signals"><span class="step">1</span>Three kinds of data</h2>
      <div class="cards">
        <div class="card"><h4>Metrics</h4><p>Numbers over time: requests per second, memory used, error rate. Cheap to
        keep, perfect for graphs and alerts.</p></div>
        <div class="card"><h4>Logs</h4><p>Lines of text your apps write. Detailed, searchable, and the first thing you
        read when something breaks.</p></div>
        <div class="card"><h4>Traces</h4><p>One request's journey through several services, with how long each step
        took. Finds the slow one.</p></div>
      </div>

      <h2 id="mon-pipeline"><span class="step">2</span>How it flows</h2>
      <p>A <strong>collector</strong> runs on every node, usually as a <a href="#/daemonset">DaemonSet</a>. It gathers
      all three from the Pods and sends each to a <strong>backend</strong> built to store it. A dashboard tool reads them
      all back:</p>
      <section class="lab" id="lab-mon">
        <div class="lab-head"><span class="badge">WATCH</span><strong>From Pods to a dashboard</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 260" role="img" aria-label="Pods on a node send metrics, logs and traces to a collector such as Alloy or the OpenTelemetry Collector. It forwards metrics to Prometheus, logs to Loki and traces to Tempo. Grafana reads all three into one dashboard."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <ul>
        <li><strong>Prometheus</strong> mostly <em>pulls</em>: every few seconds it scrapes a <code>/metrics</code> page your
        apps expose.</li>
        <li><strong>kube-state-metrics</strong> turns Kubernetes objects into metrics too: replicas wanted vs. ready, Pods
        restarting, Jobs failing.</li>
        <li><strong>Alerts</strong> are rules on those metrics: "error rate above 5% for 10 minutes", sent to Slack, email
        or a pager.</li>
      </ul>

      <h2 id="mon-otel"><span class="step">3</span>OpenTelemetry: one standard for all three</h2>
      <p><strong>OpenTelemetry</strong> (OTel) is the CNCF standard for producing and moving this data: libraries you
      add to your app, a common format called <strong>OTLP</strong>, and the <strong>OpenTelemetry Collector</strong>.
      Instrument your app once, and send the data to any backend that speaks OTLP: Prometheus, Grafana's tools,
      Datadog, and most others. Changing vendors no longer means changing your code.</p>

      <div class="callout tip">
        <span class="callout-title">Not the same as metrics-server</span>
        <a href="#/metrics-server">metrics-server</a> keeps only the latest CPU and memory numbers, for
        <code>kubectl top</code> and autoscaling. Monitoring keeps history, for everything. You usually run both.
      </div>
      <p>Next: the tools that do it.</p>
    `
    return monAnim($(root, '#lab-mon'))
  },
}

function monAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const NODE: B = { x: 10, y: 20, w: 150, h: 220 }
  const COL: B = { x: 200, y: 90, w: 140, h: 80 }
  const BK = (i: number): B => ({ x: 380, y: 20 + i * 80, w: 130, h: 60 })
  const GF: B = { x: 540, y: 90, w: 110, h: 80 }
  const kinds = [
    ['metrics', 'Prometheus', ''],
    ['logs', 'Loki', 'down-packet'],
    ['traces', 'Tempo', 'canary-packet'],
  ]
  svg.innerHTML = `
    ${[0, 1, 2].map((i) => `<path class="wire" d="M${COL.x + COL.w} ${mid(COL).y} L${BK(i).x} ${mid(BK(i)).y}" />
      <path class="wire" d="M${BK(i).x + BK(i).w} ${mid(BK(i)).y} L${GF.x} ${mid(GF).y}" />`).join('')}
    <path class="wire" d="M${NODE.x + NODE.w} ${mid(COL).y} L${COL.x} ${mid(COL).y}" />
    <g class="host"><rect x="${NODE.x}" y="${NODE.y}" width="${NODE.w}" height="${NODE.h}" rx="14" /></g>
    <text x="${NODE.x + 14}" y="${NODE.y + 22}" class="svg-sub">a node</text>
    ${[0, 1, 2].map((k) => `<g class="ctr tint-deploy"><rect x="${NODE.x + 20}" y="${NODE.y + 44 + k * 52}" width="110" height="36" rx="7" /></g>
      <text x="${NODE.x + 75}" y="${NODE.y + 67 + k * 52}" text-anchor="middle" class="svg-tiny bar-text">app Pod</text>`).join('')}
    <g class="box cp"><rect x="${COL.x}" y="${COL.y}" width="${COL.w}" height="${COL.h}" rx="12" /></g>
    <text x="${mid(COL).x}" y="${COL.y + 32}" text-anchor="middle" class="svg-sub">collector</text>
    <text x="${mid(COL).x}" y="${COL.y + 52}" text-anchor="middle" class="svg-tiny">Alloy or OTel</text>
    ${kinds.map(([k, name], i) => `<g class="box svc" data-b="${i}"><rect x="${BK(i).x}" y="${BK(i).y}" width="${BK(i).w}" height="${BK(i).h}" rx="12" /></g>
      <text x="${mid(BK(i)).x}" y="${BK(i).y + 26}" text-anchor="middle" class="svg-sub">${name}</text>
      <text x="${mid(BK(i)).x}" y="${BK(i).y + 44}" text-anchor="middle" class="svg-tiny">${k}</text>`).join('')}
    <g class="box you" data-k="gf"><rect x="${GF.x}" y="${GF.y}" width="${GF.w}" height="${GF.h}" rx="12" /></g>
    <text x="${mid(GF).x}" y="${GF.y + 34}" text-anchor="middle" class="svg-sub">Grafana</text>
    <text x="${mid(GF).x}" y="${GF.y + 54}" text-anchor="middle" class="svg-tiny">dashboards</text>`
  const on = (i: number, v: boolean) => svg.querySelector(`[data-b="${i}"]`)!.classList.toggle('on', v)

  return autoplay(lab, async (pause) => {
    ;[0, 1, 2].forEach((i) => on(i, false))
    status(lab, 'collecting', 'amber')
    for (const [i, [k, name, cls]] of kinds.entries()) {
      caption(lab, `The collector gathers ${k} from the Pods and sends them to ${name}.`)
      await packet(svg, [{ x: NODE.x + NODE.w, y: mid(COL).y }, mid(COL)], 700, cls)
      await packet(svg, [mid(COL), mid(BK(i))], 800, cls)
      on(i, true)
      if (!(await pause(900))) return
    }
    status(lab, 'one view', 'teal')
    caption(lab, 'Grafana reads all three back into one dashboard: a spike on a graph, the logs and traces behind it.')
    await Promise.all([0, 1, 2].map((i) => packet(svg, [mid(BK(i)), mid(GF)], 900, kinds[i][2])))
    await pause(3200)
  })
}

/* ---------- Monitoring tools ---------- */

type Row = [name: string, what: string, cost: string, license: string]
const table = (rows: Row[], withCost = true) => `
  <table class="simple projects">
    <thead><tr><th>Project</th><th>What it does</th>${withCost ? '<th>Cost</th><th>License</th>' : ''}</tr></thead>
    <tbody>${rows.map(([n, w, c, l]) => `<tr><td>${n}</td><td>${w}</td>${withCost ? `<td>${c}</td><td>${l}</td>` : ''}</tr>`).join('')}</tbody>
  </table>`

export const monitoringTools: Lesson = {
  id: 'monitoring-tools',
  title: 'Monitoring tools',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Monitoring</span>
      <h1>Monitoring <span class="grad-text">tools</span></h1>
      <p class="lead">Run your own stack in the cluster, or send everything to a service that runs it for you. Many
      teams start with the first and move to the second as they grow, or the other way around.</p>

      <h2 id="mt-self"><span class="step">1</span>Installable: you run it in your cluster</h2>
      ${table([
        [link('https://prometheus.io/', 'Prometheus'), 'Collects and stores <strong>metrics</strong>, and evaluates alert rules. The standard for Kubernetes metrics.', 'Free', 'Apache 2.0'],
        [link('https://grafana.com/oss/grafana/', 'Grafana'), '<strong>Dashboards</strong> over Prometheus, Loki, Tempo and many other sources.', 'Free, with a paid edition (Grafana Enterprise)', 'AGPL-3.0'],
        [link('https://grafana.com/oss/loki/', 'Loki'), 'Stores and searches <strong>logs</strong>, indexed by labels, like Prometheus does metrics.', 'Free, with a paid edition (Enterprise Logs)', 'AGPL-3.0'],
        [link('https://grafana.com/oss/tempo/', 'Tempo'), 'Stores <strong>traces</strong>.', 'Free, with a paid edition (Enterprise Traces)', 'AGPL-3.0'],
        [link('https://grafana.com/docs/alloy/latest/', 'Alloy'), 'Grafana\'s <strong>collector</strong>: gathers metrics, logs and traces from every node and sends them on. Built on OpenTelemetry.', 'Free', 'Apache 2.0'],
        [link('https://opentelemetry.io/', 'OpenTelemetry Collector'), 'The vendor-neutral <strong>collector</strong>: receives, processes and forwards all three, to any backend.', 'Free', 'Apache 2.0'],
        [link('https://github.com/kubernetes/kube-state-metrics', 'kube-state-metrics'), 'Turns Kubernetes objects into metrics: replicas, restarts, Job failures.', 'Free', 'Apache 2.0'],
      ])}
      <p>The quickest way to start is the
      ${link('https://github.com/prometheus-community/helm-charts/tree/main/charts/kube-prometheus-stack', 'kube-prometheus-stack')}
      Helm chart: Prometheus, Grafana, alerting, kube-state-metrics and ready-made Kubernetes dashboards, in one install.</p>
      <blockquote>
        Promtail, Loki's old log shipper, and Grafana Agent have both reached end of life. Their job is now done by Alloy.
      </blockquote>

      <h2 id="mt-saas"><span class="step">2</span>Managed services</h2>
      <p>An agent in your cluster, usually a DaemonSet, sends everything to the vendor, who stores it, runs the
      dashboards and the alerts. Nothing to operate, but you pay by the amount of data.</p>
      ${table(
        [
          [link('https://docs.datadoghq.com/containers/kubernetes/', 'Datadog'), 'All-in-one monitoring: metrics, logs, traces, dashboards and alerts, with deep Kubernetes views.', '', ''],
          [link('https://grafana.com/products/cloud/', 'Grafana Cloud'), 'The Grafana stack, hosted for you: Prometheus-compatible metrics, Loki, Tempo. Fed by Alloy.', '', ''],
          [link('https://learn.microsoft.com/en-us/azure/azure-monitor/metrics/prometheus-metrics-overview', 'Azure Monitor managed Prometheus'), 'Prometheus metrics for AKS without running Prometheus yourself, with Azure Managed Grafana for dashboards.', '', ''],
          [link('https://learn.microsoft.com/en-us/azure/azure-monitor/containers/container-insights-overview', 'Container insights'), 'AKS logs and health views in the Azure portal.', '', ''],
        ],
        false,
      )}

      <div class="callout tip">
        <span class="callout-title">Instrument with OpenTelemetry either way</span>
        If your apps send OpenTelemetry data, moving between your own stack and a service, or between services, is a
        change in the collector's settings, not in every app.
      </div>
      <p>Next: tools that make all of this easier to see.</p>
    `
  },
}
