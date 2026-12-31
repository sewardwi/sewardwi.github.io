# Project: sewardwi.github.io — Personal Website / Portfolio

## Overview
This is William Seward's personal website hosted on GitHub Pages. It serves as a portfolio and a place to explore and share personal interests.

## Site Architecture
- **Home page**: `index.html` at the project root, rendered by `components/home.js`. The hero mounts in `#hero` above the nav and the projects and labs in `#root` below it, so the bar starts on the bottom edge of the first screen and docks at the top as you scroll (plain `position: sticky`). The hero is one screen minus the bar's 57px (`.hero-screen` in `base.css`). It is a Langton's ant walking over "William Seward" drawn as cells: forward, then exactly backward, then it stops. Its pictures are real frames from the labs, in `images/home/`.
- **About page**: `about/index.html`, rendered by `about/about.js`. Its content (experience, education, coursework, skills, leadership) is data at the top of that file, taken from the résumé and transcript. Never publish the email address, phone number, or per-course grades; contact goes through LinkedIn and GitHub. There is deliberately no research-highlights section. The month chart in the header is drawn from the same data (`SPANS`), one square per month.
- **Interest sections ("labs")**: Each major interest gets its own top-level folder (e.g., `quantum/`, `rocketry/`) with its own `index.html` and sub-pages
- **Navigation**: Every page includes the shared nav bar (`components/navbar.js`) and footer (`components/footer.js`). The nav puts About, then the Projects and Labs dropdowns, right next to the name. The dropdowns and the footer are generated from the `LABS` and `PROJECTS` lists in `navbar.js`, so a page only needs the mount points and script tags. Menus open toward the side of the bar with more room, so on the home page they open upward until the bar docks.

## Design
Every page shares the look of the home page:
- **Type and color**: Archivo everywhere (the `wide` class is its expanded cut, for headings). The colors are the Tailwind names in `components/theme.js`: `pad` (green header and footer bands, secondary buttons), `mist` (panels), `ghost` (borders, underlines), `ink` (text, primary buttons), `moss` (secondary text), `deep` (dark figures), and `ant` red, which is only for the ant on the home page and the cells it has touched. The few things Tailwind can't do are in `components/base.css`.
- **Keep it free of** cards, tag chips, all-caps or mono labels, labels above headings, section numbers, middots between facts, decorative arrows, gradients, per-lab accent colors, and entrance animations. Corners are `rounded` (4px).
- **Figures** sit on white, `mist` or `deep`. Color inside a figure carries meaning (a series, an axis, a sign); numbers and labels wear text colors unless the color is what identifies them (α blue, β pink).
- **Pictures** are real frames from the labs, never drawn icons.

## Kinds of pages
Building blocks are in `components/ui.js`, and each page ends with `renderPage(<... />)`, which waits for the font so canvases draw their labels in it.
- **Section landing pages** (`quantum/`, `rocketry/`): `<SectionPage title description items>`; each item has a frame of its page, 1.83:1, in `images/labs/` (or `images/home/`).
- **Lab (visualization) pages**: `<LabPage title description [parent]>` with one `<VizSection>` per visualization (`diffusion/` is a good example). `parent` is the lab's href (`'/quantum/'`) on a sub-page and shows a link back to it. Inside visualizations, style with the `LAB_UI` class vocabulary at the bottom of `components/ui.js` (stage, panel, inset, dark, btn, segment, range, stat…) instead of ad-hoc classes, so every lab stays consistent.
- **Rocketry sims**: the canvas is dark (it's space); the controls and page around it are light like the rest, from `rocketry/sim-core.js`.
- **Project pages**: `qec-rl-comparison/` and `edvantia/` use `<PageHeader>`. Edvantia's text is data at the top of `edvantia/edvantia.js`; its code is private, so link the live site, not the repo. `anti-aircraft/` is static HTML with the same classes, because its game code looks elements up by id; only its header is React.

## Current Sections
- `quantum/` — Quantum computing (simple visualizations, quantum chemistry, arrow of time)
- `rocketry/` — Artemis II and Starship lunar mission simulations (shared code in `rocketry/sim-core.js`)
- `diffusion/`, `disc-golf/`, `biefeld-brown/` — single-page labs
- Project pages: `anti-aircraft/` (game + ML pipeline in `training/`), `qec-rl-comparison/`, `edvantia/`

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
- Every page loads Archivo, the Tailwind CDN, then `/components/theme.js` (it configures Tailwind, so it must come right after it) and `/components/base.css`, and has `<body class="bg-white font-sans text-ink">`
- `navbar.js` and `footer.js` are wrapped in IIFEs so they never collide with globals from visualization scripts; they export only `window.SITE`

## Adding a New Interest/Section
1. Create a new top-level folder (e.g., `baseball/`) with an `index.html`. Copy `quantum/index.html` for a landing page, or `diffusion/index.html` for a single-page lab.
2. Add it to `LABS` (or `PROJECTS`) in `components/navbar.js`. The nav dropdowns and the footer on every page update automatically.
3. Add it to `HOME_LABS` in `components/home.js` with a real frame from the lab in `images/home/`. Projects go in `REPOS` or `EARLY_REPOS` there.
