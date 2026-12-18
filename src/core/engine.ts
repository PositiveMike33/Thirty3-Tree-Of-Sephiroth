import {
  PATHS_22,
  SEPHIROTH_DEFINITIONS,
  SEPHIROTH_MAP,
  SPHERE_ORDER,
} from '../data/sephirothData';
import {
  BrainwaveBand,
  LedgerEntry,
  Path22,
  PersistedAppState,
  PillarBalance,
  PillarType,
  SealedCryptoBundle,
  SealedCryptoPayload,
  SphereCode,
  SphereFrequencyProfile,
  SphereProgress,
  SphereStatus,
  VectorStroke,
} from '../types/sephiroth';

// Spheres 10 down to 4 (Malkuth through Chesed) required to unlock Da'at
export const DAAT_PREREQUISITE_SPHERES: SphereCode[] = [
  'MA',
  'YE',
  'HO',
  'NE',
  'TI',
  'GE',
  'CS',
];

export const DAAT_UNLOCK_THRESHOLD = 7.0;

export function clampScore(value: number): number {
  const clamped = Math.max(0, Math.min(10, value));
  return Math.round(clamped * 10) / 10;
}

export function isDaatUnlocked(progress: Record<SphereCode, SphereProgress>): boolean {
  return DAAT_PREREQUISITE_SPHERES.every(
    (code) => (progress[code]?.score ?? 0) >= DAAT_UNLOCK_THRESHOLD
  );
}

export function countDaatPrerequisitesMet(progress: Record<SphereCode, SphereProgress>): number {
  return DAAT_PREREQUISITE_SPHERES.filter(
    (code) => (progress[code]?.score ?? 0) >= DAAT_UNLOCK_THRESHOLD
  ).length;
}

export function computePillarBalance(progress: Record<SphereCode, SphereProgress>): PillarBalance {
  const buckets: Record<PillarType, number[]> = {
    Rigueur: [],
    Équilibre: [],
    Miséricorde: [],
  };

  for (const def of SEPHIROTH_DEFINITIONS) {
    if (def.isHidden) continue; // Da'at excluded from 10-sphere pillar average
    const score = progress[def.code]?.score ?? 0;
    buckets[def.pillar].push(score);
  }

  const avg = (arr: number[]) =>
    arr.length === 0 ? 0 : Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;

  const rigueur = avg(buckets['Rigueur']);
  const equilibre = avg(buckets['Équilibre']);
  const misericorde = avg(buckets['Miséricorde']);
  const overall = Math.round(((rigueur + equilibre + misericorde) / 3) * 10) / 10;

  const entries: Array<[PillarType, number]> = [
    ['Rigueur', rigueur],
    ['Équilibre', equilibre],
    ['Miséricorde', misericorde],
  ];
  entries.sort((a, b) => b[1] - a[1]);

  const maxDelta = Math.round((entries[0][1] - entries[2][1]) * 10) / 10;

  return {
    rigueur,
    equilibre,
    misericorde,
    overall,
    maxDelta,
    isBalanced: maxDelta <= 1.5,
    dominantPillar: entries[0][0],
    weakestPillar: entries[2][0],
  };
}

export function getSphereStatus(
  code: SphereCode,
  progress: Record<SphereCode, SphereProgress>,
  balance?: PillarBalance
): SphereStatus {
  const item = progress[code];
  const score = item?.score ?? 0;

  if (code === 'DA') {
    if (!isDaatUnlocked(progress)) {
      return 'Verrouillée';
    }
    return score >= 7.0 ? 'Activée' : 'En Éveil';
  }

  const pillarBalance = balance ?? computePillarBalance(progress);
  const def = SEPHIROTH_MAP[code];

  // Imbalance check: if a sphere is severely lagging or spiking > 2.4 pts from overall average
  if (score >= 4.0 && score < 7.0 && pillarBalance.maxDelta > 2.2 && def.pillar === pillarBalance.weakestPillar) {
    return 'Déséquilibre';
  }

  if (score < 4.5) return 'Verrouillée';
  if (score >= 7.0) return 'Activée';
  return 'En Éveil';
}

export function countActivatedCoreSpheres(progress: Record<SphereCode, SphereProgress>): number {
  const balance = computePillarBalance(progress);
  return SEPHIROTH_DEFINITIONS.filter(
    (def) => !def.isHidden && getSphereStatus(def.code, progress, balance) === 'Activée'
  ).length;
}

export function isPathIlluminated(
  path: Path22,
  progress: Record<SphereCode, SphereProgress>
): boolean {
  const balance = computePillarBalance(progress);
  return (
    getSphereStatus(path.from, progress, balance) === 'Activée' &&
    getSphereStatus(path.to, progress, balance) === 'Activée'
  );
}

