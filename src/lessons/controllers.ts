import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'
import { packet } from './gitops.ts'

type Pt = { x: number; y: number }
type B = { x: number; y: number; w: number; h: number }
const mid = (b: B): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })
const A = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`

/* ---------- What a controller does ---------- */

export const controllers: Lesson = {
  id: 'controllers',
  title: 'Writing a controller',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1>Writing a <span class="grad-text">controller</span></h1>
      <p class="lead">A CRD on its own is just stored data. A <strong>controller</strong> is the program that makes it
      mean something. Every controller in Kubernetes, the built-in ones included, works the same way, whatever
      language it's written in.</p>

      <h2 id="ctl-loop"><span class="step">1</span>The reconcile loop</h2>
      <ol>
        <li><strong>Watch.</strong> Ask the API server to be told whenever an object of its kind changes.</li>
        <li><strong>Read the desired state</strong>, from the object's <code>spec</code>.</li>
        <li><strong>Read the actual state</strong>: the objects it manages, as they are right now.</li>
        <li><strong>Act</strong> to make actual match desired: create, update or delete.</li>
        <li><strong>Report</strong> back in the object's <code>status</code>.</li>
      </ol>
      <p>Two habits make controllers reliable. They're <strong>level-based</strong>: they don't care <em>what</em>
      changed, only how things are now, so a missed event is caught next time. And they're <strong>idempotent</strong>:
      running the loop twice in a row does nothing the second time.</p>

      <h2 id="ctl-example"><span class="step">2</span>Our example: a Backup controller</h2>
      <p>We'll write a controller for the <code>Backup</code> kind from <a href="#/crd">Custom resources</a>. For each
      Backup, it keeps a <strong>CronJob</strong> that runs the backup on the Backup's schedule:</p>
      <section class="lab" id="lab-ctl">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A controller keeping a CronJob in line</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 220" role="img" aria-label="A Backup is created; the controller sees it, finds no CronJob, and creates one. The schedule changes; the controller updates the CronJob. Someone deletes the CronJob; the controller recreates it."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>This is the CronJob it creates for the <code>nightly</code> Backup:</p>
      <pre>apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly-backup
  namespace: team-a
  <span class="hl">ownerReferences:</span>   <span class="cm"># who owns this CronJob</span>
    - apiVersion: example.com/v1
      kind: Backup
      name: nightly
      uid: 3f1c2a9e-7b4d-4e8a-9c61-2d5b8f0a7e14
      controller: true
spec:
  schedule: "0 2 * * *"           <span class="cm"># copied from the Backup</span>
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: backup
              image: ghcr.io/example/db-backup:1.0
              args: ["--database", "db"]</pre>
      <p>The <strong>owner reference</strong> does a lot of work: delete the Backup, and Kubernetes deletes its
      CronJob automatically. It's how a Deployment cleans up its ReplicaSets, too.</p>

      <h2 id="ctl-rbac"><span class="step">3</span>A controller needs permissions</h2>
      <p>It runs in a Pod, as a ServiceAccount, and RBAC applies like for anyone else:</p>
      <pre>apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: backup-controller
rules:
  - apiGroups: ["example.com"]
    resources: ["backups"]
    verbs: ["get", "list", "watch"]
  - apiGroups: ["example.com"]
    resources: ["backups/status"]     <span class="cm"># to report status</span>
    verbs: ["update", "patch"]
  - apiGroups: ["batch"]
    resources: ["cronjobs"]
    verbs:
      - get
      - list
      - watch
      - create
      - update
      - patch
      - delete</pre>

      <h2 id="ctl-langs"><span class="step">4</span>Any language will do</h2>
      <p>A controller is just a program talking to the Kubernetes API, so any language with a Kubernetes client
      works:</p>
      <table class="simple">
        <thead><tr><th>Language</th><th>Common choice</th></tr></thead>
        <tbody>
          <tr><td>Go</td><td>Kubebuilder or the Operator SDK. Kubernetes itself is written in Go, so this is the most
          common path.</td></tr>
          <tr><td>TypeScript</td><td>The official JavaScript client, <code>@kubernetes/client-node</code>.</td></tr>
          <tr><td>Python</td><td>Kopf.</td></tr>
          <tr><td>Java, Rust</td><td>Java Operator SDK, kube-rs.</td></tr>
          <tr><td>Anything</td><td><strong>Metacontroller</strong>: you write only the logic, as a small web
          service.</td></tr>
        </tbody>
      </table>
      <p>The next three pages build the same Backup controller three ways.</p>
    `
    return loopAnim($(root, '#lab-ctl'))
  },
}

function loopAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const BK: B = { x: 10, y: 60, w: 170, h: 100 }
  const CT: B = { x: 245, y: 70, w: 170, h: 80 }
  const CJ: B = { x: 480, y: 60, w: 170, h: 100 }
  svg.innerHTML = `
    <path class="wire" d="M${BK.x + BK.w} ${mid(BK).y} L${CT.x} ${mid(CT).y}" />
    <path class="wire" d="M${CT.x + CT.w} ${mid(CT).y} L${CJ.x} ${mid(CJ).y}" />
    <g class="box svc"><rect x="${BK.x}" y="${BK.y}" width="${BK.w}" height="${BK.h}" rx="12" /></g>
    <text x="${BK.x + 14}" y="${BK.y + 24}" class="svg-sub">Backup: nightly</text>
    <text x="${BK.x + 14}" y="${BK.y + 48}" class="svg-tiny" data-k="spec"></text>
    <text x="${BK.x + 14}" y="${BK.y + 70}" class="svg-tiny" data-k="bstatus"></text>
    <g class="box cp"><rect x="${CT.x}" y="${CT.y}" width="${CT.w}" height="${CT.h}" rx="12" /></g>
    <text x="${mid(CT).x}" y="${CT.y + 30}" text-anchor="middle" class="svg-sub">controller</text>
    <text x="${mid(CT).x}" y="${CT.y + 52}" text-anchor="middle" class="svg-tiny" data-k="step"></text>
    <g class="entry" data-k="cj">
      <g class="box pod"><rect x="${CJ.x}" y="${CJ.y}" width="${CJ.w}" height="${CJ.h}" rx="12" /></g>
      <text x="${CJ.x + 14}" y="${CJ.y + 24}" class="svg-sub">CronJob</text>
      <text x="${CJ.x + 14}" y="${CJ.y + 46}" class="svg-tiny">nightly-backup</text>
      <text x="${CJ.x + 14}" y="${CJ.y + 68}" class="svg-tiny" data-k="cjs"></text>
    </g>
    <text x="${mid(CJ).x}" y="${CJ.y + CJ.h + 26}" text-anchor="middle" class="svg-tiny" data-k="gone"></text>`
  const q = (s: string) => svg.querySelector(s)!
  const t = (k: string, v: string) => (q(`[data-k=${k}]`).textContent = v)
  const cj = (on: boolean) => q('[data-k=cj]').classList.toggle('show', on)
  const watch = () => packet(svg, [{ x: BK.x + BK.w, y: mid(BK).y }, { x: CT.x, y: mid(CT).y }], 700, 'down-packet')
  const act = () => packet(svg, [{ x: CT.x + CT.w, y: mid(CT).y }, { x: CJ.x, y: mid(CJ).y }], 700)

  return autoplay(lab, async (pause) => {
    t('spec', 'schedule: 0 2 * * *')
    t('bstatus', 'status: (none)')
    t('step', '')
    t('cjs', '')
    t('gone', '')
    cj(false)
    status(lab, 'new Backup', 'amber')
    caption(lab, 'A Backup is created. The controller is watching, so it hears about it.')
    await watch()
    t('step', 'CronJob? none → create')
    caption(lab, 'Desired: a CronJob. Actual: none. So it creates one…')
    if (!(await pause(1200))) return
    await act()
    t('cjs', 'schedule: 0 2 * * *')
    cj(true)
    t('bstatus', 'status: cronJob ready')
    t('step', 'in sync')
    status(lab, 'in sync', 'teal')
    caption(lab, '…and reports it in the Backup\'s status.')
    if (!(await pause(2200))) return
    t('spec', 'schedule: 0 4 * * *')
    status(lab, 'spec changed', 'amber')
    caption(lab, 'Someone moves the backup to 4:00. The controller sees the change…')
    await watch()
    t('step', 'schedule differs → update')
    if (!(await pause(1000))) return
    await act()
    t('cjs', 'schedule: 0 4 * * *')
    t('step', 'in sync')
    status(lab, 'in sync', 'teal')
    caption(lab, '…and updates the CronJob to match.')
    if (!(await pause(2200))) return
    cj(false)
    t('gone', 'deleted by hand!')
    status(lab, 'drift', 'red')
    caption(lab, 'Someone deletes the CronJob. The controller watches CronJobs it owns, too…')
    if (!(await pause(1400))) return
    t('step', 'CronJob? none → create')
    await act()
    cj(true)
    t('gone', '')
    t('step', 'in sync')
    status(lab, 'in sync', 'teal')
    caption(lab, '…and simply puts it back. It only ever asks: how should things be, and how are they now?')
    await pause(3200)
  })
}

