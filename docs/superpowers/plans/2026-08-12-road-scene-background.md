# Road Scene Background Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current background (two CSS ambient blobs plus the undocumented
static `public/auto-bg.png`) with a full-screen, animated, stylized Delhi road scene: an
auto-rickshaw with passengers that stops once per loop so one passenger alights and
another boards, set against scrolling traffic, street furniture, and lane markings.

**Architecture:** Pure CSS `@keyframes` drive every animated layer, all sharing one
`--road-cycle` duration (28s) so their 0%/45%/65%/85%/100% timing windows stay in sync
with no JavaScript timers or React state. `RoadScene.jsx` composes four visual layers
(sky, street furniture, traffic, road surface) behind a hero `AutoRickshaw.jsx` (an
extension of the currently-dead `AutoIllustration.jsx`), with a scrim on top for text
legibility.

**Tech Stack:** React 18 (existing Vite app), plain SVG + CSS — no new dependencies.

## Global Constraints

- No automated tests are added — the project has no existing test suite, lint config,
  or CI (see `decisions.md`); every task is verified manually via `npm run dev` in the
  browser.
- No JavaScript animation loop or React state for any of the motion — everything is
  `@keyframes` CSS, all layers sharing `var(--road-cycle)` (28s) so timing windows line
  up automatically.
- Visual style is flat/stylized (matches `AutoIllustration.jsx`'s existing olive/lime
  palette and shape language) — not photorealistic, not the halftone style of the
  removed `auto-bg.png`.
- `decisions.md` and `flow.md` must be updated to reflect the new architecture (per
  standing project convention — see final task).
- Never add a `Co-Authored-By` trailer to any commit in this project.

---

### Task 1: Extend AutoRickshaw and wire the static scene into the app

**Files:**
- Rename: `src/components/AutoIllustration.jsx` → `src/components/AutoRickshaw.jsx`
- Create: `src/components/RoadScene.jsx`
- Modify: `src/main.jsx`
- Modify: `src/styles.css`
- Delete: `public/auto-bg.png`

**Interfaces:**
- Produces: `AutoRickshaw` (default export, no props) — a `<svg>` with a `wheel-left`/
  `wheel-right` group each, two seated-passenger groups (`passenger-seat-1` static,
  `passenger-seat-2` swappable), and `passenger-alight`/`passenger-board` groups near
  the running boards (hidden by default, animated in Task 2).
- Produces: `RoadScene` (default export, no props) — renders `.road-scene` containing
  `.road-sky`, `.road-auto-layer > <AutoRickshaw />`, and `.road-scrim`. Later tasks
  insert additional layers between `.road-sky` and `.road-auto-layer`.
- Consumes: nothing from other new components yet.

- [ ] **Step 1: Rename the file and its component**

```bash
git mv src/components/AutoIllustration.jsx src/components/AutoRickshaw.jsx
```

Open `src/components/AutoRickshaw.jsx` and change:

```jsx
export default function AutoIllustration() {
```
to
```jsx
export default function AutoRickshaw() {
```

- [ ] **Step 2: Add passenger silhouettes and door-anchor sprites**

Inside the `<g className="auto-body">` block, immediately before its closing `</g>`,
add:

```jsx
        <g className="passenger passenger-seat-1">
          <circle cx="560" cy="405" r="18" fill="#0d100b" />
          <path
            d="M534 452 Q560 424 586 452 L586 470 L534 470 Z"
            fill="#0d100b"
          />
        </g>

        <g className="passenger passenger-seat-2">
          <circle cx="700" cy="405" r="18" fill="#0d100b" />
          <path
            d="M674 452 Q700 424 726 452 L726 470 L674 470 Z"
            fill="#0d100b"
          />
        </g>

        <g className="passenger passenger-alight">
          <circle cx="905" cy="500" r="17" fill="#0d100b" />
          <path
            d="M880 545 Q905 518 930 545 L930 562 L880 562 Z"
            fill="#0d100b"
          />
        </g>

        <g className="passenger passenger-board">
          <circle cx="255" cy="500" r="17" fill="#0d100b" />
          <path
            d="M230 545 Q255 518 280 545 L280 562 L230 562 Z"
            fill="#0d100b"
          />
        </g>
```