export function computeActivatedScoreAfterSeal(current: SphereProgress): {
  nextScore: number;
  nextQuests: number;
} {
  const bonus =
    0.5 + (current.challengeChecked ? 0.2 : 0) + (current.somaticCompleted ? 0.2 : 0);
  const nextScore = clampScore(current.score + bonus);
  const nextQuests = Math.min(3, current.questsCompleted + 1);
  return { nextScore, nextQuests };
}

export function canonicalLedgerPayload(
  entry: Omit<LedgerEntry, 'hash'>
): string {
  return JSON.stringify({
    id: entry.id,
    timestamp: entry.timestamp,
    type: entry.type,
    sphereCode: entry.sphereCode,
    summary: entry.summary,
    reflection: entry.reflection ?? '',
    scoreBefore: entry.scoreBefore ?? null,
    scoreAfter: entry.scoreAfter ?? null,
    prevHash: entry.prevHash,
  });
}

export async function sha256Hex(payload: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API (crypto.subtle) indisponible dans cet environnement.');
  }
  const hashBuffer = await subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(hashBuffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function createSealedLedgerEntry(
  params: Omit<LedgerEntry, 'hash' | 'id' | 'timestamp'> & { id?: string; timestamp?: string }
): Promise<LedgerEntry> {
  const base: Omit<LedgerEntry, 'hash'> = {
    id: params.id ?? `seal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: params.timestamp ?? new Date().toISOString(),
    type: params.type,
    sphereCode: params.sphereCode,
    summary: params.summary,
    reflection: params.reflection,
    scoreBefore: params.scoreBefore,
    scoreAfter: params.scoreAfter,
    prevHash: params.prevHash,
  };
  const hash = await sha256Hex(canonicalLedgerPayload(base));
  return { ...base, hash };
}

export async function verifyLedgerChain(
  ledger: LedgerEntry[]
): Promise<{ valid: boolean; checkedCount: number; brokenIndex: number | null; reason?: string }> {
  if (ledger.length === 0) {
    return { valid: true, checkedCount: 0, brokenIndex: null };
  }

  for (let i = 0; i < ledger.length; i++) {
    const entry = ledger[i];
    // Verify prevHash linkage for every entry after genesis
    if (i > 0 && entry.prevHash !== ledger[i - 1].hash) {
      return {
        valid: false,
        checkedCount: i,
        brokenIndex: i,
        reason: `Rupture de chaînage prevHash à l'entrée #${i + 1} (${entry.id}).`,
      };
    }

    // Re-hash non-seed entries created by createSealedLedgerEntry (seed genesis/act entries have fixed deterministic hashes unless recomputed)
    if (!entry.id.startsWith('genesis-') && !entry.id.startsWith('act-000')) {
      const { hash, ...rest } = entry;
      const expected = await sha256Hex(canonicalLedgerPayload(rest));
      if (expected !== hash) {
        return {
          valid: false,
          checkedCount: i,
          brokenIndex: i,
          reason: `Empreinte SHA-256 altérée à l'entrée #${i + 1} (${entry.id}).`,
        };
      }
    }
  }

  return { valid: true, checkedCount: ledger.length, brokenIndex: null };
}

