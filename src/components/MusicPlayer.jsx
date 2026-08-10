import React, { useEffect, useRef, useState } from "react";
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  ListMusic,
  Shuffle,
  X,
} from "lucide-react";

function time(v) {
  if (!Number.isFinite(v)) return "0:00";
  const m = Math.floor(v / 60);
  const s = String(Math.floor(v % 60)).padStart(2, "0");
  return `${m}:${s}`;
}

function shortTitle(value) {
  if (!value) return "";
  const words = value.trim().split(/\s+/);
  const part = words.slice(0, 3).join(" ");
  return words.length > 3 ? `${part}...` : part;
}

export default function MusicPlayer({
  provider,
  youtubePlaylistId,
  youtubeVideoId,
  spotifyUri,
  localAudio,
  track,
}) {
  const audioRef = useRef(null);
  const ytHostRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytTickRef = useRef(null);
  const knownTitlesRef = useRef({});

  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.82);
  const [muted, setMuted] = useState(false);
  const [audioError, setAudioError] = useState(false);

  const [ytMuted, setYtMuted] = useState(false);
  const [nowPlaying, setNowPlaying] = useState(null);
  const [playlistItems, setPlaylistItems] = useState([]);
  const [showQueue, setShowQueue] = useState(false);
  const [shuffled, setShuffled] = useState(false);

  const isYouTube = provider === "youtube";
  const isExternal = provider === "youtube" || provider === "spotify";
  const hasYouTubeSource = Boolean(youtubePlaylistId || youtubeVideoId);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = muted ? 0 : volume;
  }, [volume, muted]);

  useEffect(() => {
    if (!isYouTube || !hasYouTubeSource || !ytHostRef.current) return;

    let disposed = false;

    const rebuildPlaylist = (ids, idx) => {
      if (!ids.length) return;
      setPlaylistItems(
        ids.map((id, i) => ({
          id,
          title: knownTitlesRef.current[id] || `Track ${i + 1}`,
          active: i === idx,
        })),
      );
    };

    const fetchMissingTitles = async (ids) => {
      const unknown = ids.filter((id) => !knownTitlesRef.current[id]);
      if (!unknown.length) return;
      await Promise.allSettled(
        unknown.map(async (id) => {
          try {
            const res = await fetch(
              `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`,
            );
            if (!res.ok) return;
            const data = await res.json();
            if (data.title) knownTitlesRef.current[id] = data.title;
          } catch {}
        }),
      );
      const currentIds = ytPlayerRef.current?.getPlaylist?.() || [];
      const currentIdx = ytPlayerRef.current?.getPlaylistIndex?.() ?? -1;
      rebuildPlaylist(currentIds, currentIdx);
    };

    const syncFromPlayer = (playerLike) => {
      const data = playerLike?.getVideoData?.();
      const title = data?.title || "";
      const author = data?.author || "";
      const videoId = data?.video_id || "";

      if (videoId && title) knownTitlesRef.current[videoId] = title;

      setNowPlaying((prev) => {
        const resolvedTitle =
          title ||
          (videoId ? knownTitlesRef.current[videoId] : "") ||
          prev?.title ||
          "";
        const resolvedArtist = author || prev?.artist || "";
        return {
          title: resolvedTitle,
          artist: resolvedArtist,
          videoId: videoId || prev?.videoId || "",
        };
      });

      const ids = playerLike?.getPlaylist?.() || [];
      const idx = playerLike?.getPlaylistIndex?.() ?? -1;
      if (ids.length) {
        rebuildPlaylist(ids, idx);
        fetchMissingTitles(ids);
      }
    };

    const startTick = () => {
      clearInterval(ytTickRef.current);
      ytTickRef.current = setInterval(() => {
        const p = ytPlayerRef.current;
        if (!p || typeof p.getCurrentTime !== "function") return;
        setCurrent(p.getCurrentTime() || 0);
        setDuration(p.getDuration() || 0);
        syncFromPlayer(p);
      }, 500);
    };

    const createPlayer = () => {
      if (disposed || ytPlayerRef.current || !window.YT?.Player) return;

      const config = {
        height: "200",
        width: "100%",
        playerVars: {
          autoplay: 1,
          mute: 0,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            setAudioError(false);
            setDuration(event.target.getDuration?.() || 0);
            event.target.unMute?.();
            event.target.setVolume?.(Math.round(volume * 100));
            setYtMuted(false);
            event.target.playVideo?.();
            syncFromPlayer(event.target);
            startTick();
          },
          onStateChange: (event) => {
            if (event.data === 5) {
              event.target.unMute?.();
              event.target.setVolume?.(Math.round(volume * 100));
              event.target.playVideo?.();
              return;
            }
            setPlaying(event.data === window.YT.PlayerState.PLAYING);
            syncFromPlayer(event.target);
          },
          onError: () => {
            setAudioError(true);
            setPlaying(false);
          },
        },
      };

      if (youtubePlaylistId) {
        config.playerVars.listType = "playlist";
        config.playerVars.list = youtubePlaylistId;
      } else {
        config.videoId = youtubeVideoId;
      }

      ytPlayerRef.current = new window.YT.Player(ytHostRef.current, config);
    };

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const existing = document.getElementById("youtube-iframe-api");
      if (!existing) {
        const script = document.createElement("script");
        script.id = "youtube-iframe-api";
        script.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(script);
      }
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prev === "function") prev();
        createPlayer();
      };
    }

    return () => {
      disposed = true;
      clearInterval(ytTickRef.current);
      ytTickRef.current = null;
      if (ytPlayerRef.current?.destroy) ytPlayerRef.current.destroy();
      ytPlayerRef.current = null;
      setCurrent(0);
      setDuration(0);
      setPlaying(false);
    };
  }, [
    isYouTube,
    hasYouTubeSource,
    youtubePlaylistId,
    youtubeVideoId,
    track.artist,
    track.title,
  ]);

  const togglePlay = async () => {
    if (isYouTube && ytPlayerRef.current) {
      const state = ytPlayerRef.current.getPlayerState?.();
      const isPlayingNow = state === window.YT?.PlayerState?.PLAYING;
      if (isPlayingNow) {
        ytPlayerRef.current.pauseVideo?.();
        setPlaying(false);
      } else {
        ytPlayerRef.current.playVideo?.();
        setPlaying(true);
      }
      return;
    }

    if (isExternal) {
      setPlaying((v) => !v);
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        setPlaying(true);
        setAudioError(false);
      } catch {
        setAudioError(true);
        setPlaying(false);
      }
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  const seekTrack = (event) => {
    const value = Number(event.target.value);
    setCurrent(value);
    if (isYouTube && ytPlayerRef.current) {
      ytPlayerRef.current.seekTo?.(value, true);
      return;
    }
    if (audioRef.current) audioRef.current.currentTime = value;
  };

  const nextTrack = () => {
    if (isYouTube && ytPlayerRef.current) {
      if (youtubePlaylistId) ytPlayerRef.current.nextVideo?.();
      else ytPlayerRef.current.seekTo?.(0, true);
      return;
    }
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(
        0,
        Math.min(
          (audioRef.current.currentTime || 0) + 10,
          duration || Infinity,
        ),
      );
    }
  };

  const previousTrack = () => {
    if (isYouTube && ytPlayerRef.current) {
      if (youtubePlaylistId) ytPlayerRef.current.previousVideo?.();
      else ytPlayerRef.current.seekTo?.(0, true);
      return;
    }
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      setCurrent(0);
    }
  };

  const jumpToTrack = (index) => {
    ytPlayerRef.current?.playVideoAt?.(index);
  };

  const toggleMute = () => {
    if (isYouTube && ytPlayerRef.current) {
      if (ytMuted) {
        ytPlayerRef.current.unMute?.();
        ytPlayerRef.current.setVolume?.(Math.round(volume * 100));
        setYtMuted(false);
      } else {
        ytPlayerRef.current.mute?.();
        setYtMuted(true);
      }
      return;
    }
    setMuted((v) => !v);
  };

  const onVolumeChange = (event) => {
    const value = Number(event.target.value);
    setVolume(value);
    if (isYouTube && ytPlayerRef.current) {
      ytPlayerRef.current.setVolume?.(Math.round(value * 100));
      if (value > 0) {
        ytPlayerRef.current.unMute?.();
        setYtMuted(false);
      }
      return;
    }
    setMuted(false);
  };

  const toggleShuffle = () => {
    const next = !shuffled;
    setShuffled(next);
    ytPlayerRef.current?.setShuffle?.(next);
  };

  const activeItem = playlistItems.find((item) => item.active);
  const displayTitle = isYouTube
    ? shortTitle(nowPlaying?.title || activeItem?.title || "Loading track")
    : shortTitle(track.title);
  const artist = isYouTube
    ? nowPlaying?.artist || "YouTube Playlist"
    : track.artist;
  const currentVideoId = nowPlaying?.videoId || youtubeVideoId;
  const thumb = currentVideoId
    ? `https://img.youtube.com/vi/${currentVideoId}/mqdefault.jpg`
    : null;

  const currentMuted = isYouTube ? ytMuted : muted || volume === 0;
  const currentVolume = isYouTube ? (ytMuted ? 0 : volume) : muted ? 0 : volume;

  return (
    <>
      <div className="pill-wrap">
        <div className="pill-player">
          <div className={`disc-wrap ${playing ? "disc-spin" : ""}`}>
            {thumb ? (
              <img src={thumb} alt="Track" className="disc-art" />
            ) : (
              <div className="disc-placeholder">♫</div>
            )}
            <span className="disc-hole" />
          </div>

          <div className="pill-content">
            <div className="pill-title">{displayTitle}</div>
            <div className="pill-artist">{artist}</div>
            <div className="pill-timeline">
              <input
                type="range"
                min="0"
                max={duration || 0}
                step="0.01"
                value={Math.min(current, duration || 0)}
                onChange={seekTrack}
                aria-label="Track progress"
              />
              <div className="pill-time">
                <span>{time(current)}</span>
                <span>{time(duration)}</span>
              </div>
            </div>
          </div>

          <div className="pill-actions">
            <button
              className={`pill-icon ${shuffled ? "active" : ""}`}
              onClick={toggleShuffle}
              aria-label="Shuffle"
            >
              <Shuffle size={15} />
            </button>
            <button
              className="pill-icon"
              onClick={previousTrack}
              aria-label="Previous"
            >
              <SkipBack size={16} />
            </button>
            <button
              className="pill-play"
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? (
                <Pause size={19} fill="currentColor" />
              ) : (
                <Play size={19} fill="currentColor" />
              )}
            </button>
            <button className="pill-icon" onClick={nextTrack} aria-label="Next">
              <SkipForward size={16} />
            </button>
            <button
              className={`pill-icon ${showQueue ? "active" : ""}`}
              onClick={() => setShowQueue((v) => !v)}
              aria-label="Song list"
            >
              {showQueue ? <X size={15} /> : <ListMusic size={15} />}
            </button>
          </div>
        </div>

        <div className="pill-volume">
          <button
            onClick={toggleMute}
            aria-label={currentMuted ? "Unmute" : "Mute"}
          >
            {currentMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={currentVolume}
            onChange={onVolumeChange}
            aria-label="Volume"
          />
        </div>

        <div className={`song-panel ${showQueue ? "open" : ""}`}>
          <div className="song-panel-head">PLAYLIST</div>
          <div className="song-list">
            {playlistItems.length === 0 ? (
              <div className="song-empty">Loading songs...</div>
            ) : (
              playlistItems.map((item, index) => (
                <button
                  key={item.id}
                  className={`song-item ${item.active ? "active" : ""}`}
                  onClick={() => jumpToTrack(index)}
                >
                  <span className="song-num">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div
                    className={`song-disc ${item.active && playing ? "song-disc-spin" : ""}`}
                  >
                    <img
                      src={`https://img.youtube.com/vi/${item.id}/default.jpg`}
                      alt=""
                      className="song-thumb"
                    />
                    <span className="song-disc-hole" />
                  </div>
                  <span className="song-title">{shortTitle(item.title)}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {isYouTube && hasYouTubeSource && (
        <div className="external-player">
          <div ref={ytHostRef} />
        </div>
      )}

      {provider === "spotify" && spotifyUri && (
        <div className="external-player spotify">
          <iframe
            title="Auto Wala Spotify"
            src={`https://open.spotify.com/embed/${spotifyUri.replace("spotify:", "").replace(":", "/")}`}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          />
        </div>
      )}

      {provider === "local" && (
        <audio
          ref={audioRef}
          src={localAudio}
          preload="metadata"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onError={() => setAudioError(true)}
        />
      )}

      {audioError && provider === "local" && (
        <p className="audio-error">
          Add <code>public/music/track.mp3</code> to enable the local player.
        </p>
      )}
    </>
  );
}
