import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'
import { packet } from './gitops.ts'

const A = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`
/** One command: a heading, what it's for, and an example session. `wide` shrinks long terminal output. */
const cmd = (id: string, title: string, what: string, session: string, wide = false) => `
  <h3 id="${id}">${title}</h3>
  <p>${what}</p>
  <pre${wide ? ' class="code"' : ''}>${session}</pre>`
const lab = (id: string, label: string, body: string) => `
  <section class="lab" id="${id}">
    <div class="lab-head"><span class="badge">WATCH</span><strong>${label}</strong>
      <span class="chip" style="margin-left:auto" data-k="status"></span></div>
    <div class="lab-body">${body}<p class="viz-caption" data-k="caption" aria-live="polite"></p></div>
  </section>`

/* ---------- Looking around ---------- */

export const cliLook: Lesson = {
  id: 'cli-look',
  title: 'Looking around',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">CLI</span>
      <h1>Looking <span class="grad-text">around</span></h1>
      <p class="lead">Most of a day with kubectl is reading: what's running, where, and why it isn't working.</p>

      <h2 id="look-get"><span class="step">1</span>get</h2>
      ${cmd('look-wide', '-o wide: more columns', 'Adds where each Pod runs and its IP. The first thing to check when something is "only broken on one node".',
        `$ kubectl get pods -o wide
NAME                  READY   STATUS    RESTARTS   AGE   IP            NODE       NOMINATED NODE   READINESS GATES
web-7d9f8c6b5-x2k4p   1/1     Running   0          2d    10.244.1.12   worker-1   &lt;none&gt;           &lt;none&gt;
web-7d9f8c6b5-m8q7z   1/1     Running   0          2d    10.244.2.31   worker-2   &lt;none&gt;           &lt;none&gt;`, true)}
      ${cmd('look-all', '-A: every namespace', 'Same list, across the whole cluster. Add <code>-n team-a</code> instead for one namespace.',
        `$ kubectl get pods -A`)}
      ${cmd('look-labels', '-l: filter by label', 'Only the Pods matching a <a href="#/labels">label selector</a>. <code>-L</code> adds a label as a column, <code>--show-labels</code> shows them all.',
        `$ kubectl get pods -l app=web,env=prod
$ kubectl get pods -L app,env
NAME                  READY   STATUS    RESTARTS   AGE   APP   ENV
web-7d9f8c6b5-x2k4p   1/1     Running   0          2d    web   prod
api-5c4b6d9f7-k9p3w   1/1     Running   0          2d    api   prod`)}
      ${cmd('look-watch', '-w: keep watching', 'Prints changes as they happen. Handy during a rollout. Press Ctrl+C to stop.',
        `$ kubectl get pods -w`)}
      ${cmd('look-output', '-o yaml, -o jsonpath', '<code>-o yaml</code> prints the whole object as Kubernetes stores it. <code>jsonpath</code> pulls out one field:',
        `$ kubectl get pod web-7d9f8c6b5-x2k4p -o jsonpath='{.status.podIP}'
10.244.1.12`)}

      <h2 id="look-top"><span class="step">2</span>top: how much are they using?</h2>
      <p>Live CPU and memory use, not the requests or limits you set. It needs the
      <a href="#/metrics-server">metrics-server</a> add-on; without it you get <code>error: Metrics API not available</code>.</p>
      <pre class="code">$ kubectl top nodes
NAME       CPU(cores)   CPU(%)   MEMORY(bytes)   MEMORY(%)
worker-1   412m         10%      5120Mi          36%

$ kubectl top pods -n team-a --sort-by=memory
NAME                  CPU(cores)   MEMORY(bytes)
db-0                  220m         1840Mi
web-7d9f8c6b5-x2k4p   12m          48Mi

$ kubectl top pods --containers     <span class="cm"># one line per container: app vs. sidecar</span></pre>
      <p>Its best use: comparing real usage with your <a href="#/resources">requests and limits</a>. A Pod using 48Mi
      with a 2Gi request wastes room on its node; one sitting at its memory limit is about to be OOMKilled. It's a
      snapshot only, with no history: for graphs over time, you need monitoring like Prometheus.</p>

      <h2 id="look-describe"><span class="step">3</span>describe</h2>
      <p>The full story of one object, ending with its <strong>Events</strong>: the first place to look when a Pod is
      Pending or crashing.</p>
      <pre class="code">$ kubectl describe pod web-7d9f8c6b5-x2k4p
<span class="cm">… (labels, containers, volumes, conditions)</span>
Events:
  Type     Reason     Age   From               Message
  ----     ------     ----  ----               -------
  Normal   Scheduled  2m    default-scheduler  Successfully assigned team-a/web-7d9f8c6b5-x2k4p to worker-1
  Normal   Pulling    2m    kubelet            Pulling image "nginx:1.28"
  Warning  Failed     1m    kubelet            Failed to pull image "nginx:1.28x": not found</pre>

      <h2 id="look-logs"><span class="step">4</span>logs</h2>
      ${cmd('look-logs-f', 'Follow, recent, previous', '<code>-f</code> follows live output, <code>--since</code> limits how far back, and <code>--previous</code> shows the logs of the container that just <em>crashed</em>, which is usually the one you want.',
        `$ kubectl logs deploy/web -f --since=10m
