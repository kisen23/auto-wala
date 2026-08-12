# Design: Live Side Chat (Auto Slang, Real Users)

## Purpose

Add a real, public, no-login side chat panel to the site for engagement — visitors can
post short messages and see everyone else's in real time, flavored with an
auto-rickshaw/desi-driver theme (funny auto-assigned handles, tappable slang chips,
occasional bot lines) to fit the site's playful vibe. Distinct from the earlier "online
counter" idea (still on hold) — this is a separate feature, though both will end up
using Supabase, so the counter can reuse this same project/account later if picked back
up.

## Architecture

- **Supabase** project (Postgres + Realtime), free tier.
- `messages` table: `id`, `handle` (text), `text` (text), `is_bot` (bool, default
  false), `created_at` (timestamptz, default now()).
- **Reads**: frontend connects directly to Supabase using the public anon key —
  fetches the last ~50 messages on mount, then subscribes to a Realtime channel for new
  inserts. Read-only access is safe with the anon key.
- **Writes**: never direct from the browser. All sends go through a Vercel serverless
  API route, `/api/chat/send`, which:
  1. Validates message length/shape.
  2. Runs the server-side profanity/slur/link blocklist (authoritative check).
  3. Checks the per-client rate limit.
  4. Inserts into Supabase using the **service-role key** (server-side only, never
     exposed to the client).
- Supabase Row Level Security: `anon` role gets `SELECT` only. No `INSERT`/`UPDATE`/
  `DELETE` policy for `anon` — the service-role key (used only by the API route) is the
  sole write path.
- **Retention**: a Supabase scheduled job (`pg_cron`, runs e.g. every hour) deletes rows
  so at most the newest 500 messages are kept, and any message older than 3 days is
  deleted regardless of count — whichever limit is hit first empties out the rest. This
  is a "for fun" ephemeral chat, not an archive.
- **Bot/system lines**: a second `pg_cron` job runs every few minutes, picks a random
  line from a curated list, and inserts it with `is_bot = true`. Delivered to clients
  through the same Realtime subscription as real messages.

## Components / UI

New `src/components/LiveChat.jsx`, rendered as a side panel matching the site's
existing dark/neon aesthetic.

- **Handle**: on first load, a funny auto-rickshaw-themed handle (e.g. "Meter Down
  Uncle", "Rapido Rakesh") is randomly generated client-side and stored in
  `localStorage` alongside a random client id (used for rate-limit tracking) — stable
  per browser, not a real identity, no login.
- **Message list**: newest at bottom, auto-scrolls on new message unless the user has
  scrolled up to read history. Bot lines rendered with distinct styling (e.g. italic /
  muted color) so they read as ambient "room" flavor, not a real person.
- **Slang chips**: a row of tappable preset phrases above the input (e.g. "side lelo
  side", "jaam mein phas gaya", "meter chalu hai") that immediately send as a message
  when tapped — lowers friction, keeps tone on-brand.
- **Input**: free-text entry, client-side blocklist check runs before the request is
  even sent (instant feedback: message is prevented from sending with a small inline
  note, e.g. "let's keep it clean 🙂"), then the request goes to `/api/chat/send`
  either way (server check is authoritative, client check is just fast UX).

## Moderation & rate limiting

- Blocklist: shared word/phrase list (profanity, slurs, spam links) — same list used
  client-side (imported into the component) and server-side (imported into the API
  route), so they can't drift out of sync.
- Rate limit: 1 message per 3 seconds per client id. Enforced server-side by checking/
  updating a `last_sent_at` value (small Supabase table keyed by client id, or reuse the
  `messages` table's own recent rows for that client — implementation detail for the
  plan) before allowing an insert.

## Error handling

- Realtime subscription drops → panel shows a quiet "reconnecting…" indicator and
  retries the subscription automatically.
- Send blocked (profanity/rate limit) → inline message near the input; rest of the chat
  keeps working.
- Supabase unreachable (outage) → chat panel shows "chat unavailable right now" and
  disables the input; the rest of the site (music player, background) is unaffected —
  the chat is an isolated component, not wired into any other feature's state.

## Testing / verification

No existing test suite/CI in this project (see `decisions.md`) — this feature adds:

- Unit tests for the blocklist filter and rate-limit logic (pure functions, easy to
  isolate and worth covering since they're the actual abuse-prevention mechanism).
- Manual verification: two browser tabs open side by side to confirm realtime delivery,
  a blocked word attempt, a rapid-send rate-limit trip, and a bot line appearing.
- Manual confirmation that direct `INSERT` from the anon/client key is actually rejected
  by RLS (e.g. via Supabase's SQL editor or a quick curl against the REST API) — this is
  the property the whole moderation design depends on.

## Configuration

Supabase project URL + anon key (public, safe to ship in the client bundle) and the
service-role key (server-only secret, used exclusively inside the Vercel API route) are
supplied via environment variables — see the project-level "Environment variables"
section for exactly which keys and where they're set.

## Out of scope

- Real user accounts/login.
- Persisted chat history beyond the 500-message/3-day cap.
- Admin moderation UI/kill switch (declined for this pass — basic auto-filter only).
- Reusing this Supabase project for the earlier "real online counter" idea — left for a
  future spec if that idea is picked back up.
