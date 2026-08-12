# Shareable Auto Ride Receipt Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a visitor enter a from/to place name and a distance in km, and get a funny, comedic-fare "auto ride ticket" — with a shareable `/ride?...` link whose social preview (WhatsApp/Twitter/etc.) shows a rendered ticket image, and a matching downloadable PNG.

**Architecture:** Fully stateless, no database. All ride data lives in the `/ride` URL's query string. A shared pure-JS module computes the deterministic (seeded-random) ticket contents from those params. Two Vercel Edge Functions consume that module: one renders the PNG (`@vercel/og`), the other returns the actual `/ride` page as server-rendered HTML (not a client-rendered React route) — this is required because link-preview crawlers (WhatsApp, Twitter, etc.) do not execute JavaScript, so the `og:image`/`og:title` meta tags must already be in the raw HTML response, not injected later by React. The `/ride` HTML page is self-contained with inline `<style>` and a small vanilla `<script>` for the Share/Download buttons — it does not load the React app. The entry form (collecting from/to/km) lives on the existing React homepage and does a full-page navigation to `/ride?...` on submit.

**Tech Stack:** Vite + React (existing), Vercel Edge Functions (`@vercel/node`/`@vercel/edge` zero-config `/api` directory), `@vercel/og` for image generation, Vitest for unit tests (new dev dependency — project has no test runner yet).

## Global Constraints

- No database/persistence of any kind — everything is derived from the URL's query params on every request (from spec: "Fully stateless — no backend storage of any kind").
- Route visual must not use a real map/geocoding — stylized fake route graphic only, so it works with joke/fictional place names (from spec).
- Fare is fully comedic: base fare + per-km rate, plus a stack of random joke surcharges (from spec, confirmed in brainstorming).
- Random elements (driver name, plate, surcharges) must be **deterministic** for the same `from+to+km` — the same link must always render the same card, since the image is regenerated fresh on every request (from spec: "seeded off a hash of `from+to+km`").
- Missing/invalid params → friendly placeholder ticket, not an error page (from spec).
- No external API keys/services required — everything runs on Vercel's own `@vercel/og` (from spec's Configuration section).
- Follow the existing project's dark/neon visual language: background `#080908`, accent lime `#d8ef36`, cream text `#e9e5d5`, "Space Grotesk"/"DM Mono" fonts (from `src/styles.css`).
- Update `flow.md`/`decisions.md` to document this feature as part of this work (project convention — every code change documents itself there).

---

### Task 1: Shared ride-card logic module + Vitest setup

**Files:**
- Create: `api/_lib/rideCard.js`
- Create: `api/_lib/rideCard.test.js`
- Modify: `package.json` (add `vitest` devDependency and `"test": "vitest run"` script)

**Interfaces:**
- Produces: `parseRideParams(searchParams: URLSearchParams) => { from: string, to: string, km: number, isValid: boolean }`
- Produces: `computeRideCard({ from, to, km, isValid }) => { from: string, to: string, km: number, isValid: boolean, driverName: string, plateNumber: string, baseFare: number, perKmRate: number, distanceFare: number, surcharges: Array<{ label: string, amount: number }>, total: number }`
- These two functions are consumed by Task 2 (`api/ride-image.jsx`) and Task 3 (`api/ride.js`).

- [ ] **Step 1: Install Vitest**

Run: `npm install -D vitest`

- [ ] **Step 2: Add the test script to `package.json`**

In `package.json`, add to `"scripts"`:

```json
"test": "vitest run"
```

- [ ] **Step 3: Write the failing tests**

Create `api/_lib/rideCard.test.js`:

