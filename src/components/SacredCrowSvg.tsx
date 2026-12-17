import React, { useEffect, useState } from 'react';

interface SacredCrowSvgProps {
  kliphothMode: boolean;
}

const CROW_SOURCE_URL = '/src/assets/images/thirty3_crow_emblem_1797503454522.jpg';

let cachedTransparentCrowUrl: string | null = null;

/**
 * Converts the crisp white exterior of the generated gilded Crow + THIRTY3 artwork
 * into a clean studio transparent cutout once per session so the black feathers and
 * crimson-gold beveled THIRTY3 float directly over the glowing golden Metatron universe.
 */
function buildTransparentCrowCutout(src: string): Promise<string> {
  if (cachedTransparentCrowUrl) {
    return Promise.resolve(cachedTransparentCrowUrl);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;

      const total = w * h;
      const visited = new Uint8Array(total);
      const isBg = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const isWhiteBg = (idx4: number) => {
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const max = r > g ? (r > b ? r : b) : g > b ? g : b;
        const min = r < g ? (r < b ? r : b) : g < b ? g : b;
        return r > 224 && g > 224 && b > 224 && max - min < 32;
      };

      const pushIfBg = (x: number, y: number) => {
        const idx = y * w + x;
        if (visited[idx]) return;
        if (isWhiteBg(idx * 4)) {
          visited[idx] = 1;
          isBg[idx] = 1;
          queue[tail++] = idx;
        }
      };

      for (let x = 0; x < w; x++) {
        pushIfBg(x, 0);
        pushIfBg(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        pushIfBg(0, y);
        pushIfBg(w - 1, y);
      }

      while (head < tail) {
        const idx = queue[head++];
        const x = idx % w;
        const y = (idx - x) / w;
        if (x > 0) pushIfBg(x - 1, y);
        if (x + 1 < w) pushIfBg(x + 1, y);
        if (y > 0) pushIfBg(x, y - 1);
        if (y + 1 < h) pushIfBg(x, y + 1);
      }

      // Clear trapped pure-white gaps inside feathers/talons
      for (let i = 0; i < total; i++) {
        const i4 = i * 4;
        const r = data[i4];
        const g = data[i4 + 1];
        const b = data[i4 + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        if (r > 238 && g > 238 && b > 238 && max - min < 18) {
          isBg[i] = 1;
        }
      }

      // Apply alpha + soft de-fringe on border pixels adjacent to white background
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          const i4 = idx * 4;
          if (isBg[idx]) {
            data[i4 + 3] = 0;
            continue;
          }

          let nearBg = false;
          for (let dy = -2; dy <= 2 && !nearBg; dy++) {
            const ny = y + dy;
            if (ny < 0 || ny >= h) continue;
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx;
              if (nx < 0 || nx >= w) continue;
              if (isBg[ny * w + nx]) {
                nearBg = true;
                break;
              }
            }
          }

          if (nearBg) {
            const r = data[i4];
            const g = data[i4 + 1];
            const b = data[i4 + 2];
            const lum = (r + g + b) / 3;
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            if (lum > 165 && sat < 40) {
              const alpha = Math.max(0, Math.min(255, Math.round(((236 - lum) / 70) * 255)));
              data[i4] = Math.round(r * 0.25);
              data[i4 + 1] = Math.round(g * 0.2);
              data[i4 + 2] = Math.round(b * 0.12);
              data[i4 + 3] = alpha;
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
      cachedTransparentCrowUrl = canvas.toDataURL('image/png');
      resolve(cachedTransparentCrowUrl);
    };
    img.onerror = () => reject(new Error('Failed to load crow emblem'));
    img.src = src;
  });
}

/**
 * Exact reference Metatron sacred geometry universe (luminous golden double concentric rings,
 * golden sacred star/hexagram rays, subtle esoteric medallions) + the transparent studio cutout
 * of the gilded Black Crow with spread wings & metallic crimson-gold THIRTY3 centerpiece.
 */
export const SacredCrowSvg: React.FC<SacredCrowSvgProps> = ({ kliphothMode }) => {
  const [crowUrl, setCrowUrl] = useState<string | null>(cachedTransparentCrowUrl);

  useEffect(() => {
    let active = true;
    buildTransparentCrowCutout(CROW_SOURCE_URL)
      .then((url) => {
        if (active) setCrowUrl(url);
      })
      .catch(() => {
        // Fallback keeps geometry crisp without broken image box
      });
    return () => {
      active = false;
    };
  }, []);

  const ringGoldBright = kliphothMode ? '#f87171' : '#f2c65e';
  const ringGoldDeep = kliphothMode ? '#991b1b' : '#b8862b';
  const ringAccent = kliphothMode ? '#c084fc' : '#39FF14';

  // Faint golden occult medallions around the outer perimeter matching the reference decor
  const medallions = [
    { x: 144, y: 152, r: 16 },
    { x: 496, y: 152, r: 16 },
    { x: 64, y: 382, r: 15 },
    { x: 576, y: 382, r: 15 },
    { x: 148, y: 612, r: 16 },
    { x: 492, y: 612, r: 16 },
  ];

  return (
    <g aria-hidden="true" className="pointer-events-none select-none">
      <defs>
        <radialGradient id="metatronGoldenAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={kliphothMode ? '#991b1b' : '#D48A3B'} stopOpacity="0.34" />
          <stop offset="52%" stopColor={kliphothMode ? '#450a0a' : '#14532d'} stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="crowBacklight" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={kliphothMode ? '#ef4444' : '#f5b841'} stopOpacity="0.32" />
          <stop offset="55%" stopColor={kliphothMode ? '#7f1d1d' : '#9a5b1f'} stopOpacity="0.14" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Atmospheric Center Aura */}
      <circle cx="320" cy="386" r="312" fill="url(#metatronGoldenAura)" />

      {/* Reference Double Concentric Glowing Golden Outer Metatron Circles */}
      <g>
        {/* Outer soft golden glow band */}
        <circle
          cx="320"
          cy="386"
          r="298"
          fill="none"
          stroke={ringGoldBright}
          strokeWidth="9"
          strokeOpacity="0.11"
        />
        <circle
          cx="320"
          cy="386"
          r="298"
          fill="none"
          stroke={ringGoldBright}
          strokeWidth="2.4"
          strokeOpacity="0.88"
        />
        <circle
          cx="320"
          cy="386"
          r="289"
          fill="none"
          stroke={ringGoldDeep}
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <circle
          cx="320"
          cy="386"
          r="280"
          fill="none"
          stroke={ringAccent}
          strokeWidth="0.9"
          strokeDasharray="5 7"
          strokeOpacity="0.45"
        />
        {/* Inner sacred geometry golden ring */}
        <circle
          cx="320"
          cy="386"
          r="234"
          fill="none"
          stroke={ringGoldBright}
          strokeWidth="1.15"
          strokeOpacity="0.45"
        />

        {/* Interlaced Metatron Double Triangle (Star of Metatron) */}
        <polygon
          points="320,92 574,534 66,534"
          fill="none"
          stroke={ringGoldBright}
          strokeWidth="1.5"
          strokeOpacity="0.42"
        />
        <polygon
          points="320,680 574,238 66,238"
          fill="none"
          stroke={ringGoldBright}
          strokeWidth="1.5"
          strokeOpacity="0.46"
        />

        {/* Radiating golden Metatron ley-lines through center */}
        {[0, 30, 60, 90, 120, 150].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const r = 288;
          return (
            <line
              key={deg}
              x1={320 - Math.cos(rad) * r}
              y1={386 - Math.sin(rad) * r}
              x2={320 + Math.cos(rad) * r}
              y2={386 + Math.sin(rad) * r}
              stroke={ringGoldDeep}
              strokeWidth="0.75"
              strokeOpacity="0.24"
            />
          );
        })}

        {/* Compass tick marks around outer circle */}
        {Array.from({ length: 48 }).map((_, i) => {
          const angle = (i * 7.5 * Math.PI) / 180;
          const rIn = i % 4 === 0 ? 281 : 289;
          const rOut = 298;
          return (
            <line
              key={i}
              x1={320 + Math.cos(angle) * rIn}
              y1={386 + Math.sin(angle) * rIn}
              x2={320 + Math.cos(angle) * rOut}
              y2={386 + Math.sin(angle) * rOut}
              stroke={i % 4 === 0 ? ringGoldBright : ringAccent}
              strokeWidth={i % 4 === 0 ? 1.5 : 0.75}
              strokeOpacity="0.58"
            />
          );
        })}

        {/* Subtle golden esoteric medallions echoing the reference background */}
        {medallions.map((m, idx) => (
          <g key={idx} transform={`translate(${m.x}, ${m.y})`} opacity="0.34">
            <circle r={m.r} fill="none" stroke={ringGoldBright} strokeWidth="1" />
            <circle r={m.r * 0.62} fill="none" stroke={ringGoldDeep} strokeWidth="0.8" />
            <polygon
              points={`0,${-m.r * 0.85} ${m.r * 0.74},${m.r * 0.45} ${-m.r * 0.74},${m.r * 0.45}`}
              fill="none"
              stroke={ringGoldBright}
              strokeWidth="0.85"
            />
            <polygon
              points={`0,${m.r * 0.85} ${m.r * 0.74},${-m.r * 0.45} ${-m.r * 0.74},${-m.r * 0.45}`}
              fill="none"
              stroke={ringGoldBright}
              strokeWidth="0.85"
            />
          </g>
        ))}
      </g>

      {/* Warm golden halo directly behind the spread Crow wings */}
      <ellipse cx="320" cy="382" rx="228" ry="102" fill="url(#crowBacklight)" />

      {/* EXACT GILDED BLACK CROW + CRIMSON-GOLD METALLIC THIRTY3 CENTERPIECE */}
      {crowUrl ? (
        <image
          href={crowUrl}
          x="62"
          y="206"
          width="516"
          height="360"
          preserveAspectRatio="xMidYMid meet"
          opacity={kliphothMode ? 0.92 : 1}
        />
      ) : (
        <g transform="translate(320, 386)">
          <text
            x="0"
            y="14"
            textAnchor="middle"
            fontFamily="Cinzel, Georgia, serif"
            fontWeight="900"
            fontSize="60"
            letterSpacing="6"
            fill="#8a1f16"
            stroke="#FFD700"
            strokeWidth="2"
          >
            THIRTY3
          </text>
        </g>
      )}
    </g>
  );
};
