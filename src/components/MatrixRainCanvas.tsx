import React, { useEffect, useRef } from 'react';
import { BuiltinSigilId, CustomSigil, MatrixSettings } from '../types/sephiroth';

interface MatrixRainCanvasProps {
  settings: MatrixSettings;
  customSigils: CustomSigil[];
  kliphothMode: boolean;
}

const MATRIX_GLYPHS =
  'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789אבגדהוזחטיכלמנסעפצקרשת◇△◎✦';
const HEBREW_22 = 'אבגדהוזחטיכלמנסעפצקרשת';

interface FallingSigil {
  x: number;
  y: number;
  speed: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  alpha: number;
  colorTone: 'green' | 'gold';
  kind: 'builtin' | 'custom';
  builtinId?: BuiltinSigilId;
  customId?: string;
  hebrewChar?: string;
}

function drawBuiltinSigil(
  ctx: CanvasRenderingContext2D,
  id: BuiltinSigilId,
  size: number,
  color: string,
  hebrewChar: string
) {
  const r = size * 0.45;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1, size * 0.028);

  if (id === 'hebrewLetters') {
    ctx.font = `700 ${Math.round(size * 0.72)}px "Cinzel", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hebrewChar, 0, 0);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
    ctx.globalAlpha *= 0.45;
    ctx.stroke();
    return;
  }

  if (id === 'hexagram') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2 + (t === 1 ? Math.PI : 0);
        const px = Math.cos(a) * r * 0.9;
        const py = Math.sin(a) * r * 0.9;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    return;
  }

  if (id === 'pentagram') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= 5; i++) {
      const idx = (i * 2) % 5;
      const a = (idx * 2 * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r * 0.92;
      const py = Math.sin(a) * r * 0.92;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    return;
  }

  if (id === 'flowerOfLife') {
    const cr = r * 0.46;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, cr, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * cr, Math.sin(a) * cr, cr, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }

  if (id === 'metatron') {
    const nodes: Array<[number, number]> = [[0, 0]];
    const r1 = r * 0.44;
    const r2 = r * 0.86;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      nodes.push([Math.cos(a) * r1, Math.sin(a) * r1]);
      nodes.push([Math.cos(a) * r2, Math.sin(a) * r2]);
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        if ((i + j) % 2 === 0 || i === 0) {
          ctx.moveTo(nodes[i][0], nodes[i][1]);
          ctx.lineTo(nodes[j][0], nodes[j][1]);
        }
      }
    }
    ctx.stroke();
    for (const [nx, ny] of nodes) {
      ctx.beginPath();
      ctx.arc(nx, ny, r * 0.11, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }

  if (id === 'sriYantra') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    const scales = [0.9, 0.68, 0.45];
    scales.forEach((sc, idx) => {
      const dir = idx % 2 === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(0, dir * r * sc);
      ctx.lineTo(-r * sc * 0.86, -dir * r * sc * 0.55);
      ctx.lineTo(r * sc * 0.86, -dir * r * sc * 0.55);
      ctx.closePath();
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (id === 'fibonacci') {
    ctx.beginPath();
    const turns = 3.2;
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * turns * Math.PI * 2;
      const rad = (i / steps) * r * 0.95;
      const px = Math.cos(t) * rad;
      const py = Math.sin(t) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
    ctx.globalAlpha *= 0.45;
    ctx.stroke();
  }
}

function drawCustomVectorSigil(
  ctx: CanvasRenderingContext2D,
  sigil: CustomSigil,
  size: number,
  color: string
) {
  if (!sigil.strokes || sigil.strokes.length === 0) return;
  const r = size * 0.48;
  const sym = sigil.symmetry ?? 1;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, size * 0.036);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let s = 0; s < sym; s++) {
    ctx.save();
    ctx.rotate((s * Math.PI * 2) / sym);
    for (const stroke of sigil.strokes) {
      if (stroke.points.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * r, stroke.points[0].y * r);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * r, stroke.points[i].y * r);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}

export const MatrixRainCanvas: React.FC<MatrixRainCanvasProps> = ({
  settings,
  customSigils,
  kliphothMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const settingsRef = useRef(settings);
  const customSigilsRef = useRef(customSigils);
  const kliphothRef = useRef(kliphothMode);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());

  settingsRef.current = settings;
  customSigilsRef.current = customSigils;
  kliphothRef.current = kliphothMode;

  useEffect(() => {
    const cache = imageCacheRef.current;
    for (const sigil of customSigils) {
      if (sigil.kind === 'image' && sigil.imageDataUrl && !cache.has(sigil.id)) {
        const img = new Image();
        img.src = sigil.imageDataUrl;
        cache.set(sigil.id, img);
      }
    }
  }, [customSigils]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dedicated offscreen buffer keeps Matrix rain trails crisp without smearing moving sigils
    const rainCanvas = document.createElement('canvas');
    const rainCtx = rainCanvas.getContext('2d');
    if (!rainCtx) return;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const fontSize = 20;
    let columns = Math.ceil(width / fontSize);
    let drops: number[] = [];
    let speeds: number[] = [];
    let floorOffset = 0;
    const fallingSigils: FallingSigil[] = [];

    const initSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      rainCanvas.width = width;
      rainCanvas.height = height;

      columns = Math.ceil(width / fontSize);
      drops = Array.from({ length: columns }, () => Math.random() * (height / fontSize));
      speeds = Array.from({ length: columns }, () => 0.4 + Math.random() * 0.85);
      // Pre-fill pure vantablack background
      rainCtx.fillStyle = '#000000';
      rainCtx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);
    };

    initSize();
    window.addEventListener('resize', initSize);

    const spawnSigil = (startRandomY = false): FallingSigil | null => {
      const s = settingsRef.current;
      const enabledCustom = customSigilsRef.current.filter((c) => c.enabled);
      const enabledBuiltins = (Object.keys(s.builtinSigils) as BuiltinSigilId[]).filter(
        (id) => s.builtinSigils[id]
      );

      if (enabledCustom.length === 0 && enabledBuiltins.length === 0) return null;

      // Bias toward user's custom injected sigils when present so they see them immediately
      const pickCustom =
        enabledCustom.length > 0 && (enabledBuiltins.length === 0 || Math.random() < 0.62);

      const colorTone: 'green' | 'gold' =
        s.colorMode === 'green'
          ? 'green'
          : s.colorMode === 'gold'
            ? 'gold'
            : Math.random() < 0.48
              ? 'gold'
              : 'green';

      const base: FallingSigil = {
        x: 40 + Math.random() * Math.max(100, width - 80),
        y: startRandomY ? Math.random() * height * 0.85 : -60 - Math.random() * 140,
        speed: 0.7 + Math.random() * 1.15,
        size: 32 + Math.random() * 32,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.012,
        alpha: 0.35 + Math.random() * 0.45,
        colorTone,
        kind: pickCustom ? 'custom' : 'builtin',
      };

      if (pickCustom) {
        const chosen = enabledCustom[Math.floor(Math.random() * enabledCustom.length)];
        base.customId = chosen.id;
      } else {
        const chosenId = enabledBuiltins[Math.floor(Math.random() * enabledBuiltins.length)];
        base.builtinId = chosenId;
        base.hebrewChar = HEBREW_22[Math.floor(Math.random() * HEBREW_22.length)];
      }
      return base;
    };

    // Seed initial falling sigils
    for (let i = 0; i < 8; i++) {
      const s = spawnSigil(true);
      if (s) fallingSigils.push(s);
    }

    let lastTime = performance.now();
    let timerId: number | null = null;

    const scheduleNext = () => {
      timerId = window.setTimeout(() => {
        animId = window.requestAnimationFrame(renderFrame);
      }, 65);
    };

    const renderFrame = (now: number) => {
      const elapsed = now - lastTime;
      const dt = Math.min(48, Math.max(16, elapsed)) / 16.67;
      lastTime = now;

      const s = settingsRef.current;
      const isShadow = kliphothRef.current;
      const brightness = s.brightness;
      const speedMul = s.speed;

      // 1. Update vertical Matrix digital rain trails on the offscreen buffer
      rainCtx.fillStyle = isShadow ? 'rgba(6, 0, 4, 0.16)' : 'rgba(0, 0, 0, 0.16)';
      rainCtx.fillRect(0, 0, width, height);

      rainCtx.font = `600 15px monospace`;
      rainCtx.textAlign = 'center';
      rainCtx.textBaseline = 'middle';

      const rainGreen = isShadow ? '#b91c1c' : '#39FF14';
      const rainGold = isShadow ? '#9333ea' : '#FFD700';

      for (let i = 0; i < columns; i++) {
        const prevRow = Math.floor(drops[i]);
        drops[i] += speeds[i] * speedMul * dt * 0.52;
        const currRow = Math.floor(drops[i]);

        if (currRow !== prevRow) {
          const x = i * fontSize + fontSize * 0.5;
          const y = currRow * fontSize;
          if (y > -fontSize && y < height + fontSize) {
            const char = MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)];
            const useGold =
              s.colorMode === 'gold' ||
              (s.colorMode === 'hybrid' && (i % 8 === 0 || Math.random() < 0.08));

            const headAlpha = Math.min(1, 0.78 * brightness);
            rainCtx.fillStyle = useGold
              ? isShadow
                ? `rgba(192, 132, 252, ${headAlpha})`
                : `rgba(255, 215, 0, ${headAlpha})`
              : isShadow
                ? `rgba(239, 68, 68, ${headAlpha * 0.85})`
                : `rgba(57, 255, 20, ${headAlpha})`;

            rainCtx.fillText(char, x, y);
          }
        }

        if (drops[i] * fontSize > height && Math.random() > 0.96) {
          drops[i] = -Math.random() * 10;
        }
      }

      // Composite crisp rain buffer onto main visible canvas (wipes previous sigil frames cleanly)
      ctx.globalAlpha = 1;
      ctx.drawImage(rainCanvas, 0, 0);

      // 2. 3D Perspective Matrix Floor Grid at bottom of screen
      if (s.showFloorGrid) {
        const horizonY = height * 0.76;
        const floorH = height - horizonY;
        const vanishX = width * 0.5;

        const grad = ctx.createLinearGradient(0, horizonY, 0, height);
        if (isShadow) {
          grad.addColorStop(0, 'rgba(127, 29, 29, 0.0)');
          grad.addColorStop(0.35, 'rgba(127, 29, 29, 0.12)');
          grad.addColorStop(1, 'rgba(20, 0, 8, 0.42)');
        } else {
          grad.addColorStop(0, 'rgba(57, 255, 20, 0.0)');
          grad.addColorStop(0.35, 'rgba(57, 255, 20, 0.08)');
          grad.addColorStop(1, 'rgba(0, 18, 6, 0.36)');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, horizonY, width, floorH);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, horizonY, width, floorH);
        ctx.clip();

        floorOffset = (floorOffset + 0.012 * speedMul * dt) % 1;

        ctx.lineWidth = 1;
        // Converging perspective rays
        const rayCount = 24;
        for (let i = -rayCount / 2; i <= rayCount / 2; i++) {
          const bottomX = vanishX + (i / (rayCount / 2)) * (width * 1.15);
          ctx.strokeStyle = isShadow
            ? `rgba(220, 38, 38, ${0.18 * brightness})`
            : `rgba(57, 255, 20, ${0.18 * brightness})`;
          ctx.beginPath();
          ctx.moveTo(vanishX, horizonY);
          ctx.lineTo(bottomX, height + 10);
          ctx.stroke();
        }

        // Receding horizontal grid lines (quadratic perspective spacing)
        const hLines = 12;
        for (let i = 0; i < hLines; i++) {
          const t = (i + floorOffset) / hLines;
          const eased = t * t;
          const y = horizonY + eased * floorH;
          const lineAlpha = Math.min(0.45, (0.08 + eased * 0.34) * brightness);
          ctx.strokeStyle = isShadow
            ? `rgba(239, 68, 68, ${lineAlpha})`
            : `rgba(57, 255, 20, ${lineAlpha})`;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        // Horizon glow seam
        ctx.strokeStyle = isShadow
          ? `rgba(192, 132, 252, ${0.26 * brightness})`
          : `rgba(57, 255, 20, ${0.24 * brightness})`;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(width, horizonY);
        ctx.stroke();

        ctx.restore();
      }

      // 3. Injected Sacred Geometry & Custom Sigils falling in the Matrix
      const targetSigilCount = Math.round((s.sigilDensity / 100) * 26);
      while (fallingSigils.length < targetSigilCount) {
        const next = spawnSigil(false);
        if (!next) break;
        fallingSigils.push(next);
      }
      if (fallingSigils.length > targetSigilCount) {
        fallingSigils.length = targetSigilCount;
      }

      for (let i = fallingSigils.length - 1; i >= 0; i--) {
        const item = fallingSigils[i];
        item.y += item.speed * speedMul * dt * 1.15;
        item.rotation += item.rotSpeed * dt;

        if (item.y > height + item.size) {
          const respawn = spawnSigil(false);
          if (respawn) {
            fallingSigils[i] = respawn;
          } else {
            fallingSigils.splice(i, 1);
          }
          continue;
        }

        const strokeColor = item.colorTone === 'gold' ? rainGold : rainGreen;
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.rotation);
        ctx.globalAlpha = Math.min(0.92, item.alpha * brightness);

        if (item.kind === 'builtin' && item.builtinId) {
          drawBuiltinSigil(ctx, item.builtinId, item.size, strokeColor, item.hebrewChar ?? 'א');
        } else if (item.kind === 'custom' && item.customId) {
          const match = customSigilsRef.current.find((c) => c.id === item.customId && c.enabled);
          if (match) {
            if (match.kind === 'vector') {
              drawCustomVectorSigil(ctx, match, item.size, strokeColor);
            } else if (match.kind === 'image') {
              const img = imageCacheRef.current.get(match.id);
              if (img && img.complete && img.naturalWidth > 0) {
                ctx.drawImage(img, -item.size * 0.5, -item.size * 0.5, item.size, item.size);
              }
            }
          }
        }

        ctx.restore();
      }
      scheduleNext();
    };

    animId = window.requestAnimationFrame(renderFrame);

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', initSize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="matrix-rain-canvas"
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
};