- [ ] **Step 3: Split the wheels into their own animatable groups**

Find the two wheel circle pairs (left wheel at `cx="340" cy="548"`, right wheel at
`cx="815" cy="548"`) and wrap each pair:

```jsx
        <g className="wheel wheel-left">
          <circle
            cx="340"
            cy="548"
            r="67"
            fill="#080908"
            stroke="#2d3028"
            strokeWidth="18"
          />
          <circle
            cx="340"
            cy="548"
            r="27"
            fill="#11140f"
            stroke="#77786e"
            strokeWidth="4"
          />
        </g>
```

```jsx
        <g className="wheel wheel-right">
          <circle
            cx="815"
            cy="548"
            r="67"
            fill="#080908"
            stroke="#2d3028"
            strokeWidth="18"
          />
          <circle
            cx="815"
            cy="548"
            r="27"
            fill="#11140f"
            stroke="#77786e"
            strokeWidth="4"
          />
        </g>
```

- [ ] **Step 4: Create `RoadScene.jsx`**

```jsx
import React from "react";
import AutoRickshaw from "./AutoRickshaw";

export default function RoadScene() {
  return (
    <div className="road-scene" aria-hidden="true">
      <div className="road-sky" />
      <div className="road-auto-layer">
        <AutoRickshaw />
      </div>
      <div className="road-scrim" />
    </div>
  );
}
```

- [ ] **Step 5: Wire `RoadScene` into `main.jsx`, remove the ambient blobs**

Add the import near the top of `src/main.jsx`:

```jsx
import RoadScene from "./components/RoadScene";
```

Replace:

```jsx
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
```

with:

```jsx
      <RoadScene />
```

- [ ] **Step 6: Remove the old PNG background and ambient CSS, add the new scene CSS**

In `src/styles.css`, delete the `.screen::after` rule (the `background-image:
url("/auto-bg.png")` block) and delete the `.ambient`, `.ambient-one`, `.ambient-two`
rules.

Add:

```css
.road-scene {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  --road-cycle: 28s;
}

.road-sky {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(10, 12, 7, 0.9) 0%,
    rgba(18, 20, 10, 0.85) 55%,
    rgba(24, 22, 4, 0.82) 100%
  );
}

.road-auto-layer {
  position: absolute;
  left: 50%;
  bottom: 22%;
  width: min(560px, 68vw);
  transform: translateX(-50%);
  z-index: 5;
}

.road-scrim {
  position: absolute;
  inset: 0;
  z-index: 6;
  background: linear-gradient(
    180deg,
    rgba(6, 7, 5, 0.15) 0%,
    rgba(6, 7, 5, 0.55) 62%,
    rgba(6, 7, 5, 0.86) 100%
  );
  pointer-events: none;
}

.passenger-alight,
.passenger-board {
  opacity: 0;
}
```

- [ ] **Step 7: Delete the old PNG asset**

```bash
git rm public/auto-bg.png
```

- [ ] **Step 8: Verify in the browser**

Run: `npm run dev`, open the printed local URL.
Expected: the black/yellow halftone PNG and the two glow blobs are gone; the screen
shows a plain dark gradient sky with the olive/lime auto-rickshaw (now with two seated
passenger silhouettes) centered near the bottom; the player panel, header, and side
labels are still visible and legible on top.

- [ ] **Step 9: Commit**

```bash
git add src/components/AutoRickshaw.jsx src/components/RoadScene.jsx src/main.jsx src/styles.css
git commit -m "Replace ambient/PNG background with static road scene skeleton

Extends the previously-dead AutoIllustration.jsx (renamed AutoRickshaw)
with seated passengers and animatable wheel groups, and removes the
undocumented auto-bg.png background in favor of a new RoadScene layer."
```

---

### Task 2: Animate the wheels and the passenger stop-and-swap

**Files:**
- Modify: `src/styles.css`

**Interfaces:**
- Consumes: `.wheel`, `.passenger-seat-2`, `.passenger-alight`, `.passenger-board`
  classes from Task 1's `AutoRickshaw.jsx`, and `--road-cycle` from `.road-scene`.
- Produces: nothing new consumed by later tasks (self-contained visual behavior).

