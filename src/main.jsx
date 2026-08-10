import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import MusicPlayer from "./components/MusicPlayer";
import "./styles.css";

const INSTA_HANDLE = "kishankumar95";
const INSTA_URL = `https://instagram.com/${INSTA_HANDLE}`;

/*
  MUSIC CONFIG
  -------------
  local   -> /music/track.mp3
  youtube -> YouTube IFrame API
  spotify -> Spotify embed/player integration

  For the simplest setup, leave this as "local" and add:
  public/music/track.mp3
*/
export const MUSIC_PROVIDER = "youtube";
export const YOUTUBE_PLAYLIST_ID = "PLfdfb0LKtKKs8IcyIvtsf_FfmJU-1pbI1";
export const YOUTUBE_VIDEO_ID = "v2TsWj3wxHM";
export const SPOTIFY_URI = "";
export const LOCAL_AUDIO = "/music/track.mp3";

const TRACK = {
  title: "Ishq Jalakar",
  artist: "Auto Wala FM",
  album: "AW / 001",
};

function App() {
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(30);
  const [clock, setClock] = useState("");

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      setClock(`${hh}:${mm}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setOnline((v) => {
        const next = v + (Math.random() > 0.5 ? 1 : -1);
        return Math.min(40, Math.max(25, next));
      });
    }, 4200);
    return () => clearInterval(interval);
  }, []);

  return (
    <main className={`screen ${loading ? "loading" : "ready"}`}>
      <div className="grain" />
      <div className="vignette" />

      <div className="loading-screen">
        <span>STARTING AUTO WALA FM...</span>
      </div>

      <header className="header">
        <div className="header-left">
          <div className="header-clock">{clock}</div>
          <a
            href={INSTA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="insta-link"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="insta-icon"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="2"
                y="2"
                width="20"
                height="20"
                rx="5.5"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <circle
                cx="12"
                cy="12"
                r="4.5"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" />
            </svg>
            <span>@{INSTA_HANDLE}</span>
          </a>
        </div>

        <div className="header-right">
          <div className="online">
            <span className="online-dot" />
            <span>{online} AUTO WALAS ONLINE</span>
          </div>
          <div className="header-brand">
            AUTO WALA<span>™</span>
          </div>
        </div>
      </header>

      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="auto-side-labels" aria-hidden="true">
        <span className="side-label side-label-left">ऑटो</span>
        <span className="side-label side-label-right">वाला</span>
      </div>
      <div className="auto-wala-layer" aria-hidden="true">
        <img src="/auto-wala-title.png" alt="" className="auto-wala-image" />
      </div>

      <section className="player-stage">
        <div className="micro-label">
          <span>AW / FM</span>
          <span>001 — INDIA</span>
        </div>

        <MusicPlayer
          provider={MUSIC_PROVIDER}
          youtubePlaylistId={YOUTUBE_PLAYLIST_ID}
          youtubeVideoId={YOUTUBE_VIDEO_ID}
          spotifyUri={SPOTIFY_URI}
          localAudio={LOCAL_AUDIO}
          track={TRACK}
        />
      </section>

      <div className="bottom-note">
        <span>THREE WHEELS</span>
        <span>ONE FREQUENCY</span>
        <span>∞ STORIES</span>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