```js
import { describe, it, expect } from "vitest";
import { parseRideParams, computeRideCard } from "./rideCard.js";

describe("parseRideParams", () => {
  it("parses valid params", () => {
    const params = new URLSearchParams({
      from: "Connaught Place",
      to: "Chandni Chowk",
      km: "12",
    });
    expect(parseRideParams(params)).toEqual({
      from: "Connaught Place",
      to: "Chandni Chowk",
      km: 12,
      isValid: true,
    });
  });

  it("flags missing from/to as invalid", () => {
    const params = new URLSearchParams({ from: "", to: "Chandni Chowk", km: "12" });
    expect(parseRideParams(params).isValid).toBe(false);
  });

  it("flags non-numeric km as invalid", () => {
    const params = new URLSearchParams({ from: "A", to: "B", km: "not-a-number" });
    expect(parseRideParams(params).isValid).toBe(false);
  });

  it("flags zero or negative km as invalid", () => {
    const params = new URLSearchParams({ from: "A", to: "B", km: "-5" });
    expect(parseRideParams(params).isValid).toBe(false);
  });

  it("clamps km above the max of 3000", () => {
    const params = new URLSearchParams({ from: "A", to: "B", km: "999999" });
    expect(parseRideParams(params).km).toBe(3000);
  });
});

describe("computeRideCard", () => {
  it("is deterministic for the same inputs", () => {
    const input = { from: "Connaught Place", to: "Chandni Chowk", km: 12, isValid: true };
    expect(computeRideCard(input)).toEqual(computeRideCard(input));
  });

  it("produces different driver/plate for different inputs", () => {
    const a = computeRideCard({ from: "A", to: "B", km: 5, isValid: true });
    const b = computeRideCard({ from: "X", to: "Y", km: 50, isValid: true });
    expect(a.driverName === b.driverName && a.plateNumber === b.plateNumber).toBe(false);
  });

  it("returns a zero-total fallback ticket when isValid is false", () => {
    const result = computeRideCard({ from: "", to: "", km: 0, isValid: false });
    expect(result.isValid).toBe(false);
    expect(result.total).toBe(0);
    expect(result.surcharges).toEqual([]);
  });

  it("totals base fare + distance fare + surcharges", () => {
    const result = computeRideCard({ from: "A", to: "B", km: 10, isValid: true });
    const surchargeSum = result.surcharges.reduce((sum, s) => sum + s.amount, 0);
    expect(result.total).toBe(result.baseFare + result.distanceFare + surchargeSum);
  });

  it("picks between 2 and 4 surcharges", () => {
    const result = computeRideCard({ from: "A", to: "B", km: 10, isValid: true });
    expect(result.surcharges.length).toBeGreaterThanOrEqual(2);
    expect(result.surcharges.length).toBeLessThanOrEqual(4);
  });

  it("computes distance fare as perKmRate * km, rounded", () => {
    const result = computeRideCard({ from: "A", to: "B", km: 10, isValid: true });
    expect(result.distanceFare).toBe(Math.round(result.perKmRate * 10));
  });
});
```

- [ ] **Step 4: Run tests to verify they fail**

Run: `npx vitest run api/_lib/rideCard.test.js`
Expected: FAIL — `rideCard.js` does not exist yet (`Cannot find module './rideCard.js'` or similar).

- [ ] **Step 5: Write the implementation**

Create `api/_lib/rideCard.js`:

```js
const BASE_FARE = 30;
const PER_KM_RATE = 12;
const MAX_KM = 3000;

const DRIVER_NAMES = [
  "Sharma Ji",
  "Rajesh Bhai",
  "Speed Kumar",
  "Mausam Singh",
  "Auntyji Express",
  "Rapido Rakesh",
  "Meter Down Uncle",
  "Highway Hanuman",
  "Turbo Tiwari",
  "Signal Jump Suresh",
];

const STATE_CODES = ["DL", "MH", "UP", "KA", "TN", "WB", "RJ", "GJ", "PB", "HR"];

const SURCHARGES = [
  { label: "Traffic Mood Tax", min: 10, max: 40 },
  { label: "Chai Break Fee", min: 5, max: 15 },
  { label: "Pothole Cess", min: 8, max: 25 },
  { label: "Monsoon Splash Charge", min: 10, max: 30 },
  { label: "VIP Convoy Delay", min: 15, max: 50 },
  { label: "Stray Cow Detour", min: 5, max: 20 },
];

function hashString(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(array, rng) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function parseRideParams(searchParams) {
  const from = (searchParams.get("from") || "").trim();
  const to = (searchParams.get("to") || "").trim();
  const km = Number(searchParams.get("km"));
  const isValid = from.length > 0 && to.length > 0 && Number.isFinite(km) && km > 0;

  return {
    from,
    to,
    km: isValid ? Math.min(km, MAX_KM) : 0,
    isValid,
  };
}

export function computeRideCard({ from, to, km, isValid }) {
  if (!isValid) {
    return {
      from: from || "Nowhere",
      to: to || "Nowhere",
      km: 0,
      isValid: false,
      driverName: "Mystery Driver",
      plateNumber: "?? ?? AW ????",
      baseFare: BASE_FARE,
      perKmRate: PER_KM_RATE,
      distanceFare: 0,
      surcharges: [],
      total: 0,
    };
  }

  const rng = mulberry32(hashString(`${from}|${to}|${km}`));

  const driverName = DRIVER_NAMES[Math.floor(rng() * DRIVER_NAMES.length)];
  const stateCode = STATE_CODES[Math.floor(rng() * STATE_CODES.length)];
  const plateNumber = `${stateCode} ${Math.floor(rng() * 90) + 10} AW ${Math.floor(rng() * 9000) + 1000}`;

  const surchargeCount = 2 + Math.floor(rng() * 3);
  const chosen = seededShuffle(SURCHARGES, rng)
    .slice(0, surchargeCount)
    .map((s) => ({
      label: s.label,
      amount: Math.round(s.min + rng() * (s.max - s.min)),
    }));

  const distanceFare = Math.round(PER_KM_RATE * km);
  const surchargeTotal = chosen.reduce((sum, s) => sum + s.amount, 0);

  return {
    from,
    to,
    km,
    isValid: true,
    driverName,
    plateNumber,
    baseFare: BASE_FARE,
    perKmRate: PER_KM_RATE,
    distanceFare,
    surcharges: chosen,
    total: BASE_FARE + distanceFare + surchargeTotal,
  };
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run api/_lib/rideCard.test.js`
Expected: PASS — all 11 tests green.

- [ ] **Step 7: Commit**

```bash
git add api/_lib/rideCard.js api/_lib/rideCard.test.js package.json package-lock.json
git commit -m "Add deterministic ride-card fare/driver/plate generator"
```

---

### Task 2: OG image endpoint

**Files:**
- Create: `api/ride-image.jsx`
- Modify: `package.json` (add `@vercel/og` dependency)

**Interfaces:**
- Consumes: `parseRideParams`, `computeRideCard` from `api/_lib/rideCard.js` (Task 1).
- Produces: an Edge Function at `/api/ride-image` that returns a `1200x630` PNG given `?from=&to=&km=` query params. Consumed by Task 3's `og:image`/`twitter:image` meta tags and by the page's "Download" button.

- [ ] **Step 1: Install `@vercel/og`**

Run: `npm install @vercel/og`

- [ ] **Step 2: Write the endpoint**

Create `api/ride-image.jsx`:

```jsx
import { ImageResponse } from "@vercel/og";
import { parseRideParams, computeRideCard } from "./_lib/rideCard.js";

export const config = { runtime: "edge" };

export default function handler(request) {
  const { searchParams } = new URL(request.url);
  const card = computeRideCard(parseRideParams(searchParams));

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          background: "#080908",
          color: "#e9e5d5",
          fontFamily: "sans-serif",
          padding: "48px",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, fontWeight: 800, color: "#d8ef36" }}>
          AUTO WALA FM — RIDE TICKET
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 36 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", width: 16, height: 16, borderRadius: "50%", background: "#d8ef36" }} />
            <div style={{ display: "flex", flex: 1, height: 3, borderBottom: "3px dashed #d8ef36", margin: "0 14px" }} />
            <div style={{ display: "flex", fontSize: 32 }}>🛺</div>
            <div style={{ display: "flex", flex: 1, height: 3, borderBottom: "3px dashed #d8ef36", margin: "0 14px" }} />
            <div style={{ display: "flex", width: 16, height: 16, borderRadius: "50%", background: "#d8ef36" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}>
            <div style={{ display: "flex", fontSize: 24, maxWidth: 480 }}>{card.from}</div>
            <div style={{ display: "flex", fontSize: 24, maxWidth: 480 }}>{card.to}</div>
          </div>
          <div style={{ display: "flex", fontSize: 22, marginTop: 10, color: "#a9a48c" }}>
            {card.isValid ? `${card.km} km` : "incomplete ride — fill the form first"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 36 }}>
          <div style={{ display: "flex", fontSize: 22 }}>Driver: {card.driverName}</div>
          <div style={{ display: "flex", fontSize: 22, marginTop: 6 }}>Plate: {card.plateNumber}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 32 }}>
          {card.surcharges.map((s) => (
            <div
              key={s.label}
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 18,
                color: "#a9a48c",
                marginTop: 4,
              }}
            >
              <span>{s.label}</span>
              <span>₹{s.amount}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            marginTop: "auto",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", fontSize: 20, color: "#a9a48c" }}>
            generated at autowalafm.com
          </div>
          <div style={{ display: "flex", fontSize: 46, fontWeight: 800, color: "#d8ef36" }}>
            ₹{card.total}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
```