- [ ] **Step 1: Add wheel-spin and passenger-swap keyframes to `src/styles.css`**

```css
.wheel {
  transform-box: fill-box;
  transform-origin: 50% 50%;
  animation: wheel-spin var(--road-cycle) linear infinite;
}

@keyframes wheel-spin {
  0% {
    transform: rotate(0deg);
  }
  45% {
    transform: rotate(461deg);
  }
  65% {
    transform: rotate(576deg);
  }
  85% {
    transform: rotate(576deg);
  }
  100% {
    transform: rotate(720deg);
  }
}

.passenger-seat-2 {
  animation: seat-swap var(--road-cycle) linear infinite;
}

@keyframes seat-swap {
  0%,
  64% {
    opacity: 1;
  }
  66%,
  84% {
    opacity: 0;
  }
  86%,
  100% {
    opacity: 1;
  }
}

.passenger-alight {
  animation: alight-walk var(--road-cycle) linear infinite;
}

@keyframes alight-walk {
  0%,
  64% {
    opacity: 0;
    transform: translate(0, 0);
  }
  66% {
    opacity: 1;
    transform: translate(0, 0);
  }
  75% {
    opacity: 1;
    transform: translate(46px, 10px);
  }
  76%,
  100% {
    opacity: 0;
    transform: translate(46px, 10px);
  }
}

.passenger-board {
  animation: board-walk var(--road-cycle) linear infinite;
}

@keyframes board-walk {
  0%,
  74% {
    opacity: 0;
    transform: translate(-46px, 10px);
  }
  76% {
    opacity: 1;
    transform: translate(-46px, 10px);
  }
  85% {
    opacity: 1;
    transform: translate(0, 0);
  }
  86%,
  100% {
    opacity: 0;
    transform: translate(0, 0);
  }
}
```

- [ ] **Step 2: Verify in the browser (temporarily sped up)**

Temporarily change `--road-cycle: 28s;` to `--road-cycle: 6s;` in `.road-scene` so the
loop is fast enough to watch directly.

Run: `npm run dev`, open the local URL, watch for at least two full loops.
Expected: both wheels spin continuously, slow down, and briefly stop; shortly after they
stop, the right-side seated passenger disappears while a matching silhouette walks out
the right door and fades; a moment later a new silhouette walks in the left door and
fades into the (now re-occupied) right seat; the wheels then spin back up.

Change `--road-cycle` back to `28s`.

- [ ] **Step 3: Commit**

```bash
git add src/styles.css
git commit -m "Animate wheel spin and passenger stop-and-swap sequence"
```

---

### Task 3: Add the street furniture background layer

**Files:**
- Create: `src/components/StreetFurniture.jsx`
- Modify: `src/components/RoadScene.jsx`
- Modify: `src/styles.css`

**Interfaces:**
- Produces: `StreetFurniture` (default export, no props) — a `<svg className="street-furniture">`
  containing 4 repeated tiles of pole/wire/shopfront/streetlight silhouettes.
- Consumes: `--road-cycle` from `.road-scene`.

- [ ] **Step 1: Create `src/components/StreetFurniture.jsx`**

```jsx
import React from "react";

const TILE_WIDTH = 600;
const TILE_COUNT = 4;

function FurnitureTile({ offset }) {
  const x = offset;
  return (
    <g>
      <rect x={x + 40} y={40} width="8" height="140" fill="#1b1f14" />
      <path
        d={`M${x + 44} 46 Q${x + 220} 10 ${x + 400} 50`}
        stroke="#1b1f14"
        strokeWidth="3"
        fill="none"
      />
      <rect x={x + 300} y={90} width="160" height="60" rx="4" fill="#161a10" />
      <rect x={x + 300} y={150} width="160" height="16" fill="#0f120b" />
      <rect x={x + 520} y={70} width="10" height="110" fill="#1b1f14" />
      <circle cx={x + 525} cy="66" r="10" fill="#20260f" />
    </g>
  );
}

export default function StreetFurniture() {
  const tiles = Array.from({ length: TILE_COUNT }, (_, i) => i * TILE_WIDTH);
  return (
    <svg
      className="street-furniture"
      viewBox={`0 0 ${TILE_WIDTH * TILE_COUNT} 200`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {tiles.map((offset) => (
        <FurnitureTile key={offset} offset={offset} />
      ))}
    </svg>
  );
}
```

