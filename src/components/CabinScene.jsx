import React, { useEffect, useRef } from "react";

export default function CabinScene() {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }, []);

  return (
    <div className="cabin-scene" aria-hidden="true">
      <video
        ref={videoRef}
        className="cabin-video"
        src="/cabin/windshield-loop.mp4"
        muted
        loop
        playsInline
        autoPlay
      />
      <div className="cabin-scrim" />
    </div>
  );
}
