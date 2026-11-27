import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption } from '../ui/anim.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'
type Pt = { x: number; y: number }

export const configMap: Lesson = {
  id: 'configmap',
  title: 'ConfigMaps',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Configuration & secrets</span>
      <h1>The <span class="grad-text">ConfigMap</span></h1>
      <p class="lead">In the Pods lesson, environment variables were written right into the Pod. A
      <strong>ConfigMap</strong> keeps settings in their own object instead, so the same Pod works in dev and in
      production with different settings.</p>

      <h2 id="cm-what"><span class="step">1</span>Settings in their own object</h2>
      <p>A ConfigMap is a list of keys and values:</p>
      <pre>apiVersion: v1
kind: ConfigMap
metadata:
  name: web-config
<span class="hl">data:
  APP_ENV: production
  LOG_LEVEL: info</span></pre>
      <p>A Pod can use it in two ways: as <strong>environment variables</strong>, or as <strong>files</strong>.</p>

      <section class="lab" id="lab-cm">
        <div class="lab-head"><span class="badge">WATCH</span><strong>One ConfigMap, two ways in</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 260" role="img" aria-label="The keys of the web-config ConfigMap become environment variables in the container, and also files under /etc/config"></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="cm-env"><span class="step">2</span>As environment variables</h2>
      <p><code>envFrom</code> turns every key into an environment variable:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: web
      image: nginx:1.27
      <span class="hl">envFrom:
        - configMapRef:
            name: web-config   <span class="cm"># every key becomes a variable</span></span></pre>
      <p>Or pick a single key, and name the variable yourself:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: web
      image: nginx:1.27
      env:
        - name: LOG_LEVEL
          <span class="hl">valueFrom:
            configMapKeyRef:
              name: web-config   <span class="cm"># this ConfigMap…</span>
              key: LOG_LEVEL     <span class="cm"># …this key</span></span></pre>

      <h2 id="cm-files"><span class="step">3</span>As files</h2>
      <p>Mount the ConfigMap as a volume, and each key becomes a file. Handy for whole config files:</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: web
      image: nginx:1.27
      volumeMounts:
        - name: config
          <span class="hl">mountPath: /etc/config</span>   <span class="cm"># one file per key</span>
          readOnly: true
  volumes:
    - name: config
      <span class="hl">configMap:
        name: web-config</span></pre>

      <h2 id="cm-multiline"><span class="step">4</span>Whole files, on multiple lines</h2>
      <p>A value can be many lines long. In YAML, a <code>|</code> after the key keeps every line break, so the value
      is a whole file: a config file, or a script. Here's a script that builds the home page when the container
      starts:</p>
      <pre>apiVersion: v1
kind: ConfigMap
metadata:
  name: web-scripts
data:
  <span class="hl">init.sh: |</span>   <span class="cm"># the lines below are the file</span>
    #!/bin/sh
    # runs at startup, before nginx serves anything
    cat &gt; /usr/share/nginx/html/index.html &lt;&lt;EOF
    &lt;h1&gt;Hello from $HOSTNAME&lt;/h1&gt;
    &lt;p&gt;Environment: $APP_ENV&lt;/p&gt;
    EOF</pre>
      <p>The nginx image runs every script in <code>/docker-entrypoint.d/</code> when it starts. Mount the script
      there, and the page is built from values only known at that moment: the Pod's own name
      (<code>$HOSTNAME</code>), and <code>APP_ENV</code> from the <code>web-config</code> ConfigMap.</p>
      <pre>apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: web
      image: nginx:1.27-alpine
      envFrom:
        - configMapRef:
            name: web-config   <span class="cm"># provides APP_ENV</span>
      volumeMounts:
        - name: scripts
          <span class="hl">mountPath: /docker-entrypoint.d/40-init.sh</span>
          <span class="hl">subPath: init.sh</span>   <span class="cm"># just this one file</span>
  volumes:
    - name: scripts
      configMap:
        name: web-scripts
        <span class="hl">defaultMode: 0755</span>   <span class="cm"># executable, or nginx skips it</span></pre>
      <p><code>subPath</code> mounts a single file, so the image's own scripts in that folder stay in place. Put this
      in a Deployment, and every Pod greets you with its own name. Same trick for anything file-shaped: an
      <code>nginx.conf</code>, a startup script, a cron job's command. Change the ConfigMap, not the image.</p>

      <div class="callout tip">
        <span class="callout-title">When you change a ConfigMap</span>
        Environment variables are read once, when the container starts: restart the Pods to pick up new values.
        Mounted files are updated on their own after a short delay, except ones mounted with <code>subPath</code>.
      </div>
      <p>Next: the same idea, for passwords and keys.</p>
    `
    return cmAnim($(root, '#lab-cm'))
  },
}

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

/** The ConfigMap's keys flow into the container, first as env vars, then as files. */
function cmAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const KEYS = [
    ['APP_ENV', 'production'],
    ['LOG_LEVEL', 'info'],
  ]
  const keyAt = (i: number): Pt => ({ x: 230, y: 108 + i * 34 })

  svg.innerHTML = `
    <g class="box cp"><rect x="10" y="50" width="230" height="160" rx="14" /></g>
    <text x="28" y="80" class="svg-sub">ConfigMap: web-config</text>
    ${KEYS.map(([k, v], i) => `<text x="28" y="${keyAt(i).y + 5}" class="label">${k}: ${v}</text>`).join('')}
    <path class="wire" d="M240 130 L300 130" />
    <g class="box pod"><rect x="300" y="10" width="350" height="240" rx="18" /></g>
    <text x="318" y="36" class="svg-sub">Pod: web</text>
    <g class="box c"><rect x="318" y="50" width="314" height="184" rx="12" /></g>
    <text x="336" y="76" class="svg-tiny">container: web</text>
    <text x="336" y="104" class="svg-sub">env</text>
    ${KEYS.map(([k, v], i) => `<text x="356" y="${126 + i * 20}" class="label cm-line" data-env="${i}">${k}=${v}</text>`).join('')}
    <text x="336" y="182" class="svg-sub">files</text>
    ${KEYS.map(([k, v], i) => `<text x="356" y="${204 + i * 20}" class="label cm-line" data-file="${i}">/etc/config/${k}  <tspan class="svg-tiny">"${v}"</tspan></text>`).join('')}`

  const lines = () => svg.querySelectorAll('.cm-line')
  const show = (sel: string) => svg.querySelector(sel)!.classList.add('show')

  return autoplay(lab, async (pause) => {
    lines().forEach((l) => l.classList.remove('show'))
    caption(lab, 'A ConfigMap named web-config, with two keys.')
    if (!(await pause(2000))) return
    caption(lab, 'With envFrom, each key becomes an environment variable in the container.')
    for (const i of [0, 1]) {
      await packet(svg, [keyAt(i), { x: 300, y: 130 }, { x: 350, y: 122 + i * 20 }], 900)
      show(`[data-env="${i}"]`)
    }
    if (!(await pause(2000))) return
    caption(lab, 'Mounted as a volume, each key becomes a file, with the value as its content.')
    for (const i of [0, 1]) {
      await packet(svg, [keyAt(i), { x: 300, y: 130 }, { x: 350, y: 200 + i * 20 }], 900, 'down-packet')
      show(`[data-file="${i}"]`)
    }
    caption(lab, 'Same ConfigMap, two ways in. Your app reads whichever it expects.')
    await pause(3200)
  })
}
