import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const HELM = (path: string, text: string) =>
  `<a href="https://helm.sh/docs/${path}" target="_blank" rel="noopener">${text}</a>`

export const helm: Lesson = {
  id: 'helm',
  title: 'Helm charts',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Helm</span>
      <h1><span class="grad-text">Helm</span> charts</h1>
      <p class="lead">A real app is a Deployment, a Service, a ConfigMap, an Ingress… and a slightly different version
      of each for dev and prod. <strong>Helm</strong> is the package manager for Kubernetes: it bundles those files
      into a <strong>chart</strong>, fills in what changes, and remembers every version it installed.</p>

      <h2 id="helm-class"><span class="step">1</span>A chart is a class</h2>
      <p>If you've written code, here's a metaphor that fits well:</p>
      <div class="cards">
        <div class="card">
          <h4>Chart = a class</h4>
          <p>A blueprint, with a version number. It describes what an app looks like, without being one.</p>
        </div>
        <div class="card">
          <h4>values = constructor arguments</h4>
          <p>The settings you pass in when you create one: replicas, image tag, hostname…</p>
        </div>
        <div class="card">
          <h4>Release = an instance</h4>
          <p><code>helm install</code> is <code>new</code>: it creates a named, running instance of the chart in your
          cluster.</p>
        </div>
      </div>
      <section class="lab" id="lab-class">
        <div class="lab-head"><span class="badge">WATCH</span><strong>One chart, two releases</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 230" role="img" aria-label="The web chart, version 0.1.0, is installed twice with different values: web-staging with 1 replica of nginx 1.28, and web-prod with 3 replicas of nginx 1.27"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="helm-chart"><span class="step">2</span>What's inside a chart</h2>
      <pre>web/
  Chart.yaml          <span class="cm"># name and version of the chart</span>
  values.yaml         <span class="cm"># the arguments, with their defaults</span>
  templates/
    deployment.yaml   <span class="cm"># your manifests, with blanks to fill in</span>
    service.yaml</pre>
      <pre><span class="cm"># Chart.yaml</span>
apiVersion: v2
name: web
version: 0.1.0          <span class="cm"># the chart's own version</span>
appVersion: "1.27"      <span class="cm"># the version of the app it installs</span></pre>
      <pre><span class="cm"># values.yaml</span>
replicas: 3
image: nginx
tag: "1.27"</pre>
      <section class="lab" id="lab-render">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Values in, manifests out</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 230" role="img" aria-label="values.yaml and a template go into Helm, which renders a plain Deployment. Changing the image tag in the values changes the rendered manifest"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="helm-templates"><span class="step">3</span>The template language</h2>
      <p>The <code>{{ }}</code> blanks are <strong>Go templates</strong>, the templating built into the Go language,
      plus a big library of helper functions. They look a bit like Handlebars, but it's a different language. The
      basics:</p>
      <table class="simple">
        <thead><tr><th>Write</th><th>To</th></tr></thead>
        <tbody>
          <tr><td><code>{{ .Values.replicas }}</code></td><td>read a value</td></tr>
          <tr><td><code>{{ .Release.Name }}</code></td><td>read a built-in, here the release's (instance's) name</td></tr>
          <tr><td><code>{{ .Values.tag | default "latest" | quote }}</code></td><td>pass a value through functions,
          left to right</td></tr>
          <tr><td><code>{{- if .Values.x }} … {{- end }}</code></td><td>include a block only sometimes</td></tr>
          <tr><td><code>{{- range .Values.env }} … {{- end }}</code></td><td>repeat a block for each item</td></tr>
          <tr><td><code>{{ toYaml .Values.resources | nindent 12 }}</code></td><td>paste a whole block of YAML, indented</td></tr>
        </tbody>
      </table>
      <p>The <code>-</code> in <code>{{-</code> trims the whitespace before it, so you don't end up with blank lines.
      Here's a complete template using all of them:</p>
      <pre><span class="cm"># templates/deployment.yaml</span>
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}
spec:
  replicas: {{ .Values.replicas }}
  selector:
    matchLabels:
      app: {{ .Release.Name }}
  template:
    metadata:
      labels:
        app: {{ .Release.Name }}
    spec:
      containers:
        - name: web
          image: {{ .Values.image }}:{{ .Values.tag }}
          <span class="hl">{{- if .Values.env }}</span>
          env:
            <span class="hl">{{- range .Values.env }}</span>
            - name: {{ .name }}
              value: {{ .value | quote }}
            <span class="hl">{{- end }}</span>
          <span class="hl">{{- end }}</span>
          resources:
            {{- toYaml .Values.resources | nindent 12 }}</pre>
      <p>Check the result anytime with <code>helm template web ./web</code>: it prints the rendered YAML without
      installing anything. Learn more in the ${HELM('chart_template_guide/', 'chart template guide')}, its
      ${HELM('chart_template_guide/function_list/', 'function list')}, and the
      <a href="https://pkg.go.dev/text/template" target="_blank" rel="noopener">Go template reference</a>.</p>

      <h2 id="helm-typical"><span class="step">4</span>A typical chart: a stateless API</h2>
      <p>Most charts you'll write look alike: an API or website that keeps no data of its own. It needs a Deployment to
      run it, a Service to reach it, a ConfigMap for its settings, an <em>optional</em> Ingress to expose it, and a few
      shared helpers. <code>helm create api</code> scaffolds a chart much like this one.</p>
      <pre>api/
  Chart.yaml
  values.yaml
  templates/
    _helpers.tpl       <span class="cm"># shared snippets, like the standard labels</span>
    configmap.yaml     <span class="cm"># the app's settings, from values</span>
    deployment.yaml    <span class="cm"># the API itself</span>
    service.yaml       <span class="cm"># a stable name inside the cluster</span>
    ingress.yaml       <span class="cm"># only rendered if ingress.enabled</span>
    NOTES.txt          <span class="cm"># printed after install</span></pre>
      <p>Everything an operator might want to change lives in <code>values.yaml</code>, with sensible defaults:</p>
      <pre>replicas: 2
image: ghcr.io/example/api
tag: "1.4.0"
config:                     <span class="cm"># becomes the ConfigMap</span>
  LOG_LEVEL: info
  FEATURE_SEARCH: "true"
resources:
  requests:
    cpu: 100m
    memory: 128Mi
  limits:
    cpu: 500m
    memory: 256Mi
<span class="hl">ingress:
  enabled: false</span>            <span class="cm"># off unless you turn it on</span>
  className: traefik
  host: api.example.com</pre>
      <section class="lab" id="lab-typical">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Turning the Ingress on</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 250" role="img" aria-label="The api chart renders a ConfigMap, a Deployment and a Service. With ingress.enabled set to true, it also renders an Ingress."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>The templates, in full. Open any of them:</p>
      <details class="deep"><summary><code>templates/_helpers.tpl</code></summary>
      <pre class="code">{{- define "api.labels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}</pre></details>
      <details class="deep"><summary><code>templates/configmap.yaml</code></summary>
      <pre class="code">apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ .Release.Name }}
  labels:
    {{- include "api.labels" . | nindent 4 }}
data:
  <span class="hl">{{- range $key, $value := .Values.config }}
  {{ $key }}: {{ $value | quote }}
  {{- end }}</span></pre></details>
      <details class="deep"><summary><code>templates/deployment.yaml</code></summary>
      <pre class="code">apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}
  labels:
    {{- include "api.labels" . | nindent 4 }}
