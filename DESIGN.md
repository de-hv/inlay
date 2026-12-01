---
name: Inlay manual
description: A manual laid out as a tatami room, divided whole into bound mats, with one red that marks where you are.
colors:
  rush-ground: "#aebb70"
  rush-mat: "#c4cf8a"
  sheet: "#fbfcf6"
  indigo-binding: "#1d2c5e"
  ink: "#172244"
  link: "#2a409a"
  here-red: "#c9362b"
  rule: "#17224447"
  weave: "#8f9c5230"
  code-ink: "#eef2d8"
  code-mute: "#a9b4d6"
  code-string: "#c4cf8a"
  night-ground: "#0e1430"
  night-tile: "#2a3418"
  night-mat: "#3a4622"
  night-sheet: "#171e3d"
  night-binding: "#2d4293"
  night-ink: "#eef2d8"
  night-link: "#b4c4ff"
  night-red: "#ef6a5e"
  night-rule: "#eef2d855"
  night-weave: "#ffffff0d"
  night-code: "#0b1127"
typography:
  display:
    fontFamily: "Hiragino Sans, Avenir Next, system-ui, sans-serif"
    fontSize: "3.375rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  display-long:
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  headline:
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.25
  lede:
    fontSize: "1.1875rem"
    lineHeight: 1.45
  body:
    fontFamily: "Hiragino Sans, Avenir Next, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  index:
    fontSize: "1rem"
    lineHeight: 1.4
  compact:
    fontSize: "0.9375rem"
    lineHeight: 1.45
  label:
    fontSize: "0.875rem"
    fontWeight: 700
  code:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  none: "0"
spacing:
  joint: "10px"
  joint-narrow: "8px"
  joint-plan: "5px"
  mat-y: "22px"
  mat-x: "24px"
  sheet-top: "34px"
  sheet-x: "56px"
  sheet-bottom: "44px"
components:
  mat:
    backgroundColor: "{colors.rush-mat}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "22px 24px"
  reading-mat:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "34px 56px 44px"
  search-field:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "8px 32px 8px 10px"
  code-block:
    backgroundColor: "{colors.indigo-binding}"
    textColor: "{colors.code-ink}"
    typography: "{typography.code}"
    rounded: "{rounded.none}"
    padding: "14px 18px"
  button-copy:
    backgroundColor: "{colors.code-string}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "3px 10px"
  button-copy-hover:
    backgroundColor: "{colors.sheet}"
  button-arrow:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "42px"
  button-arrow-hover:
    backgroundColor: "{colors.indigo-binding}"
    textColor: "{colors.code-ink}"
  key-plate:
    backgroundColor: "{colors.rush-mat}"
    rounded: "{rounded.none}"
    padding: "1px 6px"
  note:
    backgroundColor: "{colors.rush-mat}"
    typography: "{typography.compact}"
    rounded: "{rounded.none}"
    padding: "10px 16px"
  pager-link:
    backgroundColor: "{colors.rush-mat}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
  pager-link-hover:
    backgroundColor: "{colors.rush-ground}"
  room-mat:
    backgroundColor: "{colors.rush-ground}"
    rounded: "{rounded.none}"
  room-mat-focused:
    backgroundColor: "{colors.sheet}"
---

# Design System: Inlay manual

This file covers the website in `site/` only, not the native macOS app. The stylesheet is the source of the values.

## Overview

**Creative North Star: "The Tatami Room"**

The window is a room divided whole into bound mats, and no layout mat lies over another. That is what Inlay does with a screen: it divides the space and marks the focus with a border. The page shows the product by being built the same way.

The materials are few: woven rush green for the ground and the mats, thick indigo cloth on two opposite edges of each mat, a plain white-green sheet for reading, and one red that only marks where you are. The manual is dense and workmanlike, made for finding a shortcut in seconds, and the reading surface stays quiet.

A night scheme follows the system preference: indigo ground and sheet, deep rush mats, a lighter binding and the same logic.

