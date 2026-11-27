# Interactive Kubernetes Learning

By David Lebee. An open-source, interactive course that teaches Kubernetes,
right in your browser. No cluster, no install: every lab is simulated client-side.

**Live site:** https://dlebee.github.io/interactive-kubernetes-learning/

## What's inside

Every lesson pairs a short explanation with auto-playing animations, and every YAML example is a complete manifest.

- **Getting started:** Introduction · Why Kubernetes?
- **Core concepts:** The Cluster · kubectl · Pods · Labels & annotations · Deployments · Services · Namespaces
- **Configuration & secrets:** ConfigMaps · Secrets
- **Workloads:** Deployments · DaemonSets · StatefulSets · Jobs & CronJobs
- **CLI:** Looking around · Changing things · Getting inside a Pod · Working with nodes · Switching clusters · Troubleshooting
- **Getting traffic in:** Introduction · NodePort Service · LoadBalancer Service · Ingress · Gateway API
- **Storage:** PersistentVolumeClaims · StorageClasses
- **Where Pods run:** Node selectors · Node affinity · Pod affinity & anti-affinity
- **Helm:** Helm charts · helm diff
- **GitOps:** GitOps · Argo CD · Argo CD topologies
- **Advanced topics:** Requests & limits · Probes · Init containers · Taints & tolerations · Custom resources (CRDs) ·
  Finalizers · Writing a controller (Go, TypeScript, Metacontroller) · Admission webhooks ·
  Add-ons (Ingress controllers, Gateway API implementations, sidecar add-ons, cert-manager, metrics-server)
- **Security:** ServiceAccounts · RBAC · Network policies · Security context
- **Autoscaling:** Horizontal Pod Autoscaler · Vertical Pod Autoscaler
- **Monitoring:** Metrics, logs and traces · Monitoring tools
- **Useful tools:** k8s-buddy, k9s, Freelens, Lens, Aptakube
- **Maintenance:** Kubernetes upgrades · Keeping add-ons compatible

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Build & deploy

```bash
npm run build     # outputs static files to dist/
npm run preview   # serve the production build locally
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`. In the repo, set
**Settings → Pages → Source** to **GitHub Actions**. The app uses hash routing and a relative `base`, so it works
under `/<repo>/` without extra config.

## Project structure

```
src/
  main.ts            app shell: sidebar, hamburger nav, hash router (#/page and #/page#section)
  style.css          design tokens + components
  config.ts          site name, author, repo link
  lessons/           one file per lesson (or a few related ones); the sidebar tree lives in lessons/index.ts
  sim/cluster.ts     tiny simulated cluster used by the kubectl terminal lab
  ui/anim.ts         auto-playing animation helpers (pause when off screen)
  ui/board.ts        the "scheduler places Pods on nodes" diagram used by the scheduling lessons
  ui/dom.ts          small DOM helpers
public/
  logo.svg           "Kube" with a graduation cap, next to the site name
  favicon.svg        "Kube" without the cap, for the browser tab
STYLE_GUIDE.md       colors, type, writing rules, lesson anatomy
```

## Contributing

Issues and PRs are welcome: new lessons, fixes to explanations, accessibility. Please follow the lesson anatomy and
writing rules in [STYLE_GUIDE.md](STYLE_GUIDE.md) and keep simulated `kubectl` output faithful to the real thing.

## License

[MIT](LICENSE). Kubernetes® is a registered trademark of The Linux Foundation. This is an independent project and
is not affiliated with or endorsed by the CNCF.
