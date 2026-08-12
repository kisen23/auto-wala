# Flow — Auto Wala FM

A single-page React app (Vite) that renders one full-screen "radio station" UI with a
themed music player. There is no routing, no backend, and no persisted state — everything
lives in one component tree that mounts once.

## 1. Boot sequence

1. `index.html` loads `/src/main.jsx` as an ES module.
2. `main.jsx` defines the `MUSIC_PROVIDER` config constants (see §4) and the root `App`
   component, then mounts it into `#root` via `createRoot` inside `React.StrictMode`.
3. On mount, `App` runs three independent `useEffect` timers:
   - **Clock** — updates a `HH:MM` string every second (`setInterval`, 1000ms).
   - **Loading gate** — after 1100ms, flips `loading` from `true` → `false`. This toggles
     the `screen` element's class from `loading` to `ready`, which drives a CSS
     opacity/visibility transition that hides the `STARTING AUTO WALA FM...` splash text.
   - **Fake "online" counter** — initialized to a random integer in `[20, 30]` on mount,
     then every 4200ms nudges it up or down by 1, clamped to `[25, 40]`. This is cosmetic —
     not read from any real data source (see decisions.md).
4. `App` renders the static chrome (header, background art layers, side labels, bottom
   note) and delegates all playback logic to `<MusicPlayer />`.

## 2. Screen layout (what's rendered)

```
.screen (loading|ready)
├── .grain / .vignette          → CSS-only texture overlays
├── .loading-screen             → splash text, faded out once `loading` is false
├── .header
│   ├── header-left             → live clock + Instagram link (opens in new tab)
│   └── header-right            → fake "N AUTO WALAS ONLINE" + brand mark
├── .cabin-scene                 → looping first-person driving video
├── .auto-side-labels            → Devanagari "ऑटो" / "वाला" side text
├── .player-stage
│   ├── .micro-label             → "AW / FM — 001 — INDIA"
│   └── <MusicPlayer />          → all playback UI + logic (§3)
└── .bottom-note                 → "THREE WHEELS / ONE FREQUENCY / ∞ STORIES"
```

Note: the background is `CabinScene.jsx` — a single full-bleed `<video>` looping
`public/cabin/windshield-loop.mp4` (a first-person driving POV through an
auto-rickshaw's windshield, already including the dashboard/meter/idol in its own
frames) with a CSS gradient scrim on top for player-text legibility. This replaced an
earlier flat-SVG animated road scene, then briefly a video-plus-illustration
composite — see `decisions.md` for why those were discarded. `prefers-reduced-motion`
pauses the video via a small `useEffect` (a native `<video>` can't be paused by CSS
alone), rather than the global CSS-only reset the earlier SVG approach used.

## 3. MusicPlayer — provider-driven playback

`MusicPlayer` receives the provider config as props from `main.jsx` and branches its
entire behavior on `provider`:

### `provider === "local"`
- Renders a plain `<audio>` element pointed at `localAudio` (`/music/track.mp3`).
- Play/pause/seek/volume/mute all operate directly on the `<audio>` DOM node via
  `audioRef`.
- `nextTrack`/`previousTrack` just seek ±10s / to 0 (there's no real "next track" —
  it's a single file).
- If the file is missing or errors, `audioError` is set and a hint (`Add
  public/music/track.mp3...`) is shown.

### `provider === "youtube"` (current default)
This is the most involved path:
1. On mount, injects the YouTube IFrame API script (`youtube.com/iframe_api`) once,
   reusing it if another instance already added it (`document.getElementById`).
2. Once `window.YT.Player` is available, constructs a hidden/embedded player targeting
   either a **playlist** (`youtubePlaylistId` → `listType: "playlist"`) or a single
   **video** (`youtubeVideoId`).
3. Player event handlers:
   - `onReady` — unmutes, sets volume, calls `playVideo()`, starts a 500ms polling tick.
   - `onStateChange` — mirrors YouTube's playing/paused state into local React state; if
     state `5` (video cued) fires, it force-plays (works around autoplay/cue quirks).
   - `onError` — sets `audioError` and stops.
4. **Polling tick** (every 500ms while mounted): reads `getCurrentTime()`,
   `getDuration()`, and calls `syncFromPlayer()` to keep `current`/`duration`/now-playing
   metadata in sync with the actual iframe player (the IFrame API doesn't push these
   changes reactively, so this is a manual pull loop).
5. **Now-playing + playlist metadata**: `syncFromPlayer` reads `getVideoData()` for the
   active video's title/author/id, caches titles in `knownTitlesRef` (a plain object, not
   state, so it doesn't trigger re-renders), and rebuilds the playlist queue
   (`playlistItems`) from `getPlaylist()` / `getPlaylistIndex()`.
6. **Title backfill**: YouTube's player API doesn't expose titles for videos that
   haven't been "seen" yet, so `fetchMissingTitles` calls the public **oEmbed** endpoint
   (`youtube.com/oembed`) per unknown video id to fill in the queue list, then rebuilds
   the playlist display once titles resolve.
7. Controls map to IFrame API calls: `playVideo`/`pauseVideo`, `nextVideo`/
   `previousVideo` (playlist) or seek-to-0 (single video), `seekTo`, `mute`/`unMute` +
   `setVolume`, `setShuffle`.
8. Cleanup on unmount/prop change: clears the polling interval and destroys the player
   instance.

### `provider === "spotify"`
- Renders a Spotify embed `<iframe>` built from `spotifyUri`
  (`spotify:track:XXXX` → `open.spotify.com/embed/track/XXXX`).
- Play/pause here is **cosmetic only** — `togglePlay` just flips local `playing` state;
  actual playback happens inside Spotify's own sandboxed iframe, which the parent page
  has no control over (Spotify's public embed doesn't expose a postMessage control API
  for this simple embed pattern).

### Shared UI (all providers)
- Pill-shaped player bar: disc/thumbnail art (spins while `playing`), title/artist,
  seek bar, transport buttons (shuffle, prev, play/pause, next, queue toggle), volume
  slider + mute button.
- Queue panel (`showQueue`): only meaningfully populated for YouTube playlists — lists
  each track with its YouTube thumbnail, clicking jumps to it via `playVideoAt(index)`.
- `time()` formats seconds as `M:SS`; `shortTitle()` truncates a title to its first 3
  words for display.

## 4. Configuration surface

All of the "what plays" behavior is controlled by constants exported at the top of
`main.jsx` — there's no settings UI or env-based config:

```js
MUSIC_PROVIDER      // "local" | "youtube" | "spotify"
YOUTUBE_PLAYLIST_ID // used when provider is "youtube" and a playlist is preferred
YOUTUBE_VIDEO_ID     // fallback/used when no playlist id
SPOTIFY_URI          // "spotify:track:..." used when provider is "spotify"
LOCAL_AUDIO          // path to the local mp3, used when provider is "local"
```
Switching providers means editing these constants and rebuilding — see README.md.

## 5. Build/dev flow

- `npm run dev` → Vite dev server (HMR, no SSR).
- `npm run build` → Vite production build to `dist/` (now gitignored — see decisions.md).
- `npm run preview` → serves the built `dist/` output locally.
- No test suite, no lint config, no CI pipeline present in the repo.
