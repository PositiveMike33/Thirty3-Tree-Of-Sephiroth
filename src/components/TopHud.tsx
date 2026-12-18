import React from 'react';
import {
  Activity,
  AudioWaveform,
  Check,
  Database,
  Download,
  Headphones,
  Link2,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { classifyBrainwaveBand } from '../core/engine';
import { SEPHIROTH_MAP } from '../data/sephirothData';
import { AudioSettings, NavSection, PillarBalance, SphereCode } from '../types/sephiroth';

interface TopHudProps {
  pillarBalance: PillarBalance;
  activatedCount: number;
  daatUnlocked: boolean;
  latestHash: string;
  selectedSphere: SphereCode;
  audioSettings: AudioSettings;
  onUpdateAudio: (patch: Partial<AudioSettings>) => void;
  onNavigate: (section: NavSection) => void;
  onOpenExport: () => void;
}

const QUICK_ANCHOR_FREQS: Array<{ hz: number; beat: number; label: string }> = [
  { hz: 33, beat: 2.5, label: '33Hz' },
  { hz: 528, beat: 10.0, label: '528Hz' },
  { hz: 963, beat: 40.0, label: '963Hz' },
];

export const TopHud: React.FC<TopHudProps> = ({
  pillarBalance,
  activatedCount,
  daatUnlocked,
  latestHash,
  selectedSphere,
  audioSettings,
  onUpdateAudio,
  onNavigate,
  onOpenExport,
}) => {
  const todayFormatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const shortHash = latestHash ? latestHash.slice(0, 10) : '0000000000';
  const activeDef = SEPHIROTH_MAP[selectedSphere];
  const brainwaveBand = classifyBrainwaveBand(audioSettings.binauralBeatHz);

  return (
    <header className="relative z-20 shrink-0 border-b border-[#39FF14]/25 bg-black/95 px-3 py-1.5 select-none">
      {/* Row 1: Brand, LocalDB, 3-Pillar Balance Gauge, Activations, Offline Ready, SHA-256 Seal */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('graphe-score')}
            className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#39FF14] rounded"
          >
            <span className="px-2 py-0.5 rounded bg-[#39FF14] text-black font-black text-xs tracking-wider font-mono shadow-[0_0_12px_rgba(57,255,20,0.5)] whitespace-nowrap">
              THIRTY3
            </span>
            <span className="font-display font-bold text-sm tracking-wider gold-title-glow whitespace-nowrap">
              ARBRE DES SEPHIROTH
            </span>
          </button>

          <span
            className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#D48A3B]/45 bg-[#120d05]/90 text-[11px] font-mono text-[#FFD700] whitespace-nowrap"
            title="Base de données locale persistante active"
          >
            <Database className="w-3 h-3 text-[#39FF14]" />
            <span>SQLite / LocalDB UP</span>
          </span>
        </div>

        {/* 3-Pillar Balance Gauge */}
        <button
          type="button"
          onClick={() => onNavigate('equilibre-piliers')}
          title="Ouvrir l'analyse d'équilibre des 3 Piliers"
          className="hidden lg:flex items-center gap-2 px-2.5 py-0.5 rounded border border-zinc-800 bg-zinc-950/90 hover:border-[#D48A3B]/60 transition-colors shrink-0"
        >
          <span className="text-[10px] font-mono text-red-400 tabular-nums">
            Rigueur {pillarBalance.rigueur.toFixed(1)}
          </span>
          <div className="w-20 h-1.5 rounded-full bg-zinc-900 overflow-hidden flex border border-zinc-800">
            <div
              className="h-full bg-red-500/90"
              style={{ width: `${Math.min(100, (pillarBalance.rigueur / 30) * 100)}%` }}
            />
            <div
              className="h-full bg-[#FFD700]"
              style={{ width: `${Math.min(100, (pillarBalance.equilibre / 30) * 100)}%` }}
            />
            <div
              className="h-full bg-cyan-400"
              style={{ width: `${Math.min(100, (pillarBalance.misericorde / 30) * 100)}%` }}
            />
          </div>
          <span className="text-[10px] font-mono text-[#FFD700] tabular-nums">
            Éq {pillarBalance.equilibre.toFixed(1)}
          </span>
          <span className="text-zinc-700">|</span>
          <span className="text-[10px] font-mono text-cyan-400 tabular-nums">
            Mis {pillarBalance.misericorde.toFixed(1)}
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2 py-0.5 rounded border border-[#39FF14]/40 bg-[#051408] text-[11px] font-mono tabular-nums text-[#39FF14] whitespace-nowrap">
            {activatedCount}/10 Sphères{daatUnlocked ? " + Da'at" : ''}
          </span>

          <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#D48A3B]/50 bg-[#171104] text-[11px] font-medium text-[#FFD700] whitespace-nowrap">
            <Check className="w-3 h-3 text-[#39FF14]" />
            Hors-Ligne Prêt
          </span>

          <button
            type="button"
            onClick={() => onNavigate('registre-sha256')}
            aria-label={`Audit SHA-256 actif ${shortHash}`}
            title="Cliquer pour ouvrir l'audit cryptographique SHA-256"
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#39FF14]/60 bg-black hover:bg-[#39FF14]/15 text-[11px] font-mono text-[#39FF14] transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{shortHash}</span>
          </button>
        </div>
      </div>

      {/* Row 2: Cycle Date, Dynamic Sphere-Synced Binaural Console, Action Buttons */}
      <div className="mt-1.5 pt-1.5 border-t border-zinc-900 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono text-zinc-400 capitalize whitespace-nowrap px-2 py-0.5 rounded border border-zinc-800/90 bg-zinc-950/80">
            Cycle · {todayFormatted}
          </span>

          {/* Integrated Dynamic Web Audio Binaural Console (33Hz Malkuth -> 963Hz Kether) */}
          <div
            data-testid="hud-binaural-console"
            className="flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#D48A3B]/40 bg-[#080d09]/95"
            aria-label="Générateur binaural dynamique synchronisé aux sphères"
          >
            <button
              type="button"
              onClick={() => onUpdateAudio({ isPlaying: !audioSettings.isPlaying })}
              aria-label={audioSettings.isPlaying ? 'Mettre en pause la fréquence audio' : 'Lancer la fréquence audio'}
              className={`p-1 rounded transition-colors ${
                audioSettings.isPlaying
                  ? 'bg-[#39FF14] text-black'
                  : 'bg-zinc-900 text-[#FFD700] hover:bg-zinc-800'
              }`}
            >
              {audioSettings.isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('frequences-somatique')}
              title={`Ouvrir la console binaurale avancée (${activeDef.name})`}
              data-testid="hud-frequency-readout"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#FFD700]/45 bg-[#140e05] hover:border-[#FFD700] text-[10px] font-mono tabular-nums text-[#FFD700] whitespace-nowrap transition-colors"
            >
              <AudioWaveform className="w-3 h-3 text-[#39FF14]" />
              <span className="font-bold">{audioSettings.frequency}Hz</span>
              <span className="text-zinc-500">·</span>
              <span style={{ color: activeDef.color }} className="font-bold">
                {selectedSphere}
              </span>
              <span className="hidden sm:inline text-purple-300">
                Δ{audioSettings.binauralBeatHz.toFixed(1)}Hz ({brainwaveBand})
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateAudio({
                  autoSyncSphere: !audioSettings.autoSyncSphere,
                  activeSphereCode: selectedSphere,
                })
              }
              aria-pressed={audioSettings.autoSyncSphere}
              title="Synchroniser automatiquement la fréquence (33Hz→963Hz) et le battement avec la sphère active"
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors whitespace-nowrap ${
                audioSettings.autoSyncSphere
                  ? 'border-[#39FF14]/70 bg-[#39FF14]/15 text-[#39FF14]'
                  : 'border-zinc-800 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Link2 className="w-3 h-3" />
              <span>Auto</span>
            </button>

            <div className="hidden xl:flex items-center gap-0.5">
              {QUICK_ANCHOR_FREQS.map((preset) => (
                <button
                  key={preset.hz}
                  type="button"
                  onClick={() =>
                    onUpdateAudio({
                      autoSyncSphere: false,
                      frequency: preset.hz,
                      binauralBeatHz: preset.beat,
                    })
                  }
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums transition-colors ${
                    audioSettings.frequency === preset.hz
                      ? 'bg-[#D48A3B]/30 text-[#FFD700] border border-[#FFD700]/60'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onUpdateAudio({ binauralEnabled: !audioSettings.binauralEnabled })}
              aria-pressed={audioSettings.binauralEnabled}
              title="Activer / Désactiver battement binaural stéréo"
              className={`hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                audioSettings.binauralEnabled
                  ? 'border-purple-400/70 bg-purple-950/50 text-purple-300'
                  : 'border-zinc-800 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Headphones className="w-3 h-3" />
              <span>Bin</span>
            </button>

            <div className="hidden md:flex items-center gap-1 pl-1">
              <Volume2 className="w-3 h-3 text-zinc-500" />
              <input
                type="range"
                aria-label="Volume des fréquences"
                min={0}
                max={1}
                step={0.05}
                value={audioSettings.volume}
                onChange={(e) => onUpdateAudio({ volume: Number(e.target.value) })}
                className="w-12 accent-[#39FF14]"
              />
            </div>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('diagnostic-thermique')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#D48A3B]/55 bg-[#120d06]/90 hover:border-[#FFD700] text-[11px] font-medium text-[#FFD700] transition-colors whitespace-nowrap"
          >
            <Activity className="w-3.5 h-3.5" />
            Diagnostic Initial
          </button>
          <button
            type="button"
            onClick={() => onNavigate('studio-sigils')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#39FF14]/55 bg-[#041407]/90 hover:bg-[#39FF14]/20 text-[11px] font-medium text-[#39FF14] transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Studio Sigils
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-zinc-700 bg-zinc-950/90 hover:border-[#FFD700]/70 hover:text-[#FFD700] text-[11px] font-medium text-zinc-200 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Scellé (.json / .md)
          </button>
        </div>
      </div>
    </header>
  );
};

