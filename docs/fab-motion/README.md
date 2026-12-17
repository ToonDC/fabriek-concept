# Fab animation playground

Open ../fab-playground.html directly in a modern browser. All 13 transparent animated WebPs are embedded in that file. The Fabriek application is unchanged.

## Controls

Choose a state, or select Play all for the 48-second sequence. Click Fab to pause or continue, use the timeline to scrub, and use the arrow keys to step between states. When the timeline has focus the same keys step through frames. Expand the preview for a state picker with previous and next controls. Reduced motion starts the page paused.

The loop toggle, background and playback speed affect the preview only. Download all returns a ZIP of the original WebPs. Each file is 640 × 640 at a nominal 24 fps. Consecutive identical frames may be combined by the WebP encoder while preserving duration.

| Animation | Seconds | Playback |
| --- | ---: | --- |
| Idle | 6 | Loop |
| Working | 4 | Loop |
| Happy | 2 | Once |
| Thinking | 3 | Loop |
| Waiting | 5 | Loop |
| Attention | 3 | Loop |
| Warning | 3 | Loop |
| Blocked | 4 | Loop |
| Error | 2 | Once |
| Celebrating | 3 | Once |
| Sleeping | 6 | Loop |
| Disconnected | 4 | Once |
| Welcome | 3 | Once |

## Source

- mascot.webp is the supplied transparent illustration.
- motion.js contains the joint hierarchy, motion curves, expressions, cube symbols, lighting and effects.
- states.json supplies the menu order, ID, timing, preview sample and accent color.
- render.cjs uses Chromium to draw frames. It generates every menu thumbnail, then calls img2webp for each requested animation.
- start.html and end.html contain the offline player and the ZIP downloader.
- pack.cjs embeds the rendered assets in the standalone page.

## Regenerate

Copy this directory into an empty working folder. Install Node 22 or newer and the WebP command-line tools with img2webp on the path. Run these commands from the working folder.

    npm install --no-save playwright
    npx playwright install chromium
    node render.cjs
    node pack.cjs

Open the resulting fab-playground.html. To update the project copy, move that HTML file to docs/fab-playground.html. The tools also produce individual numbered PNGs, WebPs and thumbnails in the working folder.

For a quick pose check use node render.cjs sample. For a partial rebuild after a complete render, pass one or more IDs such as node render.cjs attention blocked error and run node pack.cjs again.


## Dashboard exports

After installing the same dependencies, run `node dashboard.cjs ../../public/fab` from docs/fab-motion. This renders a 208 × 208 WebP at 24 fps and a matching still for each pose in states.json. The two dashboards request the current pose only. Choosing reduced motion or pausing Fab uses the still.

## Station exports

Compare the [desktop floor](factory-floor.png) and [mobile stages](production-stages.png), or download the [interactive gallery](../fab-station-robots.html) and open it locally to inspect the animation loops.

Keep the adjacent `docs/fab-station-robots.html` gallery in place. From the project root, run `node docs/fab-motion/stations.cjs public/fab/stations` with Playwright, Chromium and img2webp installed. The exporter scrubs the gallery timeline to generate transparent 150 × 90 WebPs at 20 fps and static frames for idle, blocked and paused stations. The floor uses the ten solo scenes. Reviews default to the magnifying glass and switch tools when filtered.
