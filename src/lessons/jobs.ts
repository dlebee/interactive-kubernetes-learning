import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

const K8S = (path: string, text: string) =>
  `<a href="https://kubernetes.io/docs/${path}" target="_blank" rel="noopener">${text}</a>`

export const jobs: Lesson = {
  id: 'jobs',
  title: 'Jobs & CronJobs',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Workloads</span>
      <h1><span class="grad-text">Jobs</span> & CronJobs</h1>
      <p class="lead">Deployments, DaemonSets and StatefulSets keep things running forever. Some work is meant to
      <strong>finish</strong>: a database migration, a report, a nightly backup. That's a <strong>Job</strong>, and a
      <strong>CronJob</strong> runs one on a schedule.</p>

      <h2 id="job-what"><span class="step">1</span>A Job: run until it succeeds</h2>
      <p>A Job runs a Pod to completion. If the container fails, the Job starts another try, waiting a little longer
      each time, up to <code>backoffLimit</code> tries (6 by default). Once it succeeds, it's done, and its Pod stays
      around so you can read the logs.</p>
      <pre>apiVersion: batch/v1
kind: Job
metadata:
  name: migrate
  namespace: team-a
spec:
  <span class="hl">backoffLimit: 3</span>                 <span class="cm"># give up after 3 retries</span>
  <span class="hl">ttlSecondsAfterFinished: 3600</span>   <span class="cm"># clean up an hour after it finishes</span>
  template:
    spec:
      <span class="hl">restartPolicy: Never</span>        <span class="cm"># Jobs need Never or OnFailure</span>
      containers:
        - name: migrate
          image: ghcr.io/example/api:1.5.0
          args: ["migrate", "--up"]</pre>
      <section class="lab" id="lab-job">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A Job that fails, then succeeds</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <pre class="term code" data-k="term" style="min-height:17em"></pre>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>For work split into pieces, <code>completions</code> says how many successful Pods are needed, and
      <code>parallelism</code> how many run at once.</p>

      <h2 id="cron-what"><span class="step">2</span>A CronJob: a Job on a schedule</h2>
      <p>A CronJob creates a new Job each time its schedule comes around. The schedule uses the classic
      <strong>cron</strong> format: minute, hour, day of month, month, day of week.</p>
      <pre>apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly-backup
  namespace: team-a
spec:
  <span class="hl">schedule: "0 2 * * *"</span>         <span class="cm"># every day at 02:00</span>
  timeZone: Europe/Paris          <span class="cm"># otherwise, the cluster's time zone</span>
  <span class="hl">concurrencyPolicy: Forbid</span>     <span class="cm"># skip a run if the last one isn't done</span>
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 1
  jobTemplate:
    spec:
      backoffLimit: 2
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: backup
              image: ghcr.io/example/db-backup:1.0
              args: ["--database", "db"]</pre>
      <table class="simple">
        <thead><tr><th>concurrencyPolicy</th><th>If the previous run is still going…</th></tr></thead>
        <tbody>
          <tr><td>Allow (default)</td><td>start another one anyway.</td></tr>
          <tr><td>Forbid</td><td>skip this run.</td></tr>
          <tr><td>Replace</td><td>stop the old run and start the new one.</td></tr>
        </tbody>
      </table>

      <h2 id="cron-ops"><span class="step">3</span>Day to day</h2>
      <pre class="code">$ kubectl get cronjobs -n team-a
NAME             SCHEDULE    TIMEZONE       SUSPEND   ACTIVE   LAST SCHEDULE   AGE
nightly-backup   0 2 * * *   Europe/Paris   False     0        8h              3d

<span class="cm"># run it right now, without waiting for 02:00</span>
$ kubectl create job --from=cronjob/nightly-backup backup-now -n team-a
job.batch/backup-now created

<span class="cm"># pause the schedule</span>
$ kubectl patch cronjob nightly-backup -n team-a -p '{"spec":{"suspend":true}}'
cronjob.batch/nightly-backup patched</pre>

      <div class="callout tip">
        <span class="callout-title">Make Jobs safe to run twice</span>
        Kubernetes may occasionally run a Job's Pod more than once, for example if a node dies mid-run. A migration
        that checks what's already applied, or a backup with a unique name, won't care.
      </div>
      <p>See ${K8S('concepts/workloads/controllers/job/', 'Jobs')} and
      ${K8S('concepts/workloads/controllers/cron-jobs/', 'CronJobs')} in the Kubernetes docs.</p>
      <p>Next: the kubectl commands you'll use every day.</p>
    `
    return jobAnim($(root, '#lab-job'))
  },
}

function jobAnim(lab: HTMLElement): () => void {
  const term = $(lab, '[data-k=term]')
  const lines: string[] = []
  const show = (...l: string[]) => {
    lines.push(...l)
    term.textContent = lines.join('\n')
  }
  const table = (rows: [string, string, string][]) => [
    'NAME            READY   STATUS      RESTARTS   AGE',
    ...rows.map(([n, r, s]) => `${n.padEnd(16)}${r.padEnd(8)}${s.padEnd(12)}0          ${'20s'}`),
  ]
  return autoplay(lab, async (pause) => {
    lines.length = 0
    show('$ kubectl apply -f migrate-job.yaml', 'job.batch/migrate created')
    status(lab, 'running', 'amber')
    caption(lab, 'The Job starts a Pod.')
    if (!(await pause(1800))) return
    show('', '$ kubectl get pods -l job-name=migrate', ...table([['migrate-x2k4p', '0/1', 'Error']]))
    status(lab, 'try 1 failed', 'red')
    caption(lab, 'The first try fails: the database wasn\'t ready yet.')
    if (!(await pause(2600))) return
    lines.splice(lines.length - 3, 3)
    show('$ kubectl get pods -l job-name=migrate', ...table([['migrate-x2k4p', '0/1', 'Error'], ['migrate-m8q7z', '0/1', 'Completed']]))
    status(lab, 'succeeded', 'teal')
    caption(lab, 'After a short wait, the Job tries again in a new Pod, and this one succeeds.')
    if (!(await pause(2600))) return
    show('', '$ kubectl get job migrate', 'NAME      STATUS     COMPLETIONS   DURATION   AGE', 'migrate   Complete   1/1           34s        40s')
    caption(lab, 'The Job is Complete. Nothing restarts it: its work is done.')
    await pause(3400)
  })
}
