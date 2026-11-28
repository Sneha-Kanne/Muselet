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


    case 'divider-dots':
      return (
        <svg viewBox="0 0 400 40" className="w-full h-full" preserveAspectRatio="none">
          <line x1="10" y1="20" x2="150" y2="20" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <circle cx="180" cy="20" r="3" fill={color} />
          <circle cx="200" cy="20" r="3" fill={color} />
          <circle cx="220" cy="20" r="3" fill={color} />
          <line x1="250" y1="20" x2="390" y2="20" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'divider-double':
      return (
        <svg viewBox="0 0 400 44" className="w-full h-full" preserveAspectRatio="none">
          <line x1="10" y1="15" x2="390" y2="15" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <line x1="10" y1="29" x2="390" y2="29" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'divider-ornament':
      return (
        <svg viewBox="0 0 400 50" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <line x1="20" y1="25" x2="150" y2="25" stroke={color} strokeWidth="1.8" />
          <path d="M196 25 C196 14, 204 8, 214 12 C208 16, 206 21, 210 25 C206 29, 208 34, 214 38 C204 42, 196 36, 196 25 Z M200 25 L214 25" fill={color} stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
          <line x1="250" y1="25" x2="380" y2="25" stroke={color} strokeWidth="1.8" />
        </svg>
      );

    case 'divider-zigzag':
      return (
        <svg viewBox="0 0 400 44" className="w-full h-full" preserveAspectRatio="none">
          <polyline points="10,32 30,12 50,32 70,12 90,32 110,12 130,32 150,12 170,32 190,12 210,32 230,12 250,32 270,12 290,32 310,12 330,32 350,12 370,32 390,12" fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      );

    case 'divider-line-arrow':
      return (
        <svg viewBox="0 0 400 48" className="w-full h-full" preserveAspectRatio="none">
          <line x1="10" y1="24" x2="372" y2="24" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M350 12 L380 24 L350 36" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'divider-brush':
      return (
        <svg viewBox="0 0 400 48" className="w-full h-full" preserveAspectRatio="none">
          <path d="M12 26 C90 16, 300 16, 388 22 C330 30, 90 34, 12 26 Z" fill={color} opacity="0.9" />
        </svg>
      );

    case 'shape-ring':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">
          <circle cx="100" cy="100" r="82" fill="none" stroke={color} strokeWidth="18" />
        </svg>
      );

    case 'shape-pill':
      return (
        <svg viewBox="0 0 200 100" className="w-full h-full" preserveAspectRatio="none">
          <rect x="4" y="4" width="192" height="92" rx="46" fill={color} />
        </svg>
      );

    case 'shape-triangle':
      return (
        <svg viewBox="0 0 200 180" className="w-full h-full" preserveAspectRatio="none">
          <polygon points="100,8 192,172 8,172" fill={color} />
        </svg>
      );

    case 'shape-hexagon':
      return (
        <svg viewBox="0 0 200 180" className="w-full h-full" preserveAspectRatio="none">
          <polygon points="100,6 188,54 188,126 100,174 12,126 12,54" fill={color} />
        </svg>
      );

    case 'shape-diamond':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">
          <polygon points="100,6 194,100 100,194 6,100" fill={color} />
        </svg>
      );

    case 'shape-heart':
      return (
        <svg viewBox="0 0 200 180" className="w-full h-full" preserveAspectRatio="none">
          <path d="M100 170 C40 122, 8 88, 8 52 C8 24, 30 8, 56 8 C74 8, 90 20, 100 36 C110 20, 126 8, 144 8 C170 8, 192 24, 192 52 C192 88, 160 122, 100 170 Z" fill={color} />
        </svg>
      );

    case 'shape-plus':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">
          <rect x="78" y="8" width="44" height="184" rx="8" fill={color} />
          <rect x="8" y="78" width="184" height="44" rx="8" fill={color} />
        </svg>
      );

    case 'shape-burst': {
      const pts: string[] = [];
      const outer = 96, inner = 44, n = 12, cx = 100, cy = 100;
      for (let i = 0; i < n * 2; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = (Math.PI * i) / n - Math.PI / 2;
        pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1));
      }
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">
          <polygon points={pts.join(' ')} fill={color} />
        </svg>
      );
    }

    case 'shape-arch':
      return (
        <svg viewBox="0 0 200 220" className="w-full h-full" preserveAspectRatio="none">
          <path d="M14 210 L14 100 C14 42, 186 42, 186 100 L186 210 Z" fill={color} />
        </svg>
      );

    case 'graphic-sparkle':
      return (
        <svg viewBox="0 0 160 160" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path d="M80 8 C86 56, 104 74, 152 80 C104 86, 86 104, 80 152 C74 104, 56 86, 8 80 C56 74, 74 56, 80 8 Z" fill={color} />
          <path d="M126 18 C128 30, 132 34, 144 36 C132 38, 128 42, 126 54 C124 42, 120 38, 108 36 C120 34, 124 30, 126 18 Z" fill={color} opacity="0.8" />
        </svg>
      );

    case 'graphic-asterism':
      return (
        <svg viewBox="0 0 200 120" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path d="M44 30 L47 44 L61 48 L47 52 L44 66 L41 52 L27 48 L41 44 Z" fill={color} />
          <path d="M100 10 L105 38 L133 43 L105 48 L100 76 L95 48 L67 43 L95 38 Z" fill={color} />
          <path d="M156 30 L159 44 L173 48 L159 52 L156 66 L153 52 L139 48 L153 44 Z" fill={color} />
        </svg>
      );

    case 'graphic-flourish':
      return (
        <svg viewBox="0 0 260 80" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path d="M130 40 C150 20, 185 20, 210 34 C185 30, 160 36, 150 56 C142 44, 134 42, 130 40 Z M130 40 C110 20, 75 20, 50 34 C75 30, 100 36, 110 56 C118 44, 126 42, 130 40 Z" fill={color} />
          <circle cx="130" cy="40" r="4" fill={color} />
          <path d="M188 52 C200 56, 212 60, 224 58" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M72 52 C60 56, 48 60, 36 58" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'graphic-sunburst': {
      const lines: React.ReactNode[] = [];
      const cx = 120, cy = 120, r1 = 40, r2 = 110, n = 16;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n;
        lines.push(<line key={i} x1={(cx + r1 * Math.cos(a)).toFixed(1)} y1={(cy + r1 * Math.sin(a)).toFixed(1)} x2={(cx + r2 * Math.cos(a)).toFixed(1)} y2={(cy + r2 * Math.sin(a)).toFixed(1)} stroke={color} strokeWidth="3" strokeLinecap="round" />);
      }
      return (
        <svg viewBox="0 0 240 240" className="w-full h-full" preserveAspectRatio="none">
          {lines}
          <circle cx="120" cy="120" r="22" fill={color} />
        </svg>
      );
    }

    case 'graphic-ink-splatter':
      return (
        <svg viewBox="0 0 220 180" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path d="M70 70 C40 40, 60 18, 96 30 C120 20, 150 34, 148 62 C178 66, 178 104, 148 108 C148 138, 110 148, 90 124 C60 140, 36 112, 58 92 C42 84, 50 66, 70 70 Z" fill={color} />
          <circle cx="178" cy="44" r="8" fill={color} />
          <circle cx="188" cy="96" r="5" fill={color} />
          <circle cx="44" cy="128" r="6" fill={color} />
          <circle cx="200" cy="120" r="3.5" fill={color} />
          <circle cx="150" cy="160" r="4" fill={color} />
        </svg>
      );

    case 'graphic-page-mark':
      return (
        <svg viewBox="0 0 160 160" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path d="M40 24 L120 24 L120 136 L80 110 L40 136 Z" fill="none" stroke={color} strokeWidth="5" strokeLinejoin="round" />
          <line x1="58" y1="52" x2="102" y2="52" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <line x1="58" y1="72" x2="92" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'graphic-section-break':
      return (
        <svg viewBox="0 0 240 80" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <circle cx="120" cy="40" r="5" fill={color} />
          <circle cx="96" cy="40" r="3" fill={color} opacity="0.7" />
          <circle cx="144" cy="40" r="3" fill={color} opacity="0.7" />
          <circle cx="76" cy="40" r="2" fill={color} opacity="0.45" />
          <circle cx="164" cy="40" r="2" fill={color} opacity="0.45" />
        </svg>
      );

    case 'sticker-tag':
      return (
        <svg viewBox="0 0 220 140" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path d="M14 70 L78 14 L206 14 L206 126 L78 126 Z" fill={color} />
          <circle cx="60" cy="70" r="9" fill="#FBF8F6" />
        </svg>
      );

    case 'sticker-pin':
      return (
        <svg viewBox="0 0 140 160" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path d="M70 150 C70 150, 24 96, 24 62 C24 32, 45 12, 70 12 C95 12, 116 32, 116 62 C116 96, 70 150, 70 150 Z" fill={color} />
          <circle cx="70" cy="60" r="18" fill="#FBF8F6" />
        </svg>
      );

    case 'sticker-tape':
      return (
        <svg viewBox="0 0 300 90" className="w-full h-full" preserveAspectRatio="none">
          <path d="M6 14 L294 4 L294 78 L6 86 Z" fill={color} opacity="0.85" />
          <line x1="14" y1="24" x2="286" y2="16" stroke="#FBF8F6" strokeWidth="2" opacity="0.35" />
          <line x1="14" y1="74" x2="286" y2="66" stroke="#FBF8F6" strokeWidth="2" opacity="0.35" />
        </svg>
      );

    case 'sticker-ribbon':
      return (
        <svg viewBox="0 0 240 120" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <path d="M14 30 L226 30 L226 90 L120 72 L14 90 Z" fill={color} />
          <path d="M14 30 L40 30 L24 54 L14 54 Z" fill={color} opacity="0.7" />
          <path d="M226 30 L200 30 L216 54 L226 54 Z" fill={color} opacity="0.7" />
        </svg>
      );

    case 'sticker-new':
      return (
        <svg viewBox="0 0 160 100" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          <rect x="6" y="14" width="148" height="72" rx="12" fill={color} />
          <text x="80" y="60" textAnchor="middle" fill="#FBF8F6" fontSize="34" fontWeight="700" fontFamily="JetBrains Mono, monospace" letterSpacing="2">NEW</text>
        </svg>
      );

    case 'frame-simple':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">
          <rect x="6" y="6" width="188" height="188" fill="none" stroke={color} strokeWidth="3" />
        </svg>
      );

    case 'frame-double':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">
          <rect x="5" y="5" width="190" height="190" fill="none" stroke={color} strokeWidth="2.5" />
          <rect x="14" y="14" width="172" height="172" fill="none" stroke={color} strokeWidth="1.5" />
        </svg>
      );

    case 'frame-ornate':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">
          <rect x="8" y="8" width="184" height="184" fill="none" stroke={color} strokeWidth="2.5" />
          <path d="M8 30 L30 8 M170 8 L192 30 M8 170 L30 192 M170 192 L192 170" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M24 24 L40 24 L24 40 Z M176 24 L160 24 L176 40 Z M24 176 L40 176 L24 160 Z M176 176 L160 176 L176 160 Z" fill={color} />
        </svg>
      );

    case 'frame-rounded':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">
          <rect x="6" y="6" width="188" height="188" rx="22" fill="none" stroke={color} strokeWidth="3" />
        </svg>
      );

    case 'frame-corners':
      return (
        <svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">
          <path d="M8 40 L8 8 L40 8" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <path d="M160 8 L192 8 L192 40" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <path d="M192 160 L192 192 L160 192" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <path d="M40 192 L8 192 L8 160" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
        </svg>
      );


    case 'shape-star': {
      const pts: string[] = []; const n = 5, outer = 96, inner = 42, cx = 100, cy = 100;
      for (let i = 0; i < n * 2; i++) { const r = i % 2 === 0 ? outer : inner; const a = (Math.PI * i) / n - Math.PI / 2; pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1)); }
      return (<svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none"><polygon points={pts.join(' ')} fill={color} /></svg>);
    }
    case 'shape-seal':
      return (<svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none"><circle cx="100" cy="100" r="92" fill={color} /><circle cx="100" cy="100" r="76" fill="none" stroke="#FBF8F6" strokeWidth="3" /><circle cx="100" cy="100" r="64" fill="none" stroke="#FBF8F6" strokeWidth="1.5" opacity="0.7" /></svg>);
    case 'shape-bookmark':
      return (<svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none"><path d="M44 12 L156 12 L156 188 L100 148 L44 188 Z" fill={color} /></svg>);
    case 'shape-ticket':
      return (<svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none"><path d="M16 48 L184 48 L184 78 Q170 78, 170 92 Q170 106, 184 106 L184 152 L16 152 L16 106 Q30 106, 30 92 Q30 78, 16 78 Z" fill={color} /></svg>);
    case 'shape-arrow-left':
      return (<svg viewBox="0 0 200 160" className="w-full h-full" preserveAspectRatio="none"><path d="M192 60 L56 60 L56 24 L8 80 L56 136 L56 100 L192 100 Z" fill={color} /></svg>);
    case 'shape-arrow-right':
      return (<svg viewBox="0 0 200 160" className="w-full h-full" preserveAspectRatio="none"><path d="M8 60 L144 60 L144 24 L192 80 L144 136 L144 100 L8 100 Z" fill={color} /></svg>);
    case 'shape-arrow-up':
      return (<svg viewBox="0 0 160 200" className="w-full h-full" preserveAspectRatio="none"><path d="M60 192 L60 56 L24 56 L80 8 L136 56 L100 56 L100 192 Z" fill={color} /></svg>);
    case 'shape-arrow-down':
      return (<svg viewBox="0 0 160 200" className="w-full h-full" preserveAspectRatio="none"><path d="M60 8 L60 144 L24 144 L80 192 L136 144 L100 144 L100 8 Z" fill={color} /></svg>);
    case 'shape-chevron':
      return (<svg viewBox="0 0 200 160" className="w-full h-full" preserveAspectRatio="none"><path d="M36 16 L144 80 L36 144 L68 144 L176 80 L68 16 Z" fill={color} /></svg>);
    case 'shape-chat':
      return (<svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none"><path d="M28 30 L172 30 Q186 30, 186 44 L186 128 Q186 142, 172 142 L74 142 L44 178 L50 142 L28 142 Q14 142, 14 128 L14 44 Q14 30, 28 30 Z" fill={color} /></svg>);
    case 'graphic-laurel':
      return (<svg viewBox="0 0 240 160" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
        <path d="M120 140 C70 120, 44 90, 40 50 C70 62, 100 92, 120 140 Z" fill={color} opacity="0.85" />
        <path d="M120 140 C170 120, 196 90, 200 50 C170 62, 140 92, 120 140 Z" fill={color} opacity="0.85" />
        <path d="M120 140 C100 110, 96 80, 108 56" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
        <path d="M120 140 C140 110, 144 80, 132 56" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
      </svg>);
    case 'graphic-corner-flourish':
      return (<svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
        <path d="M16 96 C16 50, 50 16, 96 16" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
        <path d="M16 96 C40 96, 60 76, 76 60" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="96" cy="16" r="4" fill={color} /><circle cx="16" cy="96" r="4" fill={color} />
      </svg>);
    case 'graphic-double-rule':
      return (<svg viewBox="0 0 240 60" className="w-full h-full" preserveAspectRatio="none"><line x1="12" y1="20" x2="228" y2="20" stroke={color} strokeWidth="2" strokeLinecap="round" /><line x1="12" y1="40" x2="228" y2="40" stroke={color} strokeWidth="2" strokeLinecap="round" /></svg>);
    case 'graphic-quote-dots':
      return (<svg viewBox="0 0 200 120" className="w-full h-full" preserveAspectRatio="xMidYMid meet"><circle cx="40" cy="60" r="6" fill={color} /><circle cx="70" cy="60" r="6" fill={color} /><circle cx="100" cy="60" r="6" fill={color} /><path d="M128 50 C150 50, 160 66, 150 82 C142 92, 132 88, 136 76 C138 70, 142 66, 148 66" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" /></svg>);
    case 'graphic-line-heart':
      return (<svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none"><path d="M100 170 C40 122, 8 88, 8 52 C8 24, 30 8, 56 8 C74 8, 90 20, 100 36 C110 20, 126 8, 144 8 C170 8, 192 24, 192 52 C192 88, 160 122, 100 170 Z" fill="none" stroke={color} strokeWidth="5" strokeLinejoin="round" /></svg>);
    case 'graphic-dotted-grid': {
      const dots: React.ReactNode[] = []; const n = 7, step = 26, x0 = 12, y0 = 12;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) dots.push(<circle key={r + '-' + c} cx={x0 + c * step} cy={y0 + r * step} r="2.4" fill={color} />);
      return (<svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none">{dots}</svg>);
    }
    case 'graphic-check':
      return (<svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none"><circle cx="100" cy="100" r="86" fill={color} /><path d="M58 104 L88 134 L146 68" fill="none" stroke="#FBF8F6" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" /></svg>);
    case 'graphic-cross':
      return (<svg viewBox="0 0 200 200" className="w-full h-full" preserveAspectRatio="none"><circle cx="100" cy="100" r="86" fill={color} /><path d="M68 68 L132 132 M132 68 L68 132" fill="none" stroke="#FBF8F6" strokeWidth="14" strokeLinecap="round" /></svg>);

    default:
      return null;
  }
}