$ kubectl logs web-7d9f8c6b5-x2k4p --previous
<span class="cm"># one container of a multi-container Pod:</span>
$ kubectl logs team-docs -c oauth2-proxy`)}

      <h2 id="look-events"><span class="step">5</span>events</h2>
      ${cmd('look-events-sorted', 'What just happened, cluster-wide', 'Everything Kubernetes did recently in a namespace, oldest first.',
        `$ kubectl get events -n team-a --sort-by=.lastTimestamp`)}
      <p>Keep the ${A('https://kubernetes.io/docs/reference/kubectl/quick-reference/', 'kubectl quick reference')} nearby.</p>
    `
  },
}

/* ---------- Changing things ---------- */

export const cliChange: Lesson = {
  id: 'cli-change',
  title: 'Changing things',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">CLI</span>
      <h1>Changing <span class="grad-text">things</span></h1>
      <p class="lead">Quick operational changes. In a GitOps setup, prefer changing Git: these commands are for
      emergencies, experiments, and clusters you manage by hand.</p>

      <h2 id="chg-scale"><span class="step">1</span>scale</h2>
      ${cmd('chg-scale-cmd', 'More or fewer replicas, right now', 'Works for Deployments and StatefulSets.',
        `$ kubectl scale deployment web --replicas=5
deployment.apps/web scaled`)}

      <h2 id="chg-rollout"><span class="step">2</span>rollout</h2>
      ${cmd('chg-status', 'Watch a rollout finish', 'Waits until every new Pod is ready, or tells you it\'s stuck. Great in CI pipelines.',
        `$ kubectl rollout status deployment/web
Waiting for deployment "web" rollout to finish: 2 of 3 updated replicas are available...
deployment "web" successfully rolled out`, true)}
      ${cmd('chg-restart', 'Restart every Pod, one at a time', 'A rolling restart, for example to pick up a changed ConfigMap or Secret held in environment variables.',
        `$ kubectl rollout restart deployment/web
deployment.apps/web restarted`)}
      ${cmd('chg-undo', 'Go back', 'Deployments keep their old ReplicaSets, so undo is instant.',
        `$ kubectl rollout history deployment/web
$ kubectl rollout undo deployment/web
deployment.apps/web rolled back`)}

      <h2 id="chg-image"><span class="step">3</span>set image</h2>
      ${cmd('chg-image-cmd', 'Change one container\'s image', 'Starts a rolling update, like editing the YAML would.',
        `$ kubectl set image deployment/web web=nginx:1.28
deployment.apps/web image updated`)}

      <h2 id="chg-safe"><span class="step">4</span>Before you apply</h2>
      ${cmd('chg-diff', 'diff: what would change?', 'Compares your file with what\'s live in the cluster, like <code>git diff</code>.',
        `$ kubectl diff -f web.yaml`)}
      ${cmd('chg-dry', '--dry-run=server: would it be accepted?', 'Sends it to the API server for every check, but saves nothing.',
        `$ kubectl apply -f web.yaml --dry-run=server
deployment.apps/web configured (server dry run)`)}

      <div class="callout warn">
        <span class="callout-title">kubectl edit is tempting</span>
        <code>kubectl edit deployment web</code> opens the live object in your editor and saves it straight to the
        cluster. Fast, but the change exists nowhere else, and GitOps will undo it. Use it to experiment, then put
        the change in Git.
      </div>
    `
  },
}

/* ---------- Getting inside a Pod ---------- */

export const cliInside: Lesson = {
  id: 'cli-inside',
  title: 'Getting inside a Pod',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">CLI</span>
      <h1>Getting <span class="grad-text">inside</span> a Pod</h1>
      <p class="lead">When logs aren't enough: run commands in a container, reach it from your laptop, or copy files
      in and out.</p>

      <h2 id="in-exec"><span class="step">1</span>exec</h2>
      ${cmd('in-exec-shell', 'A shell inside a container', '<code>-it</code> makes it interactive. Everything after <code>--</code> runs inside.',
        `$ kubectl exec -it web-7d9f8c6b5-x2k4p -- sh
/ # ls /usr/share/nginx/html
index.html
/ # exit`)}
      ${cmd('in-exec-one', 'One command, no shell', 'Pick any Pod of a Deployment with <code>deploy/web</code>.',
        `$ kubectl exec deploy/web -- env
APP_ENV=production
LOG_LEVEL=info`)}

      <h2 id="in-pf"><span class="step">2</span>port-forward</h2>
      <p>Reach a Pod or Service from your laptop, without exposing it at all. Traffic goes through the API server, over
      your existing kubectl connection:</p>
      ${lab('lab-pf', 'localhost:8080 → the cluster', '<svg class="viz" viewBox="0 0 660 170" role="img" aria-label="A browser on your laptop opens localhost:8080. kubectl carries the traffic through the API server to the web Service inside the cluster, which reaches a Pod."></svg>')}
      <pre>$ kubectl port-forward svc/web 8080:80
Forwarding from 127.0.0.1:8080 -> 80
Forwarding from [::1]:8080 -> 80</pre>
      <p>Then open <code>http://localhost:8080</code>. Perfect for admin dashboards and databases nobody should reach
      from the internet. It stops when you press Ctrl+C. See
      ${A('https://kubernetes.io/docs/tasks/access-application-cluster/port-forward-access-application-cluster/', 'port forwarding')}.</p>

      <h2 id="in-cp"><span class="step">3</span>cp</h2>
      ${cmd('in-cp-cmd', 'Copy files in and out', '<code>namespace/pod:path</code> on one side, a local path on the other. The container needs <code>tar</code> installed.',
        `$ kubectl cp team-a/web-7d9f8c6b5-x2k4p:/var/log/nginx/access.log ./access.log
$ kubectl cp ./index.html team-a/web-7d9f8c6b5-x2k4p:/usr/share/nginx/html/index.html`, true)}

      <h2 id="in-debug"><span class="step">4</span>debug</h2>
      ${cmd('in-debug-cmd', 'When the image has no shell', 'Many images are minimal, with no <code>sh</code> to exec into. <code>kubectl debug</code> adds a temporary container with your tools, sharing the Pod\'s processes and network.',
        `$ kubectl debug -it web-7d9f8c6b5-x2k4p --image=busybox:1.36 --target=web`, true)}
      ${cmd('in-debug-copy', 'When it crashes too fast to look at', 'A Pod in CrashLoopBackOff never stays up long enough. <code>--copy-to</code> starts a copy of it with a shell instead of the app, so you can check its files and settings. Delete the copy when you\'re done.',
        `$ kubectl debug web-7d9f8c6b5-x2k4p -it --copy-to=web-debug --container=web -- sh
/ # env | grep DATABASE
/ # exit
$ kubectl delete pod web-debug`, true)}
      <p>See ${A('https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/', 'debugging running Pods')}.</p>
    `
    return pfAnim($(root, '#lab-pf'))
  },
}

function pfAnim(labEl: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(labEl, 'svg')
  svg.innerHTML = `
    <g class="box you"><rect x="10" y="50" width="150" height="70" rx="12" /></g>
    <text x="85" y="78" text-anchor="middle" class="svg-sub">your laptop</text>
    <text x="85" y="98" text-anchor="middle" class="svg-tiny">localhost:8080</text>
    <path class="wire svc-wire on" d="M160 85 L240 85" />
    <g class="host cluster-edge"><rect x="230" y="10" width="420" height="150" rx="16" /></g>
    <text x="246" y="30" class="svg-tiny">cluster (nothing exposed)</text>
    <g class="box cp"><rect x="250" y="55" width="130" height="60" rx="12" /></g>
    <text x="315" y="90" text-anchor="middle" class="svg-sub">API server</text>
    <path class="wire" d="M380 85 L430 85" />
    <g class="box svc on"><rect x="430" y="55" width="100" height="60" rx="12" /></g>
    <text x="480" y="82" text-anchor="middle" class="svg-sub">Service</text>
    <text x="480" y="100" text-anchor="middle" class="svg-tiny">web :80</text>
    <path class="wire" d="M530 85 L570 85" />
    <g class="ctr tint-deploy"><rect x="572" y="70" width="60" height="30" rx="7" /></g>
    <text x="602" y="90" text-anchor="middle" class="svg-tiny bar-text">web Pod</text>`
  return autoplay(labEl, async (pause) => {
    status(labEl, 'forwarding', 'teal')
    caption(labEl, 'Your browser opens localhost:8080. kubectl carries it to the API server…')
    await packet(svg, [{ x: 160, y: 85 }, { x: 315, y: 85 }], 900)
    caption(labEl, '…which passes it to the Service, and on to a Pod. The answer comes back the same way.')
    await packet(svg, [{ x: 315, y: 85 }, { x: 480, y: 85 }, { x: 602, y: 85 }], 1000)
    await packet(svg, [{ x: 602, y: 85 }, { x: 160, y: 85 }], 1300, 'down-packet')
    await pause(2600)
  })
}

/* ---------- Working with nodes ---------- */

export const cliNodes: Lesson = {
  id: 'cli-nodes',
  title: 'Working with nodes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">CLI</span>
      <h1>Working with <span class="grad-text">nodes</span></h1>
      <p class="lead">Patching a machine, replacing a disk, investigating a noisy neighbor: you'll need to take nodes
      out of service gracefully, and see how busy they are.</p>

      <h2 id="nd-top"><span class="step">1</span>top: how busy?</h2>
      <p><code>kubectl top nodes</code> shows each node's live CPU and memory use. More in
      <a href="#/cli-look#look-top">Looking around</a>.</p>

      <h2 id="nd-drain"><span class="step">2</span>cordon, drain, uncordon</h2>
      <ul>
        <li><strong>cordon</strong>: no new Pods on this node. The ones already there stay.</li>
        <li><strong>drain</strong>: cordon, then evict every Pod so they're recreated elsewhere. It respects
        PodDisruptionBudgets.</li>
        <li><strong>uncordon</strong>: the node takes new Pods again.</li>
      </ul>
      ${lab('lab-drain', 'Taking worker-1 out for maintenance', '<pre class="term code" data-k="term" style="min-height:22em"></pre>')}
      <p>DaemonSet Pods are skipped (<code>--ignore-daemonsets</code>): they belong on every node, and would come right
      back anyway. Pods using <code>emptyDir</code> lose that scratch data when evicted, so drain asks you to confirm
      with <code>--delete-emptydir-data</code>. See
      ${A('https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/', 'safely draining a node')}.</p>
    `
    return drainAnim($(root, '#lab-drain'))
  },
}