- [ ] **Step 3: Verify locally with the Vercel dev server**

Run: `npx vercel dev` (first run will prompt to link/create a Vercel project — accept defaults, no external service needed for this endpoint).

Then in a browser, open:
`http://localhost:3000/api/ride-image?from=Connaught+Place&to=Chandni+Chowk&km=12`

Expected: a PNG image renders showing a dashed-line route between two pins labeled "Connaught Place" and "Chandni Chowk" with a 🛺 emoji in the middle, a driver name, a plate number, 2–4 surcharge lines, and a total in ₹.

Also verify the fallback: open `http://localhost:3000/api/ride-image` (no params) and confirm it renders "Nowhere → Nowhere" / "incomplete ride — fill the form first" without erroring.

- [ ] **Step 4: Commit**

```bash
git add api/ride-image.jsx package.json package-lock.json
git commit -m "Add OG image endpoint for ride receipt cards"
```

---

### Task 3: `/ride` HTML share page endpoint

**Files:**
- Create: `api/ride.js`

**Interfaces:**
- Consumes: `parseRideParams`, `computeRideCard` from `api/_lib/rideCard.js` (Task 1); the `/api/ride-image` endpoint from Task 2 (referenced by URL only, not imported).
- Produces: an Edge Function returning a complete `text/html` document (with `og:image`/`twitter:image` meta tags already baked in server-side, plus inline Share/Download button behavior) at `/api/ride`. Task 4 maps the public `/ride` path to this function.

- [ ] **Step 1: Write the endpoint**

Create `api/ride.js`:

