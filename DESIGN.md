---
name: "William Seward: homepage"
description: "A plain white portfolio page in gray and one blue, where the pictures are real frames and the ant is the only thing that moves by itself."
colors:
  white: "#FFFFFF"
  ink: "#111827"
  ink-hover: "#000000"
  moss: "#4B5563"
  ghost: "#D1D5DB"
  rule: "#E5E7EB"
  pad: "#F3F4F6"
  mist: "#F3F4F6"
  ant: "#2563EB"
  selection: "#DBEAFE"
  selection-on-pad: "#BFDBFE"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  display-small:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.1rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title-large:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.5556
  lead:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  action:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
  caption:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  site-name:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.5
  nav:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4286
  menu-item:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4286
  menu-blurb:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.375
rounded:
  DEFAULT: "8px"
  picture: "10px"
spacing:
  page-margin-small: "16px"
  page-margin: "24px"
  picture-to-title: "16px"
  grid-gap: "32px"
  grid-row: "40px"
  hero-gap: "64px"
  section-small: "96px"
  section: "128px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    typography: "{typography.action}"
    rounded: "{rounded.DEFAULT}"
    padding: "10px 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.ink-hover}"
  text-link:
    textColor: "{colors.ink}"
    typography: "{typography.action}"
  play-button:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.DEFAULT}"
    size: "40px"
  play-button-hover:
    backgroundColor: "{colors.mist}"
  picture:
    rounded: "{rounded.picture}"
    width: "100%"
  picture-figure:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.picture}"
    padding: "8px"
  nav-bar:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    height: "56px"
  nav-item:
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
    rounded: "{rounded.DEFAULT}"
    padding: "6px 12px"
  nav-item-hover:
    backgroundColor: "{colors.mist}"
  nav-item-active:
    backgroundColor: "{colors.pad}"
  menu-panel:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.DEFAULT}"
    padding: "8px"
    width: "540px"
  menu-item:
    textColor: "{colors.ink}"
    typography: "{typography.menu-item}"
    rounded: "{rounded.DEFAULT}"
    padding: "8px 12px"
  menu-item-hover:
    backgroundColor: "{colors.mist}"
  footer:
    backgroundColor: "{colors.pad}"
    textColor: "{colors.ink}"
---

# Design System: William Seward, homepage

> **Scope: the homepage only.** This file describes `index.html` and `components/home.js`, plus the shared nav and footer as they appear there. Every other page (About, the labs, the project pages) uses the green system, which is current and is documented under "Design" in `CLAUDE.md`. When working on any of those pages, follow `CLAUDE.md` and take nothing from this file.

## Overview

**Creative North Star: "Played Straight"**

This is an engineer's portfolio in its familiar form, done carefully: a white page, near-black text, gray for everything secondary, and pictures of the work. A stranger should know who this is and see three real projects before scrolling. Nothing on the page is there to set a mood.

The page has one unusual thing, and the plainness is what leaves room for it. William's name is drawn in squares and Langton's ant walks over it, changing it square by square, then walks exactly backward until the name is whole again. The ant has the page's only accent color and its only self-starting motion.

The other color on the page comes from the pictures, which are real frames of simulations, a game, a report and a figure from a paper. They keep their own colors, including the dark green grounds of the labs. The page rejects slogans, floods of color and decoration.

**Key Characteristics:**
- White ground, one near-black, one secondary gray, one blue.
- One typeface, Archivo, at its normal width.
- Real frames with rounded corners, with the title and text set directly on the page below.
- Flat: no shadows, and thin gray rules where a boundary is needed.
- One thing moves by itself, and the visitor can pause it, scrub it and restart it anywhere.

## Colors

Cool grays on white, with a single saturated blue. The names are the site's shared Tailwind names. The homepage gives them its own values in `index.html`, right after `components/theme.js`.

