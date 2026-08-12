# Design: Shareable Auto Ride Receipt Card

## Purpose

A fun, shareable "ride ticket/receipt" generator for social engagement: a visitor
enters a from/to place name and a distance in km, and gets a funny, ticket-styled card
— comedic fare breakdown, random driver name, random plate number, a stylized fake
route map — that's designed to be screenshotted or shared as a link with a rich social
preview. Independent of the live chat feature; no realtime component, no database.

## Architecture

Fully stateless — no backend storage of any kind.

- All card inputs (`from`, `to`, `km`) are collected in a simple form on the page and
  encoded directly into a URL's query string, e.g.:
  `autowalafm.com/ride?from=Connaught+Place&to=Chandni+Chowk&km=12`
- A Vercel OG-image endpoint (`@vercel/og`, an Edge Function) reads those same query
  params and renders the ticket as a PNG **on every request** — nothing is ever
  generated once and saved; the URL's params are the only source of truth, so the image
  is always reproducible from the link alone.
- The visible `/ride` page itself sets Open Graph / Twitter Card meta tags pointing at
  that OG-image endpoint URL (with the same query params passed through), so pasting
  the `/ride?...` link into WhatsApp, Twitter/X, Instagram bio, etc. shows the rendered
  card as a rich link preview automatically.
- Random elements (driver name, plate number, fare surcharge line items — see below)
  are derived deterministically from the input params (e.g. seeded off a hash of
  `from+to+km`) rather than truly random per-request, so the *same link* always renders
  the *same card* — important since the image is regenerated fresh every time it's
  fetched (by a link-preview crawler, a re-visit, etc.) and it would look broken/buggy
  if the driver name changed between the page and the shared preview, or between two
  people opening the same link.

## Components / UI

- **Form** (on the main site or a dedicated `/ride` entry step): two text inputs
  (from, to — free text, no geocoding/validation beyond "non-empty") and a numeric km
  input. Submitting builds the query-string URL and navigates to `/ride?...`.
- **`/ride` page**: renders the same ticket design as the OG image (ideally sharing
  layout/values logic with the OG-image endpoint so they can't drift apart), plus:
  - A "Share" button: uses the Web Share API on mobile (shares the `/ride?...` link
    natively to WhatsApp/Instagram/etc. share sheets) with a clipboard-copy fallback on
    desktop.
  - A "Download image" button: fetches the OG-image endpoint's PNG directly and
    triggers a browser download — reuses the exact same rendering as the share preview,
    no separate image-generation path to maintain.
- **Ticket visual**: vertical receipt/ticket styling matching the site's dark/neon
  aesthetic (perforated-edge look, "AUTO WALA FM" header/watermark), containing:
  - Route section: two labeled pins (entered place names) connected by a dotted path
    with a small rickshaw icon — a stylized illustration, not a real map, so it works
    with any input including joke/fictional place names.
  - Fare breakdown: itemized and comedic — a real-ish base fare + per-km rate, plus a
    stack of random joke surcharges (e.g. "traffic mood tax", "chai break fee",
    "pothole cess", "monsoon splash charge"), summing to a total. The realism is in the
    base/per-km line; the humor is in the surcharge stack.
  - Driver flavor: a random driver name from a curated funny-name pool, and a random
    Indian-style plate number (state-code + digits + an "AW" fun code, e.g.
    `DL 07 AW 4269`).
  - Footer tagline + "Generated at autowalafm.com" watermark (drives return visits from
    shares).

## Data flow

1. User fills the form → client builds `/ride?from=...&to=...&km=...` and navigates.
2. `/ride` page reads the query params, derives the seeded random values (driver name,
   plate, surcharge line items) using the same shared logic the OG-image endpoint uses,
   and renders the ticket.
3. Page sets `<meta property="og:image" content=".../api/ride-image?from=...">` etc.
4. User taps Share → link goes out. Anyone opening it gets the same rendered ticket;
   any platform that just previews the link hits the OG-image endpoint and gets the
   same PNG, generated fresh from the URL's own params.

## Error handling

- Missing/invalid params (no `from`/`to`, non-numeric or negative `km`) → `/ride` page
  and the OG-image endpoint both fall back to a friendly placeholder ticket
  ("incomplete ride — fill the form first") rather than erroring, since these endpoints
  can be hit directly/maliciously with garbage query strings.
- Extremely large `km` values → clamp fare calculation to a sane max so the card
  doesn't render a nonsensical/broken number.

## Testing / verification

No existing test suite/CI in this project — this feature adds:

- Unit tests for the fare calculation and the seeded-random derivation (given the same
  `from+to+km`, output must be stable across calls — this determinism is load-bearing
  for the design).
- Manual verification: a few real place/km combos and a few joke/fictional ones, confirm
  the OG-image endpoint renders correctly, confirm the share link's meta tags resolve
  (e.g. via a social-preview debugger tool), confirm "Download image" produces the same
  visual as the page.

## Out of scope

- Any persistence/database — no "gallery of shared rides," no saved history.
- Real geocoding/mapping.
- Server-side storage of generated images.

## Configuration

None required beyond what's already deployed on Vercel — no external API keys, since
the OG-image rendering uses Vercel's own `@vercel/og` and all data comes from the URL.