/* ---------- In Go ---------- */

export const controllerGo: Lesson = {
  id: 'controller-go',
  title: 'In Go (Kubebuilder)',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Writing a controller</span>
      <h1>A controller in <span class="grad-text">Go</span></h1>
      <p class="lead">Go is the language of Kubernetes, and <strong>Kubebuilder</strong> is the standard way to build
      controllers in it. It generates the project, the CRD from your Go types, the RBAC, and the plumbing that watches
      and caches objects. You write the reconcile function.</p>

      <h2 id="go-types"><span class="step">1</span>The type</h2>
      <p>You describe the Backup as Go structs. Kubebuilder generates the CRD YAML from them:</p>
      <pre class="code"><span class="cm">// api/v1/backup_types.go</span>
type BackupSpec struct {
	Schedule string \`json:"schedule"\`
	Database string \`json:"database"\`
}

type BackupStatus struct {
	CronJob string \`json:"cronJob,omitempty"\`
}

<span class="cm">// +kubebuilder:object:root=true</span>
<span class="cm">// +kubebuilder:subresource:status</span>
type Backup struct {
	metav1.TypeMeta   \`json:",inline"\`
	metav1.ObjectMeta \`json:"metadata,omitempty"\`

	Spec   BackupSpec   \`json:"spec,omitempty"\`
	Status BackupStatus \`json:"status,omitempty"\`
}</pre>

      <h2 id="go-reconcile"><span class="step">2</span>The reconcile function</h2>
      <p>Called whenever a Backup, or a CronJob it owns, changes. It's the loop from the previous page, in Go:</p>
      <pre class="code"><span class="cm">// internal/controller/backup_controller.go</span>

<span class="cm">// +kubebuilder:rbac:groups=example.com,resources=backups,verbs=get;list;watch</span>
<span class="cm">// +kubebuilder:rbac:groups=example.com,resources=backups/status,verbs=update;patch</span>
<span class="cm">// +kubebuilder:rbac:groups=batch,resources=cronjobs,verbs=get;list;watch;create;update;patch;delete</span>

func (r *BackupReconciler) Reconcile(ctx context.Context, req ctrl.Request) (ctrl.Result, error) {
	<span class="cm">// 1. Desired state: read the Backup.</span>
	var backup examplev1.Backup
	if err := r.Get(ctx, req.NamespacedName, &backup); err != nil {
		<span class="cm">// Deleted? Its owner reference cleans up the CronJob for us.</span>
		return ctrl.Result{}, client.IgnoreNotFound(err)
	}

	<span class="cm">// 2. Make the CronJob match, creating it if needed.</span>
	cron := &batchv1.CronJob{ObjectMeta: metav1.ObjectMeta{
		Name:      backup.Name + "-backup",
		Namespace: backup.Namespace,
	}}
	_, err := <span class="hl">controllerutil.CreateOrUpdate</span>(ctx, r.Client, cron, func() error {
		cron.Spec.Schedule = backup.Spec.Schedule
		pod := &cron.Spec.JobTemplate.Spec.Template.Spec
		pod.RestartPolicy = corev1.RestartPolicyOnFailure
		pod.Containers = []corev1.Container{{
			Name:  "backup",
			Image: "ghcr.io/example/db-backup:1.0",
			Args:  []string{"--database", backup.Spec.Database},
		}}
		<span class="cm">// "This CronJob belongs to this Backup."</span>
		return <span class="hl">controllerutil.SetControllerReference</span>(&backup, cron, r.Scheme)
	})
	if err != nil {
		<span class="cm">// returned errors are retried automatically</span>
		return ctrl.Result{}, err
	}

	<span class="cm">// 3. Report.</span>
	backup.Status.CronJob = cron.Name
	return ctrl.Result{}, r.Status().Update(ctx, &backup)
}

<span class="cm">// Watch Backups, and the CronJobs they own.</span>
func (r *BackupReconciler) SetupWithManager(mgr ctrl.Manager) error {
	return ctrl.NewControllerManagedBy(mgr).
		<span class="hl">For(&examplev1.Backup{})</span>.
		<span class="hl">Owns(&batchv1.CronJob{})</span>.
		Complete(r)
}</pre>
      <p>The <code>// +kubebuilder:rbac</code> comments become the ClusterRole, and <code>Owns</code> is what makes the
      controller notice when someone deletes the CronJob.</p>

      <h2 id="go-run"><span class="step">3</span>Running it</h2>
      <p><code>make manifests</code> generates the CRD and RBAC YAML, <code>make run</code> runs the controller from
      your machine against your current cluster, and <code>make docker-build deploy</code> packages it as an image and
      deploys it as a Deployment. Start with the ${A('https://book.kubebuilder.io/', 'Kubebuilder book')}.</p>
    `
  },
}

