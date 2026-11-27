import type { Lesson } from './types.ts'

type Tool = { name: string; logo: string; kind: string; about: string; site: string; siteLabel: string; mine?: boolean }

const card = (t: Tool) => `
  <a class="tool-card" href="${t.site}" target="_blank" rel="noopener">
    <div class="tool-head">
      <img src="${t.logo}" alt="" width="48" height="48" loading="lazy" referrerpolicy="no-referrer" />
      <div>
        <strong>${t.name}</strong>${t.mine ? ' <span class="chip teal">by David Lebee</span>' : ''}
        <span class="tool-kind">${t.kind}</span>
      </div>
    </div>
    <p>${t.about}</p>
    <span class="tool-site">${t.siteLabel} ↗</span>
  </a>`

const free: Tool[] = [
  {
    name: 'k8s-buddy',
    mine: true,
    logo: 'https://dlebee.github.io/k8s-buddy-site/favicon.svg',
    kind: 'Desktop buddy · Apache 2.0',
    about:
      'A little friend that floats on your desktop and watches every context in your kubeconfig. It nudges you when something breaks: CrashLoops, OOMKills, stuck PVCs, NotReady nodes, failing certificates, and clusters nearing end-of-life.',
    site: 'https://dlebee.github.io/k8s-buddy-site/',
    siteLabel: 'dlebee.github.io/k8s-buddy-site',
  },
  {
    name: 'k9s',
    logo: 'https://k9scli.io/assets/k9s.png',
    kind: 'Terminal UI · Apache 2.0',
    about:
      'A full-screen, keyboard-driven view of your cluster in the terminal: jump between resources, follow logs, open a shell. Ideal over SSH.',
    site: 'https://k9scli.io/',
    siteLabel: 'k9scli.io',
  },
  {
    name: 'Freelens',
    logo: 'https://raw.githubusercontent.com/freelensapp/freelens/main/docs/images/logo.svg',
    kind: 'Desktop app · MIT',
    about: 'The free, open-source continuation of Lens: browse clusters, read logs and edit objects with a mouse. No account, no telemetry.',
    site: 'https://freelensapp.github.io/',
    siteLabel: 'freelensapp.github.io',
  },
]

const paid: Tool[] = [
  {
    name: 'Lens',
    logo: 'https://lenshq.io/apple-icon.png',
    kind: 'Desktop IDE · proprietary',
    about:
      'The best-known Kubernetes desktop app. Free for individuals and small organizations; organizations with over $10 million in revenue or funding need a paid plan.',
    site: 'https://lenshq.io/',
    siteLabel: 'lenshq.io',
  },
  {
    name: 'Aptakube',
    logo: 'https://aptakube.com/apple-touch-icon.png',
    kind: 'Desktop app · commercial',
    about: 'A fast desktop app built to view several clusters at once, as if they were one. Free on clusters up to 5 nodes; a paid license beyond that.',
    site: 'https://aptakube.com/',
    siteLabel: 'aptakube.com',
  },
]

export const tools: Lesson = {
  id: 'tools',
  title: 'Known tools',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Useful tools</span>
      <h1>Known <span class="grad-text">tools</span></h1>
      <p class="lead">kubectl can do everything, but it isn't always the fastest way to <em>see</em> a cluster. These
      tools all use your existing kubeconfig, so they work with any cluster kubectl can reach.</p>

      <h2 id="tools-free"><span class="step">1</span>Free and open source</h2>
      <div class="tool-grid">${free.map(card).join('')}</div>

      <h2 id="tools-paid"><span class="step">2</span>Paid, with a free tier</h2>
      <div class="tool-grid">${paid.map(card).join('')}</div>
      <p style="color:var(--text-muted);font-size:.9rem">Prices and free tiers change: check each site before you rely on
      them. Logos belong to their projects.</p>

      <div class="callout tip">
        <span class="callout-title">Tools covered elsewhere in the course</span>
        <a href="#/cli-contexts#ctx-kubectx">kubectx and kubens</a> for switching clusters and namespaces,
        <a href="#/helm-diff">helm diff</a> for previewing upgrades, and
        <a href="#/addon-versions#av-apis">kubent and Pluto</a> for finding removed APIs before an upgrade.
      </div>
      <div class="callout warn">
        <span class="callout-title">They have your keys</span>
        Every one of these acts with your kubeconfig, so with your permissions. A delete in a nice UI is still a
        delete. Mind which context is selected, especially with production in the list.
      </div>
      <p>Next: keeping the cluster up to date.</p>
    `
  },
}