export function formatObsidianMarkdown(state: PersistedAppState): string {
  const balance = computePillarBalance(state.progress);
  const daatOpen = isDaatUnlocked(state.progress);
  const activatedCore = countActivatedCoreSpheres(state.progress);
  const illuminatedPaths = PATHS_22.filter((p) => isPathIlluminated(p, state.progress));
  const latestHash = state.ledger[state.ledger.length - 1]?.hash ?? '00000000';
  const exportDate = new Date().toISOString().slice(0, 10);

  const lines: string[] = [
    '---',
    `title: "THIRTY3 — Arbre des Sephiroth (${exportDate})"`,
    `date: ${exportDate}`,
    'tags: [thirty3, kabbale, sephiroth, tikkoun, pardes, sha256]',
    `activated_spheres: ${activatedCore}/10`,
    `daat_unlocked: ${daatOpen}`,
    `pillar_rigueur: ${balance.rigueur.toFixed(1)}`,
    `pillar_equilibre: ${balance.equilibre.toFixed(1)}`,
    `pillar_misericorde: ${balance.misericorde.toFixed(1)}`,
    `latest_sha256: "${latestHash}"`,
    '---',
    '',
    '# THIRTY3 — Arbre des Sephiroth (Export Obsidian)',
    '',
    `> [!abstract] Synthèse d'Ascension — ${exportDate}`,
    `> - **Sphères Activées :** ${activatedCore}/10 · **Da'at :** ${daatOpen ? 'Illuminée' : 'Voile de l’Abîme'}`,
    `> - **Équilibre des 3 Piliers :** Rigueur **${balance.rigueur.toFixed(1)}** | Équilibre **${balance.equilibre.toFixed(1)}** | Miséricorde **${balance.misericorde.toFixed(1)}**`,
    `> - **Sentiers Illuminés :** ${illuminatedPaths.length}/22`,
    `> - **Dernier Sceau SHA-256 :** \`${latestHash}\``,
    '',
    '## 1. État des 10+1 Sphères & Accomplissements',
    '',
    '| Code | Sphère | Pilier | Score | Statut | Quêtes 5:1 | Kliphah (Ombre) | Dernier Sceau |',
    '| :--- | :--- | :--- | :---: | :--- | :---: | :--- | :--- |',
  ];

  for (const code of SPHERE_ORDER) {
    const def = SEPHIROTH_MAP[code];
    const prog = state.progress[code];
    const status = getSphereStatus(code, state.progress, balance);
    const hashShort = prog.lastHash ? `\`${prog.lastHash.slice(0, 12)}\`` : '—';
    lines.push(
      `| \`${code}\` | [[${def.name}]] (${def.title}) | ${def.pillar} | **${prog.score.toFixed(1)}/10** | ${status} | ${prog.questsCompleted}/3 | ${def.kliphahName} | ${hashShort} |`
    );
  }

  lines.push('', '## 2. Sentiers Illuminés (Convergence)', '');
  if (illuminatedPaths.length === 0) {
    lines.push('_Aucun sentier encore illuminé. Activez deux sphères adjacentes (≥ 7.0/10) pour éveiller un sentier._');
  } else {
    for (const p of illuminatedPaths) {
      lines.push(
        `- **${p.hebrewLetter} ${p.letterName}** (${p.from} ↔ ${p.to}) — *${p.archetype}* (${p.elementOrPlanet}) : ${p.meaning}`
      );
    }
  }

  lines.push('', '## 3. Journal PaRDeS (4 Niveaux)', '');
  if (state.pardesEntries.length === 0) {
    lines.push('_Aucune note PaRDeS enregistrée._');
  } else {
    for (const entry of state.pardesEntries) {
      const def = SEPHIROTH_MAP[entry.sphereCode];
      lines.push(
        `### [[${def.name}]] — ${entry.title}`,
        `*Date : ${entry.createdAt.slice(0, 16).replace('T', ' ')} · Sceau : \`${entry.hash.slice(0, 16)}\`*`,
        '',
        `- **Pshat (Littéral) :** ${entry.pshat}`,
        `- **Remez (Allusion) :** ${entry.remez}`,
        `- **Drash (Interprétation) :** ${entry.drash}`,
        `- **Sod (Secret) :** ${entry.sod}`,
        ''
      );
    }
  }

  lines.push('## 4. Registre Cryptographique SHA-256 (Preuves & Réflexions Tikkoun)', '');
  for (const item of [...state.ledger].reverse()) {
    lines.push(
      `- **[${item.type}]** \`${item.timestamp.slice(0, 19).replace('T', ' ')}\` · Sphère \`${item.sphereCode}\` — ${item.summary}`
    );
    if (item.reflection) {
      lines.push(`  - *Tikkoun :* ${item.reflection}`);
    }
    lines.push(`  - *SHA-256 :* \`${item.hash}\``);
  }

  lines.push('');
  return lines.join('\n');
}

export function formatObsidianJson(state: PersistedAppState): string {
  const balance = computePillarBalance(state.progress);
  const payload = {
    schema: 'thirty3.sephiroth.obsidian.v1',
    exportedAt: new Date().toISOString(),
    summary: {
      activatedSpheres: countActivatedCoreSpheres(state.progress),
      totalCoreSpheres: 10,
      daatUnlocked: isDaatUnlocked(state.progress),
      pillarBalance: balance,
      illuminatedPathsCount: PATHS_22.filter((p) => isPathIlluminated(p, state.progress)).length,
    },
    spheres: SPHERE_ORDER.map((code) => ({
      ...state.progress[code],
      name: SEPHIROTH_MAP[code].name,
      title: SEPHIROTH_MAP[code].title,
      pillar: SEPHIROTH_MAP[code].pillar,
      kliphah: SEPHIROTH_MAP[code].kliphahName,
      status: getSphereStatus(code, state.progress, balance),
    })),
    pardesJournal: state.pardesEntries,
    sha256Ledger: state.ledger,
    customSigilsCount: state.customSigils.length,
  };
  return JSON.stringify(payload, null, 2);
}

/* =========================================================================
   EXECUTIVE SYNTHESIS ENGINE (5:1 LEVERAGE & PRIORITY SEPHIRAH)
   ========================================================================= */

export interface ExecutiveSynthesisAction {
  id: string;
  sphereCode: SphereCode;
  label: string;
  impactDelta: number;
}

export interface ExecutiveSynthesis {
  prioritySphere: SphereCode;
  secondarySphere: SphereCode;
  activatedCount: number;
  daatUnlocked: boolean;
  daatPrereqsMet: number;
  illuminatedPathsCount: number;
  efficiencyRatio: string;
  liveLog: string;
  decision: string;
  inOtherWords: string;
  risks: string[];
  nextActions: ExecutiveSynthesisAction[];
}

