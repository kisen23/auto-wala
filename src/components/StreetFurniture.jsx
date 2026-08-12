import React from "react";

const TILE_WIDTH = 600;
const TILE_COUNT = 4;

function FurnitureTile({ offset }) {
  const x = offset;
  return (
    <g>
      <rect x={x + 40} y={40} width="8" height="140" fill="#647d2b" />
      <path
        d={`M${x + 44} 46 Q${x + 220} 10 ${x + 400} 50`}
        stroke="#647d2b"
        strokeWidth="3"
        fill="none"
      />
      <rect x={x + 300} y={90} width="160" height="60" rx="4" fill="#526b21" />
      <rect x={x + 300} y={150} width="160" height="16" fill="#354816" />
      <rect x={x + 520} y={70} width="10" height="110" fill="#647d2b" />
      <circle cx={x + 525} cy="66" r="10" fill="#526b21" />
    </g>
  );
}

export default function StreetFurniture() {
  const tiles = Array.from({ length: TILE_COUNT }, (_, i) => i * TILE_WIDTH);
  return (
    <svg
      className="street-furniture"
      viewBox={`0 0 ${TILE_WIDTH * TILE_COUNT} 200`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {tiles.map((offset) => (
        <FurnitureTile key={offset} offset={offset} />
      ))}
    </svg>
  );
}
