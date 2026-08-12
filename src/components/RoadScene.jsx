import React from "react";
import AutoRickshaw from "./AutoRickshaw";
import StreetFurniture from "./StreetFurniture";
import RoadTraffic from "./RoadTraffic";

export default function RoadScene() {
  return (
    <div className="road-scene" aria-hidden="true">
      <div className="road-sky" />
      <StreetFurniture />
      <RoadTraffic />
      <div className="road-surface" />
      <div className="road-auto-layer">
        <AutoRickshaw />
      </div>
      <div className="road-scrim" />
    </div>
  );
}
