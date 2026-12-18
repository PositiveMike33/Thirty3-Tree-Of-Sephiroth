import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  AudioWaveform,
  Bot,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeStereoChannels,
  ExecutiveSynthesis,
  getSphereFrequencyProfile,
  getSphereStatus,
  isDaatUnlocked,
} from '../core/engine';
import { SEPHIROTH_MAP, SPHERE_ORDER } from '../data/sephirothData';
import {
  AudioSettings,
  LedgerEntry,
  PillarBalance,
  SphereCode,
  SphereProgress,
} from '../types/sephiroth';

interface RightInspectorProps {
  panelMode: 'sphere' | 'synthesis';
  onCloseSynthesis: () => void;
  synthesis: ExecutiveSynthesis;
  latestHash: string;
  selectedSphere: SphereCode;
  onSelectSphere: (code: SphereCode) => void;
  progress: Record<SphereCode, SphereProgress>;
  pillarBalance: PillarBalance;
  ledger: LedgerEntry[];
  kliphothMode: boolean;
  audioSettings: AudioSettings;
  onUpdateAudio: (patch: Partial<AudioSettings>) => void;
  onOpenFrequencies: () => void;
  onToggleChallenge: (code: SphereCode) => void;
  onMarkSomaticComplete: (code: SphereCode) => void;
  onSealSphere: (code: SphereCode, reflection: string) => Promise<LedgerEntry>;
  onValidateNextActions: () => Promise<LedgerEntry>;
}

interface OracleMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

const ROW_1_CODES: SphereCode[] = ['KE', 'CH', 'BI', 'DA', 'CS', 'GE'];
const ROW_2_CODES: SphereCode[] = ['TI', 'NE', 'HO', 'YE', 'MA'];