export function computeExecutiveSynthesis(
  progress: Record<SphereCode, SphereProgress>,
  balanceInput?: PillarBalance
): ExecutiveSynthesis {
  const balance = balanceInput ?? computePillarBalance(progress);
  const activatedCount = countActivatedCoreSpheres(progress);
  const daatOpen = isDaatUnlocked(progress);
  const daatMet = countDaatPrerequisitesMet(progress);
  const illuminatedPathsCount = PATHS_22.filter((p) => isPathIlluminated(p, progress)).length;

  // Priority selection:
  // 1) If Da'at prerequisites (MA..CS) have any sphere below 7.0, target the one closest to unlocking or lowest on weakest pillar.
  // 2) Otherwise target the lowest-scoring core sphere on the weakest pillar, or overall lowest core sphere.
  const missingDaat = DAAT_PREREQUISITE_SPHERES.filter(
    (code) => (progress[code]?.score ?? 0) < DAAT_UNLOCK_THRESHOLD
  );

  let prioritySphere: SphereCode = 'NE';
  if (missingDaat.length > 0) {
    missingDaat.sort((a, b) => {
      const aWeak = SEPHIROTH_MAP[a].pillar === balance.weakestPillar ? 0 : 1;
      const bWeak = SEPHIROTH_MAP[b].pillar === balance.weakestPillar ? 0 : 1;
      if (aWeak !== bWeak) return aWeak - bWeak;
      return (progress[a]?.score ?? 0) - (progress[b]?.score ?? 0);
    });
    prioritySphere = missingDaat[0];
  } else {
    const coreSorted = SEPHIROTH_DEFINITIONS.filter((d) => !d.isHidden).sort((a, b) => {
      const aWeak = a.pillar === balance.weakestPillar ? 0 : 1;
      const bWeak = b.pillar === balance.weakestPillar ? 0 : 1;
      const scoreDiff = (progress[a.code]?.score ?? 0) - (progress[b.code]?.score ?? 0);
      if (Math.abs(scoreDiff) < 0.6 && aWeak !== bWeak) return aWeak - bWeak;
      return scoreDiff;
    });
    prioritySphere = coreSorted[0]?.code ?? 'KE';
  }

  // Secondary sphere for counterweight stabilization
  const weakestPillarSpheres = SEPHIROTH_DEFINITIONS.filter(
    (d) => !d.isHidden && d.code !== prioritySphere && d.pillar === balance.weakestPillar
  ).sort((a, b) => (progress[a.code]?.score ?? 0) - (progress[b.code]?.score ?? 0));

  const fallbackSecondary = SEPHIROTH_DEFINITIONS.filter(
    (d) => !d.isHidden && d.code !== prioritySphere
  ).sort((a, b) => (progress[a.code]?.score ?? 0) - (progress[b.code]?.score ?? 0));

  const secondarySphere: SphereCode =
    weakestPillarSpheres[0]?.code ?? fallbackSecondary[0]?.code ?? 'TI';

  const pDef = SEPHIROTH_MAP[prioritySphere];
  const pScore = progress[prioritySphere]?.score ?? 0;
  const sDef = SEPHIROTH_MAP[secondarySphere];
  const sScore = progress[secondarySphere]?.score ?? 0;

  const leftRightDelta = Math.round(Math.abs(balance.rigueur - balance.misericorde) * 10) / 10;
  const efficiencyPct = Math.min(99, Math.round(balance.overall * 10 + (balance.isBalanced ? 8 : -6)));
  const efficiencyRatio = `5:1 · ${efficiencyPct}%`;

  const liveLog = [
    `ANALYSE COCKPIT THIRTY3 — Piliers : Rigueur ${balance.rigueur.toFixed(1)} | Équilibre ${balance.equilibre.toFixed(1)} | Miséricorde ${balance.misericorde.toFixed(1)} (écart max ${balance.maxDelta.toFixed(1)} pt).`,
    `Topologie active : ${activatedCount}/10 sphères activées, ${illuminatedPathsCount}/22 sentiers illuminés, seuil Da'at ${daatOpen ? 'OUVERT' : `${daatMet}/7`}.`,
    `Levier 5:1 prioritaire verrouillé sur ${pDef.name} (${pDef.code} · ${pScore.toFixed(1)}/10) — Pilier ${pDef.pillar} · Ombre surveillée : ${pDef.kliphahName}.`,
  ].join(' ');

  const decision = !daatOpen && missingDaat.length > 0
    ? `Activer en priorité ${pDef.name} (${pDef.code} · ${pScore.toFixed(1)}/10) sur le pilier ${pDef.pillar}. Un gain ciblé de +${Math.max(0.2, Math.round((7.0 - pScore) * 10) / 10).toFixed(1)} pt débloque le seuil 7.0 et rapproche directement l'illumination de Da'at (${daatMet}/7).`
    : `Concentrer le cycle actuel sur ${pDef.name} (${pDef.code} · ${pScore.toFixed(1)}/10) pour renforcer le pilier ${balance.weakestPillar} (${
        balance.weakestPillar === 'Rigueur'
          ? balance.rigueur
          : balance.weakestPillar === 'Miséricorde'
            ? balance.misericorde
            : balance.equilibre
      }/10) et harmoniser l'ensemble de l'Arbre.`;

  const inOtherWords = `Plutôt que de disperser votre énergie sur toutes les sphères à la fois, un petit effort ciblé sur ${pDef.name} produira l'effet d'entraînement le plus rapide sur votre stabilité globale. En consolidant ${pDef.title.toLowerCase()} aujourd'hui, vous rééquilibrez naturellement votre axe ${balance.weakestPillar.toLowerCase()} sans forcer.`;

  const risks: string[] = [];
  risks.push(
    `Ombre active ${pDef.kliphahName} (${pDef.name}) : ${pDef.weaknesses[0]}.`
  );
  if (leftRightDelta >= 0.5) {
    const heavier = balance.rigueur > balance.misericorde ? 'Rigueur (Gauche)' : 'Miséricorde (Droit)';
    const lighter = balance.rigueur > balance.misericorde ? 'Miséricorde (Droit)' : 'Rigueur (Gauche)';
    risks.push(
      `Déséquilibre Gauche/Droite (${leftRightDelta.toFixed(1)} pt) : le pilier ${heavier} domine ${lighter}, créant une tension entre contrôle et fluidité.`
    );
  } else {
    risks.push(
      `Vigilance secondaire ${sDef.kliphahName} (${sDef.name} · ${sScore.toFixed(1)}/10) : ${sDef.weaknesses[0]}.`
    );
  }
  if (!daatOpen) {
    risks.push(
      `Abîme de Da'at encore voilé (${daatMet}/7 prérequis ≥ 7.0) : risque de fuite mentale si l'ancrage somatique est sauté.`
    );
  } else {
    risks.push(
      `Sur-tension couronne : maintenir l'ancrage corporel Malkuth (${progress.MA.score.toFixed(1)}/10) pour éviter toute dissociation.`
    );
  }

  const nextActions: ExecutiveSynthesisAction[] = [
    {
      id: `act-primary-${prioritySphere}`,
      sphereCode: prioritySphere,
      label: `[${pDef.code}] Défi 5:1 : ${pDef.challenge51}`,
      impactDelta: 0.4,
    },
    {
      id: `act-somatic-${prioritySphere}`,
      sphereCode: prioritySphere,
      label: `[${pDef.code}] Ancrage (${pDef.anchor}) : ${pDef.somaticExercise}`,
      impactDelta: 0.2,
    },
    {
      id: `act-counterweight-${secondarySphere}`,
      sphereCode: secondarySphere,
      label: `[${sDef.code}] Contrepoids ${sDef.pillar} : ${sDef.challenge51}`,
      impactDelta: 0.2,
    },
  ];

  return {
    prioritySphere,
    secondarySphere,
    activatedCount,
    daatUnlocked: daatOpen,
    daatPrereqsMet: daatMet,
    illuminatedPathsCount,
    efficiencyRatio,
    liveLog,
    decision,
    inOtherWords,
    risks,
    nextActions,
  };
}

