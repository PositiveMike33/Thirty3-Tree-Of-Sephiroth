import React, { useState } from 'react';
import { Flame, Layers, Sparkles } from 'lucide-react';
import {
  countDaatPrerequisitesMet,
  getSphereStatus,
  isDaatUnlocked,
  isPathIlluminated,
} from '../core/engine';
import { PATHS_22, SEPHIROTH_DEFINITIONS, SEPHIROTH_MAP } from '../data/sephirothData';
import {
  CentralTab,
  NavSection,
  PillarBalance,
  SphereCode,
  SphereProgress,
} from '../types/sephiroth';
import { SacredCrowSvg } from './SacredCrowSvg';

interface TreeOfLifeGraphProps {
  selectedSphere: SphereCode;
  prioritySphere: SphereCode;
  onSelectSphere: (code: SphereCode) => void;
  progress: Record<SphereCode, SphereProgress>;
  pillarBalance: PillarBalance;
  activeTab: CentralTab;
  onChangeTab: (tab: CentralTab) => void;
  onNavigate: (section: NavSection) => void;
  rightPanelMode: 'sphere' | 'synthesis';
  onToggleSynthesis: () => void;
  onOpenSpherePanel: () => void;
}

/**
 * Computes the exact jewel-colored neon beam matching the reference Metatron universe:
 * - Upper Kether/Daat crown connectors: Luminous Emerald-Teal & Electric Cyan
 * - Mid-upper Binah/Geburah/Chesed/Chokhmah connectors: Electric Cyan, Violet, & Fiery Orange
 * - Lower Hod/Tiferet/Netzach/Yesod connectors: Vibrant Crimson-Rose & Electric Magenta
 * - Bottom convergence into Malkuth: Blazing Neon Matrix Green (#39FF14)
 */
function getReferenceBeamColor(from: SphereCode, to: SphereCode, kliphothMode: boolean): string {
  if (kliphothMode) return '#ef4444';
  const pair = `${from}-${to}`;
  if (from === 'MA' || to === 'MA' || pair === 'YE-MA' || pair === 'TI-YE') {
    return '#39FF14';
  }
  if (from === 'KE' || to === 'KE') {
    return '#2dd4bf'; // Emerald-teal top crown beams
  }
  if (from === 'HO' || to === 'HO') {
    if (from === 'BI' || to === 'BI') return '#f43f5e';
    return '#ec4899'; // Crimson-rose / magenta lower left beams
  }
  if (from === 'NE' || to === 'NE') {
    if (from === 'CH' || to === 'CH') return '#f97316';
    return '#ec4899'; // Magenta lower right beams
  }
  if (from === 'CH' || to === 'CH') {
    return '#fb923c'; // Orange upper right
  }
  if (from === 'CS' || to === 'CS') {
    return '#a78bfa'; // Amethyst violet
  }
  return '#38bdf8'; // Electric cyan-blue upper lattice
}

/**
 * Exact Metatron-network badge placement per sphere so 2-line translucent cards
 * frame every Sephirah cleanly like the reference screenshots and NEVER cover
 * the upturned golden wings or the crimson "ASCENDED 33" emblem.
 */
function getBadgeOffset(code: SphereCode): { dx: number; dy: number } {
  switch (code) {
    case 'KE':
      return { dx: 84, dy: 0 }; // Right of top emerald Kether orb
    case 'BI':
      return { dx: 0, dy: -44 }; // Above upper-left Binah orb
    case 'DA':
      return { dx: 0, dy: -42 }; // Above upper-center Da'at orb
    case 'CH':
      return { dx: 0, dy: -44 }; // Above upper-right Chokhmah orb
    case 'GE':
      return { dx: -76, dy: -26 }; // Upper-left of Geburah (clear of upturned left wing)
    case 'CS':
      return { dx: 76, dy: -26 }; // Upper-right of Chesed (clear of upturned right wing)
    case 'TI':
      return { dx: 84, dy: 2 }; // Right of solar heart Tiferet orb (clear of "33" & Yesod)
    case 'HO':
      return { dx: 0, dy: 44 }; // Below lower-left Hod orb
    case 'NE':
      return { dx: 0, dy: 44 }; // Below lower-right Netzach orb
    case 'YE':
      return { dx: 0, dy: 42 }; // Below foundation Yesod orb
    case 'MA':
      return { dx: 0, dy: 44 }; // Below blazing green Malkuth orb
    default:
      return { dx: 0, dy: 42 };
  }
}

