import React from "react";

export default function AutoRickshaw() {
  return (
    <svg
      className="auto-svg"
      viewBox="0 0 1100 760"
      role="img"
      aria-label="Original stylized Indian auto rickshaw illustration"
    >
      <defs>
        <linearGradient id="body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#647d2b" />
          <stop offset=".55" stopColor="#526b21" />
          <stop offset="1" stopColor="#354816" />
        </linearGradient>
        <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e7f05b" />
          <stop offset="1" stopColor="#d8ef36" />
        </linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#26332c" />
          <stop offset=".6" stopColor="#101511" />
          <stop offset="1" stopColor="#050705" />
        </linearGradient>
        <radialGradient id="lamp">
          <stop offset="0" stopColor="#fffbd1" stopOpacity=".95" />
          <stop offset=".35" stopColor="#d8ef36" stopOpacity=".7" />
          <stop offset="1" stopColor="#d8ef36" stopOpacity="0" />
        </radialGradient>
        <filter id="shadow" x="-30%" y="-30%" width="160%" height="180%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      <ellipse
        cx="555"
        cy="660"
        rx="430"
        ry="55"
        fill="#000"
        opacity=".65"
        filter="url(#shadow)"
      />

      <g className="smoke">
        <circle cx="245" cy="500" r="25" fill="#dfe2d4" opacity=".06" />
        <circle cx="205" cy="460" r="39" fill="#dfe2d4" opacity=".045" />
        <circle cx="165" cy="405" r="55" fill="#dfe2d4" opacity=".025" />
      </g>

      <g className="auto-body">
        <path
          d="M235 510 L275 295 Q292 218 375 190 L765 190 Q840 198 884 275 L965 512 Z"
          fill="url(#roof)"
          stroke="#070907"
          strokeWidth="16"
          strokeLinejoin="round"
        />

        <path
          d="M310 302 Q328 233 390 220 L748 220 Q814 226 846 300 L858 360 L292 360 Z"
          fill="#d8ef36"
          stroke="#070907"
          strokeWidth="13"
        />

        <path
          d="M344 304 Q359 250 403 242 L735 242 Q789 247 814 304 L824 335 L333 335 Z"
          fill="url(#glass)"
          stroke="#070907"
          strokeWidth="11"
        />

        <path
          d="M580 241 L580 336"
          stroke="#d8ef36"
          strokeOpacity=".35"
          strokeWidth="5"
        />

        <path
          d="M323 355 L870 355 L944 532 L225 532 Z"
          fill="url(#body)"
          stroke="#070907"
          strokeWidth="16"
        />

        <path
          d="M292 390 Q310 375 335 390 L365 505 L292 505 Z"
          fill="#11150f"
          stroke="#070907"
          strokeWidth="10"
        />

        <path
          d="M820 380 Q847 368 866 390 L904 503 L835 503 Z"
          fill="#11150f"
          stroke="#070907"
          strokeWidth="10"
        />

        <path
          d="M470 370 L780 370 Q806 372 808 400 L818 472 L454 472 L455 398 Q455 374 470 370Z"
          fill="#10140f"
          stroke="#070907"
          strokeWidth="12"
        />

        <path
          d="M496 393 L770 393 L782 450 L489 450 Z"
          fill="#19201a"
          stroke="#526b21"
          strokeWidth="4"
        />

        <text
          x="635"
          y="428"
          textAnchor="middle"
          fill="#d8ef36"
          fontSize="26"
          fontFamily="DM Mono, monospace"
          letterSpacing="5"
        >
          AUTO WALA
        </text>

        <path
          d="M225 528 Q575 555 944 528"
          stroke="#080a07"
          strokeWidth="20"
          fill="none"
        />

        <g className="wheel wheel-left">
          <circle
            cx="340"
            cy="548"
            r="67"
            fill="#080908"
            stroke="#2d3028"
            strokeWidth="18"
          />
          <circle
            cx="340"
            cy="548"
            r="27"
            fill="#11140f"
            stroke="#77786e"
            strokeWidth="4"
          />
        </g>

        <g className="wheel wheel-right">
          <circle
            cx="815"
            cy="548"
            r="67"
            fill="#080908"
            stroke="#2d3028"
            strokeWidth="18"
          />
          <circle
            cx="815"
            cy="548"
            r="27"
            fill="#11140f"
            stroke="#77786e"
            strokeWidth="4"
          />
        </g>

        <path
          d="M190 535 L265 535"
          stroke="#070907"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M892 535 L980 535"
          stroke="#070907"
          strokeWidth="18"
          strokeLinecap="round"
        />

        <path
          d="M245 332 L205 276"
          stroke="#070907"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <ellipse
          cx="193"
          cy="265"
          rx="29"
          ry="18"
          fill="#20251c"
          stroke="#070907"
          strokeWidth="10"
        />

        <path
          d="M884 328 L938 272"
          stroke="#070907"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <ellipse
          cx="950"
          cy="261"
          rx="29"
          ry="18"
          fill="#20251c"
          stroke="#070907"
          strokeWidth="10"
        />

        <circle
          cx="240"
          cy="440"
          r="70"
          fill="url(#lamp)"
          filter="url(#glow)"
        />
        <circle
          cx="240"
          cy="440"
          r="22"
          fill="#f9f5bc"
          stroke="#070907"
          strokeWidth="8"
        />

        <circle
          cx="923"
          cy="440"
          r="70"
          fill="url(#lamp)"
          filter="url(#glow)"
        />
        <circle
          cx="923"
          cy="440"
          r="22"
          fill="#f9f5bc"
          stroke="#070907"
          strokeWidth="8"
        />

        <rect x="510" y="280" width="120" height="35" rx="4" fill="#d8ef36" />
        <text
          x="570"
          y="305"
          textAnchor="middle"
          fill="#10130d"
          fontSize="15"
          fontWeight="700"
          fontFamily="DM Mono, monospace"
        >
          AW / FM
        </text>

        <g className="passenger passenger-seat-1">
          <circle cx="560" cy="405" r="18" fill="#0d100b" />
          <path
            d="M534 452 Q560 424 586 452 L586 470 L534 470 Z"
            fill="#0d100b"
          />
        </g>

        <g className="passenger passenger-seat-2">
          <circle cx="700" cy="405" r="18" fill="#0d100b" />
          <path
            d="M674 452 Q700 424 726 452 L726 470 L674 470 Z"
            fill="#0d100b"
          />
        </g>

        <g className="passenger passenger-alight">
          <circle cx="905" cy="500" r="17" fill="#0d100b" />
          <path
            d="M880 545 Q905 518 930 545 L930 562 L880 562 Z"
            fill="#0d100b"
          />
        </g>

        <g className="passenger passenger-board">
          <circle cx="255" cy="500" r="17" fill="#0d100b" />
          <path
            d="M230 545 Q255 518 280 545 L280 562 L230 562 Z"
            fill="#0d100b"
          />
        </g>
      </g>
    </svg>
  );
}
