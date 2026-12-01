---
version: 1
slug: "site-home-html"
primary_target: "site/home.html"
related_targets: ["site/build.mjs","site/style.css"]
---

# Manual website

Read mode. Entrance to the Inlay manual plus one page per README section, generated from README.md. Audiences with equal weight: newcomers (guided path) and tiling users (reference).

## Direction contract

THESIS: Tatami: a room divided whole into bound mats, no mat over another. It is what Inlay does: divide the screen and mark the focus with a border. Refuses the docs template of floating cards.

OWN-WORLD: Woven rush green field #aebb70 and mats #c4cf8a, indigo cloth binding #1d2c5e as thick bands on the two opposite edges of each mat, plain white-green sheet #fbfcf6 for reading, one red #c9362b that only ever marks where you are. Ink #172244. No radius, no shadow. The weave lives in the ground and the rail only, never behind running text. Night scheme: indigo ground, deep rush mats, the same binding logic. Hiragino Sans / Avenir Next / system sans, workhorse sizes.

STORY: The reader sees what Inlay is, finds First steps or the reference at once, gets a shortcut in seconds.

FIRST VIEWPORT: Three mats filling the window with 10px joints: index mat (270px), reading mat (title 54px, lede, install command in indigo, two ways in, essential shortcuts table), and a third mat (300px) with the room plan: a six-mat division, one mat bound in red. Inner pages keep the three mats; the third holds "On this page".

SIGNATURE: the room plan is live. Arrow keys or its buttons move the red binding to the neighbouring mat, as focus moves between windows; the current page in the index and the current heading carry the same red binding. Binding colour changes in 160ms, the app's own duration; instant under reduced motion.

RAISES: one red accent always marks where you are (from the crane); compact, fully used reference tables (from the high-density site).

FORM: Tatami, the rolled direction, position 5 on the grounded list, chosen by the user in chat after an earlier click on the pick. seed:cc5291fb1eb5b975

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