spec:
  replicas: {{ .Values.replicas }}
  selector:
    matchLabels:
      {{- include "api.labels" . | nindent 6 }}
  template:
    metadata:
      labels:
        {{- include "api.labels" . | nindent 8 }}
      annotations:
        <span class="cm"># a new hash when the ConfigMap changes = Pods restart and pick it up</span>
        <span class="hl">checksum/config: {{ include (print $.Template.BasePath "/configmap.yaml") . | sha256sum }}</span>
    spec:
      containers:
        - name: api
          image: {{ .Values.image }}:{{ .Values.tag }}
          ports:
            - containerPort: 8080
          envFrom:
            - configMapRef:
                name: {{ .Release.Name }}
          resources:
            {{- toYaml .Values.resources | nindent 12 }}</pre></details>
      <details class="deep"><summary><code>templates/service.yaml</code></summary>
      <pre class="code">apiVersion: v1
kind: Service
metadata:
  name: {{ .Release.Name }}
  labels:
    {{- include "api.labels" . | nindent 4 }}
spec:
  selector:
    {{- include "api.labels" . | nindent 4 }}
  ports:
    - port: 80
      targetPort: 8080</pre></details>
      <details class="deep"><summary><code>templates/ingress.yaml</code></summary>
      <pre class="code"><span class="hl">{{- if .Values.ingress.enabled }}</span>
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: {{ .Release.Name }}
  labels:
    {{- include "api.labels" . | nindent 4 }}