**Key Characteristics:**
- Mats fill the window with equal joints of ground between them.
- Binding on the top and bottom edges only, never a full outline.
- One red, reserved for the current place.
- Square corners, no shadows.
- Compact, fully used reference tables.

## Colors

Rush green and indigo do the structure, a near-white sheet does the reading, and red is a position marker. The `night-*` tokens replace their daytime counterparts in the dark scheme.

### Primary
- **Indigo Binding** (`indigo-binding`): the cloth bands on every mat, field and note, the code block ground, the selection and the daytime focus outline.
- **Link Indigo** (`link`): text links on the sheet, always underlined.

### Secondary
- **Here Red** (`here-red`): the binding of the current page in the index, the current heading, the selected search result, the focused mat of the room plan and the logo on the home page. The search caret is red too, since it marks the place of typing.

### Neutral
- **Rush Ground** (`rush-ground`): the woven ground in the joints, the unfocused mats of the room plan and the pager hover. At night these two roles split into `night-ground` and `night-tile`.
- **Rush Mat** (`rush-mat`): index and third mats, notes, pager links, and the plates of keys and inline code on the sheet.
- **Sheet** (`sheet`): the reading mat, fields, search results, arrow buttons, and plates that sit on a mat.
- **Ink** (`ink`): all running text, headings and the rule under a table head.
- **Rule** (`rule`): hairlines between table rows.
- **Weave** (`weave`): one 1px line in every 4px, on the ground and the rail.
- **Code Ink, Code Mute, Code String**: text, comments, and strings and numbers on the code ground. They are the same in both schemes; only the ground deepens at night (`night-code`).

### Named Rules
**The One Red Rule.** Red marks where you are and nothing else: not errors, not calls to action, not decoration.

**The Two-Edge Binding Rule.** Binding runs on the block edges, top and bottom. State changes recolor the binding; they do not add an outline around the box.

**The Plate Contrast Rule.** A key or code plate is rush on the sheet and sheet on a mat or a note, never the color it sits on. Code in "On this page" has no plate.

## Typography

**Body Font:** Hiragino Sans (with Avenir Next, system-ui, sans-serif)
**Label/Mono Font:** ui-monospace (with Menlo, monospace), for code and keys only

**Character:** One sans throughout, in regular and bold, at working sizes. Hierarchy comes from size and weight, not from a second family. Font synthesis is off.

### Hierarchy
- **Display** (700, 3.375rem, 1.05): the page title. Long titles use 2.5rem; on narrow screens titles are 2.5rem, long titles 1.875rem and the home title 2rem.
- **Headline** (700, 1.75rem, 1.2): sections; 1.5rem on narrow screens.
- **Title** (700, 1.3125rem, 1.25): subsections. Deeper headings are body size in bold.
- **Lede** (400, 1.1875rem, 1.45): the introduction, at most 66ch; body size on narrow screens.
- **Body** (400, 1.0625rem, 1.55): running text and lists, at most 70ch.
- **Index** (400, 1rem, 1.4): page links in the rail and the search input.
- **Compact** (400, 0.9375rem, 1.45): tables, notes and third-mat text.
- **Label** (700, 0.875rem): group names in the index and stacked table labels, in sentence case. Version, captions and footer use the size at regular weight.
- **Code** (400, 0.9375rem, 1.55): code blocks. Inline code is 0.9em of its text.

### Named Rules
**The Mono Is Code Rule.** Monospace is for code and literal keys. The modifier symbols in key plates are text in the system sans.

## Layout

Above 1200px the room is a three-column grid: a 270px index, a fluid reading mat and a 300px third mat. The grid fills the viewport height with 10px joints and an equal outer margin; the page does not scroll, each mat scrolls inside its bands. The third mat holds the room plan on the home page and "On this page" on inner pages.

From 901 to 1200px there are two columns: the index stays sticky and the third mat joins the second column. At 900px and below the mats stack in one column with 8px joints: index, "On this page", reading, plan. The index and the contents fold into disclosures with their own bands, and tables stack per row with their labels above the values.

