---
name: add-lab
description: Add a new lab (interest section) to the site, including its page, accent color, nav and footer entry, and home page entry. Use when the user wants a new lab, section, topic, or interactive visualization page. Not for adding a visualization to a lab that already exists, or for project pages.
---

# Add a lab

A lab is a top-level folder plus entries in three shared files. The nav dropdown and the footer are generated from those entries, so never edit them by hand.

## 1. Settle the details

Work these out from the request, and ask only if the topic itself is unclear:

- **Slug**: kebab-case folder name, e.g. `disc-golf`. It is also the lab's key in `LAB_THEMES`.
- **Shape**: a single page with one or more visualizations (the default), or a landing page linking to sub-pages when the topic has several distinct collections.
- **Accent**: a Tailwind color no other lab or project uses. Check the `dot` values in `LABS` and `PROJECTS` in `components/navbar.js`.

## 2. Create the page

**Single page**: copy `langtons-ant/index.html` to `<slug>/index.html`, then change:

- `<title>` (`<Name> — William Seward`) and the meta description
- the visualization `<script type="text/babel" src="...">` tags
- the `lab`, `title` and `description` props on `<LabPage>`

With one visualization, use `<VizSection>` without an index. With several, number them (`<VizSection index={1}>`) and set `meta="3 visualizations"` on `LabPage`, as in `diffusion/index.html`.

**Landing page with sub-pages**: copy `quantum/index.html`, which renders `<SectionPage>`. Each sub-page is a `LabPage` with the `parent` prop, which links its eyebrow back to the lab.

Keep the script order: `navbar.js`, `ui.js`, visualization scripts, the inline render, `footer.js`. Keep the GoatCounter script at the end.

## 3. Write the visualizations

Put one component per file in `<slug>/`.

- Style with the `LAB_UI` classes from `components/ui.js` (stage, panel, inset, btn, segment, field, range, stat…), not ad-hoc ones. `langtons-ant/langtons-ant.js` shows the usual layout.
- Sliders use `LAB_UI.range`, which picks up the lab's accent. In canvas or SVG, use the same accent hex.
- `LAB_UI.label` and `LAB_UI.statLabel` are uppercase. Wrap math or Greek in a `normal-case` span.
- All scripts on a page share one global scope. Give top-level names something unique, never reuse a name from `ui.js` (`Tag`, `ACCENTS`, `svgProps`…), and when a page has several scripts, declare with `var` and alias the hooks: `var { useState: useStateSF } = React;`.
- Cancel animation frames and timers in the effect's cleanup.
- Make the physics or math correct, and state any simplification on the page.

## 4. Register the lab

1. **`components/ui.js`**
   - Add the slug to `LAB_THEMES` with `name`, `href`, `accent` (hex) and `dot`. If it is missing, the page silently renders in quantum's colors.
   - Only for a landing page: `SectionPage` needs its `accent` in `ACCENTS` (add it with full class strings if it is missing, or the page crashes) and an illustration component next to `BlochArt` and `OrbitArt`, a 160×100 SVG using `svgProps`, `currentColor` and the one accent. If it moves, respect `REDUCED_MOTION`.
2. **`components/navbar.js`**: add `href`, `label`, `blurb` and `dot` to `LABS`. Keep the blurb to about 40 characters.
3. **`components/home.js`**: add the lab to `HOME_LABS` with `title`, `href`, `image`, `alt` and `description` (one plain sentence saying what you find out there).
   - `image` is the name of a WebP in `images/home/`. It must be a real frame of the lab's most striking visualization, captured at 2x while it is running, not a drawn icon.
   - Labs are laid out in rows of two, wide–narrow then narrow–wide. Crop the frame to its slot (wide 1.83:1, about 1400px across; narrow 1.28:1, about 960px) without cutting off labels, and crop out the canvas's rounded corners.
4. **`CLAUDE.md`**: add the lab to "Current Sections".

The `href` (`/<slug>/`, with both slashes), the name and the color must match in every file.

## 5. Check it

Serve the repo root, because the pages use root-absolute paths and Babel fetches scripts over HTTP:

```bash
python3 -m http.server 8000
```

In a browser, check that:

- `/<slug>/` renders with the right accent and no console errors, and every control works
- the home page still renders and shows the new frame, uncropped
- the Labs dropdown and the footer list the lab
- the page holds up at phone width (about 375px)

If no browser is available, say which of these were not checked. Stop the server afterwards.