spec:
  ingressClassName: {{ .Values.ingress.className }}
  rules:
    - host: {{ .Values.ingress.host }}
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: {{ .Release.Name }}
                port:
                  number: 80
<span class="hl">{{- end }}</span></pre></details>

      <div class="callout tip">
        <span class="callout-title">Two tricks worth stealing</span>
        <strong>Named templates</strong> in <code>_helpers.tpl</code> (<code>define</code>, then <code>include</code>)
        keep the labels identical everywhere, so the Service's selector always matches the Deployment's Pods. And the
        <strong>checksum annotation</strong> restarts the Pods whenever the ConfigMap changes, which fixes the
        "environment variables are only read at startup" problem from the <a href="#/configmap">ConfigMaps</a> lesson.
      </div>

      <h2 id="helm-release"><span class="step">5</span>Revisions, kept as Secrets</h2>
      <p>Every install, upgrade and rollback creates a numbered <strong>revision</strong>. Helm stores each one as a
      <strong>Secret</strong> in the release's namespace, holding the chart version, the values you passed, and the
      exact manifests it rendered. That's what makes history and rollback possible, and it means a values file
      someone lost can be recovered:</p>
      <section class="lab" id="lab-helm">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A release's history</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term" data-k="term" style="min-height:31em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <ul>
        <li><code>helm get values web --revision 1</code> gives back the values passed to that revision (add
        <code>--all</code> to include the defaults).</li>
        <li><code>helm get manifest web --revision 1</code> gives back exactly what was applied.</li>
        <li><code>helm upgrade</code> keeps the last 10 revisions by default (<code>--history-max</code>).</li>
        <li><code>helm uninstall</code> deletes those Secrets too, and the history with them.</li>
      </ul>
      <div class="callout warn">
        <span class="callout-title">Those Secrets contain your values</span>
        If you pass passwords as Helm values, they're stored in the revision Secrets. Whoever can read Secrets in that
        namespace can read them. Another reason to keep RBAC on Secrets tight.
      </div>

      <h2 id="helm-repos"><span class="step">6</span>Installing other people's charts</h2>
      <p>Most add-ons ship as charts in a <strong>repository</strong>. Installing cert-manager, from the Add-ons
      section, looks like this:</p>
      <pre>$ helm repo add jetstack https://charts.jetstack.io
