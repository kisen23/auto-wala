# AUTO WALA FM™

A single-screen experimental music website inspired by the minimal presentation of saloon.wtf, with an original Indian auto-rickshaw / Auto Wala theme.

## Run

```bash
npm install
npm run dev
```

## Local music

Put an MP3 at:

`public/music/track.mp3`

Then keep:

```js
export const MUSIC_PROVIDER = "local";
```

## YouTube

Set:

```js
export const MUSIC_PROVIDER = "youtube";
export const YOUTUBE_VIDEO_ID = "v2TsWj3wxHM";
```

The implementation uses a YouTube iframe rather than scraping/downloading audio.

## Spotify

Set:

```js
export const MUSIC_PROVIDER = "spotify";
export const SPOTIFY_URI = "spotify:track:YOUR_TRACK_ID";
```

For production Spotify playback, use the official Spotify-supported player/authentication flow. The embed is the safest simple option.

## Build

```bash
npm run build
npm run preview
```

## Customize

The background is a looping first-person driving video composited behind a static
auto-rickshaw cabin illustration (with a cutout for the windshield) and a handlebar
overlay, in:

`src/components/CabinScene.jsx`

Its assets — the video loop, cabin illustration, and handlebar image — live in:

`public/cabin/`

The music player is in:

`src/components/MusicPlayer.jsx`

Global styling is in:

`src/styles.css`