function drainAnim(labEl: HTMLElement): () => void {
  const term = $(labEl, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }
  const nodes = (w1: string) => [
    `NAME       ${'STATUS'.padEnd(27)}ROLES    AGE   VERSION`,
    `worker-1   ${w1.padEnd(27)}<none>   30d   v1.36.4`,
    `worker-2   ${'Ready'.padEnd(27)}<none>   30d   v1.36.4`,
  ]
  return autoplay(labEl, async (pause) => {
    lines.length = 0
    show('$ kubectl cordon worker-1', 'node/worker-1 cordoned', '', '$ kubectl get nodes', ...nodes('Ready,SchedulingDisabled'))
    status(labEl, 'cordoned', 'amber')
    caption(labEl, 'Cordon: worker-1 takes no new Pods, but keeps the ones it has.')
    if (!(await pause(2800))) return
    show(
      '',
      '$ kubectl drain worker-1 --ignore-daemonsets --delete-emptydir-data',
      'node/worker-1 already cordoned',
      'Warning: ignoring DaemonSet-managed Pods: team-a/log-collector-x2k4p',
      'evicting pod team-a/web-7d9f8c6b5-x2k4p',
      'evicting pod team-a/db-0',
      'pod/web-7d9f8c6b5-x2k4p evicted',
      'pod/db-0 evicted',
      'node/worker-1 drained',
    )
    status(labEl, 'drained', 'red')
    caption(labEl, 'Drain: every Pod is evicted and recreated on other nodes. Now patch or replace the machine.')
    if (!(await pause(3600))) return
    show('', '$ kubectl uncordon worker-1', 'node/worker-1 uncordoned')
    status(labEl, 'back in service', 'teal')
    caption(labEl, 'Uncordon: worker-1 accepts new Pods again.')
    await pause(3200)
  })
}

