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
  countActivatedCoreSpheres,
  countDaatPrerequisitesMet,
  formatObsidianJson,
  formatObsidianMarkdown,
  getSphereStatus,
  isDaatUnlocked,
  isPathIlluminated,
  verifyLedgerChain,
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
  FrequencyHz,
  PardesEntry,
  PersistedAppState,
  PillarBalance,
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
   7. FRÉQUENCES & SOMATIQUE (Web Audio API + Oscilloscope + Respiration)
   ========================================================================= */
export const FrequenciesSomaticView: React.FC<{
  audioSettings: AudioSettings;
  onUpdateAudio: (patch: Partial<AudioSettings>) => void;
}> = ({ audioSettings, onUpdateAudio }) => {
  const waveRef = useRef<HTMLCanvasElement | null>(null);
  const [breathMode, setBreathMode] = useState<'coherence' | 'ancrage'>('coherence');
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathPhase, setBreathPhase] = useState('Prêt');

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
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const live = sacredAudioEngine.getWaveformData(buffer);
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
        phase += 0.04;
        for (let i = 0; i < 120; i++) {
          const x = (i / 119) * w;
          const y = h / 2 + Math.sin(i * 0.12 + phase) * 14;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [audioSettings.isPlaying]);

  useEffect(() => {
    if (!breathRunning) {
      setBreathPhase('Prêt');
      return;
    }
    let tick = 0;
    const cycle = breathMode === 'coherence' ? 10 : 14; // 5-5 vs 4-4-6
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

  const freqs: Array<{ hz: FrequencyHz; label: string; role: string }> = [
    { hz: 33, label: '33 Hz', role: 'Résonance THIRTY3 · Ancrage profond & colonne' },
    { hz: 144, label: '144 Hz', role: 'Harmonique de géométrie sacrée & clarté mentale' },
    { hz: 432, label: '432 Hz', role: 'Accordage naturel · Apaisement cardiaque (Tiferet)' },
    { hz: 528, label: '528 Hz', role: 'Fréquence Solfeggio · Réparation & Tikkoun' },
  ];

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-4">
      <div className="border-b border-[#39FF14]/25 pb-2.5">
        <h2 className="text-lg font-bold font-display gold-title-glow flex items-center gap-2">
          <AudioWaveform className="w-5 h-5 text-[#39FF14]" />
          Console Fréquences Web Audio API &amp; Guide Somatique
        </h2>
        <p className="text-xs text-[#D48A3B]">
          Synthèse pure en temps réel (oscillateurs sinusoïdaux + harmoniques + battements binauraux stéréo).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="cockpit-glass rounded-xl border border-[#39FF14]/35 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">
              Oscillateur Sacré ({audioSettings.frequency} Hz)
            </h3>
            <button
              type="button"
              onClick={() => onUpdateAudio({ isPlaying: !audioSettings.isPlaying })}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                audioSettings.isPlaying
                  ? 'bg-[#39FF14] text-black'
                  : 'border border-[#39FF14] text-[#39FF14] hover:bg-[#39FF14]/15'
              }`}
            >
              {audioSettings.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {audioSettings.isPlaying ? 'Stop' : 'Activer Audio'}
            </button>
          </div>

          <canvas
            ref={waveRef}
            width={420}
            height={90}
            className="w-full h-24 rounded-lg border border-zinc-800"
          />

          <div className="grid grid-cols-2 gap-2">
            {freqs.map((f) => (
              <button
                key={f.hz}
                type="button"
                onClick={() => onUpdateAudio({ frequency: f.hz })}
                className={`p-2.5 rounded-lg border text-left transition-colors ${
                  audioSettings.frequency === f.hz
                    ? 'border-[#FFD700] bg-[#D48A3B]/20 text-white'
                    : 'border-zinc-800 bg-black/70 text-zinc-400 hover:border-zinc-600'
                }`}
              >
                <div className="font-mono text-sm font-bold text-[#FFD700]">{f.label}</div>
                <div className="text-[11px] text-zinc-300 mt-0.5">{f.role}</div>
              </button>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-800 text-xs">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="flex items-center gap-1.5 text-zinc-200">
                <Headphones className="w-3.5 h-3.5 text-purple-400" />
                Battements binauraux stéréo (+{audioSettings.binauralBeatHz} Hz)
              </span>
              <input
                type="checkbox"
                checked={audioSettings.binauralEnabled}
                onChange={(e) => onUpdateAudio({ binauralEnabled: e.target.checked })}
                className="accent-purple-400 w-4 h-4"
              />
            </label>
            {audioSettings.binauralEnabled && (
              <div>
                <div className="flex justify-between text-[11px] text-zinc-400">
                  <span>Décalage binaural (Theta 4Hz → Alpha 12Hz)</span>
                  <span className="font-mono text-purple-300">{audioSettings.binauralBeatHz} Hz</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={12}
                  step={0.5}
                  value={audioSettings.binauralBeatHz}
                  onChange={(e) => onUpdateAudio({ binauralBeatHz: Number(e.target.value) })}
                  className="w-full accent-purple-400"
                />
              </div>
            )}
          </div>
        </div>

        {/* Somatic Breathing Guide */}
        <div className="cockpit-glass rounded-xl border border-[#D48A3B]/40 p-4 space-y-3 flex flex-col justify-between">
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
                Cohérence Cardiaque (5-5)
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
                Ancrage Malkuth (4-4-6)
              </button>
            </div>
          </div>

          <div className="my-4 flex flex-col items-center justify-center py-6 rounded-xl border border-zinc-800 bg-black/70">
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
   8. UTILITAIRE EXPORT OBSIDIAN (.md / .json) — Réutilisable en page & modal
   ========================================================================= */
export const ObsidianExportUtility: React.FC<{
  state: PersistedAppState;
}> = ({ state }) => {
  const [format, setFormat] = useState<'markdown' | 'json'>('markdown');
  const [copied, setCopied] = useState(false);

  const output = format === 'markdown' ? formatObsidianMarkdown(state) : formatObsidianJson(state);
  const today = new Date().toISOString().slice(0, 10);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="cockpit-glass rounded-xl border border-[#39FF14]/40 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pr-10">
        <div>
          <h3 className="text-sm font-bold text-[#FFD700] font-display flex items-center gap-2">
            <Download className="w-4 h-4 text-[#39FF14]" />
            Export Obsidian — Accomplissements, Preuves SHA-256 &amp; Journaux
          </h3>
          <p className="text-xs text-zinc-400">
            Compile automatiquement les sphères débloquées ({countActivatedCoreSpheres(state.progress)}/10),{' '}
            {state.ledger.length} empreinte{state.ledger.length > 1 ? 's' : ''} SHA-256 et{' '}
            {state.pardesEntries.length} note{state.pardesEntries.length > 1 ? 's' : ''} PaRDeS/Tikkoun.
          </p>
        </div>

        <div className="flex items-center gap-1" role="tablist" aria-label="Format d'export Obsidian">
          <button
            type="button"
            role="tab"
            aria-selected={format === 'markdown'}
            onClick={() => setFormat('markdown')}
            className={`px-2.5 py-1 rounded text-xs font-mono border flex items-center gap-1.5 ${
              format === 'markdown'
                ? 'border-[#39FF14] bg-[#39FF14]/15 text-[#39FF14]'
                : 'border-zinc-700 bg-black text-zinc-400'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Markdown (.md)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={format === 'json'}
            onClick={() => setFormat('json')}
            className={`px-2.5 py-1 rounded text-xs font-mono border flex items-center gap-1.5 ${
              format === 'json'
                ? 'border-[#FFD700] bg-[#D48A3B]/20 text-[#FFD700]'
                : 'border-zinc-700 bg-black text-zinc-400'
            }`}
          >
            <FileJson className="w-3.5 h-3.5" />
            JSON (.json)
          </button>
        </div>
      </div>

      <pre
        data-testid="obsidian-export-preview"
        className="max-h-64 overflow-auto rounded-lg border border-zinc-800 bg-black/90 p-3 text-[11px] font-mono text-zinc-300 leading-relaxed whitespace-pre-wrap"
      >
        {output}
      </pre>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="px-3 py-1.5 rounded-lg border border-zinc-700 bg-black/80 hover:border-[#39FF14] text-xs font-medium text-zinc-200 flex items-center gap-1.5"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#39FF14]" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copié dans le presse-papiers' : 'Copier le contenu'}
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
          className="px-3.5 py-1.5 rounded-lg bg-[#39FF14] hover:bg-[#52ff33] text-black font-bold text-xs flex items-center gap-1.5"
        >
          <FileText className="w-3.5 h-3.5" />
          Télécharger Obsidian (.md)
        </button>

        <button
          type="button"
          onClick={() =>
            triggerDownload(
              `THIRTY3-Sephiroth-${today}.json`,
              formatObsidianJson(state),
              'application/json;charset=utf-8'
            )
          }
          className="px-3.5 py-1.5 rounded-lg border border-[#FFD700]/75 bg-[#D48A3B]/20 hover:bg-[#D48A3B]/35 text-[#FFD700] font-bold text-xs flex items-center gap-1.5"
        >
          <FileJson className="w-3.5 h-3.5" />
          Télécharger Archive (.json)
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
