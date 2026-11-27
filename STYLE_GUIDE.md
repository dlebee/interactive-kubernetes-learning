# Style guide

How lessons look and read, so new pages feel like the rest of the site. A live version is in the app at
`#/style-guide`. Design tokens are defined once in [`src/style.css`](src/style.css); use the CSS variables, not raw
hex values.

## Site icon

Two versions of the same character, "Kube": the cluster is a blue-to-violet gradient hexagon head, and two white
hexagon Pods are its eyes.

- `public/logo.svg`, **Kube grad**: wearing a graduation cap with a teal tassel, with a white smile. Used next to the
  site name in the sidebar and the mobile top bar.
- `public/favicon.svg`, **Kube face**: the same face without the cap, with a teal smile. Simple enough to read at 16px,
  so it's the browser tab icon.

Don't use the official Kubernetes logo (the seven-spoke wheel): it's a trademark of the Linux Foundation.

## Color

| Token | Hex | Use |
|---|---|---|
| `--helm-blue` | `#4F7CFF` | Primary: links, active nav, primary buttons |
| `--nebula-violet` | `#7C5CFF` | Gradient partner, Pod outlines, control plane |
| `--pod-teal` | `#2DD4BF` | Running, healthy, success |
| `--signal-amber` | `#F5B544` | Pending, warnings |
| `--crash-red` | `#FF5D6C` | Errors, crashed, deleted |
| `--bg` | `#0B1020` | Dark background, code blocks |

- Gradient: `linear-gradient(135deg, #4F7CFF, #7C5CFF)`. Use it for the icon, primary buttons and one highlighted
  word per page title (`.grad-text`), not for large backgrounds.
- Teal, amber and red are **semantic** and mirror Kubernetes states. Never use them for decoration.
- The site is dark-first and follows `prefers-color-scheme` for a light theme.

## Typography

| Role | Font |
|---|---|
| Headings | Space Grotesk, 500–700 |
| Body and UI | Inter, 400–600, 16px base, 1.65 line height |
| Code, YAML, terminal, labels | JetBrains Mono |

## Writing

- Short sentences, second person ("you").
- **Show, then tell.** Every concept gets a hands-on lab, followed by a "what just happened" callout.
- **One new term at a time**, in bold and defined the first time it appears.
- **Honest about scope.** Say "this falls outside the scope for now" instead of hand-waving.
- **Technically correct.** Simulated `kubectl` output should match what the real tool prints.
- **External links open in a new tab.** Any link to another site (docs, tools, companies) uses `target="_blank" rel="noopener"`. Links within the course (`#/…`) stay in the same tab.
- **Complete YAML only.** Every YAML example is a full manifest (`apiVersion`, `kind`, `metadata`, `spec`), never a fragment. Highlight the part being taught with `.hl` instead of cutting the rest.

## Lesson anatomy

1. Eyebrow with the section name, an H1 with one `.grad-text` word, a lead paragraph.
2. Concept cards (`.cards > .card`), 3–4 at most.
3. A **LAB** panel (`.lab`) where the reader does the thing.
4. A callout that explains what just happened, or what goes wrong.
5. A closing line that motivates the next lesson.

New lessons go in `src/lessons/` and are added to the sidebar tree in `src/lessons/index.ts`.

## Components

- Buttons: `.btn`, `.btn.primary`, `.btn.danger`, `.btn.ghost`, `.btn.small`
- Chips: `.chip` + `teal | amber | red | blue`, with an optional `.status` dot
- Callouts: `.callout` + `tip | warn | danger`
- Lab panel: `.lab > .lab-head + .lab-body`