/* ---------- In TypeScript ---------- */

export const controllerTs: Lesson = {
  id: 'controller-ts',
  title: 'In TypeScript',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Writing a controller</span>
      <h1>A controller in <span class="grad-text">TypeScript</span></h1>
      <p class="lead">No framework required: the official JavaScript client,
      ${A('https://github.com/kubernetes-client/javascript', '@kubernetes/client-node')}, can watch objects and call the
      API. Here's the same Backup controller, as a single file.</p>

      <h2 id="ts-code"><span class="step">1</span>The code</h2>
      <pre class="code"><span class="cm">// controller.ts</span>
import * as k8s from '@kubernetes/client-node'

const kc = new k8s.KubeConfig()
kc.loadFromDefault() <span class="cm">// in a Pod, this uses its ServiceAccount</span>
const custom = kc.makeApiClient(k8s.CustomObjectsApi)
const batch = kc.makeApiClient(k8s.BatchV1Api)

type Backup = {
  metadata: k8s.V1ObjectMeta
  spec: { schedule: string; database: string }
}

<span class="cm">// Make the CronJob match the Backup. Safe to run any number of times.</span>
async function <span class="hl">reconcile</span>(backup: Backup) {
  const namespace = backup.metadata.namespace!
  const name = \`\${backup.metadata.name}-backup\`
  const cronJob: k8s.V1CronJob = {
    metadata: {
      name,
      namespace,
      ownerReferences: [{
        apiVersion: 'example.com/v1',
        kind: 'Backup',
        name: backup.metadata.name!,
        uid: backup.metadata.uid!,
        controller: true,
      }],
    },
    spec: {
      schedule: backup.spec.schedule,
      jobTemplate: { spec: { template: { spec: {
        restartPolicy: 'OnFailure',
        containers: [{
          name: 'backup',
          image: 'ghcr.io/example/db-backup:1.0',
          args: ['--database', backup.spec.database],
        }],
      } } } },
    },
  }
  try {
    await batch.replaceNamespacedCronJob({ name, namespace, body: cronJob })
  } catch (err) {
    if ((err as { code?: number }).code !== 404) throw err
    <span class="cm">// didn't exist yet</span>
    await batch.createNamespacedCronJob({ namespace, body: cronJob })
  }
}

<span class="cm">// Watch every Backup in the cluster.</span>
const informer = <span class="hl">k8s.makeInformer</span>(
  kc,
  '/apis/example.com/v1/backups',
  () => custom.listClusterCustomObject({
    group: 'example.com',
    version: 'v1',
    plural: 'backups',
  }),
)
informer.on('add', reconcile)
informer.on('update', reconcile)
<span class="cm">// on errors, reconnect after 5 seconds</span>
informer.on('error', () => setTimeout(() => informer.start(), 5000))
await informer.start()</pre>
      <p>An <strong>informer</strong> lists every Backup once, then keeps a watch open and calls you on each change.
      Deleting a Backup needs no code: the owner reference removes its CronJob.</p>

      <div class="callout warn">
        <span class="callout-title">A sketch, not production code</span>
        This keeps the idea visible. A real controller also re-checks everything every so often, notices when its
        CronJob is deleted (by watching CronJobs too), reports status, and retries with backoff. Frameworks like
        Kubebuilder give you those for free.
      </div>

      <h2 id="ts-run"><span class="step">2</span>Running it</h2>
      <p>Build it into an image, and run it as a Deployment with one replica, a ServiceAccount, and the ClusterRole
      from <a href="#/controllers#ctl-rbac">Writing a controller</a>. Run more than one replica and they'd fight;
      real controllers use <strong>leader election</strong> so only one acts at a time.</p>
    `
  },
}

