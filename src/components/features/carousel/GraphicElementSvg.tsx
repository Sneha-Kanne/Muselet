import React from 'react';
import type { GraphicShapeId } from '@/src/types/carousel';

interface GraphicElementSvgProps {
  graphicId: GraphicShapeId;
  color: string;
  label?: string;
}

export function GraphicElementSvg({
  graphicId,
  color,
  label,
}: GraphicElementSvgProps) {
  switch (graphicId) {
    case 'divider-rule':
      return (
        <svg viewBox="0 0 400 40" className="w-full h-full" preserveAspectRatio="none">
          <line
            x1="10"
            y1="20"
            x2="390"
            y2="20"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'divider-diamond':
      return (
        <svg viewBox="0 0 400 50" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <line x1="20" y1="25" x2="155" y2="25" stroke={color} strokeWidth="1.8" />
          <polygon points="180,25 188,17 196,25 188,33" fill={color} />
          <polygon points="200,25 208,15 216,25 208,35" stroke={color} strokeWidth="1.8" fill="none" />
          <polygon points="220,25 228,17 236,25 228,33" fill={color} />
          <line x1="255" y1="25" x2="380" y2="25" stroke={color} strokeWidth="1.8" />
        </svg>
      );

    case 'divider-wavy':
      return (
        <svg viewBox="0 0 400 50" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M 10 25 Q 42 5, 74 25 T 138 25 T 202 25 T 266 25 T 330 25 T 390 25"
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'shape-circle':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">
          <circle cx="100" cy="100" r="92" fill={color} />
        </svg>
      );

    case 'shape-square':
      return (
        <svg viewBox="0 0 200 140" className="w-full h-full" preserveAspectRatio="none">
          <rect
            x="6"
            y="6"
            width="188"
            height="128"
            rx="16"
            fill={color}
            stroke={color}
            strokeWidth="3"
          />
        </svg>
      );

    case 'shape-blob':
      return (
        <svg viewBox="0 0 240 180" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M44 35C82 10 156 12 195 44C234 76 226 135 186 157C146 179 68 171 35 138C2 105 6 60 44 35Z"
            fill={color}
          />
        </svg>
      );

    case 'graphic-star':
      return (
        <svg viewBox="0 0 220 90" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path
            d="M45 22 L49 38 L65 42 L49 46 L45 62 L41 46 L25 42 L41 38 Z"
            fill={color}
          />
          <path
            d="M110 10 L117 36 L143 43 L117 50 L110 76 L103 50 L77 43 L103 36 Z"
            fill={color}
          />
          <path
            d="M175 26 L179 40 L193 44 L179 48 L175 62 L171 48 L157 44 L171 40 Z"
            fill={color}
          />
        </svg>
      );

    case 'graphic-moon':
      return (
        <svg viewBox="0 0 160 160" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path
            d="M98 22C62 24 34 54 34 90C34 126 64 150 100 144C76 136 62 112 64 84C66 56 80 34 98 22Z"
            fill={color}
          />
          <path
            d="M118 42 L121 51 L130 54 L121 57 L118 66 L115 57 L106 54 L115 51 Z"
            fill={color}
          />
        </svg>
      );

    case 'graphic-botanical':
      return (
        <svg viewBox="0 0 200 120" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path
            d="M22 98 C58 76, 114 48, 176 22"
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M64 76 C52 54, 70 36, 86 58 C78 68, 70 72, 64 76 Z"
            fill={color}
            opacity="0.82"
          />
          <path
            d="M96 58 C92 34, 114 24, 122 46 C114 54, 104 58, 96 58 Z"
            fill={color}
            opacity="0.82"
          />
          <path
            d="M108 54 C128 60, 140 82, 116 84 C108 76, 106 64, 108 54 Z"
            fill={color}
            opacity="0.72"
          />
          <path
            d="M138 38 C138 18, 158 14, 162 32 C154 38, 144 40, 138 38 Z"
            fill={color}
            opacity="0.9"
          />
        </svg>
      );

    case 'graphic-quotes':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path
            d="M32 68 C32 42, 48 22, 74 16 L78 28 C60 34, 54 44, 54 54 L76 54 L76 96 L32 96 Z M102 68 C102 42, 118 22, 144 16 L148 28 C130 34, 124 44, 124 54 L146 54 L146 96 L102 96 Z"
            fill={color}
          />
        </svg>
      );

    case 'hand-scribble':
      return (
        <svg viewBox="0 0 260 90" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M14 56 C44 20, 72 72, 102 36 C126 10, 146 74, 178 32 C202 4, 224 66, 248 28"
            fill="none"
            stroke={color}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'hand-circle':
      return (
        <svg viewBox="0 0 260 150" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M34 72 C24 32, 92 14, 162 18 C228 22, 248 64, 230 100 C212 136, 118 142, 62 126 C18 112, 18 58, 52 38"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'hand-arrow':
      return (
        <svg viewBox="0 0 200 130" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path
            d="M22 104 C44 46, 108 26, 170 46"
            fill="none"
            stroke={color}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M148 28 L174 47 L144 62"
            fill="none"
            stroke={color}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'hand-underline':
      return (
        <svg viewBox="0 0 320 56" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M12 28 C88 18, 228 16, 306 24"
            fill="none"
            stroke={color}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M34 40 C112 32, 210 32, 282 36"
            fill="none"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.72"
          />
        </svg>
      );

    case 'music-spotify-code': {
      const heights = [18, 34, 24, 48, 30, 56, 40, 22, 52, 36, 26, 46, 58, 30, 20, 44, 34, 18];
      return (
        <svg viewBox="0 0 420 110" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <rect
            x="4"
            y="4"
            width="412"
            height="102"
            rx="18"
            fill="rgba(255,255,255,0.08)"
            stroke={color}
            strokeWidth="2"
            opacity="0.92"
          />
          {/* Play / Sound emblem */}
          <circle cx="52" cy="55" r="24" fill={color} />
          <path
            d="M40 48 Q52 44 64 50 M42 56 Q52 53 62 58 M45 64 Q52 61 59 65"
            fill="none"
            stroke="#FBF8F6"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Waveform bars */}
          {heights.map((h, i) => (
            <rect
              key={i}
              x={96 + i * 16}
              y={55 - h / 2}
              width="7"
              height={h}
              rx="3.5"
              fill={color}
              opacity={0.85}
            />
          ))}
          {label ? (
            <text
              x="210"
              y="98"
              textAnchor="middle"
              fill={color}
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              {label}
            </text>
          ) : null}
        </svg>
      );
    }

    case 'music-note-badge':
      return (
        <svg viewBox="0 0 140 140" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <circle cx="70" cy="70" r="62" stroke={color} strokeWidth="2.5" fill="none" opacity="0.55" />
          <circle cx="70" cy="70" r="50" fill={color} opacity="0.12" />
          <path
            d="M58 92 V46 L94 38 V84"
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="94" r="9" fill={color} />
          <circle cx="86" cy="86" r="9" fill={color} />
        </svg>
      );

    default:
      return null;
  }
}