Mats have 22px 24px of padding and the reading mat 34px 56px 44px (28px 20px when narrow). Joints inside the plan and the arrow buttons are 5px. Reading text is left-aligned and measured in characters; tables use the full width, with tabular figures and tight 5px rows.

In print only the reading mat remains, on white, with the keys written out.

## Elevation & Depth

The system is flat: no shadows, no blur. Depth is only material: woven ground, plain mat, sheet. The search results and the skip link are the only elements over a mat; they are transient, opaque and flat, and the results carry their own bands.

### Named Rules
**The Whole Room Rule.** Layout mats divide the space and never overlap. Only a transient aid to finding a place may lie over them.

## Shapes

Everything is rectangular with square corners. Form is carried by the bands: 14px on mats (8px on the index and reading mats when narrow), 10px on search results, 6px on pager links and the mats of the plan, 4px on fields, buttons and notes, 3px on results and the logo, 2px on index links. Band thickness follows the size of the object. Table hairlines are 1px.

Icons are drawn as line SVG with square caps (24px grid, 2.4 stroke, shown at 22px).

### Named Rules
**The Weave Stays Down Rule.** The weave lives in the ground and the rail, never behind running text.

## Components

### Buttons
Flat plates with no lift.
- **Arrow:** sheet ground, 42px high, 4px indigo bands, a drawn arrow; on hover the plate turns indigo and the arrow light.
- **Copy:** a rush plate on the code block, 0.8125rem bold, no bands; sheet-colored on hover and while it says "Copied".
- **Focus:** a 3px outline, offset 2px, indigo by day and light at night; on the code ground it is light and inset by 3px.

### Cards / Containers
- **Mat:** rush ground, 14px bands, square, flat.
- **Reading mat:** the same on the sheet color, with wider padding.
- **Note:** rush ground, 4px bands, compact text, 10px 16px.

### Inputs / Fields
- **Search:** sheet ground, 4px bands, red caret, a "/" key plate that leaves on focus, when there is text, or on narrow and touch screens.
- **Results:** a sheet panel with 10px bands, up to 560px wide. The selected row gets red 3px bands; hover is a rush ground.

### Navigation
- **Index and contents:** ink links with transparent 2px bands; indigo bands on hover, red bands and bold for the current one. Bands are always reserved, so a change of state moves nothing.
- **Pager:** two rush mats with 6px bands, the label in bold and the direction in small text above it; the ground darkens on hover.
- **Links in text:** underlined 1px, offset 3px; 2px on hover.

### Code block
Indigo ground, code text, comments muted, strings and numbers in rush, keywords in bold. The copy button sits in its own column, and above the code on narrow screens; it never covers the code.

### Key plate
A square plate with the macOS symbols and the key. The written chord stays in the markup for screen readers, copying and print.

### Tables
No outer frame, no zebra. An ink rule under the head and a hairline under each row.

### The room plan (signature)
A live division of six mats with 5px joints and 6px bands. The arrow keys or the buttons move the red binding to the neighboring mat, as focus moves between windows, and the focused mat turns to sheet. Binding and ground change in 160ms, the duration of the app's own animation, with an ease-out; instantly under reduced motion. It is the only motion in the system.

## Do's and Don'ts

### Do:
- **Do** mark the current place with red binding, plus bold where it is text.
- **Do** put bands on the top and bottom edges and scale them to the object.
- **Do** reserve the band in the resting state with a transparent border.
- **Do** keep reading text on a plain sheet or mat, at 70ch or less.
- **Do** give every new color role a night value with the same job.

### Don't:
- **Don't** use red for errors, emphasis or buttons.
- **Don't** round corners or add shadows.
- **Don't** float cards on the sheet or lay a layout mat over another.
- **Don't** put the weave behind running text.
- **Don't** add motion beyond the 160ms binding change, or without its reduced-motion counterpart.
