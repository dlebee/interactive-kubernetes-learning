# Podyssey ⬡

**Kubernetes, one pod at a time.** An open-source, interactive course that takes you from containers to clusters,
right in your browser. No cluster, no install: every lab is simulated client-side.

## Lessons

| # | Lesson | Lab |
|---|---|---|
| 01 | Why Kubernetes? | Build a container (image, env, ports, volumes) · life with and without an orchestrator |
| 02 | The Pod | Design a multi-container Pod with sidecars · delete a bare Pod |
| 03 | The Cluster | Schedule Pods onto worker nodes · watch a node fail |
| 04 | kubectl | A simulated terminal: imperative vs. declarative |
| 05+ | Deployments, Services, ConfigMaps & Secrets | *coming soon* |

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
  config.ts          site name, tagline, repo link
  lessons/           one file per lesson; the sidebar tree lives in lessons/index.ts
  sim/cluster.ts     tiny simulated cluster (nodes, scheduler, bare pods)
  ui/dom.ts          small DOM helpers
BRAND.md             brand kit: name, logo, colors, type, voice, lesson anatomy
```

## Contributing

Issues and PRs are welcome: new lessons, fixes to explanations, accessibility. Please follow the lesson anatomy and
voice in [BRAND.md](BRAND.md) and keep simulated `kubectl` output faithful to the real thing.

## License

[MIT](LICENSE). Kubernetes® is a registered trademark of The Linux Foundation. Podyssey is an independent project and
is not affiliated with or endorsed by the CNCF.