```js
import { parseRideParams, computeRideCard } from "./_lib/rideCard.js";

export const config = { runtime: "edge" };

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default function handler(request) {
  const url = new URL(request.url);
  const card = computeRideCard(parseRideParams(url.searchParams));

  const imageUrl = `${url.origin}/api/ride-image${url.search}`;
  const pageUrl = `${url.origin}/ride${url.search}`;
  const title = card.isValid
    ? `${card.from} → ${card.to} — ₹${card.total} on Auto Wala FM`
    : "Auto Wala FM — Ride Ticket";
  const description = card.isValid
    ? `${card.driverName} drove ${card.km} km for ₹${card.total}. Get your own ride ticket.`
    : "Fill in a route to generate your own funny auto-rickshaw ride ticket.";

  const surchargeRows = card.surcharges
    .map((s) => `<div class="row"><span>${escapeHtml(s.label)}</span><span>₹${s.amount}</span></div>`)
    .join("");

  const metaLine = card.isValid
    ? `${card.km} km · Driver: ${escapeHtml(card.driverName)} · ${escapeHtml(card.plateNumber)}`
    : "incomplete ride — fill the form first";

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(title)}</title>
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:image" content="${imageUrl}" />
<meta property="og:url" content="${pageUrl}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(title)}" />
<meta name="twitter:description" content="${escapeHtml(description)}" />
<meta name="twitter:image" content="${imageUrl}" />
<style>
  body { margin: 0; background: #080908; color: #e9e5d5; font-family: -apple-system, "Space Grotesk", sans-serif; display: flex; justify-content: center; padding: 32px 16px; }
  .ticket { width: 100%; max-width: 420px; background: #101208; border: 2px dashed #d8ef36; border-radius: 16px; padding: 24px; }
  .brand { color: #d8ef36; font-weight: 800; letter-spacing: 0.08em; font-size: 14px; }
  .route-visual { display: flex; align-items: center; margin-top: 16px; }
  .pin { width: 10px; height: 10px; border-radius: 50%; background: #d8ef36; flex-shrink: 0; }
  .route-line { flex: 1; border-bottom: 2px dashed rgba(216, 239, 54, 0.5); margin: 0 8px; }
  .rickshaw { font-size: 20px; }
  .route-labels { display: flex; justify-content: space-between; margin-top: 8px; font-size: 14px; color: #e9e5d5; gap: 12px; }
  .route-labels span { max-width: 48%; overflow-wrap: break-word; }
  .meta { color: #a9a48c; font-size: 14px; margin-top: 8px; }
  .row { display: flex; justify-content: space-between; font-size: 14px; color: #a9a48c; margin-top: 6px; }
  .total { display: flex; justify-content: space-between; font-size: 28px; font-weight: 800; color: #d8ef36; margin-top: 20px; border-top: 1px solid #2a2c20; padding-top: 16px; }
  .actions { display: flex; gap: 12px; margin-top: 20px; }
  button, a.back { flex: 1; text-align: center; padding: 12px; border-radius: 8px; border: none; font-weight: 700; cursor: pointer; text-decoration: none; font: inherit; }
  #share-btn, #download-btn { background: #d8ef36; color: #080908; }
  a.back { background: transparent; border: 1px solid #2a2c20; color: #e9e5d5; display: block; margin-top: 12px; }
  #toast { display: none; margin-top: 12px; font-size: 13px; color: #d8ef36; text-align: center; }
</style>
</head>
<body>
  <div class="ticket">
    <div class="brand">AUTO WALA FM — RIDE TICKET</div>
    <div class="route-visual">
      <div class="pin"></div>
      <div class="route-line"></div>
      <div class="rickshaw">🛺</div>
      <div class="route-line"></div>
      <div class="pin"></div>
    </div>
    <div class="route-labels"><span>${escapeHtml(card.from)}</span><span>${escapeHtml(card.to)}</span></div>
    <div class="meta">${metaLine}</div>
    ${surchargeRows}
    <div class="total"><span>Total</span><span>₹${card.total}</span></div>
    <div class="actions">
      <button id="share-btn" type="button">Share</button>
      <button id="download-btn" type="button">Download</button>
    </div>
    <a class="back" href="/">← Back to Auto Wala FM</a>
    <div id="toast">Link copied!</div>
  </div>
  <script>
    var pageUrl = ${JSON.stringify(pageUrl)};
    var imageUrl = ${JSON.stringify(imageUrl)};
    var toast = document.getElementById("toast");

    document.getElementById("share-btn").addEventListener("click", function () {
      if (navigator.share) {
        navigator.share({ url: pageUrl, title: document.title }).catch(function () {});
        return;
      }
      navigator.clipboard.writeText(pageUrl).then(function () {
        toast.style.display = "block";
        setTimeout(function () { toast.style.display = "none"; }, 2000);
      });
    });

    document.getElementById("download-btn").addEventListener("click", function () {
      fetch(imageUrl)
        .then(function (res) { return res.blob(); })
        .then(function (blob) {
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          a.download = "auto-wala-ride-ticket.png";
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        });
    });
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
```

- [ ] **Step 2: Verify locally**

With `npx vercel dev` still running, open:
`http://localhost:3000/api/ride?from=Connaught+Place&to=Chandni+Chowk&km=12`

Expected: a styled ticket page loads showing the dashed-line route visual (two pins + 🛺 emoji) with the from/to labels underneath, driver, plate, surcharge lines, and total. Click "Share" (on a browser without `navigator.share`, e.g. desktop Chrome, it should copy the link and show "Link copied!"). Click "Download" and confirm a PNG file downloads.

Also check the raw HTML (not the rendered page) contains the meta tags:

Run: `curl -s "http://localhost:3000/api/ride?from=A&to=B&km=5" | grep "og:image"`
Expected: a line containing `<meta property="og:image" content="http://localhost:3000/api/ride-image?from=A&to=B&km=5" />`.