- [ ] **Step 2: Mount it in `RoadScene.jsx`**

```jsx
import React from "react";
import AutoRickshaw from "./AutoRickshaw";
import StreetFurniture from "./StreetFurniture";

export default function RoadScene() {
  return (
    <div className="road-scene" aria-hidden="true">
      <div className="road-sky" />
      <StreetFurniture />
      <div className="road-auto-layer">
        <AutoRickshaw />
      </div>
      <div className="road-scrim" />
    </div>
  );
}
```

- [ ] **Step 3: Add its CSS to `src/styles.css`**

```css
.street-furniture {
  position: absolute;
  left: 0;
  bottom: 30%;
  width: 400%;
  height: 14vh;
  display: block;
  z-index: 1;
  opacity: 0.55;
  animation: furniture-scroll var(--road-cycle) linear infinite;
}

@keyframes furniture-scroll {
  0% {
    transform: translateX(0);
  }
  45% {
    transform: translateX(-16%);
  }
  65% {
    transform: translateX(-20%);
  }
  85% {
    transform: translateX(-20%);
  }
  100% {
    transform: translateX(-25%);
  }
}
```

- [ ] **Step 4: Verify in the browser**

Run: `npm run dev`.
Expected: a faint, distant row of poles/wires/shopfronts/streetlight is visible low in
the background, scrolling slowly and seamlessly (no visible seam/jump at the loop
point). Temporarily set `--road-cycle` to `6s` again if the motion is too slow to judge
at 28s, then revert to `28s`.

- [ ] **Step 5: Commit**

```bash
git add src/components/StreetFurniture.jsx src/components/RoadScene.jsx src/styles.css
git commit -m "Add scrolling street furniture background layer"
```

---

### Task 4: Add the traffic midground layer

**Files:**
- Create: `src/components/RoadTraffic.jsx`
- Modify: `src/components/RoadScene.jsx`
- Modify: `src/styles.css`

**Interfaces:**
- Produces: `RoadTraffic` (default export, no props) — a `<svg className="road-traffic">`
  containing 2 repeated tiles, each with a car, a bus, a cyclist, and a bike silhouette.
- Consumes: `--road-cycle` from `.road-scene`.

- [ ] **Step 1: Create `src/components/RoadTraffic.jsx`**

```jsx
import React from "react";

const TILE_WIDTH = 500;
const TILE_COUNT = 2;

function Car({ x }) {
  return (
    <g>
      <rect x={x} y="40" width="90" height="30" rx="8" fill="#20260f" />
      <rect x={x + 14} y="24" width="55" height="20" rx="6" fill="#20260f" />
      <circle cx={x + 18} cy="72" r="10" fill="#0c0e08" />
      <circle cx={x + 72} cy="72" r="10" fill="#0c0e08" />
    </g>
  );
}

function Bus({ x }) {
  return (
    <g>
      <rect x={x} y="10" width="160" height="62" rx="6" fill="#181d10" />
      <rect x={x + 12} y="20" width="30" height="22" fill="#0c0e08" />
      <rect x={x + 52} y="20" width="30" height="22" fill="#0c0e08" />
      <rect x={x + 92} y="20" width="30" height="22" fill="#0c0e08" />
      <circle cx={x + 30} cy="76" r="11" fill="#0c0e08" />
      <circle cx={x + 130} cy="76" r="11" fill="#0c0e08" />
    </g>
  );
}

function Cyclist({ x }) {
  return (
    <g stroke="#1b1f14" strokeWidth="4" fill="none">
      <circle cx={x} cy="68" r="14" />
      <circle cx={x + 50} cy="68" r="14" />
      <path
        d={`M${x} 68 L${x + 26} 40 L${x + 50} 68 M${x + 26} 40 L${x + 26} 20 M${x + 14} 20 L${x + 38} 20 M${x + 26} 40 L${x + 44} 68`}
      />
    </g>
  );
}

function Bike({ x }) {
  return (
    <g stroke="#1b1f14" strokeWidth="5" fill="none">
      <circle cx={x} cy="68" r="15" />
      <circle cx={x + 60} cy="68" r="15" />
      <path
        d={`M${x} 68 L${x + 30} 34 L${x + 60} 68 M${x + 30} 34 L${x + 46} 34 M${x + 14} 22 L${x + 30} 34`}
      />
    </g>
  );
}

function TrafficTile({ offset }) {
  return (
    <g>
      <Car x={offset + 20} />
      <Bus x={offset + 160} />
      <Cyclist x={offset + 340} />
      <Bike x={offset + 420} />
    </g>
  );
}

export default function RoadTraffic() {
  const tiles = Array.from({ length: TILE_COUNT }, (_, i) => i * TILE_WIDTH);
  return (
    <svg
      className="road-traffic"
      viewBox={`0 0 ${TILE_WIDTH * TILE_COUNT} 90`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {tiles.map((offset) => (
        <TrafficTile key={offset} offset={offset} />
      ))}
    </svg>
  );
}
```

