# Design: Animated Delhi Road Scene Background

## Purpose

Replace the current decorative background (two CSS "ambient" glow blobs in `main.jsx` /
`styles.css`) with a fuller, more detailed animated scene: a stylized auto-rickshaw with
passengers, on a busy Delhi-style street, that periodically stops so one passenger
alights and another boards — "like real world."

This resurrects `src/components/AutoIllustration.jsx`, which currently exists in the
codebase as dead code (never imported/rendered — see `decisions.md`), by extending it
into the hero element of the new scene rather than leaving it unused.

**Correction to scope:** the actual background currently visible to users is not just
the two ambient blobs — `styles.css`'s `.screen::after` rule renders a static raster
image, `public/auto-bg.png` (a black/yellow halftone-ink illustration of an auto,
undocumented in `decisions.md`/`flow.md`). This rule and the PNG are removed as part of
this work; the new SVG road scene fully replaces it, using the flat olive/lime style
described below (not the PNG's halftone style).

## Visual style

Stylized/illustrated, matching the app's existing flat-color olive/lime palette and
`AutoIllustration.jsx`'s existing rendering technique (flat SVG shapes, gradients,
minimal detail per shape) — not photorealistic. "Full detail" means a richly populated
scene (traffic, street furniture, a scripted stop-and-swap sequence), achieved by adding
*more small stylized shapes*, not by switching to photographic/photorealistic assets.

## Motion model

Full parallax driving scene: the hero auto-rickshaw stays roughly fixed in the
foreground; the road, traffic, and street-furniture layers scroll behind/around it at
different speeds to create the illusion of forward motion. This is implemented as pure
CSS `@keyframes`, no JavaScript animation loop or React state — matches the project's
existing "no state library, keep it simple" architecture (see `decisions.md`).

## Components

New files under `src/components/`:

- **`AutoRickshaw.jsx`** — extends the current `AutoIllustration.jsx` SVG (renamed/
  repurposed, git history preserved via `git mv` where practical). Adds:
  - Two always-visible seated passenger silhouettes inside the existing cabin shape.
  - Wheels split into their own `<g>` (already partially separate — circles at cx=340
    and cx=815) so they can be spun independently via CSS `rotate` keyframes.
  - Two "door-anchor" invisible reference positions (near the existing cabin door area)
    used as start/end points for the boarding/alighting silhouettes' walk-cycle paths.
- **`RoadTraffic.jsx`** — a horizontally-tiled strip of 3–4 background vehicle
  silhouettes (car, bus, cyclist, motorbike) as flat SVG/CSS shapes, duplicated
  back-to-back so a `translateX` loop from `0` to `-50%` is seamless.
- **`StreetFurniture.jsx`** — a further-back tiled strip: utility poles with sagging
  wire silhouettes, a couple of shopfront/signboard silhouettes, one streetlight.
  Same seamless-tile technique as `RoadTraffic.jsx`, slower scroll speed (parallax
  depth cue).
- **`RoadScene.jsx`** — orchestrator, rendered once from `main.jsx` in place of the two
  `.ambient` divs. Renders, back to front:
  1. Static CSS sky gradient (no animation).
  2. `<StreetFurniture />` (slowest scroll).
  3. `<RoadTraffic />` (faster scroll).
  4. Road surface strip with dashed lane-marking pattern (own scroll speed, fastest of
     the background layers — closest to viewer).
  5. `<AutoRickshaw />`, fixed roughly center/foreground, plus the two boarding/
     alighting silhouettes (hidden except during the stop window).
  6. A semi-transparent dark scrim `<div>` on top of the whole scene, behind the player
     UI, so text/controls stay legible against a busier background than the old blobs.
  Entire root element is `aria-hidden="true"` (purely decorative, consistent with how
  the old ambient blobs were presumably treated).

Modified files:

- **`main.jsx`** — remove the two `.ambient-one`/`.ambient-two` divs and their import
  references; render `<RoadScene />` in their place, same position in the tree (behind
  `.player-stage`).
- **`styles.css`** — remove now-unused `.ambient`/`.ambient-one`/`.ambient-two` rules;
  add `.road-scene` layer container rules, new `@keyframes` (see Animation Timeline),
  and a `@media (prefers-reduced-motion: reduce)` block.

No changes to `MusicPlayer.jsx` or the provider/config logic — this is purely the
background layer.

## Animation timeline

One shared loop duration (~28s, exact value tuned visually during implementation)
drives every animated layer via matching `@keyframes` percentage windows — there is no
JavaScript timer or React state involved:

| Window | Background scroll (Traffic/Furniture/lane lines) | Wheels | Passengers |
|---|---|---|---|
| 0%–45% (cruising) | Scrolling left at full speed | Spinning at full speed | Both seated passengers static |
| 45%–65% (decelerating) | Easing to a stop | Easing to a stop (synced easing curve) | Static |
| 65%–85% (the swap) | Stationary | Stationary | One seated passenger's silhouette animates out through a door-anchor and off to the side and fades; a new passenger silhouette walks in from the sidewalk, through the other door-anchor, and appears seated |
| 85%–100% (pulling away) | Easing back to full scroll speed | Easing back to full spin speed | Static (now with the "new" passenger seated) |

The loop wraps seamlessly: the visual state at 100% (full cruising speed, two seated
passengers) matches the state at 0%.

One stop-and-swap per loop cycle for the initial implementation — a second stop can be
added later by duplicating the 45%–85% window if the loop feels sparse once it's
running.

## Accessibility

- `@media (prefers-reduced-motion: reduce)`: all `animation` properties on scene layers
  are set to `none` (or `animation-play-state: paused` on a frozen frame), so users who
  request reduced motion see one static "cruising" composition instead of continuous
  movement.
- `RoadScene`'s root element carries `aria-hidden="true"`.

## Testing / verification

No automated tests are added — the project has no existing test suite, lint config, or
CI (see `decisions.md`), and this is a purely decorative, non-interactive visual
feature. Verification is manual: run `npm run dev`, view in browser, confirm the loop
animates smoothly, the stop-and-swap sequence reads clearly, the scrim keeps the player
UI legible, and `prefers-reduced-motion: reduce` (via browser dev tools emulation)
freezes the scene.

## Out of scope

- Roadside crowd/pedestrian silhouettes and a distant building skyline layer (declined
  in favor of traffic + street furniture, to bound initial scope).
- Randomized/varied stop behavior (passenger count, stop duration) — the timeline is a
  fixed, repeating sequence, not JS-driven/randomized.
- Any change to audio/player logic, providers, or config.