/* =========================================================================
   ALGORITHMIC INTENTION SIGIL GENERATOR (9-POINT SACRED CIRCLE)
   ========================================================================= */

export interface SacredWheelPoint {
  index: number; // 1..9
  x: number; // normalized -1..1
  y: number; // normalized -1..1
  letters: string;
}

const WHEEL_RADIUS = 0.8;

export const SACRED_9_POINTS: SacredWheelPoint[] = Array.from({ length: 9 }, (_, i) => {
  const angle = (i * Math.PI * 2) / 9 - Math.PI / 2;
  const letterGroups = ['AJS', 'BKT', 'CLU', 'DMV', 'ENW', 'FOX', 'GPY', 'HQZ', 'IR'];
  return {
    index: i + 1,
    x: Math.round(Math.cos(angle) * WHEEL_RADIUS * 1000) / 1000,
    y: Math.round(Math.sin(angle) * WHEEL_RADIUS * 1000) / 1000,
    letters: letterGroups[i],
  };
});

export interface IntentionSigilResult {
  rawIntention: string;
  consonants: string[];
  pointSequence: number[]; // 1..9 indices on the sacred 9-point circle
  strokes: VectorStroke[];
  isValid: boolean;
}

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U', 'Y']);

export function generateIntentionSigil(intention: string): IntentionSigilResult {
  // 1. Strip diacritics, uppercase, keep only A-Z letters
  const cleaned = intention
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');

  // 2. Remove vowels and duplicate consonants while preserving order
  const seen = new Set<string>();
  const consonants: string[] = [];
  for (const ch of cleaned) {
    if (VOWELS.has(ch) || seen.has(ch)) continue;
    seen.add(ch);
    consonants.push(ch);
  }

  // 3. Map each consonant to Pythagorean wheel point 1..9: (charCode - 65) % 9 + 1
  const pointSequence = consonants.map((ch) => ((ch.charCodeAt(0) - 65) % 9) + 1);

  if (pointSequence.length === 0) {
    return {
      rawIntention: intention,
      consonants: [],
      pointSequence: [],
      strokes: [],
      isValid: false,
    };
  }

  // 4. Construct vector strokes connecting the 9-point sacred circle nodes
  const mainPoints = pointSequence.map((ptIdx) => {
    const node = SACRED_9_POINTS[ptIdx - 1];
    return { x: node.x, y: node.y };
  });

  const strokes: VectorStroke[] = [];

  if (mainPoints.length === 1) {
    // Single consonant: radial vector from center to point
    strokes.push({
      points: [{ x: 0, y: 0 }, mainPoints[0]],
    });
  } else {
    // Collapse consecutive identical wheel nodes slightly via a gentle inward detent so loops stay visible
    const traced: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < mainPoints.length; i++) {
      const curr = mainPoints[i];
      if (i > 0 && curr.x === mainPoints[i - 1].x && curr.y === mainPoints[i - 1].y) {
        traced.push({ x: curr.x * 0.48, y: curr.y * 0.48 });
      }
      traced.push(curr);
    }
    strokes.push({ points: traced });
  }

  // Add occult start-node ring (small circle around first vertex)
  const start = mainPoints[0];
  const startRing: Array<{ x: number; y: number }> = [];
  const ringR = 0.085;
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    startRing.push({
      x: start.x + Math.cos(a) * ringR,
      y: start.y + Math.sin(a) * ringR,
    });
  }
  strokes.push({ points: startRing });

  // Add occult end-node perpendicular serif bar at final vertex
  const end = mainPoints[mainPoints.length - 1];
  const prev = mainPoints.length > 1 ? mainPoints[mainPoints.length - 2] : { x: 0, y: 0 };
  const dx = end.x - prev.x;
  const dy = end.y - prev.y;
  const len = Math.hypot(dx, dy) || 1;
  const perpX = (-dy / len) * 0.095;
  const perpY = (dx / len) * 0.095;
  strokes.push({
    points: [
      { x: end.x - perpX, y: end.y - perpY },
      { x: end.x + perpX, y: end.y + perpY },
    ],
  });

  return {
    rawIntention: intention,
    consonants,
    pointSequence,
    strokes,
    isValid: true,
  };
}