### Primary
- **Ant Blue** (`ant`, #2563EB): squares the ant has filled outside the letters, the completed part of its slider and the slider's thumb ring, and the focus ring. Nothing else on the page is painted with it.

### Neutral
- **White** (#FFFFFF): the page, the nav bar, menus, and the ground behind a paper figure.
- **Ink** (`ink`, #111827): text, the main button, the letters of the name and the ring that marks the ant. The main button goes to black (#000000) on hover.
- **Slate Text** (`moss`, #4B5563): secondary text such as the introduction, descriptions, captions and the step count.
- **Edge Gray** (`ghost`, #D1D5DB): borders of the play button, menus and paper figure, link underlines, the rest of the slider track, and letter squares the ant has erased.
- **Rule Gray** (#E5E7EB): the lines above and below the nav bar and between repositories. It has no Tailwind name; it is written as a literal value in `index.html` and `components/home.js`.
- **Pale Gray** (`pad` and `mist`, both #F3F4F6): `pad` is the footer band and the current or open nav item; `mist` is the hover state. They share a value here and stay separate names because the shared nav and footer use both.

Selected text has a pale blue ground: #DBEAFE on white, #BFDBFE on the footer.

### Named Rules
**The Blue Belongs to the Ant Rule.** Blue is for the ant, its trail, its slider and focus. Links, buttons and headings are ink.

**The Same Names Rule.** Change the homepage's colors by changing values under the shared Tailwind names in `index.html`. The nav and footer then follow without edits, and `components/theme.js` stays as it is for the other pages. `home.js` keeps a copy of `ink`, `ghost` and `ant` in `ANT_COLORS` for the canvas, so change both together.

## Typography

**Display and Body Font:** Archivo (with ui-sans-serif, system-ui, sans-serif)

**Character:** One sturdy grotesque does everything. Hierarchy comes from size, weight and the step from ink to slate text. Headings are tightened slightly (-0.02em) and nothing is set in capitals.

### Hierarchy
- **Display** (700, 2.75rem, 1.1): the one-line introduction at the top. Below 640px it is 2.1rem. Word spacing is opened by 0.04em to offset the tight tracking.
- **Headline** (700, 1.875rem, 1.2): section headings, "More projects", "Labs" and "Background".
- **Title** (600, 1.125rem): names of projects and labs, and the "Early stage" subheading. The two large labs use 1.25rem.
- **Lead** (400, 1.125rem, 1.625): the introduction, the sentence under a section heading, and the background paragraph. Measure is 34rem, or 38rem for the background.
- **Body** (400, 1rem, 1.5): descriptions under pictures and beside repositories, up to 34rem under a picture. Buttons and text links are the same size at weight 600.
- **Caption** (400, 15px, 1.5): the explanation of the ant and the step count, which uses tabular figures so it does not jitter.
- **Nav and menus** (13px to 15px): the name is 15px at 700, items are 14px at 500, menu entries are 14px at 600 with a 13px description.

Headings use balanced wrapping and paragraphs use pretty wrapping.

### Named Rules
**The Normal Width Rule.** On this page the shared `wide` class is reset to 100%. The expanded cut belongs to the other pages.

## Layout

Content sits in one centered column, 78rem at most including its margins, which leaves 1200px. Margins are 24px, or 16px below 640px. The nav and footer share the column, so every left edge lines up.

- **First screen:** the hero is at least one screen tall less the nav bar, and the bar rests on the bottom edge. From 1024px the introduction (up to 32.5rem) and the ant (up to 35rem) sit side by side, 64px or more apart. Three equal project pictures follow, 48px below.
- **Below it:** "More projects" and "Background" put the heading in 4 of 12 columns and the content in 8. Labs are two large, then three smaller, so the smaller ones line up with the projects above.
- **Rhythm:** 32px between columns. Rows of pictures are 40px to 48px apart. Sections are 128px apart, or 96px below 640px; the first one after the nav is 96px, or 80px. A title sits 16px under its picture and its description 4px under that.
- **Breakpoints:** 640px (margins, headline size, repository columns), 768px (pictures side by side, instead of stacked), 1024px (hero and section columns, dropdown menus instead of the sheet).
- **Short laptops:** from 1024px wide and up to 800px tall, the hero's top padding and the gap above the projects drop to 28px and the ant narrows to 26.25rem (squares of exactly 3px) and lines up with the right edge of the column, so the project names still clear the bar.

### Named Rules
**The Bottom Edge Rule.** The bar starts on the bottom edge of the first screen at every size, even when the hero is taller than the screen, and docks at the top once the hero has gone by. Anything added to the hero has to keep the three project names above the bar on a 1280 by 720 screen.

## Elevation & Depth

Flat, with no shadows anywhere. The nav bar is separated from what scrolls under it by 1px rules, menus by a 1px Edge Gray border on white, and the footer by its Pale Gray ground.

## Shapes

Controls, nav items and menus have softly rounded corners (8px). Pictures are slightly rounder (10px) because they are larger. The slider's thumb and the ant's marker are circles, against the hard-edged squares of the name.

The squares are the page's one distinctive form. The name is always a grid of 140 by 62 whatever its size on screen, about 4px a square at full width, and the squares are drawn on whole device pixels.

## Components

### Buttons
Dark, solid and quiet; there is one style.
- **Primary:** ink with white text, 8px corners, 10px by 20px padding, 44px tall. At most one in a group, followed by text links 24px apart.
- **Hover:** black, with no transition.
- **Focus:** 2px blue outline, 3px away. This is the same for every focusable element.
- **Play button:** a 40px white square with a 1px Edge Gray border and an ink icon, Pale Gray on hover. It is the page's only icon button outside the nav.

There are no disabled or custom pressed states.

### Text links
Ink at weight 600 with a 2px Edge Gray underline, 4px below the text. The underline turns ink on hover. Links to other sites open in a new tab.

### Pictures of work
A real frame with its title and one or two sentences below, all one link.
- **Frame:** 1.83:1, full width of its column, 10px corners, cropped to fill, and no border.
- **Paper figure:** the same frame, but the figure is shown whole on white with 8px of padding and a 1px Edge Gray border.
- **Hover:** the title gets a 2px underline. The picture does not move or change.
- Every picture has alt text that says what the frame shows. Pictures below the first screen load lazily.

### Repository list
For work with no picture: rows between 1px Rule Gray lines with 16px of padding. The name is a text link in a 15rem column and the description sits beside it, or below it under 640px. Unfinished repositories go under their own "Early stage" heading.

### Navigation
- **Bar:** white, 56px tall, with a Rule Gray line above and below. The name comes first, then About, Projects and Labs right beside it, and GitHub at the far end.
- **Items:** 8px corners, Pale Gray when hovered, open or current.
- **Menus:** a 540px white panel with two columns. They open toward the side with more room, upward while the bar is low, and the chevron points the way the menu will open. They fade and move 4px over 150ms.
- **Below 1024px:** About stays in the bar and a menu button opens a full-width sheet, upward or downward by the same rule.

### Footer
A Pale Gray band with ink text at 14px: the name and one sentence, then Labs, Projects and More. Links are underlined on hover only.

### The ant (signature component)
William's name in ink squares with the ant marked by a small white circle in an ink ring.
- **Color carries state:** ink is a letter square, Edge Gray is a letter square the ant erased, and blue is a square it filled outside the letters.
- **Behavior:** it waits 1.2 seconds so the name can be read, walks 6,000 steps, slowly at first and then faster, walks back exactly, and stops with the name whole.
- **Controls:** play or pause, a slider with a 4px track and a 16px thumb, and a step count. Clicking any square starts the ant there. Dragging the slider pauses it.
- **Reduced motion:** it does not start by itself. The controls still work.
- It stops drawing while it is off screen.

## Do's and Don'ts

### Do:
- **Do** check which page you are on first. This file is for the homepage, and `CLAUDE.md` covers every other page.
- **Do** use real frames from the labs and projects, in a 1.83:1 frame with 10px corners.
- **Do** show a figure from a paper whole, on white with a 1px #D1D5DB border.
- **Do** keep blue (#2563EB) to the ant, its slider and focus rings.
- **Do** put titles and descriptions directly on the page, under or beside what they describe.
- **Do** say in the text when a project is at an early stage or a method lost.
- **Do** keep the ant exactly reversible, and keep it from starting by itself under reduced motion.

### Don't:
- **Don't** apply these colors, corners or type widths to About, a lab or a project page.
- **Don't** edit `components/theme.js` or the shared nav and footer to restyle the homepage. Override the values in `index.html`.
- **Don't** put pictures of work in cards or add shadows to anything.
- **Don't** use decorative gradients. The slider's two-color track is a hard-edged progress fill.
- **Don't** add tag chips, all-caps or mono labels, labels above headings, section numbers, middots between facts or decorative arrows.
- **Don't** add entrance animations or anything else that moves by itself. The ant is the only one.
- **Don't** draw icons or illustrations in place of a picture of the work.
- **Don't** publish an email address, a phone number or grades. Contact goes through LinkedIn and GitHub.