export const RightInspector: React.FC<RightInspectorProps> = ({
  panelMode,
  onCloseSynthesis,
  synthesis,
  latestHash,
  selectedSphere,
  onSelectSphere,
  progress,
  pillarBalance,
  ledger,
  kliphothMode,
  audioSettings,
  onUpdateAudio,
  onOpenFrequencies,
  onToggleChallenge,
  onMarkSomaticComplete,
  onSealSphere,
  onValidateNextActions,
}) => {
  const [panelTab, setPanelTab] = useState<'inspector' | 'oracle'>('inspector');
  const [reflection, setReflection] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [sealSuccess, setSealSuccess] = useState<{ hash: string; score: number } | null>(null);
  const [isSealing, setIsSealing] = useState(false);
  const [isValidatingBatch, setIsValidatingBatch] = useState(false);
  const [batchSealStatus, setBatchSealStatus] = useState<string | null>(null);

  // Somatic countdown timer & dynamic binaural profile
  const def = SEPHIROTH_MAP[selectedSphere];
  const prog = progress[selectedSphere];
  const status = getSphereStatus(selectedSphere, progress, pillarBalance);
  const daatOpen = isDaatUnlocked(progress);
  const freqProfile = getSphereFrequencyProfile(selectedSphere);
  const stereoChannels = computeStereoChannels(
    audioSettings.autoSyncSphere ? freqProfile.carrierHz : audioSettings.frequency,
    audioSettings.autoSyncSphere ? freqProfile.binauralBeatHz : audioSettings.binauralBeatHz,
    audioSettings.binauralEnabled
  );

  const [timerSec, setTimerSec] = useState(def.somaticDurationSec);
  const [timerRunning, setTimerRunning] = useState(false);

  // AI Oracle chat state
  const [oracleInput, setOracleInput] = useState('');
  const [oracleMessages, setOracleMessages] = useState<OracleMessage[]>([]);
  const [oracleLoading, setOracleLoading] = useState(false);
  const [oracleError, setOracleError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTimerSec(def.somaticDurationSec);
    setTimerRunning(false);
    setFormError(null);
    setSealSuccess(null);
  }, [selectedSphere, def.somaticDurationSec]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          onMarkSomaticComplete(selectedSphere);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, selectedSphere, onMarkSomaticComplete]);

  useEffect(() => {
    if (panelTab === 'oracle') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [oracleMessages, oracleLoading, panelTab]);

  const currentIdx = SPHERE_ORDER.indexOf(selectedSphere);
  const handlePrev = () => {
    const nextIdx = (currentIdx - 1 + SPHERE_ORDER.length) % SPHERE_ORDER.length;
    onSelectSphere(SPHERE_ORDER[nextIdx]);
  };
  const handleNext = () => {
    const nextIdx = (currentIdx + 1) % SPHERE_ORDER.length;
    onSelectSphere(SPHERE_ORDER[nextIdx]);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleSealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSealSuccess(null);

    const trimmed = reflection.trim();
    if (trimmed.length < 10) {
      setFormError(
        'Rédigez une réflexion Tikkoun sincère (minimum 10 caractères) avant de sceller la sphère en SHA-256.'
      );
      return;
    }

    setIsSealing(true);
    try {
      const sealed = await onSealSphere(selectedSphere, trimmed);
      setReflection('');
      setSealSuccess({
        hash: sealed.hash,
        score: sealed.scoreAfter ?? prog.score,
      });
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Erreur lors du scellement SHA-256.');
    } finally {
      setIsSealing(false);
    }
  };

  const sendOracleQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || oracleLoading) return;

    setOracleError(null);
    const userMsg: OracleMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: question,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...oracleMessages, userMsg];
    setOracleMessages(nextHistory);
    setOracleInput('');
    setOracleLoading(true);

    try {
      const recentReflections = ledger
        .filter((e) => e.reflection && e.reflection.trim().length > 0)
        .slice(-5)
        .reverse()
        .map((e) => ({
          sphereCode: e.sphereCode,
          summary: e.summary,
          reflection: e.reflection,
          timestamp: e.timestamp,
        }));

      const res = await fetch('/api/oracle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          history: oracleMessages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          context: {
            sphereName: def.name,
            sphereCode: def.code,
            sphereTitle: def.title,
            pillar: def.pillar,
            anchor: def.anchor,
            score: prog.score,
            status,
            questsCompleted: prog.questsCompleted,
            kliphahName: def.kliphahName,
            kliphahTitle: def.kliphahTitle,
            challenge51: def.challenge51,
            somaticExercise: def.somaticExercise,
            pillarBalance: {
              rigueur: pillarBalance.rigueur,
              equilibre: pillarBalance.equilibre,
              misericorde: pillarBalance.misericorde,
              overall: pillarBalance.overall,
            },
            daatUnlocked: daatOpen,
            recentReflections,
          },
        }),
      });

      const data = (await res.json()) as { answer?: string; error?: string; timestamp?: string };
      if (!res.ok || !data.answer) {
        setOracleError(data.error || "L'Oracle IA n'a pas pu répondre.");
        return;
      }

      setOracleMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.answer!,
          timestamp: data.timestamp ?? new Date().toISOString(),
        },
      ]);
    } catch {
      setOracleError(
        "Impossible de joindre le serveur de l'Oracle (/api/oracle). Vérifiez la connexion locale."
      );
    } finally {
      setOracleLoading(false);
    }
  };

  const starterPrompts = [
    `Comment transmuter ${def.kliphahName} aujourd'hui ?`,
    `Quel levier 5:1 pour élever ${def.name} au-delà de ${prog.score.toFixed(1)}/10 ?`,
    'Relis mes dernières réflexions Tikkoun et identifie mon point aveugle.',
  ];

  const statusBadgeClass =
    status === 'Activée'
      ? 'border-[#39FF14]/60 bg-[#39FF14]/15 text-[#39FF14]'
      : status === 'En Éveil'
        ? 'border-[#FFD700]/60 bg-[#FFD700]/15 text-[#FFD700]'
        : status === 'Déséquilibre'
          ? 'border-orange-500/60 bg-orange-950/60 text-orange-300'
          : 'border-zinc-700 bg-zinc-900 text-zinc-400';

  const handleBatchValidation = async () => {
    if (isValidatingBatch) return;
    setIsValidatingBatch(true);
    setBatchSealStatus(null);
    try {
      const sealed = await onValidateNextActions();
      setBatchSealStatus(
        `Lot validé & scellé SHA-256 : ${sealed.hash.slice(0, 8)} (${sealed.summary})`
      );
    } finally {
      setIsValidatingBatch(false);
    }
  };

  if (panelMode === 'synthesis') {
    const shortHash8 = (latestHash || '00000000').slice(0, 8);
    const priorityDef = SEPHIROTH_MAP[synthesis.prioritySphere];

    return (
      <aside
        aria-label="Panneau Synthèse Exécutive THIRTY3"
        className="relative z-10 w-[360px] xl:w-[405px] shrink-0 h-full p-2.5 flex flex-col"
      >
        <div
          className={`h-full rounded-xl border cockpit-glass flex flex-col overflow-hidden transition-colors ${
            kliphothMode ? 'kliphoth-glow-border' : 'matrix-glow-border'
          }`}
        >
          {/* Synthesis Top Header: SYNTHÈSE + 8-char SHA-256 badge + Fermer × */}
          <div className="shrink-0 px-3 py-2.5 border-b border-[#39FF14]/35 flex items-center justify-between gap-2 bg-black/60">
            <div className="flex items-center gap-1.5 min-w-0">
              <FileText className="w-4 h-4 text-[#FFD700] shrink-0" />
              <span className="text-xs font-bold tracking-[0.16em] text-[#FFD700] uppercase">
                SYNTHÈSE
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                data-testid="synthesis-sha256-badge"
                title={`Sceau SHA-256 actif : ${latestHash}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#39FF14]/65 bg-[#39FF14]/12 text-[11px] font-mono text-[#39FF14] tabular-nums"
              >
                <CheckCircle2 className="w-3 h-3" />
                {shortHash8}
              </span>
              <button
                type="button"
                onClick={onCloseSynthesis}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#D48A3B]/65 bg-black/80 hover:border-[#FFD700] text-[11px] font-medium text-[#FFD700] transition-colors"
              >
                Fermer
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Scrollable Synthesis Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-3">
            {/* Status Bar: Graphe & Score + COMPLETED · X/10 */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#FFD700]">
                <Terminal className="w-3.5 h-3.5 text-[#39FF14]" />
                <span>Graphe &amp; Score</span>
              </div>
              <span
                data-testid="synthesis-completed-counter"
                className="font-mono font-bold text-[11px] tracking-wider text-[#FFD700] tabular-nums"
              >
                COMPLETED · {synthesis.activatedCount}/10
              </span>
            </div>

            {/* Live Cockpit Log Block */}
            <div className="rounded-lg border border-zinc-800/90 bg-black/75 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono text-[#39FF14]">
                <span>JOURNAL LIVE · RATIO {synthesis.efficiencyRatio}</span>
                <span>{synthesis.illuminatedPathsCount}/22 Sentiers</span>
              </div>
              <p className="text-[11px] font-mono leading-relaxed text-zinc-300">
                {synthesis.liveLog}
              </p>
            </div>

            {/* Gold SYNTHÈSE EXÉCUTIVE Card with 4 Dynamic Sub-blocks */}
            <div className="rounded-xl border border-[#39FF14]/35 bg-[#030b06]/90 p-3.5 space-y-3.5">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFD700]">
                  SYNTHÈSE EXÉCUTIVE
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSphere(synthesis.prioritySphere);
                    onCloseSynthesis();
                  }}
                  className="text-[10px] font-mono px-2 py-0.5 rounded border border-[#FFD700]/55 bg-[#1a1304] text-[#FFD700] hover:bg-[#FFD700]/20 transition-colors"
                >
                  Focus {priorityDef.code} · {priorityDef.name}
                </button>
              </div>

              {/* 1. Décision */}
              <section className="space-y-1">
                <h3 className="text-xs font-bold text-[#FFD700]">Décision</h3>
                <p className="text-xs text-zinc-200 leading-relaxed">{synthesis.decision}</p>
              </section>

              {/* 2. En d'autres mots */}
              <section className="space-y-1">
                <h3 className="text-xs font-bold text-[#FFD700]">En d&apos;autres mots</h3>
                <p className="text-xs text-zinc-300 leading-relaxed">{synthesis.inOtherWords}</p>
              </section>

              {/* 3. Risques */}
              <section className="space-y-1">
                <h3 className="text-xs font-bold text-[#FFD700]">Risques</h3>
                <ul className="space-y-1.5 text-xs text-zinc-300">
                  {synthesis.risks.map((risk, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-snug">
                      <span className="text-amber-400 mt-0.5">•</span>
                      <span>{risk}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* 4. Prochaines actions (3 high-leverage 5:1 micro-actions) */}
              <section className="space-y-1.5">
                <h3 className="text-xs font-bold text-[#FFD700]">Prochaines actions</h3>
                <ul className="space-y-1.5 text-xs text-zinc-200">
                  {synthesis.nextActions.map((act) => (
                    <li
                      key={act.id}
                      className="flex items-start gap-2 rounded-md border border-zinc-800/80 bg-black/60 px-2 py-1.5 leading-snug"
                    >
                      <span className="text-[#39FF14] font-bold mt-0.5">•</span>
                      <span>{act.label}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            {batchSealStatus && (
              <div
                role="status"
                className="rounded-lg border border-[#39FF14]/60 bg-[#39FF14]/12 px-2.5 py-2 text-[11px] font-mono text-[#39FF14]"
              >
                ✓ {batchSealStatus}
              </div>
            )}
          </div>

          {/* Full-Width Bottom Action Button */}
          <div className="shrink-0 p-3 border-t border-[#39FF14]/30 bg-black/75">
            <button
              type="button"
              disabled={isValidatingBatch}
              onClick={() => void handleBatchValidation()}
              className="w-full py-2.5 px-3 rounded-lg border border-[#39FF14] bg-[#39FF14]/15 hover:bg-[#39FF14] hover:text-black disabled:opacity-50 text-[#39FF14] font-extrabold text-[11px] tracking-wider uppercase flex items-center justify-center gap-2 transition-colors shadow-[0_0_16px_rgba(57,255,20,0.22)]"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              {isValidatingBatch
                ? 'Scellement SHA-256 en cours...'
                : 'VALIDATION DES PROCHAINES ACTIONS'}
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Panneau Inspecteur des Sephiroth et Oracle IA"
      className={`relative z-10 w-[360px] xl:w-[405px] shrink-0 h-full p-2.5 flex flex-col`}
    >
      <div
        className={`h-full rounded-xl border cockpit-glass flex flex-col overflow-hidden transition-colors ${
          kliphothMode ? 'kliphoth-glow-border' : 'matrix-glow-border'
        }`}
      >
        {/* Top Header + Sequential Arrows */}
        <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-[#39FF14]/25 flex items-center justify-between gap-2 bg-black/50">
          <div className="min-w-0">
            <div className="text-[11px] font-bold tracking-[0.14em] text-[#FFD700] uppercase truncate">
              ARBRE DES SEPHIROTH · 10+1 SPHÈRES
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Sphère précédente"
              className="p-1 rounded border border-zinc-700 bg-black/70 text-zinc-300 hover:border-[#39FF14] hover:text-[#39FF14] transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Sphère suivante"
              className="p-1 rounded border border-zinc-700 bg-black/70 text-zinc-300 hover:border-[#39FF14] hover:text-[#39FF14] transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Inspector / AI Oracle Mode Switcher */}
        <div
          role="tablist"
          aria-label="Mode du panneau droit"
          className="shrink-0 grid grid-cols-2 border-b border-zinc-800/90 bg-black/40"
        >
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'inspector'}
            onClick={() => setPanelTab('inspector')}
            className={`py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              panelTab === 'inspector'
                ? 'border-[#39FF14] text-[#39FF14] bg-[#39FF14]/10'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Inspecteur 5:1
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'oracle'}
            onClick={() => setPanelTab('oracle')}
            className={`py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              panelTab === 'oracle'
                ? 'border-[#FFD700] text-[#FFD700] bg-[#D48A3B]/15'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            Oracle IA Kabbalistique
          </button>
        </div>

        {/* 2-Row Quick Selection Pill Grid (Always Visible) */}
        <div className="shrink-0 px-3 py-2 border-b border-zinc-800/80 space-y-1.5 bg-black/35">
          {[ROW_1_CODES, ROW_2_CODES].map((row, rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-6 gap-1">
              {row.map((code) => {
                const s = SEPHIROTH_MAP[code];
                const active = selectedSphere === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onSelectSphere(code)}
                    aria-label={`Inspecter ${s.name} (${code})`}
                    aria-pressed={active}
                    className={`flex items-center justify-center gap-1 py-1 rounded text-[11px] font-mono font-semibold border transition-all ${
                      active
                        ? 'border-[#39FF14] bg-[#39FF14]/20 text-white shadow-[0_0_8px_rgba(57,255,20,0.35)]'
                        : 'border-zinc-800 bg-black/70 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <span>{code}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* TAB 1: SPHERE INSPECTOR */}
        {panelTab === 'inspector' ? (
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-3.5">
            {/* Identity Card */}
            <div className="rounded-lg border border-zinc-800/90 bg-black/65 p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white/20"
                    style={{
                      backgroundColor: def.color,
                      boxShadow: `0 0 10px ${def.color}`,
                    }}
                  />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-white leading-tight flex items-center gap-1.5">
                      <span>{def.name}</span>
                      <span className="text-sm font-normal text-[#FFD700]">{def.hebrew}</span>
                      <span className="text-xs font-normal text-zinc-400">— {def.title}</span>
                    </h2>
                    <p className="text-[11px] text-[#D48A3B] mt-0.5">
                      {def.pillar === 'Équilibre'
                        ? "Pilier de l'Équilibre"
                        : `Pilier de la ${def.pillar}`}{' '}
                      · Ancrage : {def.anchor}
                    </p>
                  </div>
                </div>
              </div>

              {/* Compact Metadata Badges */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded border border-[#FFD700]/45 bg-[#151004] text-[#FFD700] tabular-nums font-bold">
                  {prog.score.toFixed(1)}/10
                </span>
                <span className="px-2 py-0.5 rounded border border-zinc-700 bg-zinc-900/90 text-zinc-200">
                  {def.pillar}
                </span>
                <span className={`px-2 py-0.5 rounded border ${statusBadgeClass}`}>
                  {status}
                </span>
                <span className="px-2 py-0.5 rounded border border-zinc-700 bg-zinc-900/90 text-zinc-300 tabular-nums">
                  Quêtes {prog.questsCompleted}/3
                </span>
              </div>

              {/* Dynamic Binaural Resonance Strip synced to Active Sphere */}
              <div
                data-testid="inspector-binaural-strip"
                className="mt-1.5 rounded-md border border-purple-500/35 bg-[#0a0612]/90 px-2.5 py-2 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onOpenFrequencies}
                    className="flex items-center gap-1.5 text-[11px] font-mono text-purple-200 hover:text-[#FFD700] transition-colors text-left min-w-0"
                    title="Ouvrir la console binaurale complète (33Hz→963Hz)"
                  >
                    <AudioWaveform className="w-3.5 h-3.5 text-[#39FF14] shrink-0" />
                    <span className="font-bold text-[#FFD700] tabular-nums">
                      {freqProfile.carrierHz} Hz
                    </span>
                    <span className="text-zinc-500">·</span>
                    <span className="text-purple-300 tabular-nums truncate">
                      Δ{freqProfile.binauralBeatHz.toFixed(1)} Hz ({freqProfile.brainwaveBand})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAudio({
                        isPlaying: !audioSettings.isPlaying,
                        autoSyncSphere: true,
                        activeSphereCode: selectedSphere,
                        binauralEnabled: true,
                      })
                    }
                    aria-label={
                      audioSettings.isPlaying
                        ? `Mettre en pause la résonance binaurale ${def.name}`
                        : `Écouter la résonance binaurale ${def.name} (${freqProfile.carrierHz} Hz)`
                    }
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                      audioSettings.isPlaying
                        ? 'bg-[#39FF14] text-black'
                        : 'border border-purple-400/60 bg-purple-950/50 text-purple-200 hover:border-[#39FF14] hover:text-[#39FF14]'
                    }`}
                  >
                    {audioSettings.isPlaying ? (
                      <Pause className="w-3 h-3" />
                    ) : (
                      <Play className="w-3 h-3" />
                    )}
                    {audioSettings.isPlaying ? 'Actif' : 'Écouter'}
                  </button>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Headphones className="w-3 h-3 text-purple-400" />
                    G {stereoChannels.leftHz.toFixed(1)} Hz / D {stereoChannels.rightHz.toFixed(1)} Hz
                  </span>
                  <span className="text-[#39FF14]/85">
                    {audioSettings.autoSyncSphere ? 'Auto-Sync Sphère' : 'Manuel'}
                  </span>
                </div>
              </div>

              {def.isHidden && !daatOpen && (
                <p className="text-[11px] text-purple-300 bg-purple-950/35 border border-purple-500/35 rounded px-2 py-1.5">
                  Sphère cachée de l&apos;Abîme : s&apos;illumine automatiquement dès que Malkuth (10) à Chesed (4) atteignent toutes ≥ 7.0/10.
                </p>
              )}
            </div>

            {/* DESCRIPTION */}
            <section className="space-y-1">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD700]">
                DESCRIPTION
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed">{def.description}</p>
            </section>

            {/* APTITUDES CLÉS */}
            <section className="space-y-1.5">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD700]">
                APTITUDES CLÉS
              </h3>
              <ul className="space-y-1 text-xs text-zinc-300">
                {def.keyAptitudes.map((apt, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-[#D48A3B] mt-0.5">◆</span>
                    <span>{apt}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* POINTS FORTS */}
            <section className="space-y-1.5">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD700]">
                POINTS FORTS
              </h3>
              <ul className="space-y-1 text-xs text-zinc-200">
                {def.strengths.map((str, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#39FF14] shrink-0 mt-0.5" />
                    <span>{str}</span>
                  </li>
                ))}
                <li className="flex items-start gap-1.5 pt-1 text-[#FFD700] font-medium">
                  <Star className="w-3.5 h-3.5 text-[#FFD700] fill-[#FFD700]/40 shrink-0 mt-0.5" />
                  <span>Axe le plus fort : {def.strongestAxis}</span>
                </li>
              </ul>
            </section>

            {/* POINTS FAIBLES & KLIPHAH (OMBRE) */}
            <section className="space-y-1.5 rounded-lg border border-red-500/30 bg-red-950/15 p-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FFD700] flex items-center justify-between gap-2">
                <span>POINTS FAIBLES &amp; KLIPHAH (OMBRE)</span>
                <span className="text-red-400 font-mono text-[11px]">{def.kliphahName}</span>
              </h3>
              <div className="text-[11px] text-red-300/90 italic">{def.kliphahTitle}</div>
              <ul className="space-y-1 text-xs text-zinc-300 pt-0.5">
                {def.weaknesses.map((w, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* PROTOCOLE D'ACTIVATION (RATIO 5:1) */}
            <form
              onSubmit={handleSealSubmit}
              className="space-y-2.5 rounded-lg border border-[#39FF14]/40 bg-[#030d06]/90 p-3"
            >
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FFD700]">
                PROTOCOLE D&apos;ACTIVATION (RATIO 5:1)
              </h3>

              {/* Step 1: Behavioral Challenge */}
              <label className="flex items-start gap-2 cursor-pointer text-xs text-zinc-200 bg-black/50 rounded p-2 border border-zinc-800/90 hover:border-[#39FF14]/50 transition-colors">
                <input
                  type="checkbox"
                  checked={prog.challengeChecked}
                  onChange={() => onToggleChallenge(selectedSphere)}
                  className="mt-0.5 accent-[#39FF14] w-4 h-4 shrink-0"
                />
                <span>
                  <strong className="text-[#39FF14] block text-[11px] mb-0.5">
                    1. Défi comportemental concret
                  </strong>
                  {def.challenge51}
                </span>
              </label>

              {/* Step 2: Mandatory Somatic Anchor with live timer */}
              <div className="bg-black/50 rounded p-2 border border-zinc-800/90 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#FFD700] text-[11px] flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    2. Ancrage somatique ({def.anchor})
                  </strong>
                  <span className="font-mono text-xs tabular-nums text-[#39FF14]">
                    {formatTimer(timerSec)}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-snug">{def.somaticExercise}</p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono border border-[#39FF14]/50 bg-[#39FF14]/15 text-[#39FF14] hover:bg-[#39FF14]/25"
                  >
                    {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {timerRunning ? 'Pause' : 'Chrono'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSec(def.somaticDurationSec);
                    }}
                    aria-label="Réinitialiser le chronomètre somatique"
                    className="p-1 rounded border border-zinc-700 text-zinc-400 hover:text-zinc-200"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkSomaticComplete(selectedSphere)}
                    className={`ml-auto px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                      prog.somaticCompleted
                        ? 'border-[#39FF14] bg-[#39FF14]/20 text-[#39FF14]'
                        : 'border-zinc-700 bg-black text-zinc-400 hover:border-zinc-500'
                    }`}
                  >
                    {prog.somaticCompleted ? '✓ Ancré' : 'Valider ancrage'}
                  </button>
                </div>
              </div>

              {/* Step 3: Tikkoun Validation Question */}
              <div className="space-y-1">
                <label
                  htmlFor="tikkoun-reflection-input"
                  className="block text-[11px] font-semibold text-zinc-200"
                >
                  <span className="text-cyan-400 block mb-0.5">3. Question de validation Tikkoun</span>
                  {def.tikkounQuestion}
                </label>
                <textarea
                  id="tikkoun-reflection-input"
                  rows={3}
                  value={reflection}
                  onChange={(e) => {
                    setReflection(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Écrivez votre observation lucide et votre engagement concret..."
                  className="w-full rounded-md border border-[#39FF14]/35 bg-black/85 px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-[#39FF14]"
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-[11px] text-red-300 bg-red-950/50 border border-red-500/50 rounded px-2 py-1.5"
                >
                  {formError}
                </p>
              )}

              {sealSuccess && (
                <div
                  role="status"
                  className="text-[11px] text-[#39FF14] bg-[#39FF14]/10 border border-[#39FF14]/50 rounded px-2.5 py-1.5 font-mono"
                >
                  ✓ Scellé ! Nouveau score : {sealSuccess.score.toFixed(1)}/10 · SHA-256 :{' '}
                  {sealSuccess.hash.slice(0, 14)}…
                </div>
              )}

              <button
                type="submit"
                disabled={isSealing}
                className="w-full py-2.5 px-3 rounded-lg bg-[#39FF14] hover:bg-[#52ff33] disabled:opacity-50 text-black font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-2 shadow-[0_0_16px_rgba(57,255,20,0.38)] transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                {isSealing ? 'Calcul SHA-256...' : 'VALIDER & SCELLER SHA-256'}
              </button>
            </form>
          </div>
        ) : (
          /* TAB 2: INTERACTIVE KABBALISTIC AI ORACLE CHAT */
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Active Context Strip */}
            <div className="shrink-0 px-3 py-2 bg-[#0b1008]/90 border-b border-zinc-800/90 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#FFD700] flex items-center gap-1.5 truncate">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Contexte : {def.name} ({prog.score.toFixed(1)}/10) · Ombre {def.kliphahName}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-zinc-400">
                  Piliers R:{pillarBalance.rigueur.toFixed(1)} · É:{pillarBalance.equilibre.toFixed(1)} · M:
                  {pillarBalance.misericorde.toFixed(1)}
                </div>
              </div>
              {oracleMessages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setOracleMessages([]);
                    setOracleError(null);
                  }}
                  aria-label="Effacer la conversation avec l'Oracle"
                  className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-red-400 hover:border-red-500/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Chat Messages Area */}
            <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-2.5">
              {oracleMessages.length === 0 ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-[#D48A3B]/40 bg-black/60 p-3 text-xs text-zinc-300 leading-relaxed">
                    <div className="text-[#FFD700] font-semibold mb-1 font-display">
                      Oracle Kabbalistique THIRTY3
                    </div>
                    Interrogez-moi sur <strong className="text-white">{def.name}</strong> ({def.title}),
                    sur la transmutation de <strong className="text-red-300">{def.kliphahName}</strong>, ou
                    sur vos réflexions Tikkoun récentes pour recevoir un levier d&apos;action 5:1.
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                      Questions rapides contextualisées
                    </div>
                    {starterPrompts.map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => void sendOracleQuestion(prompt)}
                        className="w-full text-left px-2.5 py-2 rounded-lg border border-zinc-800 bg-black/65 hover:border-[#FFD700]/60 hover:text-[#FFD700] text-xs text-zinc-300 transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                oracleMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'ml-6 bg-[#39FF14]/12 border border-[#39FF14]/40 text-zinc-100'
                        : 'mr-3 bg-black/75 border border-[#D48A3B]/45 text-zinc-200'
                    }`}
                  >
                    <div
                      className={`text-[10px] font-mono mb-1 ${
                        msg.role === 'user' ? 'text-[#39FF14]' : 'text-[#FFD700]'
                      }`}
                    >
                      {msg.role === 'user' ? 'Initié' : `Oracle · ${def.name}`}
                    </div>
                    {msg.text}
                  </div>
                ))
              )}

              {oracleLoading && (
                <div className="mr-3 rounded-lg px-3 py-2 text-xs bg-black/70 border border-[#D48A3B]/35 text-[#FFD700] font-mono">
                  L&apos;Oracle consulte la topologie de {def.name}…
                </div>
              )}

              {oracleError && (
                <div
                  role="alert"
                  className="rounded-lg px-3 py-2 text-xs bg-red-950/50 border border-red-500/50 text-red-200"
                >
                  {oracleError}
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Chat Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendOracleQuestion(oracleInput);
              }}
              className="shrink-0 p-2.5 border-t border-zinc-800/90 bg-black/60 flex items-center gap-2"
            >
              <label htmlFor="oracle-chat-input" className="sr-only">
                Question pour l&apos;Oracle Kabbalistique
              </label>
              <input
                id="oracle-chat-input"
                type="text"
                value={oracleInput}
                onChange={(e) => setOracleInput(e.target.value)}
                disabled={oracleLoading}
                placeholder={`Interroger l'Oracle sur ${def.name}...`}
                className="flex-1 rounded-lg border border-[#D48A3B]/45 bg-black/90 px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#FFD700]"
              />
              <button
                type="submit"
                disabled={oracleLoading || oracleInput.trim().length === 0}
                aria-label="Envoyer la question à l'Oracle"
                className="p-2 rounded-lg bg-[#FFD700] hover:bg-[#ffdf33] disabled:opacity-40 text-black transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </aside>
  );
};