- [ ] **Step 3: Commit**

```bash
git add api/ride.js
git commit -m "Add server-rendered /ride share page with OG meta tags"
```

---

### Task 4: Route `/ride` to the API function

**Files:**
- Create: `vercel.json`

**Interfaces:**
- Consumes: `api/ride.js` (Task 3).
- Produces: the public URL `/ride?...` (used by Task 5's form navigation and by anything shared externally) resolves to Task 3's handler instead of 404ing.

- [ ] **Step 1: Add the rewrite**

Create `vercel.json`:

```json
{
  "rewrites": [
    { "source": "/ride", "destination": "/api/ride" }
  ]
}
```

- [ ] **Step 2: Verify locally**

With `npx vercel dev` running, open:
`http://localhost:3000/ride?from=Connaught+Place&to=Chandni+Chowk&km=12`

Expected: same ticket page as `http://localhost:3000/api/ride?...` in Task 3 — confirms the rewrite works and the public-facing URL matches the spec's `autowalafm.com/ride?...` format.

- [ ] **Step 3: Commit**

```bash
git add vercel.json
git commit -m "Route /ride to the ride share page function"
```

---

### Task 5: Homepage entry form

**Files:**
- Create: `src/components/RideTicketForm.jsx`
- Modify: `src/main.jsx:76-110` (render `<RideTicketForm />` inside `.header-left`, after the Instagram link)
- Modify: `src/styles.css` (add `.ride-ticket-*` rules)

**Interfaces:**
- Consumes: nothing from earlier tasks directly — navigates via a full-page redirect to `/ride?...` (Task 4's route), so it only needs to know that URL shape (`from`, `to`, `km` query params).
- Produces: `<RideTicketForm />`, a default-exported React component with no props, self-contained (owns its own open/closed and input state).

- [ ] **Step 1: Write the component**

Create `src/components/RideTicketForm.jsx`:

```jsx
import { useState } from "react";

export default function RideTicketForm() {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [km, setKm] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams({
      from: from.trim(),
      to: to.trim(),
      km: km.trim(),
    });
    window.location.href = `/ride?${params.toString()}`;
  };

  return (
    <div className="ride-ticket-widget">
      <button
        type="button"
        className="ride-ticket-toggle"
        onClick={() => setOpen((value) => !value)}
      >
        🎟️ Get your ride ticket
      </button>
      {open && (
        <form className="ride-ticket-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="From"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            required
          />
          <input
            type="text"
            placeholder="To"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            required
          />
          <input
            type="number"
            placeholder="Distance (km)"
            value={km}
            onChange={(event) => setKm(event.target.value)}
            min="0.1"
            step="0.1"
            required
          />
          <button type="submit">Generate ticket</button>
        </form>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Wire it into `main.jsx`**

In `src/main.jsx`, add the import near the other component imports (after the `CabinScene` import on line 4):

```js
import RideTicketForm from "./components/RideTicketForm";
```

Then in the `.header-left` block, render it right after the closing `</a>` of `insta-link` (i.e. directly after line 109's `</a>`, still inside `.header-left`, before the closing `</div>` that currently sits on line 110):

```jsx
          </a>
          <RideTicketForm />
        </div>
```

- [ ] **Step 3: Add matching CSS**

In `src/styles.css`, add after the existing `.insta-icon` rule (after line 188):

```css
.ride-ticket-widget {
  margin-top: 4px;
}

.ride-ticket-toggle {
  color: rgba(233, 229, 213, 0.74);
  font:
    9px "DM Mono",
    monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition: color 0.2s;
}

.ride-ticket-toggle:hover {
  color: #d8ef36;
}

.ride-ticket-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 8px;
  width: 160px;
}

.ride-ticket-form input {
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid rgba(216, 239, 54, 0.3);
  background: rgba(255, 255, 255, 0.06);
  color: #e9e5d5;
  font-size: 11px;
}

.ride-ticket-form input::placeholder {
  color: rgba(233, 229, 213, 0.4);
}

.ride-ticket-form button[type="submit"] {
  margin-top: 2px;
  padding: 7px 8px;
  border-radius: 6px;
  background: #d8ef36;
  color: #080908;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
```

- [ ] **Step 4: Verify in the browser**

Run: `npm run dev`, open the app.

Expected: a small "🎟️ GET YOUR RIDE TICKET" line appears in the top-left under the clock/Instagram link. Clicking it reveals the three-input form. Filling in "Connaught Place" / "Chandni Chowk" / "12" and submitting navigates the browser to `/ride?from=Connaught+Place&to=Chandni+Chowk&km=12` (in local `npm run dev` this 404s since Vite alone doesn't serve `/api` — that's expected; full-stack verification happens via `vercel dev`, done in Step 5).

- [ ] **Step 5: Full-stack verification with `vercel dev`**

Run: `npx vercel dev`, open `http://localhost:3000`.

Expected: fill and submit the form, confirm it lands on the rendered ticket page (Task 3's page) with matching from/to/km. Click "← Back to Auto Wala FM" and confirm it returns to the homepage.

- [ ] **Step 6: Commit**

```bash
git add src/components/RideTicketForm.jsx src/main.jsx src/styles.css
git commit -m "Add homepage form to generate a shareable ride ticket"
```

---

### Task 6: Update project docs

**Files:**
- Modify: `flow.md`
- Modify: `decisions.md`
- Modify: `README.md`

**Interfaces:** None — documentation only.

- [ ] **Step 1: Update `flow.md`**

Add a new numbered section (after the existing "MusicPlayer" section) describing the feature:

```markdown
## 4. Ride receipt card — `/ride`

A stateless, shareable "auto ride ticket" generator, entirely separate from the main
`App` component tree:

- `RideTicketForm.jsx` (rendered in the homepage header) collects `from`, `to`, `km`
  and does a full-page navigation to `/ride?from=...&to=...&km=...` — this is a real
  browser navigation, not client-side routing.
- `vercel.json` rewrites `/ride` to `api/ride.js`, an Edge Function that reads the
  query params, computes the ticket via `api/_lib/rideCard.js`, and returns a
  self-contained HTML page (own inline `<style>`, own vanilla-JS Share/Download
  buttons) — it does not load the React app or `src/main.jsx`.
- That HTML's `<meta property="og:image">` points at `api/ride-image.jsx`, a second
  Edge Function (`@vercel/og`) that renders the same ticket as a PNG. Both endpoints
  derive all content — including the "random" driver name, plate number, and
  surcharge line items — from a seeded PRNG keyed on `from|to|km`, so the exact same
  URL always renders the exact same ticket, even though nothing is stored anywhere.
- `/ride` is deliberately server-rendered (not a React route) because link-preview
  crawlers (WhatsApp, Twitter, etc.) don't execute JavaScript — the `og:image`/
  `og:title` tags have to already be in the raw HTML response.
```

- [ ] **Step 2: Update `decisions.md`**

Add to the "Things worth flagging" section:

```markdown
**The `/ride` share page is hand-rolled server-rendered HTML, not a React route.**
It's served by an Edge Function (`api/ride.js`), not `src/main.jsx`/React — this is
required, not a style choice: social link-preview crawlers read the raw HTML response
and don't run JavaScript, so `og:image`/`og:title` set via a client-side `useEffect`
would never be seen by them. All "randomness" (driver name, plate, surcharges) is
actually a seeded PRNG keyed on the `from`/`to`/`km` query params (`api/_lib/rideCard.js`),
so the same shared link always renders the same ticket on every request, despite there
being no database — the URL itself is the only state.
```

- [ ] **Step 3: Update `README.md`**

In the "Customize" section, add after the existing MusicPlayer/styles.css bullets:

```markdown
The shareable ride ticket generator (`/ride`) lives in:

`api/ride.js` (page), `api/ride-image.jsx` (share-preview image), `api/_lib/rideCard.js`
(fare/driver/plate logic shared by both)
```

- [ ] **Step 4: Commit**

```bash
git add flow.md decisions.md README.md
git commit -m "Document the ride receipt card feature"
```

---

## Out of scope (per spec)

- Any persistence/database — no "gallery of shared rides," no saved history.
- Real geocoding/mapping.
- Server-side storage of generated images.