/* ---------- Switching clusters ---------- */

export const cliContexts: Lesson = {
  id: 'cli-contexts',
  title: 'Switching clusters',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">CLI</span>
      <h1>Switching <span class="grad-text">clusters</span></h1>
      <p class="lead">kubectl reads its connection settings from a <strong>kubeconfig</strong> file,
      <code>~/.kube/config</code>. It can hold many clusters. Each <strong>context</strong> is a cluster, a user, and a
      default namespace.</p>

      <h2 id="ctx-kubectl"><span class="step">1</span>With kubectl</h2>
      ${cmd('ctx-list', 'List and switch contexts', 'The <code>*</code> marks the one you\'re using.',
        `$ kubectl config get-contexts
CURRENT   NAME   CLUSTER   AUTHINFO     NAMESPACE
*         dev    dev       dev-admin    team-a
          prod   prod      prod-admin

$ kubectl config use-context prod
Switched to context "prod".`)}
      ${cmd('ctx-ns', 'Change the default namespace', 'Saves typing <code>-n</code> on every command.',
        `$ kubectl config set-context --current --namespace=team-a
Context "prod" modified.`)}

      <h2 id="ctx-kubectx"><span class="step">2</span>Faster: kubectx and kubens</h2>
      <p>${A('https://github.com/ahmetb/kubectx', 'kubectx and kubens')} are two tiny tools for exactly this, with
      tab completion:</p>
      <pre>$ kubectx
dev
prod
$ kubectx prod
Switched to context "prod".
$ kubectx -                          <span class="cm"># back to the previous one</span>
Switched to context "dev".
$ kubens team-a
Context "dev" modified.
Active namespace is "team-a".</pre>

      <div class="callout warn">
        <span class="callout-title">Know where you are</span>
        The classic mistake: a command meant for dev, run against prod. Show the current context in your shell prompt,
        give production a context name you can't miss, and double-check before anything destructive.
        ${A('https://k9scli.io/', 'k9s')}, a terminal UI for Kubernetes, shows the context at all times.
      </div>
    `
  },
}

/* ---------- Troubleshooting ---------- */

const fix = (id: string, state: string, means: string, look: string, out: string, fixes: string[]) => `
  <h3 id="${id}"><code>${state}</code></h3>
  <p><strong>What it means:</strong> ${means}</p>
  <p><strong>Look with:</strong> <code>${look}</code></p>
  <pre class="code">${out}</pre>
  <p><strong>Usual fixes:</strong></p>
  <ul>${fixes.map((f) => `<li>${f}</li>`).join('')}</ul>`

export const cliTroubleshoot: Lesson = {
  id: 'cli-troubleshoot',
  title: 'Troubleshooting',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">CLI</span>
      <h1><span class="grad-text">Troubleshooting</span></h1>
      <p class="lead">"My Pod isn't working" almost always shows up as one of a handful of statuses. Each one points
      somewhere specific. Start with <code>kubectl get pods</code>, then follow the status.</p>

      <h2 id="ts-order"><span class="step">1</span>Three commands, in this order</h2>
      <ol>
        <li><code>kubectl get pods</code>: what's the status?</li>
        <li><code>kubectl describe pod &lt;name&gt;</code>: read the <strong>Events</strong> at the bottom.</li>
        <li><code>kubectl logs &lt;name&gt; --previous</code>: what did the app say before it died?</li>
      </ol>
      <p>Still stuck? Look from inside. Minimal images often have no shell to <code>exec</code> into, so
      <a href="#/cli-inside#in-debug"><code>kubectl debug</code></a> adds a temporary container with your own tools,
      next to the app:</p>
      <pre class="code">$ kubectl debug -it web-7d9f8c6b5-x2k4p --image=busybox:1.36 --target=web
/ # wget -qO- localhost:8080/healthz
/ # nslookup db</pre>

      <h2 id="ts-statuses"><span class="step">2</span>Status by status</h2>
      ${fix('ts-pending', 'Pending', 'No node can take the Pod, so it was never started.', 'kubectl describe pod web-7d9f8c6b5-x2k4p',
        `Events:
  Warning  FailedScheduling  12s  default-scheduler  0/3 nodes are available: 3 Insufficient memory.`,
        [
          'Its requests are bigger than any node has left: lower them, or add nodes (<a href="#/resources#res-alloc">Requests & limits</a>).',
          'A nodeSelector or affinity no node matches (<a href="#/nodeselector">Node selectors</a>).',
          'Its PVC isn\'t bound yet, or its disk lives in another zone than any node that fits (<a href="#/storageclass">StorageClasses</a>).',
        ])}
      ${fix('ts-pull', 'ImagePullBackOff / ErrImagePull', 'The node can\'t download the image, and is waiting longer and longer between tries.', 'kubectl describe pod web-7d9f8c6b5-x2k4p',
        `Events:
  Warning  Failed   20s  kubelet  Failed to pull image "nginx:1.28x": not found
  Normal   BackOff  5s   kubelet  Back-off pulling image "nginx:1.28x"`,
        [
          'A typo in the image name or tag.',
          'A private registry with no pull secret (<a href="#/secret#sec-registry">a registry login</a>).',
        ])}
      ${fix('ts-crash', 'CrashLoopBackOff', 'The container starts, crashes, and is restarted, with longer and longer waits in between.', 'kubectl logs web-7d9f8c6b5-x2k4p --previous',
        `$ kubectl get pods
NAME                  READY   STATUS             RESTARTS      AGE
web-7d9f8c6b5-x2k4p   0/1     CrashLoopBackOff   5 (40s ago)   4m
$ kubectl logs web-7d9f8c6b5-x2k4p --previous
Error: DATABASE_URL is not set`,
        [
          'The app itself fails at startup: missing setting, wrong config. The <code>--previous</code> logs say why.',
          'A liveness probe killing a slow starter: add a startup probe (<a href="#/probes#pr-slow">Probes</a>).',
          'Logs say nothing useful? Start a copy of the Pod with a shell instead of the app, and look around: <code>kubectl debug web-7d9f8c6b5-x2k4p -it --copy-to=web-debug --container=web -- sh</code>. Delete <code>web-debug</code> when you\'re done (<a href="#/cli-inside#in-debug">debug</a>).',
        ])}
      ${fix('ts-oom', 'OOMKilled', 'The container used more memory than its limit, and was killed.', 'kubectl describe pod web-7d9f8c6b5-x2k4p',
        `    Last State:     Terminated
      Reason:       OOMKilled
      Exit Code:    137`,
        [
          'Raise the memory limit, if the app really needs more.',
          'Or find the leak. Either way, see <a href="#/resources#res-mem-cpu">Requests & limits</a>.',
        ])}
      ${fix('ts-config', 'CreateContainerConfigError', 'The Pod refers to a ConfigMap or Secret that doesn\'t exist.', 'kubectl describe pod web-7d9f8c6b5-x2k4p',
        `Events:
  Warning  Failed  8s  kubelet  Error: configmap "web-config" not found`,
        [
          'Create the missing ConfigMap or Secret, or fix its name or namespace. It must be in the Pod\'s namespace.',
        ])}
      ${fix('ts-ready', 'Running, but 0/1 Ready', 'The app is up, but its readiness probe fails, so its Services send it nothing.', 'kubectl describe pod web-7d9f8c6b5-x2k4p',
        `Events:
  Warning  Unhealthy  5s  kubelet  Readiness probe failed: HTTP probe failed with statuscode: 503`,
        [
          'Check what the readiness endpoint checks, and why it says no (<a href="#/probes">Probes</a>).',
        ])}
      ${fix('ts-term', 'Terminating, forever', 'Something is waiting on a finalizer that nobody removes.', `kubectl get pod web-7d9f8c6b5-x2k4p -o jsonpath='{.metadata.finalizers}'`,
        `["example.com/delete-stored-backups"]`,
        ['Fix the controller that owns the finalizer (<a href="#/finalizers">Finalizers</a>).'])}

      <h2 id="ts-svc"><span class="step">3</span>The Pod is fine, but the Service isn't</h2>
      <p>If Pods are Running and Ready but <code>http://web</code> doesn't answer, check that the Service actually found
      them. An empty list means its <a href="#/service">selector</a> doesn't match the Pods' labels:</p>
      <pre class="code">$ kubectl get endpointslices -l kubernetes.io/service-name=web
NAME        ADDRESSTYPE   PORTS   ENDPOINTS                 AGE
web-8xk2p   IPv4          80      10.244.1.12,10.244.2.31   2d</pre>
      <p>Then test the Service directly from your laptop with
      <a href="#/cli-inside#in-pf"><code>kubectl port-forward svc/web 8080:80</code></a>, which takes Ingress and DNS
      out of the picture.</p>

      <div class="callout tip">
        <span class="callout-title">Events go back a while</span>
        <code>kubectl get events -n team-a --sort-by=.lastTimestamp</code> shows everything that happened recently in a
        namespace, not just one Pod. Often the answer is a few lines up. See
        ${A('https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/', 'debugging Pods')}.
      </div>
      <p>Next: getting traffic into the cluster.</p>
    `
  },
}