/* =========================================================================
   DYNAMIC KABBALISTIC BINAURAL FREQUENCY ENGINE (33 Hz MALKUTH → 963 Hz KETHER)
   ========================================================================= */

export const SPHERE_FREQUENCY_PROFILES: Record<SphereCode, SphereFrequencyProfile> = {
  MA: {
    code: 'MA',
    carrierHz: 33,
    binauralBeatHz: 2.5,
    brainwaveBand: 'Delta',
    stateLabel: 'Delta · Ancrage profond',
    intention: 'Résonance THIRTY3 · Enracinement somatique, stabilité corporelle et incarnation.',
  },
  YE: {
    code: 'YE',
    carrierHz: 174,
    binauralBeatHz: 4.5,
    brainwaveBand: 'Theta',
    stateLabel: 'Theta bas · Subconscient',
    intention: 'Fondation onirique, apaisement des tensions et reprogrammation des habitudes.',
  },
  HO: {
    code: 'HO',
    carrierHz: 285,
    binauralBeatHz: 14.0,
    brainwaveBand: 'Beta',
    stateLabel: 'Beta bas · Clarté mentale',
    intention: 'Structuration cognitive, précision analytique et parole juste.',
  },
  NE: {
    code: 'NE',
    carrierHz: 396,
    binauralBeatHz: 7.83,
    brainwaveBand: 'Theta',
    stateLabel: 'Schumann 7.83 Hz · Élan vital',
    intention: 'Libération des blocages émotionnels et endurance créative soutenue.',
  },
  GE: {
    code: 'GE',
    carrierHz: 417,
    binauralBeatHz: 16.0,
    brainwaveBand: 'Beta',
    stateLabel: 'Beta actif · Discernement',
    intention: 'Rigueur constructive, coupure des distractions et discipline souveraine.',
  },
  TI: {
    code: 'TI',
    carrierHz: 528,
    binauralBeatHz: 10.0,
    brainwaveBand: 'Alpha',
    stateLabel: 'Alpha · Cohérence cardiaque',
    intention: 'Harmonisation centrale des 3 Piliers, réparation cellulaire et beauté.',
  },
  CS: {
    code: 'CS',
    carrierHz: 639,
    binauralBeatHz: 8.5,
    brainwaveBand: 'Alpha',
    stateLabel: 'Alpha · Ouverture & Lien',
    intention: 'Expansion bienveillante, abondance consciente et rayonnement relationnel.',
  },
  DA: {
    code: 'DA',
    carrierHz: 741,
    binauralBeatHz: 6.0,
    brainwaveBand: 'Theta',
    stateLabel: 'Theta profond · Abîme',
    intention: 'Traversée du voile de Da’at, lucidité intuitive et transmutation de l’ombre.',
  },
  BI: {
    code: 'BI',
    carrierHz: 777,
    binauralBeatHz: 12.0,
    brainwaveBand: 'Alpha',
    stateLabel: 'Alpha-SMR · Architecture',
    intention: 'Compréhension systémique, silence contemplatif et gestation des formes.',
  },
  CH: {
    code: 'CH',
    carrierHz: 852,
    binauralBeatHz: 33.0,
    brainwaveBand: 'Gamma',
    stateLabel: 'Gamma 33 Hz · Éclair intuitif',
    intention: 'Éveil de la sagesse directe, étincelle créatrice et vision panoramique.',
  },
  KE: {
    code: 'KE',
    carrierHz: 963,
    binauralBeatHz: 40.0,
    brainwaveBand: 'Gamma',
    stateLabel: 'Gamma 40 Hz · Unité Couronne',
    intention: 'Syntonisation supérieure, présence pure et alignement intégral de l’Arbre.',
  },
};

