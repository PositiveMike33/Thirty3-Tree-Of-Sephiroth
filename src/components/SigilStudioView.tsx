import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Flame,
  ImagePlus,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react';
import { generateIntentionSigil, SACRED_9_POINTS } from '../core/engine';
import { BUILTIN_SIGIL_CATALOG } from '../data/sephirothData';
import {
  BuiltinSigilId,
  CustomSigil,
  MatrixColorMode,
  MatrixSettings,
  VectorStroke,
} from '../types/sephiroth';

interface SigilStudioViewProps {
  matrixSettings: MatrixSettings;
  customSigils: CustomSigil[];
  onUpdateMatrixSettings: (patch: Partial<MatrixSettings>) => void;
  onToggleBuiltinSigil: (id: BuiltinSigilId) => void;
  onAddCustomSigil: (sigil: CustomSigil) => void;
  onToggleCustomSigil: (id: string) => void;
  onDeleteCustomSigil: (id: string) => void;
}

async function convertImageToNeonSilhouette(
  file: File,
  colorMode: MatrixColorMode
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format image/SVG invalide.'));
      img.onload = () => {
        const size = 160;
        const offscreen = document.createElement('canvas');
        offscreen.width = size;
        offscreen.height = size;
        const ctx = offscreen.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D indisponible.'));
          return;
        }
        ctx.clearRect(0, 0, size, size);
        const ratio = Math.min((size - 16) / img.width, (size - 16) / img.height);
        const dw = img.width * ratio;
        const dh = img.height * ratio;
        ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);

        const imgData = ctx.getImageData(0, 0, size, size);
        const data = imgData.data;

        const targetR = colorMode === 'gold' ? 255 : 57;
        const targetG = colorMode === 'gold' ? 215 : 255;
        const targetB = colorMode === 'gold' ? 0 : 20;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 20) {
            data[i + 3] = 0;
            continue;
          }
          // Convert both dark-on-transparent and bright-on-dark drawings into luminous neon silhouettes
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const intensity = lum > 0.15 ? Math.min(1, lum * 1.15) : 0.85;
          data[i] = targetR;
          data[i + 1] = targetG;
          data[i + 2] = targetB;
          data[i + 3] = Math.round((a / 255) * intensity * 255);
        }
        ctx.putImageData(imgData, 0, 0);
        resolve(offscreen.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const SigilStudioView: React.FC<SigilStudioViewProps> = ({
  matrixSettings,
  customSigils,
  onUpdateMatrixSettings,
  onToggleBuiltinSigil,
  onAddCustomSigil,
  onToggleCustomSigil,
  onDeleteCustomSigil,
}) => {
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [symmetry, setSymmetry] = useState<1 | 4 | 6 | 8>(6);
  const [strokes, setStrokes] = useState<VectorStroke[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [sigilName, setSigilName] = useState('');
  const [intentionText, setIntentionText] = useState('Clarté souveraine et discipline juste');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const activeStrokeRef = useRef<VectorStroke | null>(null);

  const generatedIntention = generateIntentionSigil(intentionText);

  const redrawPad = (currentStrokes: VectorStroke[], sym: 1 | 4 | 6 | 8) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.45;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#020604';
    ctx.fillRect(0, 0, w, h);

    // Sacred guide circles & symmetry axes
    ctx.strokeStyle = 'rgba(212, 138, 59, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
    ctx.stroke();

    if (sym > 1) {
      ctx.strokeStyle = 'rgba(57, 255, 20, 0.14)';
      for (let i = 0; i < sym; i++) {
        const a = (i * Math.PI * 2) / sym;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.stroke();
      }
    }

    // Strokes with live radial symmetry
    ctx.strokeStyle = matrixSettings.colorMode === 'gold' ? '#FFD700' : '#39FF14';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = matrixSettings.colorMode === 'gold' ? '#FFD700' : '#39FF14';
    ctx.shadowBlur = 10;

    for (let s = 0; s < sym; s++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((s * Math.PI * 2) / sym);
      for (const stroke of currentStrokes) {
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
    ctx.shadowBlur = 0;
  };

  useEffect(() => {
    redrawPad(strokes, symmetry);
  }, [strokes, symmetry, matrixSettings.colorMode]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const r = canvas.width * 0.45;
    return {
      x: (px - canvas.width / 2) / r,
      y: (py - canvas.height / 2) / r,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);
    const newStroke: VectorStroke = { points: [pt, { x: pt.x + 0.002, y: pt.y + 0.002 }] };
    activeStrokeRef.current = newStroke;
    setIsDrawing(true);
    setErrorMsg(null);
    setStrokes((prev) => [...prev, newStroke]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !activeStrokeRef.current) return;
    const pt = getNormalizedPoint(e);
    activeStrokeRef.current.points.push(pt);
    setStrokes((prev) => {
      const next = [...prev];
      next[next.length - 1] = { points: [...activeStrokeRef.current!.points] };
      return next;
    });
  };

  const handlePointerUp = () => {
    setIsDrawing(false);
    activeStrokeRef.current = null;
  };

  const handleInjectVector = () => {
    setErrorMsg(null);
    setFeedback(null);
    if (strokes.length === 0) {
      setErrorMsg('Tracez au moins un trait sur le canevas sacré avant d’injecter.');
      return;
    }
    const cleanName = sigilName.trim();
    if (!cleanName) {
      setErrorMsg('Donnez un nom à votre sigil avant l’injection dans la Matrice.');
      return;
    }

    const created: CustomSigil = {
      id: `sigil-vec-${Date.now()}`,
      name: cleanName,
      kind: 'vector',
      enabled: true,
      createdAt: new Date().toISOString(),
      symmetry,
      strokes: strokes.map((s) => ({ points: [...s.points] })),
    };

    onAddCustomSigil(created);
    if (matrixSettings.sigilDensity < 30) {
      onUpdateMatrixSettings({ sigilDensity: 45 });
    }
    setSigilName('');
    setStrokes([]);
    setFeedback(`Sigil « ${cleanName} » injecté en temps réel dans la pluie Matrix !`);
  };

  const handleInjectIntentionSigil = () => {
    setErrorMsg(null);
    setFeedback(null);
    if (!generatedIntention.isValid || generatedIntention.strokes.length === 0) {
      setErrorMsg(
        'Saisissez une intention contenant au moins une consonne pour générer un tracé sacré.'
      );
      return;
    }
    const label =
      intentionText.trim().slice(0, 32) ||
      `Intention ${generatedIntention.consonants.join('')}`;
    const created: CustomSigil = {
      id: `sigil-intent-${Date.now()}`,
      name: label,
      kind: 'vector',
      enabled: true,
      createdAt: new Date().toISOString(),
      symmetry: 1,
      strokes: generatedIntention.strokes,
    };
    onAddCustomSigil(created);
    if (matrixSettings.sigilDensity < 30) {
      onUpdateMatrixSettings({ sigilDensity: 45 });
    }
    setFeedback(
      `Sigil d'intention « ${label} » (${generatedIntention.consonants.join('·')}) injecté en 1 clic dans la Matrice !`
    );
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setFeedback(null);

    if (!file.type.includes('png') && !file.type.includes('svg')) {
      setErrorMsg('Veuillez importer un fichier .svg ou .png uniquement.');
      return;
    }

    try {
      const silhouetteUrl = await convertImageToNeonSilhouette(file, matrixSettings.colorMode);
      const baseName = file.name.replace(/\.(svg|png)$/i, '').slice(0, 28) || 'Sigil Importé';
      onAddCustomSigil({
        id: `sigil-img-${Date.now()}`,
        name: baseName,
        kind: 'image',
        enabled: true,
        createdAt: new Date().toISOString(),
        imageDataUrl: silhouetteUrl,
      });
      if (matrixSettings.sigilDensity < 30) {
        onUpdateMatrixSettings({ sigilDensity: 45 });
      }
      setFeedback(`Silhouette néon « ${baseName} » convertie et injectée dans la Matrice.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur de conversion du fichier.');
    }
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#39FF14]/20 pb-2.5">
        <div>
          <h2 className="text-lg font-bold tracking-wide gold-title-glow font-display">
            Studio Sigils Matrix — Injecteur Temps Réel
          </h2>
          <p className="text-xs text-[#D48A3B]">
            Dessinez vos propres sigils vectoriels, importez un SVG/PNG ou activez la géométrie sacrée dans la pluie Matrix.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-[#39FF14]">
          <span>Densité : {matrixSettings.sigilDensity}%</span>
          <span className="text-zinc-600">|</span>
          <span>Actifs : {customSigils.filter((s) => s.enabled).length} perso</span>
        </div>
      </div>

      {/* Algorithmic Intention Sigil Generator (9-Point Sacred Circle) */}
      <div className="cockpit-glass rounded-xl border border-[#FFD700]/45 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFD700] flex items-center gap-1.5">
            <Wand2 className="w-3.5 h-3.5 text-[#39FF14]" />
            Générateur Algorithmique de Sigils par Intention (Cercle à 9 Points)
          </h3>
          <span className="text-[10px] font-mono text-zinc-400">
            Suppression auto voyelles + doublons → géométrie pythagoricienne 1–9
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_210px] gap-3.5 items-center">
          <div className="space-y-2.5 min-w-0">
            <div className="space-y-1">
              <label htmlFor="sigil-intention-input" className="block text-[11px] font-medium text-zinc-300">
                Intention
              </label>
              <input
                id="sigil-intention-input"
                type="text"
                value={intentionText}
                onChange={(e) => {
                  setIntentionText(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Ex : Maîtrise intérieure, calme et abondance juste"
                className="w-full min-w-0 rounded-md border border-[#FFD700]/45 bg-black/85 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-[#39FF14]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="rounded-md border border-zinc-800 bg-black/75 px-2.5 py-1.5">
                <div className="text-[10px] text-zinc-500">CONSONNES UNIQUES</div>
                <div
                  data-testid="intention-consonants"
                  className="text-[#39FF14] font-bold tracking-widest mt-0.5 break-all"
                >
                  {generatedIntention.consonants.length > 0
                    ? generatedIntention.consonants.join(' · ')
                    : '—'}
                </div>
              </div>
              <div className="rounded-md border border-zinc-800 bg-black/75 px-2.5 py-1.5">
                <div className="text-[10px] text-zinc-500">TRAJECTOIRE (1–9)</div>
                <div
                  data-testid="intention-sequence"
                  className="text-[#FFD700] font-bold mt-0.5 break-all"
                >
                  {generatedIntention.pointSequence.length > 0
                    ? generatedIntention.pointSequence.join(' → ')
                    : '—'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleInjectIntentionSigil}
                disabled={!generatedIntention.isValid}
                className="flex-1 min-w-[200px] px-3 py-2 rounded-md bg-[#FFD700] hover:bg-[#ffe14d] disabled:opacity-40 text-black font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                Injecter en 1 clic dans la Matrice
              </button>
              <button
                type="button"
                disabled={!generatedIntention.isValid}
                onClick={() => {
                  setSymmetry(1);
                  setStrokes(generatedIntention.strokes);
                  setSigilName(intentionText.trim().slice(0, 28));
                  setFeedback('Tracé chargé dans le Mini-Canvas pour retouche libre.');
                }}
                className="px-3 py-2 rounded-md border border-zinc-700 bg-black/80 hover:border-[#39FF14] hover:text-[#39FF14] disabled:opacity-40 text-zinc-300 text-xs font-medium transition-colors"
              >
                Éditer sur le Pad
              </button>
            </div>
          </div>

          {/* 9-Point Sacred Circle Vector Preview */}
          <div className="flex justify-center">
            <svg
              viewBox="-120 -120 240 240"
              data-testid="intention-9point-svg"
              aria-label="Aperçu du sigil généré sur le cercle sacré à 9 points"
              className="w-[196px] h-[196px] rounded-xl border border-[#D48A3B]/45 bg-[#020604]"
            >
              {/* Outer & inner sacred wheel rings */}
              <circle r="96" fill="none" stroke="rgba(212, 138, 59, 0.42)" strokeWidth="1.2" />
              <circle r="80" fill="none" stroke="rgba(57, 255, 20, 0.2)" strokeWidth="0.8" strokeDasharray="3 4" />
              <circle r="36" fill="none" stroke="rgba(212, 138, 59, 0.16)" strokeWidth="0.7" />

              {/* 9 numbered wheel nodes */}
              {SACRED_9_POINTS.map((pt) => {
                const px = pt.x * 100;
                const py = pt.y * 100;
                const lx = pt.x * 124;
                const ly = pt.y * 124;
                const active = generatedIntention.pointSequence.includes(pt.index);
                return (
                  <g key={pt.index}>
                    <line
                      x1="0"
                      y1="0"
                      x2={px}
                      y2={py}
                      stroke="rgba(212, 138, 59, 0.1)"
                      strokeWidth="0.7"
                    />
                    <circle
                      cx={px}
                      cy={py}
                      r={active ? 4.5 : 2.6}
                      fill={active ? '#FFD700' : '#18181b'}
                      stroke={active ? '#39FF14' : '#71717a'}
                      strokeWidth="1"
                    />
                    <text
                      x={lx}
                      y={ly + 3.5}
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="9"
                      fontWeight="700"
                      fill={active ? '#FFD700' : '#71717a'}
                    >
                      {pt.index}
                    </text>
                  </g>
                );
              })}

              {/* Generated Algorithmic Sigil Strokes */}
              {generatedIntention.strokes.map((stroke, sIdx) => (
                <polyline
                  key={sIdx}
                  fill="none"
                  stroke={matrixSettings.colorMode === 'gold' ? '#FFD700' : '#39FF14'}
                  strokeWidth={sIdx === 0 ? 2.6 : 1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={stroke.points.map((p) => `${(p.x * 100).toFixed(1)},${(p.y * 100).toFixed(1)}`).join(' ')}
                />
              ))}
            </svg>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Left: Freehand Vector Sigil Maker & Image Upload */}
        <div className="cockpit-glass rounded-xl border border-[#39FF14]/35 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFD700] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Mini-Canvas Sigil Maker (Vectoriel)
            </h3>
            <div className="flex items-center gap-1" role="group" aria-label="Symétrie radiale">
              {([1, 4, 6, 8] as const).map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setSymmetry(sym)}
                  className={`px-2 py-0.5 text-[11px] font-mono rounded border transition-colors ${
                    symmetry === sym
                      ? 'border-[#39FF14] bg-[#39FF14]/20 text-[#39FF14]'
                      : 'border-zinc-700 bg-black/60 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {sym}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center">
            <canvas
              ref={drawCanvasRef}
              width={260}
              height={260}
              data-testid="sigil-draw-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="rounded-lg border border-[#D48A3B]/45 cursor-crosshair touch-none shadow-[0_0_20px_rgba(57,255,20,0.12)]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStrokes((prev) => prev.slice(0, -1))}
              disabled={strokes.length === 0}
              className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border border-zinc-700 bg-black/70 text-zinc-300 hover:border-zinc-500 disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Annuler trait
            </button>
            <button
              type="button"
              onClick={() => setStrokes([])}
              disabled={strokes.length === 0}
              className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border border-zinc-700 bg-black/70 text-zinc-300 hover:border-red-500/50 hover:text-red-300 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Effacer
            </button>
          </div>

          <div className="space-y-2">
            <label htmlFor="sigil-name-input" className="block text-[11px] text-zinc-400">
              Nom du sigil personnel
            </label>
            <input
              id="sigil-name-input"
              type="text"
              value={sigilName}
              onChange={(e) => setSigilName(e.target.value)}
              placeholder="Ex : Sceau de Tiferet"
              className="w-full min-w-0 rounded-md border border-[#39FF14]/35 bg-black/80 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-[#39FF14]"
            />
            <button
              type="button"
              onClick={handleInjectVector}
              className="w-full px-3 py-2 rounded-md bg-[#39FF14] text-black font-bold text-xs hover:bg-[#52ff33] transition-colors flex items-center justify-center gap-1.5"
            >
              <Flame className="w-3.5 h-3.5 shrink-0" />
              Injecter dans la Matrice
            </button>
          </div>

          {/* Local SVG/PNG Upload */}
          <div className="pt-2 border-t border-zinc-800/80">
            <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-dashed border-[#D48A3B]/50 bg-black/60 hover:border-[#FFD700] cursor-pointer transition-colors">
              <span className="flex items-center gap-2 text-xs text-[#FFD700]">
                <ImagePlus className="w-4 h-4 shrink-0" />
                Importer un sigil personnel (.svg ou .png)
              </span>
              <span className="text-[11px] font-mono text-zinc-400">Silhouette néon auto</span>
              <input
                type="file"
                accept=".svg,.png,image/svg+xml,image/png"
                onChange={handleUploadFile}
                className="sr-only"
              />
            </label>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs text-red-400 bg-red-950/40 border border-red-500/40 rounded px-2.5 py-1.5">
              {errorMsg}
            </p>
          )}
          {feedback && (
            <p role="status" className="text-xs text-[#39FF14] bg-[#39FF14]/10 border border-[#39FF14]/40 rounded px-2.5 py-1.5">
              {feedback}
            </p>
          )}
        </div>

        {/* Right: Live Matrix Controls + Built-in Sacred Geometry Library + Injected List */}
        <div className="space-y-3.5">
          {/* Live Controls */}
          <div className="cockpit-glass rounded-xl border border-[#D48A3B]/40 p-3.5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFD700] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              Contrôles Live de la Pluie Matrix
            </h3>

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="matrix-speed">Vitesse de la pluie</label>
                  <span className="font-mono tabular-nums text-[#39FF14]">{matrixSettings.speed.toFixed(1)}x</span>
                </div>
                <input
                  id="matrix-speed"
                  type="range"
                  min={0.3}
                  max={2.5}
                  step={0.1}
                  value={matrixSettings.speed}
                  onChange={(e) => onUpdateMatrixSettings({ speed: Number(e.target.value) })}
                  className="w-full accent-[#39FF14]"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="matrix-density">Densité des sigils injectés</label>
                  <span className="font-mono tabular-nums text-[#39FF14]">{matrixSettings.sigilDensity}%</span>
                </div>
                <input
                  id="matrix-density"
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={matrixSettings.sigilDensity}
                  onChange={(e) => onUpdateMatrixSettings({ sigilDensity: Number(e.target.value) })}
                  className="w-full accent-[#39FF14]"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="matrix-brightness">Luminosité globale</label>
                  <span className="font-mono tabular-nums text-[#FFD700]">
                    {Math.round(matrixSettings.brightness * 100)}%
                  </span>
                </div>
                <input
                  id="matrix-brightness"
                  type="range"
                  min={0.3}
                  max={1.5}
                  step={0.05}
                  value={matrixSettings.brightness}
                  onChange={(e) => onUpdateMatrixSettings({ brightness: Number(e.target.value) })}
                  className="w-full accent-[#FFD700]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-zinc-300">Spectre chromatique</span>
                <div className="flex items-center gap-1" role="group" aria-label="Couleur Matrix">
                  {(
                    [
                      { id: 'green', label: 'Vert Matrix' },
                      { id: 'gold', label: 'Or Sacré' },
                      { id: 'hybrid', label: 'Hybride' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateMatrixSettings({ colorMode: opt.id })}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                        matrixSettings.colorMode === opt.id
                          ? 'border-[#39FF14] bg-[#39FF14]/20 text-[#39FF14]'
                          : 'border-zinc-700 bg-black/70 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="text-zinc-300">Sol Matrix en perspective 3D</span>
                <input
                  type="checkbox"
                  checked={matrixSettings.showFloorGrid}
                  onChange={(e) => onUpdateMatrixSettings({ showFloorGrid: e.target.checked })}
                  className="accent-[#39FF14] w-4 h-4"
                />
              </label>
            </div>
          </div>

          {/* Built-in Sacred Geometry Library */}
          <div className="cockpit-glass rounded-xl border border-[#39FF14]/30 p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">
              Bibliothèque Intégrée (7 Géométries Sacrées)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {BUILTIN_SIGIL_CATALOG.map((item) => {
                const active = matrixSettings.builtinSigils[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleBuiltinSigil(item.id)}
                    aria-pressed={active}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-[#39FF14]/70 bg-[#39FF14]/10 text-zinc-100'
                        : 'border-zinc-800 bg-black/60 text-zinc-500 hover:border-zinc-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate flex items-center gap-1.5">
                        <span className={active ? 'text-[#FFD700]' : 'text-zinc-600'}>{item.symbol}</span>
                        <span>{item.name}</span>
                      </div>
                      <div className="text-[10px] text-zinc-500 truncate">{item.subtitle}</div>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ml-2 shrink-0 ${
                        active ? 'bg-[#39FF14]/20 text-[#39FF14]' : 'bg-zinc-900 text-zinc-500'
                      }`}
                    >
                      {active ? 'ON' : 'OFF'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom User Sigils */}
          <div className="cockpit-glass rounded-xl border border-zinc-800 p-3.5 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">
              Mes Sigils Injectés ({customSigils.length})
            </h3>
            {customSigils.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Aucun sigil personnel injecté pour le moment. Dessinez un sigil à gauche ou importez un fichier SVG/PNG.
              </p>
            ) : (
              <ul className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {customSigils.map((sigil) => (
                  <li
                    key={sigil.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-800 bg-black/70"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {sigil.kind === 'image' && sigil.imageDataUrl ? (
                        <img
                          src={sigil.imageDataUrl}
                          alt={sigil.name}
                          className="w-7 h-7 object-contain rounded bg-black border border-[#39FF14]/30"
                        />
                      ) : (
                        <span className="w-7 h-7 rounded bg-black border border-[#FFD700]/40 flex items-center justify-center text-[10px] font-mono text-[#FFD700]">
                          {sigil.symmetry ?? 1}x
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-zinc-100 truncate">{sigil.name}</div>
                        <div className="text-[10px] font-mono text-zinc-500">
                          {sigil.kind === 'vector' ? 'Vectoriel' : 'Image Néon'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleCustomSigil(sigil.id)}
                        aria-label={`${sigil.enabled ? 'Masquer' : 'Afficher'} le sigil ${sigil.name}`}
                        className="p-1.5 rounded border border-zinc-700 text-zinc-300 hover:border-[#39FF14] hover:text-[#39FF14]"
                      >
                        {sigil.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomSigil(sigil.id)}
                        aria-label={`Supprimer le sigil ${sigil.name}`}
                        className="p-1.5 rounded border border-zinc-700 text-zinc-400 hover:border-red-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
