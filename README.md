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

The background is an animated road scene in:

`src/components/RoadScene.jsx`

Its foreground hero illustration, an original SVG auto rickshaw, is in:

`src/components/AutoRickshaw.jsx`

The music player is in:

`src/components/MusicPlayer.jsx`

Global styling is in:

`src/styles.css`