/* ---------- With Metacontroller ---------- */

export const metacontroller: Lesson = {
  id: 'metacontroller',
  title: 'With Metacontroller',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Writing a controller</span>
      <h1>With <span class="grad-text">Metacontroller</span></h1>
      <p class="lead">${A('https://metacontroller.github.io/metacontroller/', 'Metacontroller')} is an add-on that does
      the hard parts of a controller for you: watching, caching, comparing, applying, owner references. You only write
      one function, as a small web service in any language: <em>given this Backup, what should exist?</em></p>

      <h2 id="mc-how"><span class="step">1</span>How it splits the work</h2>
      <section class="lab" id="lab-mc">
        <div class="lab-head"><span class="badge">WATCH</span><strong>Metacontroller calls your sync hook</strong></div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 200" role="img" aria-label="Metacontroller watches Backups. For each one, it sends the Backup and its current children to your sync web service, which answers with the CronJob that should exist. Metacontroller creates or updates it."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>

      <h2 id="mc-cc"><span class="step">2</span>Tell it what to manage</h2>
      <p>A <code>CompositeController</code> says: Backups are the parent, CronJobs are the children, and here's where to
      ask what the children should be:</p>
      <pre>apiVersion: metacontroller.k8s.io/v1alpha1
kind: CompositeController
metadata:
  name: backup-controller
spec:
  generateSelector: true
  <span class="hl">parentResource:</span>
    apiVersion: example.com/v1
    resource: backups
  <span class="hl">childResources:</span>
    - apiVersion: batch/v1
      resource: cronjobs
      updateStrategy:
        method: InPlace   <span class="cm"># update children in place</span>
  hooks:
    sync:
      webhook:
        <span class="hl">url: http://backup-sync.team-a/sync</span></pre>

      <h2 id="mc-hook"><span class="step">3</span>Write the sync hook</h2>
      <p>Metacontroller POSTs the parent and its current children as JSON. You answer with the status to set, and the
      children that should exist. Here in TypeScript, with no dependencies at all:</p>
      <pre class="code"><span class="cm">// sync.ts</span>
import { createServer } from 'node:http'

createServer(async (req, res) => {
  let body = ''
  for await (const chunk of req) body += chunk
  const { parent } = JSON.parse(body) <span class="cm">// the Backup</span>

  const cronJob = {
    apiVersion: 'batch/v1',
    kind: 'CronJob',
    metadata: { name: \`\${parent.metadata.name}-backup\` },
    spec: {
      schedule: parent.spec.schedule,
      jobTemplate: { spec: { template: { spec: {
        restartPolicy: 'OnFailure',
        containers: [{
          name: 'backup',
          image: 'ghcr.io/example/db-backup:1.0',
          args: ['--database', parent.spec.database],
        }],
      } } } },
    },
  }

  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(<span class="hl">{
    status: { cronJob: cronJob.metadata.name },
    children: [cronJob],
  }</span>))
}).listen(8080)</pre>
      <p>That's the whole controller. No watching, no owner references, no create-or-update: Metacontroller compares
      the children you return with what exists, and fixes the difference. It works the same in Python, Go, or
      anything else that can answer an HTTP request.</p>

      <div class="callout tip">
        <span class="callout-title">When to use it</span>
        Great for simple "this object should produce those objects" controllers, and for trying an idea quickly. For
        complex logic or high scale, a full framework like Kubebuilder gives you more control. See the
        ${A('https://metacontroller.github.io/metacontroller/api/compositecontroller.html', 'CompositeController reference')}.
      </div>
      <p>Next: using a finalizer in our controller.</p>
    `
    return mcAnim($(root, '#lab-mc'))
  },
}

function mcAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  const BK: B = { x: 10, y: 60, w: 140, h: 70 }
  const MC: B = { x: 220, y: 50, w: 180, h: 90 }
  const HOOK: B = { x: 470, y: 10, w: 180, h: 70 }
  const CJ: B = { x: 470, y: 115, w: 180, h: 70 }
  svg.innerHTML = `
    <path class="wire" d="M${BK.x + BK.w} ${mid(BK).y} L${MC.x} ${mid(MC).y}" />
    <path class="wire" d="M${MC.x + MC.w} ${mid(MC).y} L${HOOK.x} ${mid(HOOK).y}" />
    <path class="wire" d="M${MC.x + MC.w} ${mid(MC).y} L${CJ.x} ${mid(CJ).y}" />
    <g class="box svc"><rect x="${BK.x}" y="${BK.y}" width="${BK.w}" height="${BK.h}" rx="12" /></g>
    <text x="${mid(BK).x}" y="${BK.y + 30}" text-anchor="middle" class="svg-sub">Backup</text>
    <text x="${mid(BK).x}" y="${BK.y + 50}" text-anchor="middle" class="svg-tiny">nightly</text>
    <g class="box cp"><rect x="${MC.x}" y="${MC.y}" width="${MC.w}" height="${MC.h}" rx="12" /></g>
    <text x="${mid(MC).x}" y="${MC.y + 30}" text-anchor="middle" class="svg-sub">Metacontroller</text>
    <text x="${mid(MC).x}" y="${MC.y + 50}" text-anchor="middle" class="svg-tiny">watches, compares,</text>
    <text x="${mid(MC).x}" y="${MC.y + 66}" text-anchor="middle" class="svg-tiny">applies</text>
    <g class="box you"><rect x="${HOOK.x}" y="${HOOK.y}" width="${HOOK.w}" height="${HOOK.h}" rx="12" /></g>
    <text x="${mid(HOOK).x}" y="${HOOK.y + 30}" text-anchor="middle" class="svg-sub">your sync hook</text>
    <text x="${mid(HOOK).x}" y="${HOOK.y + 50}" text-anchor="middle" class="svg-tiny">any language</text>
    <g class="entry" data-k="cj"><g class="box pod"><rect x="${CJ.x}" y="${CJ.y}" width="${CJ.w}" height="${CJ.h}" rx="12" /></g>
    <text x="${mid(CJ).x}" y="${CJ.y + 30}" text-anchor="middle" class="svg-sub">CronJob</text>
    <text x="${mid(CJ).x}" y="${CJ.y + 50}" text-anchor="middle" class="svg-tiny">nightly-backup</text></g>`
  const cj = (on: boolean) => svg.querySelector('[data-k=cj]')!.classList.toggle('show', on)

  return autoplay(lab, async (pause) => {
    cj(false)
    caption(lab, 'Metacontroller notices a Backup…')
    await packet(svg, [mid(BK), mid(MC)], 800, 'down-packet')
    caption(lab, '…and asks your hook: "here\'s a Backup and its children. What should exist?"')
    await packet(svg, [mid(MC), mid(HOOK)], 900)
    caption(lab, 'Your hook answers: "one CronJob, with this schedule".')
    await packet(svg, [mid(HOOK), mid(MC)], 900, 'down-packet')
    if (!(await pause(500))) return
    caption(lab, 'Metacontroller creates it, sets the owner reference, and keeps it in sync from then on.')
    await packet(svg, [mid(MC), mid(CJ)], 800)
    cj(true)
    await pause(3000)
  })
}
