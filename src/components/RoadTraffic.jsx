import React from "react";

const TILE_WIDTH = 500;
const TILE_COUNT = 2;

function Car({ x }) {
  return (
    <g>
      <rect x={x} y="40" width="90" height="30" rx="8" fill="#526b21" />
      <rect x={x + 14} y="24" width="55" height="20" rx="6" fill="#20260f" />
      <circle cx={x + 18} cy="72" r="10" fill="#181d10" />
      <circle cx={x + 72} cy="72" r="10" fill="#181d10" />
    </g>
  );
}

function Bus({ x }) {
  return (
    <g>
      <rect x={x} y="10" width="160" height="62" rx="6" fill="#647d2b" />
      <rect x={x + 12} y="20" width="30" height="22" fill="#20260f" />
      <rect x={x + 52} y="20" width="30" height="22" fill="#20260f" />
      <rect x={x + 92} y="20" width="30" height="22" fill="#20260f" />
      <circle cx={x + 30} cy="76" r="11" fill="#181d10" />
      <circle cx={x + 130} cy="76" r="11" fill="#181d10" />
    </g>
  );
}

function Cyclist({ x }) {
  return (
    <g stroke="#526b21" strokeWidth="4" fill="none">
      <circle cx={x} cy="68" r="14" />
      <circle cx={x + 50} cy="68" r="14" />
      <path
        d={`M${x} 68 L${x + 26} 40 L${x + 50} 68 M${x + 26} 40 L${x + 26} 20 M${x + 14} 20 L${x + 38} 20 M${x + 26} 40 L${x + 44} 68`}
      />
    </g>
  );
}

function Bike({ x }) {
  return (
    <g stroke="#526b21" strokeWidth="5" fill="none">
      <circle cx={x} cy="68" r="15" />
      <circle cx={x + 60} cy="68" r="15" />
      <path
        d={`M${x} 68 L${x + 30} 34 L${x + 60} 68 M${x + 30} 34 L${x + 46} 34 M${x + 14} 22 L${x + 30} 34`}
      />
    </g>
  );
}

function TrafficTile({ offset }) {
  return (
    <g>
      <Car x={offset + 20} />
      <Bus x={offset + 160} />
      <Cyclist x={offset + 340} />
      <Bike x={offset + 420} />
    </g>
  );
}

export default function RoadTraffic() {
  const tiles = Array.from({ length: TILE_COUNT }, (_, i) => i * TILE_WIDTH);
  return (
    <svg
      className="road-traffic"
      viewBox={`0 0 ${TILE_WIDTH * TILE_COUNT} 90`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {tiles.map((offset) => (
        <TrafficTile key={offset} offset={offset} />
      ))}
    </svg>
  );
}