$ helm install cert-manager jetstack/cert-manager \\
    --namespace cert-manager --create-namespace \\
    --version v1.21.3 \\
    --set crds.enabled=true</pre>
      <p>Charts can also live in container registries, next to your images: <code>helm install x
      oci://registry/charts/x</code>.</p>

      <div class="callout tip">
        <span class="callout-title">Helm and GitOps</span>
        Helm is great at <em>packaging</em> and <em>rendering</em>. But running <code>helm upgrade</code> by hand means
        the cluster only knows what the last person typed. The next section puts the values in Git and lets a tool
        apply them for you.
      </div>
      <blockquote>
        Get Helm from the ${HELM('intro/install/', 'official install guide')}.
      </blockquote>
      <p>Next: previewing upgrades with helm diff.</p>
    `
    const a = classAnim($(root, '#lab-class'))
    const b = renderAnim($(root, '#lab-render'))
    const c = releaseAnim($(root, '#lab-helm'))
    const d = typicalAnim($(root, '#lab-typical'))
    return () => {
      a()
      b()
      c()
      d()
    }
  },
}

const box = (x: number, y: number, w: number, h: number, cls: string, title: string, lines: string[], k: string) => `
  <g class="box ${cls}" data-b="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" /></g>
  <text x="${x + 14}" y="${y + 22}" class="svg-sub">${title}</text>
  ${lines.map((l, i) => `<text x="${x + 14}" y="${y + 46 + i * 18}" class="svg-tiny" data-l="${k}-${i}">${l}</text>`).join('')}`

/** chart (class) → two releases (instances) with different values. */
function classAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  svg.innerHTML = `
    ${box(10, 70, 190, 90, 'cp', 'chart: web', ['version 0.1.0', 'the blueprint'], 'chart')}
    <path class="wire entry" data-w="s" d="M200 115 L300 55" />
    <path class="wire entry" data-w="p" d="M200 115 L300 175" />
    <g class="entry" data-i="s">${box(300, 10, 350, 90, 'pod', 'release: web-staging', ['values: replicas 1, tag 1.28', 'helm install web-staging ./web -f staging.yaml'], 's')}</g>
    <g class="entry" data-i="p">${box(300, 130, 350, 90, 'pod', 'release: web-prod', ['values: replicas 3, tag 1.27', 'helm install web-prod ./web -f prod.yaml'], 'p')}</g>`
  const show = (sel: string, on: boolean) => svg.querySelectorAll(sel).forEach((el) => el.classList.toggle('show', on))

  return autoplay(lab, async (pause) => {
    show('[data-w], [data-i]', false)
    caption(lab, 'The chart is the blueprint, like a class. On its own, nothing runs.')
    if (!(await pause(2200))) return
    show('[data-w="s"], [data-i="s"]', true)
    caption(lab, 'Install it with staging values: a release named web-staging, like new Web(1, "1.28").')
    if (!(await pause(2400))) return
    show('[data-w="p"], [data-i="p"]', true)
    caption(lab, 'Install it again with prod values: a second, independent instance, web-prod.')
    await pause(3400)
  })
}

/** values + template → rendered manifest; change the tag, the output follows. */
function renderAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  svg.innerHTML = `
    ${box(10, 10, 220, 90, 'cp', 'values.yaml', ['replicas: 3', 'tag: "1.27"'], 'v')}
    ${box(10, 120, 220, 100, '', 'template', ['replicas: {{ .Values.replicas }}', 'tag: {{ .Values.tag }}'], 't')}
    <path class="wire" d="M230 55 L290 115" /><path class="wire" d="M230 170 L290 115" />
    <g class="box you"><rect x="290" y="85" width="90" height="60" rx="12" /></g>
    <text x="335" y="120" text-anchor="middle" class="svg-sub">Helm</text>
    <path class="wire" d="M380 115 L420 115" />
    ${box(420, 40, 230, 150, 'svc', 'rendered Deployment', ['kind: Deployment', 'replicas: 3', 'image: nginx:1.27', '(plain YAML, ready to apply)'], 'o')}`

  const set = (k: string, t: string) => (svg.querySelector(`[data-l="${k}"]`)!.textContent = t)
  const on = (k: string, v: boolean) => svg.querySelector(`[data-b="${k}"]`)!.classList.toggle('on', v)

  return autoplay(lab, async (pause) => {
    set('v-1', 'tag: "1.27"')
    set('o-2', 'image: nginx:1.27')
    on('v', false)
    on('o', false)
    caption(lab, 'Helm takes the values and the templates…')
    if (!(await pause(1800))) return
    on('o', true)
    caption(lab, '…and renders plain Kubernetes YAML, with every blank filled in.')
    if (!(await pause(2400))) return
    on('o', false)
    on('v', true)
    set('v-1', 'tag: "1.28"')
    caption(lab, 'Change one value, for example the image tag…')
    if (!(await pause(1600))) return
    on('v', false)
    on('o', true)
    set('o-2', 'image: nginx:1.28')
    caption(lab, '…and the rendered manifest follows. The templates never change.')
    await pause(3200)
  })
}

/** install → upgrade → history → revision Secrets → old values → rollback. */
function releaseAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }
  const row = (r: string, s: string, chart: string, app: string, d: string) =>
    `${r.padEnd(10)}${s.padEnd(12)}${chart.padEnd(11)}${app.padEnd(13)}${d}`

  return autoplay(lab, async (pause) => {
    lines.length = 0
    show('$ helm install web ./web -n team-a -f values.yaml', 'NAME: web', 'STATUS: deployed', 'REVISION: 1')
    status(lab, 'revision 1', 'teal')
    caption(lab, 'Install: revision 1.')
    if (!(await pause(2000))) return
    show('', '$ helm upgrade web ./web -n team-a --set tag=1.28', 'Release "web" has been upgraded. Happy Helming!', 'REVISION: 2')
    status(lab, 'revision 2', 'amber')
    caption(lab, 'Upgrade with a new image tag: revision 2.')
    if (!(await pause(2200))) return
    show(
      '',
      '$ helm history web -n team-a',
      row('REVISION', 'STATUS', 'CHART', 'APP VERSION', 'DESCRIPTION'),
      row('1', 'superseded', 'web-0.1.0', '1.27', 'Install complete'),
      row('2', 'deployed', 'web-0.1.0', '1.28', 'Upgrade complete'),
    )
    caption(lab, 'Helm remembers every revision…')
    if (!(await pause(2200))) return
    show(
      '',
      '$ kubectl get secrets -n team-a -l owner=helm',
      'NAME                        TYPE                 DATA   AGE',
      'sh.helm.release.v1.web.v1   helm.sh/release.v1   1      10m',
      'sh.helm.release.v1.web.v2   helm.sh/release.v1   1      2m',
    )
    caption(lab, '…as one Secret per revision, right next to the app.')
    if (!(await pause(2600))) return
    show('', '$ helm get values web -n team-a --revision 1', 'USER-SUPPLIED VALUES:', 'replicas: 3', 'tag: "1.27"')
    caption(lab, 'Lost the values file revision 1 used? Read it back from its Secret.')
    if (!(await pause(2800))) return
    show('', '$ helm rollback web 1 -n team-a', 'Rollback was a success! Happy Helming!')
    status(lab, 'revision 3 = copy of 1', 'teal')
    caption(lab, 'Or go back to it entirely. A rollback is itself a new revision, 3, so history is never lost.')
    await pause(3800)
  })
}

/** The api chart renders ConfigMap, Deployment, Service; ingress.enabled adds an Ingress. */
function typicalAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const out = (i: number) => ({ x: 400, y: 10 + i * 60, w: 250, h: 50 })
  const kinds = [
    ['ConfigMap', 'api · LOG_LEVEL, FEATURE_SEARCH'],
    ['Deployment', 'api · 2 replicas'],
    ['Service', 'api · port 80'],
    ['Ingress', 'api.example.com → api'],
  ]
  svg.innerHTML = `
    ${box(10, 30, 200, 190, 'cp', 'chart: api', ['_helpers.tpl', 'configmap.yaml', 'deployment.yaml', 'service.yaml', 'ingress.yaml', ''], 'c')}
    <text x="24" y="210" class="label" data-k="flag"></text>
    <g class="box you"><rect x="250" y="95" width="90" height="60" rx="12" /></g>
    <text x="295" y="130" text-anchor="middle" class="svg-sub">Helm</text>
    <path class="wire" d="M210 125 L250 125" />
    ${kinds
      .map(
        ([k, sub], i) => `<path class="wire entry${i < 3 ? ' show' : ''}" data-w="${i}" d="M340 125 L${out(i).x} ${out(i).y + 25}" />
        <g class="entry${i < 3 ? ' show' : ''}" data-o="${i}"><g class="box pod"><rect x="${out(i).x}" y="${out(i).y}" width="${out(i).w}" height="${out(i).h}" rx="10" /></g>
        <text x="${out(i).x + 14}" y="${out(i).y + 22}" class="svg-sub">${k}</text>
        <text x="${out(i).x + 14}" y="${out(i).y + 40}" class="svg-tiny">${sub}</text></g>`,
      )
      .join('')}`
  const q = (s: string) => svg.querySelector(s)!
  const ing = (on: boolean) => {
    q('[data-o="3"]').classList.toggle('show', on)
    q('[data-w="3"]').classList.toggle('show', on)
    q('[data-k=flag]').textContent = `ingress.enabled: ${on}`
    q('[data-l="c-4"]').classList.toggle('dimmed', !on)
  }
  return autoplay(lab, async (pause) => {
    ing(false)
    status(lab, 'dev values', 'teal')
    caption(lab, 'With the defaults, Helm renders a ConfigMap, a Deployment and a Service. ingress.yaml renders to nothing.')
    if (!(await pause(3200))) return
    status(lab, 'prod values', 'amber')
    caption(lab, 'In production, the values file sets ingress.enabled: true…')
    q('[data-k=flag]').textContent = 'ingress.enabled: true'
    if (!(await pause(1400))) return
    ing(true)
    caption(lab, '…and the same chart now also renders an Ingress for api.example.com.')
    await pause(3600)
  })
}

/* ---------- helm diff (a what-if for upgrades) ---------- */

export const helmDiff: Lesson = {
  id: 'helm-diff',
  title: 'helm diff (what-if)',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Helm · Helm charts</span>
      <h1><span class="grad-text">helm diff</span>: a what-if for upgrades</h1>
      <p class="lead"><code>helm upgrade</code> applies first and shows you nothing. The
      <a href="https://github.com/databus23/helm-diff" target="_blank" rel="noopener">helm-diff</a> plugin shows
      <strong>exactly what would change</strong> in the cluster, line by line, before you touch anything. Think
      <code>terraform plan</code>, or Azure's <code>what-if</code>, for Helm.</p>

      <h2 id="hd-install"><span class="step">1</span>Installing it</h2>
      <pre>$ helm plugin install https://github.com/databus23/helm-diff</pre>
      <p>On Helm 4, add <code>--verify=false</code>: Helm 4 checks plugin signatures by default, and this plugin doesn't
      ship them.</p>

      <h2 id="hd-upgrade"><span class="step">2</span>Before every upgrade</h2>
      <p>Same arguments as <code>helm upgrade</code>, with <code>diff</code> in front. Here, new prod values: one more
      replica, a new image, and the Ingress switched on:</p>
      <section class="lab" id="lab-diff">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Previewing an upgrade</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term code" data-k="term" style="min-height:27em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p><span class="diff-del">−</span> lines go away, <span class="diff-add">+</span> lines arrive, and whole objects can
      be added or removed. Nothing has been applied yet. Happy with it? Run the same command as <code>helm
      upgrade</code>.</p>

      <h2 id="hd-more"><span class="step">3</span>More than upgrades</h2>
      <table class="simple">
        <thead><tr><th>Command</th><th>Shows</th></tr></thead>
        <tbody>
          <tr><td><code>helm diff upgrade web ./web -f prod.yaml</code></td><td>what an upgrade would change</td></tr>
          <tr><td><code>helm diff revision web 2 3</code></td><td>what changed between two past revisions, read from the
          <a href="#/helm#helm-release">revision Secrets</a></td></tr>
          <tr><td><code>helm diff rollback web 2</code></td><td>what a rollback to revision 2 would change</td></tr>
        </tbody>
      </table>
      <p>Handy flags: <code>-C 3</code> shows only 3 lines of context around each change, and Secret values are
      <strong>redacted</strong> unless you ask for <code>--show-secrets</code>.</p>

      <div class="callout tip">
        <span class="callout-title">Put it in your pipeline</span>
        Run <code>helm diff upgrade</code> in CI on every pull request, and post the output as a comment. Reviewers see
        what will change in the cluster, not just in the values file. With <a href="#/argocd">Argo CD</a>, you get the
        same idea built in: its UI shows the diff before you sync.
      </div>
      <p>Next: GitOps.</p>
    `
    return diffAnim($(root, '#lab-diff'))
  },
}

function diffAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const lines: string[] = []
  const show = (...l: string[]) => {
    for (const line of l) {
      const cls = line.startsWith('+') ? 'diff-add' : line.startsWith('-') ? 'diff-del' : line.endsWith(':') && !line.startsWith(' ') && !line.startsWith('$') ? 'diff-head' : ''
      lines.push(cls ? `<span class="${cls}">${esc(line)}</span>` : esc(line))
    }
    term.innerHTML = lines.join('\n')
  }
  return autoplay(lab, async (pause) => {
    lines.length = 0
    show('$ helm diff upgrade web ./web -n team-a -f values-prod.yaml', '')
    status(lab, 'comparing', 'amber')
    caption(lab, 'helm diff renders the new version, and compares it with what\'s running.')
    if (!(await pause(1600))) return
    show(
      'team-a, web, Deployment (apps) has changed:',
      '  # Source: web/templates/deployment.yaml',
      '  spec:',
      '-   replicas: 2',
      '+   replicas: 3',
      '    template:',
      '      spec:',
      '        containers:',
      '          - name: api',
      '-           image: ghcr.io/example/api:1.4.0',
      '+           image: ghcr.io/example/api:1.5.0',
      '',
    )
    caption(lab, 'The Deployment would change: one more replica, and a new image.')
    if (!(await pause(3200))) return
    show(
      'team-a, web, Ingress (networking.k8s.io) has been added:',
      '+ # Source: web/templates/ingress.yaml',
      '+ apiVersion: networking.k8s.io/v1',
      '+ kind: Ingress',
      '+ metadata:',
      '+   name: web',
      '+ spec:',
      '+   rules:',
      '+     - host: api.example.com',
    )
    status(lab, 'nothing applied', 'teal')
    caption(lab, 'And an Ingress would be created. Nothing has changed yet: it\'s only a preview.')
    await pause(4200)
  })
}
