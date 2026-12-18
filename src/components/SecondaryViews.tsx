import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AudioWaveform,
  BookOpen,
  BookText,
  Check,
  Copy,
  Database,
  Download,
  FileJson,
  FileText,
  Flame,
  GitBranch,
  Headphones,
  KeyRound,
  Link2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { sacredAudioEngine } from '../core/audioEngine';
import {
  ASCENDING_SPHERE_FREQUENCIES,
  buildSealedCryptographicExport,
  classifyBrainwaveBand,
  computeStereoChannels,
  countActivatedCoreSpheres,
  countDaatPrerequisitesMet,
  formatObsidianJson,
  formatObsidianMarkdown,
  getSphereFrequencyProfile,
  getSphereStatus,
  isDaatUnlocked,
  isPathIlluminated,
  verifyLedgerChain,
  verifySealedCryptographicExport,
} from '../core/engine';
import { estimateStorageBytes } from '../core/storage';
import {
  KABBALAH_LIBRARY_TOPICS,
  PATHS_22,
  SEPHIROTH_DEFINITIONS,
  SEPHIROTH_MAP,
  SPHERE_ORDER,
} from '../data/sephirothData';
import {
  AudioSettings,
  PardesEntry,
  PersistedAppState,
  PillarBalance,
  SealedCryptoBundle,
  SphereCode,
  SphereProgress,
} from '../types/sephiroth';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* =========================================================================
   1. DIAGNOSTIC THERMIQUE (Calibration des 10 Sphères)
   ========================================================================= */