- [ ] **Step 2: Mount it in `RoadScene.jsx`, between `StreetFurniture` and the auto layer**

```jsx
import React from "react";
import AutoRickshaw from "./AutoRickshaw";
import StreetFurniture from "./StreetFurniture";
import RoadTraffic from "./RoadTraffic";

export default function RoadScene() {
  return (
    <div className="road-scene" aria-hidden="true">
      <div className="road-sky" />
      <StreetFurniture />
      <RoadTraffic />
      <div className="road-auto-layer">
        <AutoRickshaw />
      </div>
      <div className="road-scrim" />
    </div>
  );
}
```

- [ ] **Step 3: Add its CSS to `src/styles.css`**

```css
.road-traffic {
  position: absolute;
  left: 0;
  bottom: 18%;
  width: 200%;
  height: 9vh;
  display: block;
  z-index: 2;
  opacity: 0.8;
  animation: traffic-scroll var(--road-cycle) linear infinite;
}

@keyframes traffic-scroll {
  0% {
    transform: translateX(0);
  }
  45% {
    transform: translateX(-32%);
  }
  65% {
    transform: translateX(-40%);
  }
  85% {
    transform: translateX(-40%);
  }
  100% {
    transform: translateX(-50%);
  }
}
```

- [ ] **Step 4: Verify in the browser**

Run: `npm run dev`.
Expected: car/bus/cyclist/bike silhouettes scroll across the midground, visibly faster
than the street-furniture layer behind them, and slow to a stop in sync with the
auto-rickshaw's wheels (temporarily set `--road-cycle` to `6s` to confirm the sync
visually, then revert to `28s`).

- [ ] **Step 5: Commit**

```bash
git add src/components/RoadTraffic.jsx src/components/RoadScene.jsx src/styles.css
git commit -m "Add scrolling traffic midground layer"
```

---

### Task 5: Add the road surface / lane markings foreground layer

**Files:**
- Modify: `src/components/RoadScene.jsx`
- Modify: `src/styles.css`

**Interfaces:**
- Consumes: `--road-cycle` from `.road-scene`.
- Produces: nothing new consumed by later tasks.

- [ ] **Step 1: Add the layer to `RoadScene.jsx`, between `RoadTraffic` and the auto layer**

```jsx
import React from "react";
import AutoRickshaw from "./AutoRickshaw";
import StreetFurniture from "./StreetFurniture";
import RoadTraffic from "./RoadTraffic";

export default function RoadScene() {
  return (
    <div className="road-scene" aria-hidden="true">
      <div className="road-sky" />
      <StreetFurniture />
      <RoadTraffic />
      <div className="road-surface" />
      <div className="road-auto-layer">
        <AutoRickshaw />
      </div>
      <div className="road-scrim" />
    </div>
  );
}
```

- [ ] **Step 2: Add its CSS to `src/styles.css`**

```css
.road-surface {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 8%;
  height: 4vh;
  z-index: 3;
  background-image: repeating-linear-gradient(
    90deg,
    rgba(216, 239, 54, 0.55) 0px,
    rgba(216, 239, 54, 0.55) 30px,
    transparent 30px,
    transparent 60px
  );
  background-repeat: repeat-x;
  animation: lane-scroll var(--road-cycle) linear infinite;
}

@keyframes lane-scroll {
  0% {
    background-position-x: 0px;
  }
  45% {
    background-position-x: -384px;
  }
  65% {
    background-position-x: -480px;
  }
  85% {
    background-position-x: -480px;
  }
  100% {
    background-position-x: -600px;
  }
}
```