export const ASCENDING_SPHERE_FREQUENCIES: SphereCode[] = [
  'MA',
  'YE',
  'HO',
  'NE',
  'GE',
  'TI',
  'CS',
  'DA',
  'BI',
  'CH',
  'KE',
];

export function getSphereFrequencyProfile(code: SphereCode): SphereFrequencyProfile {
  return SPHERE_FREQUENCY_PROFILES[code];
}

export function classifyBrainwaveBand(beatHz: number): BrainwaveBand {
  if (beatHz < 4) return 'Delta';
  if (beatHz < 8) return 'Theta';
  if (beatHz < 13) return 'Alpha';
  if (beatHz < 30) return 'Beta';
  return 'Gamma';
}

export function computeStereoChannels(
  carrierHz: number,
  beatHz: number,
  binauralEnabled: boolean
): { leftHz: number; rightHz: number; effectiveBeatHz: number } {
  const safeCarrier = Math.max(33, Math.min(963, carrierHz));
  const safeBeat = Math.max(0.5, Math.min(40, beatHz));
  if (!binauralEnabled) {
    const rounded = Math.round(safeCarrier * 100) / 100;
    return { leftHz: rounded, rightHz: rounded, effectiveBeatHz: 0 };
  }
  const half = safeBeat / 2;
  const leftHz = Math.max(20, Math.round((safeCarrier - half) * 100) / 100);
  const rightHz = Math.round((leftHz + safeBeat) * 100) / 100;
  return {
    leftHz,
    rightHz,
    effectiveBeatHz: Math.round((rightHz - leftHz) * 100) / 100,
  };
}

/* =========================================================================
   CRYPTOGRAPHIC SEALED & SIGNED JSON EXPORT ENGINE (SIMULATED ED25519 SEAL)
   ========================================================================= */

const SIMULATED_SIGNER_KEY_ID = 'THIRTY3-LOCAL-ED25519-SIM-33';
const SIMULATED_SIGNATURE_DOMAIN = 'THIRTY3::SEPHIROTH::SEALED_EXPORT::V2';

