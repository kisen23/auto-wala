# Decisions & Observations — Auto Wala FM

Notes from studying the codebase: why things are likely built the way they are, and
things worth knowing (or fixing) before extending it further. This isn't an official
ADR log from the original author — it's a reconstruction based on reading the code.

## Architecture choices

**Single component tree, no routing, no state library.**
The whole app is one screen (`main.jsx`'s `App`) plus one feature component
(`MusicPlayer.jsx`) plus one unused illustration component. For a one-page "radio
station" experience this is the right amount of structure — a router or Redux/Zustand
store would be pure overhead here.

**Provider pattern in `MusicPlayer` (`local` / `youtube` / `spotify`) via a single prop
branch, not separate components.**
All three playback backends live in one file, branching on `provider`. This keeps the
transport UI (pill bar, seek, volume, queue) shared and consistent regardless of
backend, at the cost of a fairly large component with three different code paths
threaded through it. Splitting into `LocalPlayer` / `YouTubePlayer` / `SpotifyPlayer`
+ a shared `PlayerShell` would reduce branching if this grows further, but is not
necessary at the current size (~500 lines).

**YouTube via the official IFrame API, not audio scraping/downloading.**
The README explicitly calls this out: *"The implementation uses a YouTube iframe rather
than scraping/downloading audio."* This is a deliberate ToS-compliant choice — playback
stays inside YouTube's own player, this app only drives it via the public
`postMessage`-based IFrame API.

**Spotify via the public embed iframe, not the Web Playback SDK.**
README: *"For production Spotify playback, use the official Spotify-supported
player/authentication flow. The embed is the safest simple option."* This means Spotify
transport controls in the UI are decorative — pause/play/seek/volume don't reach the
actual embedded player. Anyone routing real users through the Spotify provider should
know play/pause will look broken (UI state changes, audio doesn't).

**Config via exported `const`s in `main.jsx`, not env vars or a JSON config.**
Switching music source requires editing source and rebuilding. Reasonable for a
personal/single-deploy project; would need to move to env vars or a CMS-style config if
this were meant to be reused across multiple deployments without forking.

**Polling instead of reactive events for YouTube playback state.**
`MusicPlayer` runs a 500ms `setInterval` to pull `getCurrentTime`/`getDuration`/video
metadata from the YouTube player, because the IFrame API doesn't push those changes as
events. This is the standard workaround for that API's limitations, not an oversight.

**`knownTitlesRef` is a ref (plain object), not state.**
Video title cache is intentionally kept out of React state so populating it doesn't
force re-renders — the actual UI update happens by explicitly calling
`rebuildPlaylist`/`setPlaylistItems` after the cache is updated. Correct choice given
the cache itself has no direct visual representation.

**oEmbed used for backfilling playlist titles.**
YouTube's player API only exposes rich metadata for videos that have actually been
loaded/played. To label the *rest* of the playlist ahead of time, the code calls the
public `youtube.com/oembed` endpoint per unknown video id (no API key needed). This
adds an unauthenticated third-party network dependency purely for cosmetic queue
labels — acceptable given failures are swallowed (`catch {}`) and fall back to
`Track N`.

## Things worth flagging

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

**The "N AUTO WALAS ONLINE" counter is fake.**
It's a client-side random walk (`Math.random()`) clamped between 25–40, not a real
presence/analytics count. This is a deliberate vibe/atmosphere choice (common in this
genre of "radio station" site, e.g. saloon.wtf which the README cites as inspiration),
not a bug — but it should not be mistaken for real user telemetry if this project is
ever wired up to actual analytics.

**Hardcoded personal data in source.**
The Instagram handle (`kishankumar95`), YouTube playlist/video IDs, and track
title/artist metadata are hardcoded constants in `main.jsx`. Fine for the original
author's personal site; a fork intended for someone else's use needs these values
changed before deploy.

**No `.gitignore` / build artifacts and `node_modules` were committed (fixed).**
The original repo had `node_modules/` and the `dist/` build output committed directly
(~5,780 files). This was corrected on this fork in a dedicated commit
(`Add .gitignore and untrack node_modules/dist`) and opened upstream as
[kisen23/auto-wala#1](https://github.com/kisen23/auto-wala/pull/1). Note this only stops
future commits from re-adding them — the old blobs still exist in git history unless it
gets rewritten (a separate, more disruptive fix).

**No tests, no lint config, no CI.**
There's nothing enforcing code style or catching regressions automatically. Given the
project's small size this is a reasonable "getting started" state, but anyone building
on top of it for longer-term maintenance should expect to add basic tooling
(ESLint/Prettier at minimum) themselves.

**Road scene silhouette colors were brightened after a manual browser QA pass.**
The passengers, street furniture, and traffic layers were originally implemented
with near-black fills (`#0d100b`, `#1b1f14`, `#161a10`, `#0f120b`, `#20260f`,
`#181d10`, `#0c0e08`) against the similarly dark sky gradient — chosen without ever
rendering them, so they were nearly invisible. Fixed by reusing hues already in the
vehicle's own gradient palette: passengers now use the bright lime `#d8ef36` (reads
as a backlit silhouette against the cabin glass); street furniture and vehicle
bodies use the body-gradient olive stops `#647d2b`/`#526b21`/`#354816`; vehicle
windows/wheels were kept deliberately darker than their bodies (`#20260f`/`#181d10`)
for a tinted-glass/tire look, but no longer near-black-on-near-black. `.street-furniture`'s
CSS opacity was also raised from `0.55` to `0.75` so the brighter fills aren't
washed back out. Color/opacity-only change — no structural markup, timing, or z-index
touched.

**`React.StrictMode` is on, which double-invokes effects in dev.**
Worth knowing when debugging the YouTube player setup effect — in dev, mount/cleanup
of the effect (script injection, player creation/destroy) runs twice. The code already
guards against double-injecting the IFrame API script (`document.getElementById`
check) and against creating a second player instance (`ytPlayerRef.current` check), so
this appears to have been accounted for rather than missed.
