# Podyssey brand kit

> **Podyssey**: Kubernetes, one pod at a time.
> An open-source, interactive journey from containers to clusters.

The live version of this kit is in the app at `#/brand`. Design tokens are defined once in
[`src/style.css`](src/style.css); use the CSS variables, not raw hex values.

## Name

- Written **Podyssey** (capital P, one word). Never "PodYssey" or "Pod-yssey".
- Tagline: *Kubernetes, one pod at a time.*
- We are an independent learning project. We don't use the Kubernetes helm-wheel logo or imply CNCF endorsement.

## Logo

`public/favicon.svg`: a hexagon (the Pod) holding three rounded squares (containers). The two white squares are the
app; the teal one is a sidecar.

- Minimum size: 16px (favicon). Wordmark lockup from 24px.
- Clear space: at least ¼ of the mark's width on every side.
- Wordmark: Space Grotesk Bold, letter-spacing −0.02em, beside the mark.
- Don't rotate, outline, add shadows, or recolor the hexagon outside the brand gradient.

## Color

| Token | Name | Hex | Use |
|---|---|---|---|
| `--helm-blue` | Helm Blue | `#4F7CFF` | Primary: links, active nav, primary buttons |
| `--nebula-violet` | Nebula Violet | `#7C5CFF` | Gradient partner, Pod outlines, control plane |
| `--pod-teal` | Pod Teal | `#2DD4BF` | Running, healthy, success |
| `--signal-amber` | Signal Amber | `#F5B544` | Pending, warnings |
| `--crash-red` | Crash Red | `#FF5D6C` | Errors, crashed, deleted |
| `--bg` | Deep Space | `#0B1020` | Dark background, code blocks |

**Signature gradient:** `linear-gradient(135deg, #4F7CFF, #7C5CFF)`. Use it for the logo, primary buttons, the
progress bar and one highlighted word per page title (`.grad-text`). Don't use it as a large background.

Status colors are **semantic** and mirror Kubernetes states. Never use them for decoration.

The site is dark-first and follows `prefers-color-scheme` for a light theme; light mode uses darker variants of the
status colors for contrast.

## Typography

| Role | Font | Weights |
|---|---|---|
| Display / headings | Space Grotesk | 500–700 |
| Body / UI | Inter | 400–600, 16px base, 1.65 line height |
| Code / YAML / terminal / labels | JetBrains Mono | 400, 600 |

## Voice

- **A friendly guide, not a manual.** Short sentences, second person ("you").
- **Show, then tell.** Every concept gets a hands-on lab, followed by a "what just happened" callout.
- **One new term at a time**, defined the first time it appears, in **bold**.
- **Honest about scope.** Say "this falls outside the scope for now" instead of hand-waving.
- **Technically correct.** Error messages in labs mirror real `kubectl` output.

## Lesson anatomy

1. Eyebrow (`Lesson 0N · Section`), H1 with one `.grad-text` word, lead paragraph.
2. Concept cards (`.cards > .card`), 3–4 at most.
3. A **LAB** panel (`.lab`) where the reader does the thing.
4. A callout that explains what just happened, or what goes wrong.
5. A final line that motivates the next lesson.

## Components

- Buttons: `.btn`, `.btn.primary`, `.btn.danger`, `.btn.ghost`, `.btn.small`
- Chips: `.chip` + `teal | amber | red | blue`, with an optional `.status` dot
- Callouts: `.callout` + `tip | warn | danger`
- Lab panel: `.lab > .lab-head + .lab-body`