- [ ] **Step 3: Verify in the browser**

Run: `npm run dev`.
Expected: a dashed lane-marking strip near the bottom of the screen scrolls fastest of
all the background layers (closest to the viewer), stopping in sync with traffic and
wheels, with no visible seam at the loop point.

- [ ] **Step 4: Commit**

```bash
git add src/components/RoadScene.jsx src/styles.css
git commit -m "Add scrolling lane-marking foreground layer"
```

---

### Task 6: Reduced-motion support, docs update, and final QA

**Files:**
- Modify: `src/styles.css`
- Modify: `decisions.md`
- Modify: `flow.md`

**Interfaces:** None — final integration task, no new component interfaces.

- [ ] **Step 1: Add the `prefers-reduced-motion` block to `src/styles.css`**

```css
@media (prefers-reduced-motion: reduce) {
  .wheel,
  .passenger-seat-2,
  .passenger-alight,
  .passenger-board,
  .street-furniture,
  .road-traffic,
  .road-surface {
    animation: none;
  }

  .passenger-seat-2 {
    opacity: 1;
  }

  .passenger-alight,
  .passenger-board {
    opacity: 0;
  }
}
```

- [ ] **Step 2: Verify reduced motion in the browser**

In Chrome/Firefox devtools, enable the "prefers-reduced-motion: reduce" emulation
(Chrome: Rendering tab → Emulate CSS media feature `prefers-reduced-motion`).
Run: `npm run dev`, reload with the emulation on.
Expected: no layer moves — wheels, background layers, and lane markings are frozen; both
seats show a passenger; the alighting/boarding sprites stay invisible.
Turn the emulation off and confirm the animation resumes normally.

- [ ] **Step 3: Update `decisions.md`**

Replace the "`AutoIllustration.jsx` is unused / dead code." section with:

```markdown
**`AutoIllustration.jsx` was revived as `AutoRickshaw.jsx`, the hero of `RoadScene`.**
It's no longer dead code: it gained seated-passenger silhouettes, split wheel groups,
and door-anchor sprites, and is now rendered via `RoadScene.jsx` in place of the old
ambient-blob background and the undocumented `public/auto-bg.png` (a static halftone
PNG that `.screen::after` used to render — removed as part of this change).

**The road scene's motion is entirely CSS `@keyframes`, synced via one shared
`--road-cycle` custom property (28s).** Every animated layer (`StreetFurniture`,
`RoadTraffic`, the lane-marking `road-surface`, the wheels, and the passenger
stop-and-swap sequence) uses the same 0%/45%/65%/85%/100% timing windows so they
accelerate, stop, and pull away in sync without any JavaScript timer or React state —
consistent with the rest of the app's "no state library" approach.
```

- [ ] **Step 4: Update `flow.md`**

Replace the "Note: `AutoIllustration.jsx` ... is dead code in the current tree" line and
the layout diagram's ambient-blob mention with:

```markdown
Note: the background is `RoadScene.jsx`, a full-screen animated Delhi road scene
(sky gradient, scrolling street furniture, scrolling traffic, scrolling lane markings,
and a foreground `AutoRickshaw` with seated passengers), rendered in place of the
previous ambient-blob + static-PNG background. All motion is CSS `@keyframes` sharing
one `--road-cycle` duration — see `decisions.md` for the timing design.
```

- [ ] **Step 5: Full end-to-end visual QA**

Run: `npm run dev`, watch at least one full 28s loop without speeding it up.
Expected: cruising traffic/furniture/lane-lines and spinning wheels → smooth
deceleration → a brief stop with one passenger visibly alighting and a new one
boarding → smooth acceleration back to cruising speed → seamless wrap into the next
loop, with no visible layer seams and the player UI legible throughout.

- [ ] **Step 6: Commit**

```bash
git add src/styles.css decisions.md flow.md
git commit -m "Add reduced-motion support and document the road scene architecture"
```
