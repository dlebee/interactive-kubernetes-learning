# Interactive Kubernetes Learning

By David Lebee. An open-source, interactive course that teaches Kubernetes,
right in your browser. No cluster, no install: every lab is simulated client-side.

**Live site:** https://dlebee.github.io/interactive-kubernetes-learning/

## Lessons

| Lesson | What you see |
|---|---|
| Why Kubernetes? | A bit of container history · life with and without an orchestrator |
| The Cluster | A host dying · system vs. worker nodes · desired state, animated |
| kubectl | A simulated terminal: imperative vs. declarative |
| Pods | One container · env vars · an oauth2-proxy sidecar · deleting a bare Pod |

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
  main.ts            app shell: sidebar, hamburger nav, hash router, progress
  style.css          brand tokens + components
  config.ts          site name, author, repo link
  lessons/           one file per lesson; the sidebar tree lives in lessons/index.ts
  sim/cluster.ts     tiny simulated cluster (nodes, scheduler, bare pods)
  ui/dom.ts          small DOM helpers
  ui/anim.ts         auto-playing animation helpers
STYLE_GUIDE.md       colors, type, writing rules, lesson anatomy
```

## Contributing

Issues and PRs are welcome: new lessons, fixes to explanations, accessibility. Please follow the lesson anatomy and
writing rules in [STYLE_GUIDE.md](STYLE_GUIDE.md) and keep simulated `kubectl` output faithful to the real thing.

## License

[MIT](LICENSE). Kubernetes® is a registered trademark of The Linux Foundation. This is an independent project and
is not affiliated with or endorsed by the CNCF.
