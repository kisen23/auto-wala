import React from "react";
import AutoRickshaw from "./AutoRickshaw";

export default function RoadScene() {
  return (
    <div className="road-scene" aria-hidden="true">
      <div className="road-sky" />
      <div className="road-auto-layer">
        <AutoRickshaw />
      </div>
      <div className="road-scrim" />
    </div>
  );
}