export async function buildSealedCryptographicExport(
  state: PersistedAppState,
  exportedAtOverride?: string
): Promise<SealedCryptoBundle> {
  const exportedAt = exportedAtOverride ?? new Date().toISOString();
  const balance = computePillarBalance(state.progress);
  const audit = await verifyLedgerChain(state.ledger);
  const genesisHash = state.ledger[0]?.hash ?? '0'.repeat(64);
  const headHash = state.ledger[state.ledger.length - 1]?.hash ?? '0'.repeat(64);

  const payload: SealedCryptoPayload = {
    schema: 'thirty3.sephiroth.crypto-seal.v2',
    exportedAt,
    integrityAudit: {
      ledgerValid: audit.valid,
      checkedBlocks: audit.checkedCount,
      genesisHash,
      headHash,
    },
    treeOfLife: {
      activatedCoreSpheres: countActivatedCoreSpheres(state.progress),
      totalCoreSpheres: 10,
      daatUnlocked: isDaatUnlocked(state.progress),
      illuminatedPathsCount: PATHS_22.filter((p) => isPathIlluminated(p, state.progress)).length,
      pillarBalance: balance,
      spheres: SPHERE_ORDER.map((code) => {
        const def = SEPHIROTH_MAP[code];
        const freq = getSphereFrequencyProfile(code);
        return {
          ...state.progress[code],
          name: def.name,
          title: def.title,
          pillar: def.pillar,
          kliphah: def.kliphahName,
          status: getSphereStatus(code, state.progress, balance),
          tunedFrequencyHz: freq.carrierHz,
          binauralBeatHz: freq.binauralBeatHz,
        };
      }),
    },
    validatedSha256Ledger: state.ledger,
    journalNotes: {
      pardesEntries: state.pardesEntries,
      tikkounReflections: state.ledger
        .filter((entry) => Boolean(entry.reflection && entry.reflection.trim().length > 0))
        .map((entry) => ({
          ledgerId: entry.id,
          timestamp: entry.timestamp,
          sphereCode: entry.sphereCode,
          summary: entry.summary,
          reflection: entry.reflection!,
          hash: entry.hash,
        })),
    },
  };

  const canonicalPayload = JSON.stringify(payload);
  const payloadSha256 = await sha256Hex(canonicalPayload);
  const signerFingerprint = (
    await sha256Hex(`${SIMULATED_SIGNER_KEY_ID}::${genesisHash}`)
  ).slice(0, 32);

  // Deterministic 64-byte (128 hex char) simulated digital signature bound to payload digest, ledger head, and signer fingerprint
  const sigPartA = await sha256Hex(
    `${SIMULATED_SIGNATURE_DOMAIN}::A::${payloadSha256}::${headHash}::${exportedAt}`
  );
  const sigPartB = await sha256Hex(
    `${SIMULATED_SIGNATURE_DOMAIN}::B::${sigPartA}::${SIMULATED_SIGNER_KEY_ID}::${signerFingerprint}`
  );

  return {
    payload,
    digitalSignature: {
      algorithm: 'Ed25519-SIMULATED (SHA-256-DERIVED)',
      simulated: true,
      simulatedNotice:
        'Signature numérique simulée hors-ligne dérivée du condensat SHA-256 canonique et de la chaîne de blocs locale THIRTY3.',
      keyId: SIMULATED_SIGNER_KEY_ID,
      signerFingerprint,
      payloadSha256,
      signatureHex: `${sigPartA}${sigPartB}`,
      signedAt: exportedAt,
    },
  };
}

export async function verifySealedCryptographicExport(
  bundle: SealedCryptoBundle
): Promise<{
  valid: boolean;
  payloadDigestMatches: boolean;
  signatureMatches: boolean;
  ledgerValid: boolean;
  reason?: string;
}> {
  const canonicalPayload = JSON.stringify(bundle.payload);
  const expectedPayloadSha256 = await sha256Hex(canonicalPayload);
  const payloadDigestMatches = expectedPayloadSha256 === bundle.digitalSignature.payloadSha256;

  const genesisHash = bundle.payload.validatedSha256Ledger[0]?.hash ?? '0'.repeat(64);
  const headHash =
    bundle.payload.validatedSha256Ledger[bundle.payload.validatedSha256Ledger.length - 1]?.hash ??
    '0'.repeat(64);

  const expectedFingerprint = (
    await sha256Hex(`${bundle.digitalSignature.keyId}::${genesisHash}`)
  ).slice(0, 32);

  const expectedPartA = await sha256Hex(
    `${SIMULATED_SIGNATURE_DOMAIN}::A::${expectedPayloadSha256}::${headHash}::${bundle.digitalSignature.signedAt}`
  );
  const expectedPartB = await sha256Hex(
    `${SIMULATED_SIGNATURE_DOMAIN}::B::${expectedPartA}::${bundle.digitalSignature.keyId}::${expectedFingerprint}`
  );
  const expectedSignature = `${expectedPartA}${expectedPartB}`;

  const signatureMatches =
    expectedFingerprint === bundle.digitalSignature.signerFingerprint &&
    expectedSignature === bundle.digitalSignature.signatureHex;

  const ledgerCheck = await verifyLedgerChain(bundle.payload.validatedSha256Ledger);

  if (!payloadDigestMatches) {
    return {
      valid: false,
      payloadDigestMatches: false,
      signatureMatches: false,
      ledgerValid: ledgerCheck.valid,
      reason: 'Le condensat SHA-256 du contenu JSON ne correspond plus au sceau déclaré (altération détectée).',
    };
  }

  if (!signatureMatches) {
    return {
      valid: false,
      payloadDigestMatches: true,
      signatureMatches: false,
      ledgerValid: ledgerCheck.valid,
      reason: 'La signature numérique simulée ne correspond pas à la clé locale ou à la tête de chaîne.',
    };
  }

  if (!ledgerCheck.valid) {
    return {
      valid: false,
      payloadDigestMatches: true,
      signatureMatches: true,
      ledgerValid: false,
      reason: ledgerCheck.reason ?? 'Rupture détectée dans le registre SHA-256 exporté.',
    };
  }

  return {
    valid: true,
    payloadDigestMatches: true,
    signatureMatches: true,
    ledgerValid: true,
  };
}


