---
name: add-lab
description: Add a new lab (interest section) to the site, including its page, nav and footer entry, and home page entry. Use when the user wants a new lab, section, topic, or interactive visualization page. Not for adding a visualization to a lab that already exists, or for project pages.
---

# Add a lab

A lab is a top-level folder plus entries in two shared files. The nav dropdown and the footer are generated from those entries, so never edit them by hand.

## 1. Settle the details

Work these out from the request, and ask only if the topic itself is unclear:

- **Slug**: kebab-case folder name, e.g. `disc-golf`.
- **Shape**: a single page with one or more visualizations (the default), or a landing page linking to sub-pages when the topic has several distinct collections.

Labs don't get their own color. Read "Design" in `CLAUDE.md` before writing any markup.

## 2. Create the page

**Single page**: copy `diffusion/index.html` to `<slug>/index.html`, then change:

- `<title>` (`<Name> — William Seward`) and the meta description
- the visualization `<script type="text/babel" src="...">` tags
- the `title` and `description` props on `<LabPage>`

Wrap each visualization in its own `<VizSection>`.

**Landing page with sub-pages**: copy `quantum/index.html`, which renders `<SectionPage>`. Give each item a `title`, `href`, `description`, `image` and `alt`; the image is a real frame of that page, 1.83:1, in `images/labs/`. Each sub-page is a `LabPage` with `parent="/<slug>/"`, which shows a link back to the lab.

Keep the `<head>` as it is (font, Tailwind, `theme.js`, `base.css`) and the script order: `navbar.js`, `ui.js`, visualization scripts, the inline `renderPage(...)`, `footer.js`. Keep the GoatCounter script at the end.

## 3. Write the visualizations

Put one component per file in `<slug>/`.

- Style with the `LAB_UI` classes from `components/ui.js` (stage, panel, inset, dark, btn, segment, field, range, stat…), not ad-hoc ones. `disc-golf/disc-visualization.js` shows the usual layout.
- Dark figures go on `deep` (`#06231A`) with plot areas in `#0A2E22` and grid lines in `#174434`. Canvas and SVG text is Archivo. Use color only where it means something, and keep numbers in text colors.
- `ant` red is only for the ant on the home page. Don't use it in a lab.
- All scripts on a page share one global scope. Give top-level names something unique, never reuse a name from `ui.js` (`TEXT_LINK`, `PageHeader`, `REDUCED_MOTION`…), and when a page has several scripts, declare with `var` and alias the hooks: `var { useState: useStateSF } = React;`.
- Cancel animation frames and timers in the effect's cleanup.
- Make the physics or math correct, and state any simplification on the page.

## 4. Register the lab

1. **`components/navbar.js`**: add `href`, `label` and `blurb` to `LABS`. Keep the blurb to about 40 characters.
2. **`components/home.js`**: add the lab to `HOME_LABS` with `title`, `href`, `image`, `alt` and `description` (one plain sentence saying what you find out there).
   - `image` is the name of a WebP in `images/home/`. It must be a real frame of the lab's most striking visualization, captured at 2x while it is running, not a drawn icon.
   - Labs are laid out in rows of two, wide–narrow then narrow–wide; with an odd number, the last one is wide with a row to itself, so adding a lab can change the previous one's slot. Crop the frame to its slot (wide 1.83:1, about 1400px across; narrow 1.28:1, about 960px) without cutting off labels, and crop out the canvas's rounded corners.
3. **`CLAUDE.md`**: add the lab to "Current Sections".

The `href` (`/<slug>/`, with both slashes) and the name must match in every file.

## 5. Check it

Serve the repo root, because the pages use root-absolute paths and Babel fetches scripts over HTTP:

```bash
python3 -m http.server 8000
```

In a browser, check that:

- `/<slug>/` renders in the site's style with no console errors, and every control works
- the home page still renders and shows the new frame, uncropped
- the Labs dropdown and the footer list the lab
- the page holds up at phone width (about 375px)

If no browser is available, say which of these were not checked. Stop the server afterwards.
