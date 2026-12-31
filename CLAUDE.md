# Project: sewardwi.github.io — Personal Website / Portfolio

## Overview
This is William Seward's personal website hosted on GitHub Pages. It serves as a portfolio and a place to explore and share personal interests.

## Site Architecture
- **Home page**: `index.html` at the project root, rendered by `components/home.js`. The hero mounts in `#hero` above the nav and the projects and labs in `#root` below it, so the bar starts on the bottom edge of the first screen and docks at the top as you scroll (plain `position: sticky`). The hero is one screen minus the bar's 57px (`.hero-screen` in `base.css`). It is a Langton's ant walking over "William Seward" drawn as cells: forward, then exactly backward, then it stops. The home page has its own look, set in `index.html`: Archivo (the `wide` class is its expanded cut) and the `pad`/`ink`/`moss`/`ant` colors. `ant` red is only for cells the ant has touched. Keep it free of cards, tag chips, all-caps or mono labels, section numbers, and arrows. Its pictures are real frames from the labs, in `images/home/`.
- **About page**: `about/index.html`, rendered by `about/about.js`. Its content (experience, education, coursework, skills, leadership) is data at the top of that file, taken from the résumé and transcript. Never publish the email address, phone number, or per-course grades; contact goes through LinkedIn and GitHub. There is deliberately no research-highlights section.
- **Interest sections ("labs")**: Each major interest gets its own top-level folder (e.g., `quantum/`, `rocketry/`) with its own `index.html` and sub-pages
- **Navigation**: Every page includes the shared nav bar (`components/navbar.js`) and footer (`components/footer.js`). The nav puts About, then the Projects and Labs dropdowns, right next to the name. The dropdowns and the footer are generated from the `LABS` and `PROJECTS` lists in `navbar.js`, so a page only needs the mount points and script tags. Menus open toward the side of the bar with more room, so on the home page they open upward until the bar docks.

## Two kinds of pages
- **Base pages**: about, section landing pages (`quantum/`, `rocketry/`), and project pages (`qec-rl-comparison/`). They share the design system: Geist font, `components/base.css`, and building blocks from `components/ui.js` (`SectionPage`, `Tag`, the landing-page illustrations, and icons).
- **Lab (visualization) pages**: the interactive pages. They use the same shell as base pages (Geist, `base.css`, `ui.js`) and render `<LabPage lab=… title=… description=…>` with one `<VizSection index={n}>` per visualization (`langtons-ant/` is the simplest example). Inside visualizations, style with the `LAB_UI` class vocabulary at the bottom of `components/ui.js` (stage, panel, inset, btn, segment, range, stat…) instead of ad-hoc classes, so every lab stays consistent. Sliders pick up the lab's accent through `--lab-accent`. The rocketry sims stay dark (`LabPage dark`, inline-styled). The AI turret game (`anti-aircraft/`) keeps its own styling.

## Current Sections
- `quantum/` — Quantum computing (simple visualizations, quantum chemistry, arrow of time)
- `rocketry/` — Artemis II and Starship lunar mission simulations (dark-themed pages)
- `diffusion/`, `disc-golf/`, `biefeld-brown/`, `langtons-ant/` — single-page labs
- Project pages: `anti-aircraft/` (game + ML pipeline in `training/`), `qec-rl-comparison/`

## Tech Stack
- Plain HTML, CSS, JavaScript (no build tools)
- Tailwind CSS via CDN
- React 18 via CDN with Babel standalone for JSX
- Static site hosted on GitHub Pages
- Uses React for any new components/pages

## Conventions
- Keep it simple: CDN-based dependencies, no npm/bundler setup
- Each section folder should have its own `index.html` as the entry point
- Every page has `<nav id="navbar"></nav>` near the top of `<body>` (the home page puts it right after `#hero`) and, at the end, `<footer id="footer"></footer>` followed by `<script type="text/babel" src="/components/footer.js"></script>`. Load `navbar.js` before `footer.js`.
- Nav and footer use Geist unless the page sets `--site-font` and `--site-mono` on `:root` (only the home page does)
- Nav and footer pick a light or dark theme from the page background; force one with `data-theme="dark"` on the mount (the rocketry sims do this)
- `navbar.js` and `footer.js` are wrapped in IIFEs so they never collide with globals from visualization scripts; they export only `window.SITE`
- Don't put the `rise` entrance animation on an element whose `display` changes at a breakpoint (e.g. `hidden md:block`); Chrome can leave it unpainted

## Adding a New Interest/Section
1. Create a new top-level folder (e.g., `baseball/`) with an `index.html`. Copy a base page's `<head>` for a landing page, or `langtons-ant/index.html` for a single-page lab, and add the lab to `LAB_THEMES` in `components/ui.js`.
2. Add it to `LABS` (or `PROJECTS`) in `components/navbar.js`. The nav dropdowns and the footer on every page update automatically.
3. Add it to `HOME_LABS` in `components/home.js` with a real frame from the lab in `images/home/`. Projects go in `REPOS` or `EARLY_REPOS` there.