export const ThermalDiagnosticView: React.FC<{
  progress: Record<SphereCode, SphereProgress>;
  onApplyDiagnostic: (scores: Record<SphereCode, number>) => Promise<void>;
}> = ({ progress, onApplyDiagnostic }) => {
  const [draft, setDraft] = useState<Record<SphereCode, number>>(() => {
    const out = {} as Record<SphereCode, number>;
    for (const code of SPHERE_ORDER) {
      out[code] = progress[code].score;
    }
    return out;
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const coreSpheres = SEPHIROTH_DEFINITIONS.filter((s) => !s.isHidden);

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg(null);
    await onApplyDiagnostic(draft);
    setSaving(false);
    setSavedMsg('Diagnostic thermique scellé en SHA-256 et appliqué à l’Arbre de Vie.');
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#39FF14]/25 pb-2.5">
        <div>
          <h2 className="text-lg font-bold font-display gold-title-glow flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#39FF14]" />
            Diagnostic Thermique Initial (Calibration 10 Sphères)
          </h2>
          <p className="text-xs text-[#D48A3B]">
            Évaluez honnêtement chaque sphère sur 10 pour calibrer l’équilibre des 3 Piliers et les sentiers actifs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="px-3.5 py-2 rounded-lg bg-[#39FF14] text-black font-bold text-xs hover:bg-[#52ff33] transition-colors flex items-center gap-1.5"
        >
          <ShieldCheck className="w-4 h-4" />
          {saving ? 'Scellement...' : 'Appliquer & Sceller SHA-256'}
        </button>
      </div>

      {savedMsg && (
        <div role="status" className="text-xs text-[#39FF14] bg-[#39FF14]/10 border border-[#39FF14]/45 rounded-lg px-3 py-2">
          ✓ {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {coreSpheres.map((s) => {
          const val = draft[s.code];
          return (
            <div
              key={s.code}
              className="cockpit-glass rounded-xl border border-zinc-800 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="text-sm font-semibold text-white">
                    {s.id}. {s.name} ({s.code})
                  </span>
                  <span className="text-xs text-zinc-500">— {s.title}</span>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-[#FFD700]">
                  {val.toFixed(1)}/10
                </span>
              </div>
              <input
                type="range"
                aria-label={`Score thermique de ${s.name}`}
                min={1}
                max={10}
                step={0.1}
                value={val}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, [s.code]: Number(e.target.value) }))
                }
                className="w-full accent-[#39FF14]"
              />
              <div className="flex justify-between text-[10px] font-mono text-zinc-500">
                <span>Pilier : {s.pillar}</span>
                <span>Ombre : {s.kliphahName}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================================
   2. LES 22 SENTIERS (Explorateur complet Aleph -> Tav)
   ========================================================================= */
export const Paths22View: React.FC<{
  progress: Record<SphereCode, SphereProgress>;
  onSelectSphere: (code: SphereCode) => void;
}> = ({ progress, onSelectSphere }) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'Mère' | 'Double' | 'Simple'>('all');

  const filtered = PATHS_22.filter((p) => {
    if (filter === 'active') return isPathIlluminated(p, progress);
    if (filter === 'Mère' || filter === 'Double' || filter === 'Simple') return p.category === filter;
    return true;
  });

  const activeCount = PATHS_22.filter((p) => isPathIlluminated(p, progress)).length;

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#39FF14]/25 pb-2.5">
        <div>
          <h2 className="text-lg font-bold font-display gold-title-glow flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-[#39FF14]" />
            Les 22 Sentiers de l&apos;Arbre ({activeCount}/22 Illuminés)
          </h2>
          <p className="text-xs text-[#D48A3B]">
            Chaque sentier relie deux Sephiroth et s’illumine lorsque ses deux pôles sont activés (≥ 7.0/10).
          </p>
        </div>

        <div className="flex items-center gap-1" role="group" aria-label="Filtrer les 22 sentiers">
          {(
            [
              { id: 'all', label: 'Tous (22)' },
              { id: 'active', label: `Illuminés (${activeCount})` },
              { id: 'Mère', label: '3 Mères' },
              { id: 'Double', label: '7 Doubles' },
              { id: 'Simple', label: '12 Simples' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                filter === f.id
                  ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14]'
                  : 'border-zinc-800 bg-black/70 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {filtered.map((p) => {
          const lit = isPathIlluminated(p, progress);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectSphere(p.to)}
              className={`text-left cockpit-glass rounded-xl border p-3 transition-all hover:border-[#FFD700]/70 ${
                lit ? 'border-[#39FF14]/65' : 'border-zinc-800/90'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center text-base font-bold ${
                      lit
                        ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14]'
                        : 'border-[#D48A3B]/45 bg-black text-[#FFD700]'
                    }`}
                  >
                    {p.hebrewLetter}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white">
                      Sentier {p.id} · {p.letterName} — {p.archetype}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-400">
                      {SEPHIROTH_MAP[p.from].name} ({p.from}) ↔ {SEPHIROTH_MAP[p.to].name} ({p.to})
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                    lit ? 'bg-[#39FF14]/20 text-[#39FF14]' : 'bg-zinc-900 text-zinc-500'
                  }`}
                >
                  {p.elementOrPlanet}
                </span>
              </div>
              <p className="text-xs text-zinc-300 mt-2 leading-relaxed">{p.meaning}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================================
   3. MIROIR DES KLIPHOTH (Atelier Tikkoun)
   ========================================================================= */
export const KliphothWorkbenchView: React.FC<{
  progress: Record<SphereCode, SphereProgress>;
  selectedSphere: SphereCode;
  onSelectSphere: (code: SphereCode) => void;
  onOpenKliphothGraph: () => void;
}> = ({ progress, selectedSphere, onSelectSphere, onOpenKliphothGraph }) => {
  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-500/35 pb-2.5">
        <div>
          <h2 className="text-lg font-bold font-display text-red-400 flex items-center gap-2">
            <Flame className="w-5 h-5" />
            Miroir des Kliphoth — Transmutation Tikkoun
          </h2>
          <p className="text-xs text-zinc-400">
            Chaque Kliphah est une écorce fonctionnelle : un circuit fermé de l’ego lorsque la lumière d’une Sephirah est bloquée.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenKliphothGraph}
          className="px-3 py-1.5 rounded-lg border border-red-500/60 bg-red-950/50 hover:bg-red-900/60 text-xs font-semibold text-red-200"
        >
          Basculer le Graphe en Mode Kliphoth
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {SEPHIROTH_DEFINITIONS.map((s) => {
          const score = progress[s.code].score;
          const active = selectedSphere === s.code;
          return (
            <button
              key={s.code}
              type="button"
              onClick={() => onSelectSphere(s.code)}
              className={`text-left rounded-xl border p-3 transition-all ${
                active
                  ? 'border-red-500 bg-red-950/35 shadow-[0_0_16px_rgba(239,68,68,0.2)]'
                  : 'border-red-950/80 bg-black/75 hover:border-red-500/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-red-300">
                    {s.kliphahName} <span className="text-xs font-normal text-zinc-400">({s.name})</span>
                  </div>
                  <div className="text-[11px] text-amber-400/90 italic">{s.kliphahTitle}</div>
                </div>
                <span className="font-mono text-xs tabular-nums px-2 py-0.5 rounded bg-black border border-red-500/40 text-zinc-200">
                  {score.toFixed(1)}/10
                </span>
              </div>
              <ul className="mt-2 space-y-1 text-xs text-zinc-300">
                {s.weaknesses.slice(0, 2).map((w, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-amber-400">△</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 pt-2 border-t border-red-950/70 text-[11px] text-[#39FF14]">
                Remède 5:1 : {s.challenge51}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================================
   4. JOURNAL PaRDeS (4 Niveaux d'Exégèse Psychologique)
   ========================================================================= */
export const PardesJournalView: React.FC<{
  entries: PardesEntry[];
  selectedSphere: SphereCode;
  onAddEntry: (entry: Omit<PardesEntry, 'id' | 'createdAt' | 'hash'>) => Promise<void>;
}> = ({ entries, selectedSphere, onAddEntry }) => {
  const [sphereCode, setSphereCode] = useState<SphereCode>(selectedSphere);
  const [title, setTitle] = useState('');
  const [pshat, setPshat] = useState('');
  const [remez, setRemez] = useState('');
  const [drash, setDrash] = useState('');
  const [sod, setSod] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !pshat.trim() || !sod.trim()) {
      setError('Remplissez au minimum le Titre, le niveau Pshat (faits) et le niveau Sod (synthèse).');
      return;
    }
    setSaving(true);
    await onAddEntry({
      sphereCode,
      title: title.trim(),
      pshat: pshat.trim(),
      remez: remez.trim() || 'Motif en cours d’observation.',
      drash: drash.trim() || 'Intégration en cours.',
      sod: sod.trim(),
    });
    setTitle('');
    setPshat('');
    setRemez('');
    setDrash('');
    setSod('');
    setSaving(false);
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      <div className="border-b border-[#39FF14]/25 pb-2.5">
        <h2 className="text-lg font-bold font-display gold-title-glow flex items-center gap-2">
          <BookText className="w-5 h-5 text-[#39FF14]" />
          Journal PaRDeS — 4 Niveaux de Lecture
        </h2>
        <p className="text-xs text-[#D48A3B]">
          Pshat (Littéral) · Remez (Allusion) · Drash (Interprétation) · Sod (Secret) — scellé en SHA-256 et exportable vers Obsidian.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="cockpit-glass rounded-xl border border-[#39FF14]/35 p-3.5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <label htmlFor="pardes-title" className="block text-[11px] text-zinc-400 mb-1">
              Titre de l&apos;entrée
            </label>
            <input
              id="pardes-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex : Transmutation d'une réaction défensive"
              className="w-full rounded-md border border-zinc-700 bg-black/80 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#39FF14]"
            />
          </div>
          <div>
            <label htmlFor="pardes-sphere" className="block text-[11px] text-zinc-400 mb-1">
              Sphère liée
            </label>
            <select
              id="pardes-sphere"
              value={sphereCode}
              onChange={(e) => setSphereCode(e.target.value as SphereCode)}
              className="w-full rounded-md border border-zinc-700 bg-black/80 px-2.5 py-1.5 text-xs text-[#FFD700] focus:outline-none focus:border-[#39FF14]"
            >
              {SPHERE_ORDER.map((c) => (
                <option key={c} value={c}>
                  {c} — {SEPHIROTH_MAP[c].name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="pardes-pshat" className="block text-[11px] font-semibold text-[#39FF14] mb-1">
              P — Pshat (Faits bruts littéraux)
            </label>
            <textarea
              id="pardes-pshat"
              rows={2}
              value={pshat}
              onChange={(e) => setPshat(e.target.value)}
              placeholder="Ce qui s'est concrètement passé, sans jugement..."
              className="w-full rounded-md border border-zinc-800 bg-black/80 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-[#39FF14]"
            />
          </div>
          <div>
            <label htmlFor="pardes-remez" className="block text-[11px] font-semibold text-cyan-400 mb-1">
              R — Remez (Allusion / Motif récurrent)
            </label>
            <textarea
              id="pardes-remez"
              rows={2}
              value={remez}
              onChange={(e) => setRemez(e.target.value)}
              placeholder="Quel schéma répétitif ou signal subtil se révèle ?"
              className="w-full rounded-md border border-zinc-800 bg-black/80 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-[#39FF14]"
            />
          </div>
          <div>
            <label htmlFor="pardes-drash" className="block text-[11px] font-semibold text-[#FFD700] mb-1">
              D — Drash (Leçon psychologique / Kliphah)
            </label>
            <textarea
              id="pardes-drash"
              rows={2}
              value={drash}
              onChange={(e) => setDrash(e.target.value)}
              placeholder="Quelle ombre a été mise en lumière et corrigée ?"
              className="w-full rounded-md border border-zinc-800 bg-black/80 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-[#39FF14]"
            />
          </div>
          <div>
            <label htmlFor="pardes-sod" className="block text-[11px] font-semibold text-purple-400 mb-1">
              S — Sod (Synthèse secrète &amp; axe futur)
            </label>
            <textarea
              id="pardes-sod"
              rows={2}
              value={sod}
              onChange={(e) => setSod(e.target.value)}
              placeholder="Vérité silencieuse distillée en une phrase claire..."
              className="w-full rounded-md border border-zinc-800 bg-black/80 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-[#39FF14]"
            />
          </div>
        </div>

        {error && <p role="alert" className="text-xs text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-[#39FF14] text-black font-bold text-xs hover:bg-[#52ff33] flex items-center gap-1.5"
        >
          <ShieldCheck className="w-4 h-4" />
          {saving ? 'Scellement...' : 'Sceller l’entrée PaRDeS (SHA-256)'}
        </button>
      </form>

      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">
          Archives PaRDeS ({entries.length})
        </h3>
        {entries.map((item) => (
          <article
            key={item.id}
            className="cockpit-glass rounded-xl border border-zinc-800 p-3.5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-white">
                {item.title}{' '}
                <span className="text-xs font-mono text-[#FFD700]">
                  [{item.sphereCode} · {SEPHIROTH_MAP[item.sphereCode].name}]
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#39FF14]">
                SHA-256 : {item.hash.slice(0, 14)}…
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              <div className="bg-black/60 rounded p-2 border border-zinc-800/80">
                <span className="text-[#39FF14] font-semibold">Pshat : </span>
                <span className="text-zinc-300">{item.pshat}</span>
              </div>
              <div className="bg-black/60 rounded p-2 border border-zinc-800/80">
                <span className="text-cyan-400 font-semibold">Remez : </span>
                <span className="text-zinc-300">{item.remez}</span>
              </div>
              <div className="bg-black/60 rounded p-2 border border-zinc-800/80">
                <span className="text-[#FFD700] font-semibold">Drash : </span>
                <span className="text-zinc-300">{item.drash}</span>
              </div>
              <div className="bg-black/60 rounded p-2 border border-zinc-800/80">
                <span className="text-purple-400 font-semibold">Sod : </span>
                <span className="text-zinc-300">{item.sod}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

/* =========================================================================
   5. ÉQUILIBRE DES 3 PILIERS & 4 MONDES
   ========================================================================= */
export const PillarsAnalysisView: React.FC<{
  progress: Record<SphereCode, SphereProgress>;
  pillarBalance: PillarBalance;
  onSelectSphere: (code: SphereCode) => void;
}> = ({ progress, pillarBalance, onSelectSphere }) => {
  const daatOpen = isDaatUnlocked(progress);
  const daatMet = countDaatPrerequisitesMet(progress);

  const pillars = [
    {
      name: 'Rigueur (Pilier Gauche)',
      score: pillarBalance.rigueur,
      color: '#EF4444',
      codes: ['BI', 'GE', 'HO'] as SphereCode[],
      desc: 'Forme, discernement, limites justes, clarté logique.',
    },
    {
      name: 'Équilibre (Pilier Central)',
      score: pillarBalance.equilibre,
      color: '#FFD700',
      codes: ['KE', 'DA', 'TI', 'YE', 'MA'] as SphereCode[],
      desc: 'Harmonie du cœur, axe vertical, incarnation concrète.',
    },
    {
      name: 'Miséricorde (Pilier Droit)',
      score: pillarBalance.misericorde,
      color: '#06B6D4',
      codes: ['CH', 'CS', 'NE'] as SphereCode[],
      desc: 'Intuition créatrice, expansion généreuse, endurance vitale.',
    },
  ];

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      <div className="border-b border-[#39FF14]/25 pb-2.5">
        <h2 className="text-lg font-bold font-display gold-title-glow flex items-center gap-2">
          <Scale className="w-5 h-5 text-[#39FF14]" />
          Équilibre des 3 Piliers &amp; Seuil de Da&apos;at
        </h2>
        <p className="text-xs text-[#D48A3B]">
          Écart maximal entre piliers : <strong className="font-mono text-[#FFD700]">{pillarBalance.maxDelta.toFixed(1)} pts</strong> ·{' '}
          {pillarBalance.isBalanced
            ? 'Structure équilibrée (≤ 1.5 pt)'
            : `Attention : renforcer le pilier ${pillarBalance.weakestPillar}`}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {pillars.map((p) => (
          <div key={p.name} className="cockpit-glass rounded-xl border border-zinc-800 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">{p.name}</h3>
              <span className="font-mono text-base font-bold tabular-nums" style={{ color: p.color }}>
                {p.score.toFixed(1)}/10
              </span>
            </div>
            <div className="h-2 rounded-full bg-zinc-900 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${(p.score / 10) * 100}%`, backgroundColor: p.color }}
              />
            </div>
            <p className="text-xs text-zinc-400">{p.desc}</p>
            <div className="space-y-1.5">
              {p.codes.map((code) => {
                const s = SEPHIROTH_MAP[code];
                const sc = progress[code].score;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onSelectSphere(code)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded bg-black/70 border border-zinc-800 hover:border-[#39FF14]/60 text-xs"
                  >
                    <span className="text-zinc-200">
                      {s.name} <span className="text-zinc-500 font-mono">({code})</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#FFD700]">{sc.toFixed(1)}/10</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Da'at Abyss Readiness Card */}
      <div className="cockpit-glass rounded-xl border border-purple-500/45 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-purple-300">
            Seuil d&apos;Illumination de Da&apos;at (Sphère Cachée de l&apos;Abîme)
          </h3>
          <span className="font-mono text-xs text-[#39FF14]">
            {daatOpen ? '✓ DA’AT ILLUMINÉE' : `${daatMet}/7 sphères (10 → 4) ≥ 7.0`}
          </span>
        </div>
        <div className="h-2 rounded-full bg-zinc-900 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-purple-600 to-[#39FF14]"
            style={{ width: `${(daatMet / 7) * 100}%` }}
          />
        </div>
        <p className="text-xs text-zinc-400">
          Condition kabbalistique : Malkuth, Yesod, Hod, Netzach, Tiferet, Geburah et Chesed doivent toutes atteindre ≥ 7.0/10 pour stabiliser la traversée de l’Abîme.
        </p>
      </div>
    </div>
  );
};

/* =========================================================================
   6. BIBLIOTHÈQUE KABBALISTIQUE
   ========================================================================= */
export const KabbalahLibraryView: React.FC = () => {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = KABBALAH_LIBRARY_TOPICS.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
  );

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#39FF14]/25 pb-2.5">
        <div>
          <h2 className="text-lg font-bold font-display gold-title-glow flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#39FF14]" />
            Bibliothèque Kabbalistique THIRTY3
          </h2>
          <p className="text-xs text-[#D48A3B]">
            Fondements structurés de l’Arbre de Vie, du Ratio 5:1, des 4 Mondes et de l’exégèse PaRDeS.
          </p>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un concept..."
            aria-label="Rechercher dans la bibliothèque kabbalistique"
            className="pl-8 pr-3 py-1.5 rounded-lg border border-zinc-700 bg-black/80 text-xs text-white focus:outline-none focus:border-[#39FF14]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((topic) => (
          <article key={topic.id} className="cockpit-glass rounded-xl border border-zinc-800 p-4 space-y-2">
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#39FF14]">
              {topic.category}
            </div>
            <h3 className="text-base font-bold text-[#FFD700] font-display">{topic.title}</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">{topic.summary}</p>
            <ul className="space-y-1 pt-1 text-xs text-zinc-300">
              {topic.points.map((pt, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-[#D48A3B]">◆</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
};

/* =========================================================================
   7. FRÉQUENCES BINAURALES DYNAMIQUES (33 Hz MALKUTH → 963 Hz KETHER) & SOMATIQUE
   ========================================================================= */
export const FrequenciesSomaticView: React.FC<{
  selectedSphere: SphereCode;
  onSelectSphere: (code: SphereCode) => void;
  audioSettings: AudioSettings;
  onUpdateAudio: (patch: Partial<AudioSettings>) => void;
}> = ({ selectedSphere, onSelectSphere, audioSettings, onUpdateAudio }) => {
  const waveRef = useRef<HTMLCanvasElement | null>(null);
  const [breathMode, setBreathMode] = useState<'coherence' | 'ancrage'>('coherence');
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathPhase, setBreathPhase] = useState('Prêt');

  const activeDef = SEPHIROTH_MAP[selectedSphere];
  const activeProfile = getSphereFrequencyProfile(selectedSphere);
  const channels = computeStereoChannels(
    audioSettings.frequency,
    audioSettings.binauralBeatHz,
    audioSettings.binauralEnabled
  );
  const activeBand = classifyBrainwaveBand(audioSettings.binauralBeatHz);

  useEffect(() => {
    const canvas = waveRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const buffer = new Uint8Array(new ArrayBuffer(128));
    let raf = 0;
    let phase = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#020704';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(57, 255, 20, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const live = sacredAudioEngine.getWaveformData(buffer);

      // Left / primary channel wave
      ctx.strokeStyle = audioSettings.isPlaying ? '#39FF14' : '#D48A3B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (live) {
        for (let i = 0; i < buffer.length; i++) {
          const x = (i / (buffer.length - 1)) * w;
          const y = (buffer[i] / 255) * h;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      } else {
        const freqScale = 0.06 + (audioSettings.frequency / 963) * 0.22;
        phase += 0.035 + (audioSettings.binauralBeatHz / 40) * 0.05;
        for (let i = 0; i < 120; i++) {
          const x = (i / 119) * w;
          const y = h / 2 + Math.sin(i * freqScale + phase) * 18;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // Secondary stereo binaural beat envelope overlay
      if (audioSettings.binauralEnabled) {
        const beatScale = 0.06 + ((audioSettings.frequency + audioSettings.binauralBeatHz * 4) / 963) * 0.22;
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i < 120; i++) {
          const x = (i / 119) * w;
          const y = h / 2 + Math.sin(i * beatScale + phase * 1.15 + 0.9) * 14;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [audioSettings.isPlaying, audioSettings.frequency, audioSettings.binauralBeatHz, audioSettings.binauralEnabled]);

  useEffect(() => {
    if (!breathRunning) {
      setBreathPhase('Prêt');
      return;
    }
    let tick = 0;
    const cycle = breathMode === 'coherence' ? 10 : 14;
    const update = () => {
      const t = tick % cycle;
      if (breathMode === 'coherence') {
        setBreathPhase(t < 5 ? `Inspiration (${5 - t}s)` : `Expiration (${10 - t}s)`);
      } else {
        if (t < 4) setBreathPhase(`Inspiration (${4 - t}s)`);
        else if (t < 8) setBreathPhase(`Rétention douce (${8 - t}s)`);
        else setBreathPhase(`Expiration lente (${14 - t}s)`);
      }
      tick++;
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [breathRunning, breathMode]);

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#39FF14]/25 pb-2.5">
        <div>
          <h2 className="text-lg font-bold font-display gold-title-glow flex items-center gap-2">
            <AudioWaveform className="w-5 h-5 text-[#39FF14]" />
            Générateur Binaural Dynamique (33 Hz Malkuth → 963 Hz Kether)
          </h2>
          <p className="text-xs text-[#D48A3B]">
            Ajuste automatiquement la porteuse et le battement stéréo selon la sphère active sélectionnée dans l&apos;Inspecteur.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdateAudio({
              autoSyncSphere: !audioSettings.autoSyncSphere,
              activeSphereCode: selectedSphere,
            })
          }
          aria-pressed={audioSettings.autoSyncSphere}
          className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border flex items-center gap-1.5 transition-colors ${
            audioSettings.autoSyncSphere
              ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14]'
              : 'border-zinc-700 bg-black text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Link2 className="w-3.5 h-3.5" />
          Auto-Sync Inspecteur : {audioSettings.autoSyncSphere ? 'ACTIF' : 'MANUEL'}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Main Binaural Console */}
        <div className="xl:col-span-8 cockpit-glass rounded-xl border border-[#39FF14]/35 p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: activeDef.color }}
              />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">
                  Sphère Active : {activeDef.name} ({selectedSphere}) · {audioSettings.frequency} Hz
                </h3>
                <p className="text-[11px] text-zinc-400">{activeProfile.intention}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onUpdateAudio({ isPlaying: !audioSettings.isPlaying })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                audioSettings.isPlaying
                  ? 'bg-[#39FF14] text-black'
                  : 'border border-[#39FF14] text-[#39FF14] hover:bg-[#39FF14]/15'
              }`}
            >
              {audioSettings.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {audioSettings.isPlaying ? 'Arrêter Synthèse' : 'Activer Audio Binaural'}
            </button>
          </div>

          {/* Live Telemetry Readout (Left / Carrier / Right / Brainwave Band) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono">
            <div className="rounded-lg border border-zinc-800 bg-black/80 p-2">
              <div className="text-[10px] text-zinc-500">OREILLE GAUCHE</div>
              <div
                data-testid="binaural-left-hz"
                className="text-sm font-bold text-[#39FF14] tabular-nums"
              >
                {channels.leftHz.toFixed(1)} Hz
              </div>
            </div>
            <div className="rounded-lg border border-[#FFD700]/45 bg-[#120d05]/90 p-2">
              <div className="text-[10px] text-[#D48A3B]">PORTEUSE CENTRALE</div>
              <div
                data-testid="binaural-carrier-hz"
                className="text-sm font-bold text-[#FFD700] tabular-nums"
              >
                {audioSettings.frequency} Hz
              </div>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-black/80 p-2">
              <div className="text-[10px] text-zinc-500">OREILLE DROITE</div>
              <div
                data-testid="binaural-right-hz"
                className="text-sm font-bold text-purple-300 tabular-nums"
              >
                {channels.rightHz.toFixed(1)} Hz
              </div>
            </div>
            <div className="rounded-lg border border-purple-500/40 bg-purple-950/30 p-2">
              <div className="text-[10px] text-purple-300">BATTEMENT · ONDE</div>
              <div
                data-testid="binaural-beat-band"
                className="text-sm font-bold text-white tabular-nums"
              >
                Δ{audioSettings.binauralEnabled ? audioSettings.binauralBeatHz.toFixed(1) : '0.0'} Hz · {activeBand}
              </div>
            </div>
          </div>

          <canvas
            ref={waveRef}
            width={560}
            height={88}
            className="w-full h-22 rounded-lg border border-zinc-800"
          />

          {/* Manual Fine-Tuning Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>Porteuse manuelle (33 Hz → 963 Hz)</span>
                <span className="font-mono text-[#FFD700] tabular-nums">{audioSettings.frequency} Hz</span>
              </div>
              <input
                type="range"
                aria-label="Fréquence porteuse de 33 Hz à 963 Hz"
                min={33}
                max={963}
                step={1}
                value={audioSettings.frequency}
                onChange={(e) =>
                  onUpdateAudio({
                    autoSyncSphere: false,
                    frequency: Number(e.target.value),
                  })
                }
                className="w-full accent-[#FFD700]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <label className="flex items-center gap-1.5 cursor-pointer text-zinc-200">
                  <input
                    type="checkbox"
                    checked={audioSettings.binauralEnabled}
                    onChange={(e) => onUpdateAudio({ binauralEnabled: e.target.checked })}
                    className="accent-purple-400 w-3.5 h-3.5"
                  />
                  <Headphones className="w-3.5 h-3.5 text-purple-400" />
                  <span>Battement binaural (0.5 → 40 Hz)</span>
                </label>
                <span className="font-mono text-purple-300 tabular-nums">
                  {audioSettings.binauralBeatHz.toFixed(1)} Hz ({activeBand})
                </span>
              </div>
              <input
                type="range"
                aria-label="Fréquence de battement binaural de 0.5 Hz à 40 Hz"
                min={0.5}
                max={40}
                step={0.5}
                disabled={!audioSettings.binauralEnabled}
                value={audioSettings.binauralBeatHz}
                onChange={(e) =>
                  onUpdateAudio({
                    autoSyncSphere: false,
                    binauralBeatHz: Number(e.target.value),
                  })
                }
                className="w-full accent-purple-400 disabled:opacity-40"
              />
            </div>
          </div>

          {/* 11-Sphere Ascending Frequency Matrix (33Hz Malkuth -> 963Hz Kether) */}
          <div className="space-y-2 pt-2 border-t border-zinc-800">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#FFD700]">
                Échelle Ascensionnelle des 11 Sphères (33 Hz → 963 Hz)
              </span>
              <span className="text-[10px] font-mono text-zinc-400">
                Cliquer une sphère synchronise l&apos;Inspecteur &amp; le générateur
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {ASCENDING_SPHERE_FREQUENCIES.map((code) => {
                const def = SEPHIROTH_MAP[code];
                const profile = getSphereFrequencyProfile(code);
                const isSelected = selectedSphere === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      onSelectSphere(code);
                      onUpdateAudio({
                        autoSyncSphere: true,
                        activeSphereCode: code,
                        frequency: profile.carrierHz,
                        binauralBeatHz: profile.binauralBeatHz,
                      });
                    }}
                    className={`p-2 rounded-lg border text-left transition-colors ${
                      isSelected
                        ? 'border-[#39FF14] bg-[#39FF14]/12 text-white'
                        : 'border-zinc-800 bg-black/75 text-zinc-300 hover:border-[#FFD700]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: def.color }}
                        />
                        {def.name}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500">{code}</span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between font-mono">
                      <span className="text-sm font-bold text-[#FFD700] tabular-nums">
                        {profile.carrierHz} Hz
                      </span>
                      <span className="text-[10px] text-purple-300 tabular-nums">
                        Δ{profile.binauralBeatHz} Hz
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                      {profile.stateLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Somatic Breathing Guide */}
        <div className="xl:col-span-4 cockpit-glass rounded-xl border border-[#D48A3B]/40 p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">
              Métronome Somatique Anti-Fuite Mentale
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setBreathMode('coherence')}
                className={`flex-1 py-1.5 rounded text-xs font-medium border ${
                  breathMode === 'coherence'
                    ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14]'
                    : 'border-zinc-800 bg-black text-zinc-400'
                }`}
              >
                Cohérence (5-5)
              </button>
              <button
                type="button"
                onClick={() => setBreathMode('ancrage')}
                className={`flex-1 py-1.5 rounded text-xs font-medium border ${
                  breathMode === 'ancrage'
                    ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14]'
                    : 'border-zinc-800 bg-black text-zinc-400'
                }`}
              >
                Malkuth (4-4-6)
              </button>
            </div>

            <div className="rounded-lg border border-zinc-800 bg-black/65 p-2.5 text-[11px] text-zinc-300 space-y-1">
              <div className="font-mono text-[10px] text-[#39FF14] uppercase">
                Exercice lié · {activeDef.name} ({activeDef.anchor})
              </div>
              <p>{activeDef.somaticExercise}</p>
            </div>
          </div>

          <div className="my-3 flex flex-col items-center justify-center py-5 rounded-xl border border-zinc-800 bg-black/70">
            <div
              className={`w-28 h-28 rounded-full border-2 flex items-center justify-center transition-transform duration-1000 ${
                breathRunning && breathPhase.startsWith('Inspiration')
                  ? 'scale-115 border-[#39FF14] bg-[#39FF14]/15'
                  : 'scale-95 border-[#FFD700]/60 bg-[#D48A3B]/10'
              }`}
            >
              <span className="font-mono text-xs font-bold text-center px-2 text-white">
                {breathPhase}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBreathRunning((r) => !r)}
            className="w-full py-2 rounded-lg border border-[#FFD700]/70 bg-[#D48A3B]/20 hover:bg-[#D48A3B]/30 text-xs font-bold text-[#FFD700]"
          >
            {breathRunning ? 'Arrêter le métronome' : 'Démarrer le cycle respiratoire'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   8. MODULE EXPORT CRYPTOGRAPHIQUE SCELLÉ & OBSIDIAN (.signed.json / .md / .json)
   ========================================================================= */
export const ObsidianExportUtility: React.FC<{
  state: PersistedAppState;
}> = ({ state }) => {
  const [format, setFormat] = useState<'sealed-crypto' | 'markdown' | 'json'>('sealed-crypto');
  const [copied, setCopied] = useState(false);
  const [sealedBundle, setSealedBundle] = useState<SealedCryptoBundle | null>(null);
  const [verifyState, setVerifyState] = useState<{
    checked: boolean;
    valid: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setVerifyState(null);
    void buildSealedCryptographicExport(state).then((bundle) => {
      if (active) {
        setSealedBundle(bundle);
      }
    });
    return () => {
      active = false;
    };
  }, [state]);

  const sealedJsonText = sealedBundle
    ? JSON.stringify(sealedBundle, null, 2)
    : 'Calcul du sceau SHA-256 et de la signature numérique simulée…';

  const output =
    format === 'sealed-crypto'
      ? sealedJsonText
      : format === 'markdown'
        ? formatObsidianMarkdown(state)
        : formatObsidianJson(state);

  const today = new Date().toISOString().slice(0, 10);
  const tikkounCount = state.ledger.filter(
    (entry) => Boolean(entry.reflection && entry.reflection.trim().length > 0)
  ).length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored
    }
  };

  const handleVerifySignature = async () => {
    if (!sealedBundle) return;
    const res = await verifySealedCryptographicExport(sealedBundle);
    setVerifyState({
      checked: true,
      valid: res.valid,
      message: res.valid
        ? `Signature numérique simulée & condensat SHA-256 vérifiés — Intégrité 100% (${sealedBundle.payload.integrityAudit.checkedBlocks} blocs validés).`
        : res.reason ?? 'Échec de vérification cryptographique.',
    });
  };

  return (
    <div className="cockpit-glass rounded-xl border border-[#39FF14]/45 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pr-10">
        <div>
          <h3 className="text-sm font-bold text-[#FFD700] font-display flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#39FF14]" />
            Module d&apos;Exportation Cryptographique &amp; Obsidian
          </h3>
          <p className="text-xs text-zinc-400">
            Compile les 11 scores de l&apos;Arbre ({countActivatedCoreSpheres(state.progress)}/10 activées),{' '}
            {state.ledger.length} hash{state.ledger.length > 1 ? 's' : ''} SHA-256 validés et{' '}
            {state.pardesEntries.length} note{state.pardesEntries.length > 1 ? 's' : ''} PaRDeS + {tikkounCount} Tikkoun.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Format d'exportation">
          <button
            type="button"
            role="tab"
            aria-selected={format === 'sealed-crypto'}
            onClick={() => setFormat('sealed-crypto')}
            className={`px-2.5 py-1 rounded text-xs font-mono border flex items-center gap-1.5 ${
              format === 'sealed-crypto'
                ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14] font-bold'
                : 'border-zinc-700 bg-black text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            JSON Scellé &amp; Signé
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={format === 'markdown'}
            onClick={() => setFormat('markdown')}
            className={`px-2.5 py-1 rounded text-xs font-mono border flex items-center gap-1.5 ${
              format === 'markdown'
                ? 'border-[#FFD700] bg-[#D48A3B]/20 text-[#FFD700]'
                : 'border-zinc-700 bg-black text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Obsidian (.md)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={format === 'json'}
            onClick={() => setFormat('json')}
            className={`px-2.5 py-1 rounded text-xs font-mono border flex items-center gap-1.5 ${
              format === 'json'
                ? 'border-cyan-400 bg-cyan-950/40 text-cyan-300'
                : 'border-zinc-700 bg-black text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileJson className="w-3.5 h-3.5" />
            Archive (.json)
          </button>
        </div>
      </div>

      {/* Cryptographic Seal & Simulated Digital Signature Summary */}
      {format === 'sealed-crypto' && sealedBundle && (
        <div
          data-testid="crypto-seal-card"
          className="rounded-lg border border-[#39FF14]/40 bg-[#040f07]/95 p-3 space-y-2 text-[11px] font-mono"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#39FF14]/20 border border-[#39FF14]/60 text-[#39FF14] font-bold">
                {sealedBundle.digitalSignature.algorithm}
              </span>
              <span className="text-[#FFD700]">
                Key ID : {sealedBundle.digitalSignature.keyId}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleVerifySignature()}
              className="px-2.5 py-1 rounded border border-[#39FF14] bg-[#39FF14]/15 hover:bg-[#39FF14]/25 text-[#39FF14] font-bold flex items-center gap-1.5 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Vérifier la Signature
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[10px]">
            <div className="rounded bg-black/80 border border-zinc-800 px-2 py-1.5 truncate">
              <span className="text-zinc-500">Payload SHA-256 : </span>
              <span className="text-[#39FF14]">{sealedBundle.digitalSignature.payloadSha256}</span>
            </div>
            <div className="rounded bg-black/80 border border-zinc-800 px-2 py-1.5 truncate">
              <span className="text-zinc-500">Empreinte Clé : </span>
              <span className="text-[#FFD700]">{sealedBundle.digitalSignature.signerFingerprint}</span>
            </div>
            <div className="md:col-span-2 rounded bg-black/80 border border-zinc-800 px-2 py-1.5 truncate">
              <span className="text-zinc-500">Signature Numérique (Simulée 64o) : </span>
              <span className="text-purple-300">{sealedBundle.digitalSignature.signatureHex}</span>
            </div>
          </div>

          <p className="text-[10px] text-zinc-400 font-sans">
            {sealedBundle.digitalSignature.simulatedNotice}
          </p>

          {verifyState && (
            <div
              role="status"
              data-testid="crypto-verify-status"
              className={`rounded border px-2.5 py-1.5 text-[11px] flex items-center gap-2 ${
                verifyState.valid
                  ? 'border-[#39FF14]/70 bg-[#39FF14]/15 text-[#39FF14]'
                  : 'border-red-500 bg-red-950/60 text-red-300'
              }`}
            >
              {verifyState.valid ? (
                <ShieldCheck className="w-4 h-4 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0" />
              )}
              <span>{verifyState.message}</span>
            </div>
          )}
        </div>
      )}

      <pre
        data-testid="obsidian-export-preview"
        className="max-h-56 overflow-auto rounded-lg border border-zinc-800 bg-black/90 p-3 text-[11px] font-mono text-zinc-300 leading-relaxed whitespace-pre-wrap"
      >
        {output}
      </pre>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            triggerDownload(
              `THIRTY3-CryptoSeal-${today}.signed.json`,
              sealedJsonText,
              'application/json;charset=utf-8'
            )
          }
          disabled={!sealedBundle}
          className="px-3.5 py-1.5 rounded-lg bg-[#39FF14] hover:bg-[#52ff33] disabled:opacity-50 text-black font-bold text-xs flex items-center gap-1.5"
        >
          <KeyRound className="w-3.5 h-3.5" />
          Télécharger JSON Scellé &amp; Signé (.json)
        </button>

        <button
          type="button"
          onClick={() =>
            triggerDownload(
              `THIRTY3-Sephiroth-${today}.md`,
              formatObsidianMarkdown(state),
              'text/markdown;charset=utf-8'
            )
          }
          className="px-3 py-1.5 rounded-lg border border-[#FFD700]/75 bg-[#D48A3B]/20 hover:bg-[#D48A3B]/35 text-[#FFD700] font-bold text-xs flex items-center gap-1.5"
        >
          <FileText className="w-3.5 h-3.5" />
          Obsidian (.md)
        </button>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="px-3 py-1.5 rounded-lg border border-zinc-700 bg-black/80 hover:border-[#39FF14] text-xs font-medium text-zinc-200 flex items-center gap-1.5"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#39FF14]" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copié' : 'Copier'}
        </button>
      </div>
    </div>
  );
};

/* =========================================================================
   9. REGISTRE SHA-256 & SQLITE / LOCALDB
   ========================================================================= */
export const LedgerSqliteView: React.FC<{
  state: PersistedAppState;
}> = ({ state }) => {
  const [auditStatus, setAuditStatus] = useState<{
    checked: boolean;
    valid: boolean;
    message: string;
  } | null>(null);

  const bytes = estimateStorageBytes(state);

  const handleVerify = async () => {
    const res = await verifyLedgerChain(state.ledger);
    setAuditStatus({
      checked: true,
      valid: res.valid,
      message: res.valid
        ? `Intégrité cryptographique confirmée sur ${res.checkedCount} blocs SHA-256 chaînés.`
        : res.reason ?? 'Rupture détectée dans la chaîne SHA-256.',
    });
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#39FF14]/25 pb-2.5">
        <div>
          <h2 className="text-lg font-bold font-display gold-title-glow flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#39FF14]" />
            Registre Cryptographique SHA-256 &amp; LocalDB
          </h2>
          <p className="text-xs text-[#D48A3B]">
            Chaîne de preuves immuable stockée hors-ligne ({(bytes / 1024).toFixed(1)} Ko · {state.ledger.length} sceaux).
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleVerify()}
          className="px-3 py-1.5 rounded-lg border border-[#39FF14] bg-[#39FF14]/15 hover:bg-[#39FF14]/25 text-xs font-bold text-[#39FF14] flex items-center gap-1.5"
        >
          <ShieldCheck className="w-4 h-4" />
          Vérifier l&apos;Intégrité de la Chaîne
        </button>
      </div>

      {auditStatus && (
        <div
          role="status"
          className={`rounded-lg border px-3 py-2 text-xs font-mono flex items-center gap-2 ${
            auditStatus.valid
              ? 'border-[#39FF14]/60 bg-[#39FF14]/10 text-[#39FF14]'
              : 'border-red-500 bg-red-950/50 text-red-300'
          }`}
        >
          {auditStatus.valid ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
          {auditStatus.message}
        </div>
      )}

      {/* Storage Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="cockpit-glass rounded-lg border border-zinc-800 p-2.5">
          <div className="text-[10px] font-mono text-zinc-500">Moteur Local</div>
          <div className="text-xs font-bold text-[#39FF14] flex items-center gap-1 mt-0.5">
            <Database className="w-3.5 h-3.5" />
            LocalDB + IndexedDB
          </div>
        </div>
        <div className="cockpit-glass rounded-lg border border-zinc-800 p-2.5">
          <div className="text-[10px] font-mono text-zinc-500">Sceaux SHA-256</div>
          <div className="text-sm font-mono font-bold text-white tabular-nums mt-0.5">
            {state.ledger.length}
          </div>
        </div>
        <div className="cockpit-glass rounded-lg border border-zinc-800 p-2.5">
          <div className="text-[10px] font-mono text-zinc-500">Notes PaRDeS</div>
          <div className="text-sm font-mono font-bold text-[#FFD700] tabular-nums mt-0.5">
            {state.pardesEntries.length}
          </div>
        </div>
        <div className="cockpit-glass rounded-lg border border-zinc-800 p-2.5">
          <div className="text-[10px] font-mono text-zinc-500">Empreinte Disque</div>
          <div className="text-sm font-mono font-bold text-cyan-400 tabular-nums mt-0.5">
            {(bytes / 1024).toFixed(1)} Ko
          </div>
        </div>
      </div>

      {/* Ledger Entries */}
      <div className="space-y-2">
        {[...state.ledger].reverse().map((entry) => (
          <div
            key={entry.id}
            className="cockpit-glass rounded-xl border border-zinc-800/90 p-3 space-y-1.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-1.5 py-0.5 rounded bg-[#39FF14]/15 text-[#39FF14] font-mono text-[10px] font-bold">
                  {entry.type}
                </span>
                <span className="font-mono text-[#FFD700]">{entry.sphereCode}</span>
                <span className="font-semibold text-white">{entry.summary}</span>
              </div>
              <span className="text-[10px] font-mono text-zinc-500">
                {entry.timestamp.slice(0, 19).replace('T', ' ')}
              </span>
            </div>
            {entry.reflection && (
              <p className="text-xs text-zinc-300 italic bg-black/50 rounded px-2.5 py-1.5 border border-zinc-800/80">
                « {entry.reflection} »
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-zinc-500">
              <span className="truncate">
                SHA-256 : <span className="text-[#39FF14]">{entry.hash}</span>
              </span>
              {typeof entry.scoreBefore === 'number' && typeof entry.scoreAfter === 'number' && (
                <span className="text-[#FFD700] tabular-nums">
                  {entry.scoreBefore.toFixed(1)} → {entry.scoreAfter.toFixed(1)}/10
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <ObsidianExportUtility state={state} />
    </div>
  );
};

/* =========================================================================
   10. PARAMÈTRES & EXPORT SYSTÈME
   ========================================================================= */
export const SettingsView: React.FC<{
  state: PersistedAppState;
  onImportState: (imported: PersistedAppState) => void;
  onResetAll: () => void;
}> = ({ state, onImportState, onResetAll }) => {
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<PersistedAppState>;
      if (!parsed.progress || !parsed.ledger) {
        setImportMsg('Fichier JSON non reconnu : utilisez une sauvegarde complète THIRTY3.');
        return;
      }
      onImportState({
        ...state,
        ...parsed,
      } as PersistedAppState);
      setImportMsg('Sauvegarde locale restaurée avec succès.');
    } catch {
      setImportMsg('Impossible de parser le fichier JSON sélectionné.');
    }
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      <div className="border-b border-[#39FF14]/25 pb-2.5">
        <h2 className="text-lg font-bold font-display gold-title-glow">
          Système · Paramètres &amp; Export Obsidian
        </h2>
        <p className="text-xs text-[#D48A3B]">
          Exportez votre progression vers Obsidian (.md / .json), importez une sauvegarde ou réinitialisez votre Sanctuaire local.
        </p>
      </div>

      <ObsidianExportUtility state={state} />

      <div className="cockpit-glass rounded-xl border border-zinc-800 p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">
          Sauvegarde Complète &amp; Maintenance LocalDB
        </h3>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                `THIRTY3-FullBackup-${new Date().toISOString().slice(0, 10)}.json`,
                JSON.stringify(state, null, 2),
                'application/json'
              )
            }
            className="px-3 py-2 rounded-lg border border-[#39FF14]/50 bg-black/80 hover:bg-[#39FF14]/15 text-xs font-medium text-[#39FF14] flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Sauvegarde complète (.json)
          </button>

          <label className="px-3 py-2 rounded-lg border border-zinc-700 bg-black/80 hover:border-[#FFD700] text-xs font-medium text-zinc-200 flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Restaurer sauvegarde (.json)
            <input type="file" accept=".json,application/json" onChange={handleImport} className="sr-only" />
          </label>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="ml-auto px-3 py-2 rounded-lg border border-red-500/45 bg-red-950/30 hover:bg-red-950/60 text-xs font-medium text-red-300 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Réinitialiser LocalDB
            </button>
          ) : (
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs text-red-300">Confirmer ?</span>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1.5 rounded bg-red-600 text-white text-xs font-bold"
              >
                Oui, réinitialiser
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1.5 rounded border border-zinc-700 text-zinc-300 text-xs"
              >
                Annuler
              </button>
            </div>
          )}
        </div>
        {importMsg && <p className="text-xs text-[#39FF14]">{importMsg}</p>}
      </div>
    </div>
  );
};

/* =========================================================================
   11. MODALES (SYNTHÈSE EXÉCUTIVE & EXPORT OBSIDIAN RAPIDE)
   ========================================================================= */
export const SynthesisModal: React.FC<{
  state: PersistedAppState;
  pillarBalance: PillarBalance;
  onClose: () => void;
}> = ({ state, pillarBalance, onClose }) => {
  const activated = countActivatedCoreSpheres(state.progress);
  const daatOpen = isDaatUnlocked(state.progress);
  const sorted = [...SEPHIROTH_DEFINITIONS]
    .filter((s) => !s.isHidden)
    .sort((a, b) => state.progress[b.code].score - state.progress[a.code].score);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Synthèse Exécutive THIRTY3"
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-xl rounded-2xl border matrix-glow-border cockpit-glass p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <h2 className="text-base font-bold font-display gold-title-glow">
              SYNTHÈSE EXÉCUTIVE · ARBRE DES SEPHIROTH
            </h2>
            <p className="text-xs text-zinc-400">
              Score global : {pillarBalance.overall.toFixed(1)}/10 · {activated}/10 Sphères activées
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la synthèse"
            className="p-1.5 rounded border border-zinc-700 text-zinc-300 hover:border-[#39FF14] hover:text-[#39FF14]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center font-mono">
          <div className="rounded-lg border border-red-500/35 bg-black/70 p-2.5">
            <div className="text-[10px] text-zinc-400">RIGUEUR</div>
            <div className="text-base font-bold text-red-400 tabular-nums">
              {pillarBalance.rigueur.toFixed(1)}
            </div>
          </div>
          <div className="rounded-lg border border-[#FFD700]/45 bg-black/70 p-2.5">
            <div className="text-[10px] text-zinc-400">ÉQUILIBRE</div>
            <div className="text-base font-bold text-[#FFD700] tabular-nums">
              {pillarBalance.equilibre.toFixed(1)}
            </div>
          </div>
          <div className="rounded-lg border border-cyan-500/35 bg-black/70 p-2.5">
            <div className="text-[10px] text-zinc-400">MISÉRICORDE</div>
            <div className="text-base font-bold text-cyan-400 tabular-nums">
              {pillarBalance.misericorde.toFixed(1)}
            </div>
          </div>
        </div>

        <div className="space-y-2 text-xs text-zinc-300">
          <div className="rounded-lg border border-zinc-800 bg-black/60 p-3">
            <strong className="text-[#39FF14] block mb-1">Axes dominants</strong>
            {sorted.slice(0, 3).map((s) => (
              <span key={s.code} className="inline-block mr-3 font-mono">
                ✓ {s.name} ({state.progress[s.code].score.toFixed(1)})
              </span>
            ))}
          </div>
          <div className="rounded-lg border border-zinc-800 bg-black/60 p-3">
            <strong className="text-amber-400 block mb-1">Priorité Tikkoun 5:1</strong>
            Renforcer <strong>{sorted[sorted.length - 1].name}</strong> ({state.progress[sorted[sorted.length - 1].code].score.toFixed(1)}/10) face à{' '}
            <span className="text-red-300">{sorted[sorted.length - 1].kliphahName}</span>.{' '}
            {daatOpen
              ? "Da'at est illuminée : poursuivez la stabilisation vers Kether."
              : `Il reste ${7 - countDaatPrerequisitesMet(state.progress)} sphère(s) sous 7.0 avant l'ouverture de Da'at.`}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ExportModal: React.FC<{
  state: PersistedAppState;
  onClose: () => void;
}> = ({ state, onClose }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export Obsidian (.md et .json)"
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-3xl relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer l'utilitaire d'export Obsidian"
          className="absolute top-3 right-3 z-10 p-1.5 rounded border border-zinc-700 bg-black text-zinc-300 hover:border-[#39FF14] hover:text-[#39FF14]"
        >
          <X className="w-4 h-4" />
        </button>
        <ObsidianExportUtility state={state} />
      </div>
    </div>
  );
};