export const TreeOfLifeGraph: React.FC<TreeOfLifeGraphProps> = ({
  selectedSphere,
  prioritySphere,
  onSelectSphere,
  progress,
  pillarBalance,
  activeTab,
  onChangeTab,
  onNavigate,
  rightPanelMode,
  onToggleSynthesis,
  onOpenSpherePanel,
}) => {
  const [hoveredPathId, setHoveredPathId] = useState<number | null>(null);
  const kliphothMode = activeTab === 'kliphoth';
  const convergenceMode = activeTab === 'convergence';
  const daatOpen = isDaatUnlocked(progress);
  const daatPrereqsMet = countDaatPrerequisitesMet(progress);

  const selectedDef = SEPHIROTH_MAP[selectedSphere];
  const illuminatedCount = PATHS_22.filter((p) => isPathIlluminated(p, progress)).length;
  const hoveredPath = hoveredPathId ? PATHS_22.find((p) => p.id === hoveredPathId) ?? null : null;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header Zone */}
      <div className="shrink-0 px-4 pt-2.5 pb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-wide font-display gold-title-glow leading-tight">
            {kliphothMode ? 'Miroir des Kliphoth' : 'Graphe & Score'}
          </h1>
          <p className="text-xs text-[#D48A3B]">
            {kliphothMode
              ? 'Cartographie des 10 Ombres fonctionnelles & Alchimie Tikkoun'
              : "Topologie vivante des Sephiroth & Ratio d'Évolution 5:1"}
          </p>
        </div>

        {/* 3 Quick Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('studio-sigils')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#39FF14]/45 bg-black/75 hover:bg-[#39FF14]/15 text-[11px] font-medium text-[#39FF14] transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" />
            Sigils Matrix
          </button>
          <button
            type="button"
            onClick={() => onChangeTab(kliphothMode ? 'sephiroth' : 'kliphoth')}
            aria-pressed={kliphothMode}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap ${
              kliphothMode
                ? 'border-red-500 bg-red-950/70 text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                : 'border-red-500/45 bg-black/75 text-red-400 hover:bg-red-950/40'
            }`}
          >
            <Flame className="w-3 h-3" />
            Mode Kliphoth
          </button>
          <button
            type="button"
            onClick={onToggleSynthesis}
            aria-pressed={rightPanelMode === 'synthesis'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap ${
              rightPanelMode === 'synthesis'
                ? 'border-[#39FF14] bg-[#39FF14]/20 text-[#39FF14] shadow-[0_0_12px_rgba(57,255,20,0.35)]'
                : 'border-[#D48A3B]/65 bg-black/75 hover:border-[#FFD700] text-[#FFD700]'
            }`}
          >
            <Layers className="w-3 h-3" />
            Synthèse
          </button>
        </div>
      </div>

      {/* 3 Horizontal Tabs */}
      <div
        role="tablist"
        aria-label="Vues du graphe sacré"
        className="shrink-0 px-4 flex items-center gap-1 border-b border-[#39FF14]/20 overflow-x-auto no-scrollbar"
      >
        {(
          [
            { id: 'sephiroth', label: 'Arbre des Sephiroth (10+1)' },
            { id: 'kliphoth', label: 'Miroir des Kliphoth (Ombre)' },
            { id: 'convergence', label: `Convergence & 22 Sentiers (${illuminatedCount}/22)` },
          ] as const
        ).map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onChangeTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                isSelected
                  ? tab.id === 'kliphoth'
                    ? 'border-red-500 text-red-300 bg-red-950/30'
                    : 'border-[#39FF14] text-[#39FF14] bg-[#39FF14]/10'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Interactive SVG Sacred Graph Stage */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center p-1.5 overflow-hidden">
        {/* Top-right floating pill: Fiches (11) · [CODE] (exact reference style) + Da'at indicator */}
        <div className="absolute top-2.5 right-3 z-10 flex items-center gap-2">
          {!daatOpen && (
            <div className="hidden xl:block px-2 py-1 rounded-md border border-purple-500/40 bg-black/85 text-[10px] font-mono text-purple-300 pointer-events-none">
              Da&apos;at : {daatPrereqsMet}/7 ≥ 7.0
            </div>
          )}
          <button
            type="button"
            onClick={onOpenSpherePanel}
            data-testid="fiches-pill"
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg border text-[11px] font-mono font-semibold transition-colors ${
              kliphothMode
                ? 'border-red-500/65 bg-red-950/85 text-red-100 hover:border-red-400'
                : 'border-[#2dd4bf]/60 bg-[#020c0a]/90 text-zinc-100 hover:border-[#39FF14] shadow-[0_0_12px_rgba(45,212,191,0.18)]'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor: kliphothMode ? '#ef4444' : '#2dd4bf',
                boxShadow: kliphothMode ? '0 0 8px #ef4444' : '0 0 8px #2dd4bf',
              }}
            />
            <span>Fiches (11) · {selectedDef.code}</span>
          </button>
        </div>

        {/* Hovered path info overlay in Convergence mode */}
        {hoveredPath && (
          <div className="absolute bottom-3 left-3 z-10 max-w-xs px-3 py-2 rounded-lg border border-[#FFD700]/60 bg-black/95 text-xs pointer-events-none">
            <div className="flex items-center gap-2 font-bold text-[#FFD700]">
              <span className="text-base">{hoveredPath.hebrewLetter}</span>
              <span>
                Sentier {hoveredPath.id} — {hoveredPath.letterName} ({hoveredPath.from} ↔ {hoveredPath.to})
              </span>
            </div>
            <div className="text-[11px] text-[#39FF14] mt-0.5">
              {hoveredPath.archetype} · {hoveredPath.elementOrPlanet}
            </div>
            <p className="text-[11px] text-zinc-300 mt-1">{hoveredPath.meaning}</p>
          </div>
        )}

        <svg
          viewBox="0 0 640 760"
          data-testid="tree-of-life-svg"
          data-mode={activeTab}
          data-selected={selectedSphere}
          data-priority={prioritySphere}
          className="w-full h-full max-w-[680px] max-h-full overflow-visible"
          role="img"
          aria-label="Graphe interactif de l'Arbre des Sephiroth et des 22 Sentiers"
        >
          <defs>
            <linearGradient id="inspectorBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={kliphothMode ? '#ef4444' : '#22d3ee'} stopOpacity="0.95" />
              <stop offset="60%" stopColor={kliphothMode ? '#c084fc' : '#39FF14'} stopOpacity="0.88" />
              <stop offset="100%" stopColor={kliphothMode ? '#ef4444' : '#39FF14'} stopOpacity="1" />
            </linearGradient>

            {/* 3D Glossy Crystal Sphere Gradients (matching reference orbs 1:1) */}
            {SEPHIROTH_DEFINITIONS.map((sphere) => {
              const baseColor = kliphothMode
                ? sphere.isHidden
                  ? '#a855f7'
                  : '#dc2626'
                : sphere.color;
              return (
                <radialGradient
                  key={`orb-grad-${sphere.code}`}
                  id={`orb3d-${sphere.code}`}
                  cx="35%"
                  cy="28%"
                  r="72%"
                >
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
                  <stop offset="22%" stopColor={baseColor} stopOpacity="0.98" />
                  <stop offset="72%" stopColor={baseColor} stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#05080a" stopOpacity="0.96" />
                </radialGradient>
              );
            })}
          </defs>

          {/* 1. Reference Golden Metatron Universe + Transparent Gilded Crow & Crimson-Gold THIRTY3 */}
          <SacredCrowSvg kliphothMode={kliphothMode} />

          {/* 2. The 22 Vibrant Multi-Colored Luminous Metatron Paths */}
          <g>
            {PATHS_22.map((p) => {
              const from = SEPHIROTH_MAP[p.from];
              const to = SEPHIROTH_MAP[p.to];
              const illuminated = isPathIlluminated(p, progress);
              const touchesSelected = p.from === selectedSphere || p.to === selectedSphere;
              const isHovered = hoveredPathId === p.id;
              const beamColor = getReferenceBeamColor(p.from, p.to, kliphothMode);

              const strokeWidth = isHovered
                ? 3.8
                : illuminated
                  ? convergenceMode
                    ? 3.2
                    : 2.6
                  : touchesSelected
                    ? 2.2
                    : 1.5;

              const midX = (from.x + to.x) / 2;
              const midY = (from.y + to.y) / 2;

              return (
                <g
                  key={p.id}
                  onMouseEnter={() => setHoveredPathId(p.id)}
                  onMouseLeave={() => setHoveredPathId(null)}
                  className={convergenceMode ? 'cursor-pointer' : undefined}
                >
                  {/* Soft neon bloom outer stroke */}
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={beamColor}
                    strokeWidth={strokeWidth + 4}
                    strokeOpacity={illuminated ? 0.22 : touchesSelected ? 0.16 : 0.08}
                    strokeLinecap="round"
                  />
                  {/* Crisp luminous core beam */}
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={beamColor}
                    strokeWidth={strokeWidth}
                    strokeOpacity={illuminated ? 0.92 : touchesSelected ? 0.78 : 0.48}
                    strokeLinecap="round"
                    className={illuminated ? 'animate-path-pulse' : undefined}
                  />
                  {/* Luminous Metatron energy pulse node along active paths (matching reference glowing dots) */}
                  {illuminated && !convergenceMode && (
                    <g className="pointer-events-none">
                      <circle
                        cx={from.x + (to.x - from.x) * 0.36}
                        cy={from.y + (to.y - from.y) * 0.36}
                        r="6"
                        fill={beamColor}
                        fillOpacity="0.32"
                      />
                      <circle
                        cx={from.x + (to.x - from.x) * 0.36}
                        cy={from.y + (to.y - from.y) * 0.36}
                        r="2.6"
                        fill="#ffffff"
                        fillOpacity="0.95"
                      />
                    </g>
                  )}
                  {convergenceMode && (
                    <line
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke="transparent"
                      strokeWidth="12"
                    />
                  )}
                  {convergenceMode && (
                    <g transform={`translate(${midX}, ${midY})`}>
                      <circle
                        r="10"
                        fill="#020704"
                        stroke={illuminated ? '#FFD700' : beamColor}
                        strokeWidth={isHovered ? 1.8 : 1.1}
                        strokeOpacity={illuminated ? 0.95 : 0.7}
                      />
                      <text
                        y="3.5"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill={illuminated ? '#FFD700' : '#f4f4f5'}
                      >
                        {p.hebrewLetter}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>

          {/* 3. Dynamic Cyan/Emerald Energy Beam pointing from Selected Sphere -> Right Inspector Panel */}
          <g data-testid="inspector-beam" className="pointer-events-none">
            <line
              x1={selectedDef.x + 25}
              y1={selectedDef.y}
              x2="655"
              y2={Math.max(115, Math.min(645, selectedDef.y))}
              stroke={kliphothMode ? '#ef4444' : '#22d3ee'}
              strokeWidth="6"
              strokeOpacity="0.22"
            />
            <line
              x1={selectedDef.x + 25}
              y1={selectedDef.y}
              x2="655"
              y2={Math.max(115, Math.min(645, selectedDef.y))}
              stroke="url(#inspectorBeamGrad)"
              strokeWidth="2.2"
              strokeDasharray="6 3"
            />
            <polygon
              points={`655,${Math.max(115, Math.min(645, selectedDef.y))} 645,${Math.max(115, Math.min(645, selectedDef.y)) - 5} 645,${Math.max(115, Math.min(645, selectedDef.y)) + 5}`}
              fill={kliphothMode ? '#ef4444' : '#39FF14'}
            />
          </g>

          {/* 4. The 10+1 Glossy 3D Kabbalah Spheres */}
          <g>
            {SEPHIROTH_DEFINITIONS.map((sphere) => {
              const prog = progress[sphere.code];
              const score = prog?.score ?? 0;
              const status = getSphereStatus(sphere.code, progress, pillarBalance);
              const isSelected = selectedSphere === sphere.code;
              const isPriority = prioritySphere === sphere.code;
              const isHiddenDaat = Boolean(sphere.isHidden);
              const orbColor = kliphothMode
                ? isHiddenDaat
                  ? '#a855f7'
                  : '#ef4444'
                : sphere.color;

              const labelName = kliphothMode ? sphere.kliphahName : sphere.name;
              const badgeOffset = getBadgeOffset(sphere.code);
              const metaLine = `${score.toFixed(1)}/10 · ${status}`;
              const cardWidth = Math.max(
                94,
                Math.min(138, Math.max(labelName.length * 7.2, metaLine.length * 5.8) + 20)
              );

              return (
                <g
                  key={sphere.code}
                  transform={`translate(${sphere.x}, ${sphere.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Sélectionner la sphère ${sphere.name} (${sphere.code}) — Score ${score.toFixed(1)} sur 10, statut ${status}${isPriority ? ' — Priorité Synthèse' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectSphere(sphere.code)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectSphere(sphere.code);
                    }
                  }}
                  className="cursor-pointer focus:outline-none group"
                >
                  {/* Signature Metatron Outer Translucent Concentric Ring around every Sphere (exact reference look) */}
                  <circle
                    r={isHiddenDaat ? 40 : 46}
                    fill="none"
                    stroke={kliphothMode ? '#ef4444' : '#f2c65e'}
                    strokeWidth="1.05"
                    strokeOpacity={isSelected ? 0.52 : 0.24}
                    className="pointer-events-none"
                  />
                  <circle
                    r={isHiddenDaat ? 33 : 37}
                    fill="none"
                    stroke={orbColor}
                    strokeWidth="0.9"
                    strokeOpacity={isSelected ? 0.65 : 0.28}
                    className="pointer-events-none"
                  />

                  {/* Animated Double Golden Focus Halo around the Priority Sphere recommended by Synthesis */}
                  {isPriority && (
                    <g data-testid="priority-gold-halo" className="pointer-events-none">
                      <circle
                        r="50"
                        fill="#FFD700"
                        fillOpacity="0.09"
                        className="animate-gold-pulse"
                      />
                      <g className="animate-gold-orbit">
                        <circle
                          r="45"
                          fill="none"
                          stroke="#FFD700"
                          strokeWidth="2.2"
                          strokeDasharray="10 6"
                          strokeOpacity="0.95"
                        />
                      </g>
                      <circle
                        r="36"
                        fill="none"
                        stroke="#FFD700"
                        strokeWidth="1.9"
                        strokeOpacity="0.92"
                        className="animate-gold-pulse"
                      />
                    </g>
                  )}

                  {/* Selected Sphere Dashed Luminous Emerald Ring (matching reference VO/REA focus halo) */}
                  {isSelected && (
                    <>
                      <circle
                        r="41"
                        fill={kliphothMode ? '#ef4444' : '#39FF14'}
                        fillOpacity="0.1"
                      />
                      <circle
                        r="34"
                        fill="none"
                        stroke={kliphothMode ? '#ef4444' : '#4ade80'}
                        strokeWidth="2.2"
                        strokeDasharray="7 5"
                      />
                    </>
                  )}

                  {/* Multi-layer Radial Ambient Aura */}
                  <circle
                    r={isHiddenDaat ? 28 : 32}
                    fill={orbColor}
                    fillOpacity={isHiddenDaat && !daatOpen ? 0.08 : isSelected ? 0.28 : 0.18}
                  />
                  <circle
                    r={isHiddenDaat ? 24 : 27}
                    fill={orbColor}
                    fillOpacity={isHiddenDaat && !daatOpen ? 0.12 : isSelected ? 0.36 : 0.24}
                  />

                  {/* Outer Glossy Rim Ring */}
                  <circle
                    r={isHiddenDaat ? 22 : 24.5}
                    fill="#04080a"
                    stroke={orbColor}
                    strokeWidth={isSelected ? 3.2 : 2.4}
                    strokeDasharray={isHiddenDaat && !daatOpen ? '4 4' : undefined}
                  />

                  {/* 3D Crystal Sphere Body */}
                  <circle
                    r={isHiddenDaat ? 18.5 : 21}
                    fill={`url(#orb3d-${sphere.code})`}
                    fillOpacity={isHiddenDaat && !daatOpen ? 0.42 : 0.96}
                  />

                  {/* Specular Glass Highlight Arc (top-left) */}
                  <ellipse
                    cx="-6.5"
                    cy="-8"
                    rx="7.5"
                    ry="4.2"
                    transform="rotate(-28 -6.5 -8)"
                    fill="#ffffff"
                    fillOpacity={isHiddenDaat && !daatOpen ? 0.18 : 0.45}
                  />

                  {/* Bold 2-Letter Sphere Code */}
                  <text
                    y="4.5"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="800"
                    fontSize="12.5"
                    fill="#ffffff"
                    stroke="rgba(0,0,0,0.75)"
                    strokeWidth="2.4"
                    paintOrder="stroke fill"
                  >
                    {sphere.code}
                  </text>

                  {/* Exact Metatron-Style 2-Line Translucent Rounded Card Badge (Name + Score/Status) */}
                  <g transform={`translate(${badgeOffset.dx}, ${badgeOffset.dy})`}>
                    <rect
                      x={-cardWidth / 2}
                      y="-15"
                      width={cardWidth}
                      height="30"
                      rx="7"
                      fill="rgba(3, 9, 7, 0.86)"
                      stroke={
                        isPriority
                          ? '#FFD700'
                          : isSelected
                            ? kliphothMode
                              ? '#ef4444'
                              : '#39FF14'
                            : orbColor
                      }
                      strokeWidth={isPriority || isSelected ? 1.5 : 0.95}
                      strokeOpacity={isPriority || isSelected ? 0.95 : 0.65}
                    />
                    <text
                      y="-2"
                      textAnchor="middle"
                      fontFamily="Outfit, sans-serif"
                      fontWeight="700"
                      fontSize="10.5"
                      fill={isPriority ? '#FFD700' : '#f4f4f5'}
                    >
                      {labelName}
                    </text>
                    <text
                      y="10"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="600"
                      fontSize="8.5"
                      fill={
                        status === 'Activée'
                          ? '#4ade80'
                          : status === 'En Éveil'
                            ? '#facc15'
                            : '#a1a1aa'
                      }
                    >
                      {metaLine}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
};
