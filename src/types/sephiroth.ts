export type PillarType = 'Rigueur' | 'Équilibre' | 'Miséricorde';

export type SphereStatus = 'Verrouillée' | 'En Éveil' | 'Activée' | 'Déséquilibre';

export type SphereCode =
  | 'KE'
  | 'CH'
  | 'BI'
  | 'DA'
  | 'CS'
  | 'GE'
  | 'TI'
  | 'NE'
  | 'HO'
  | 'YE'
  | 'MA';

export type WorldName = 'Atziluth' | 'Beriah' | 'Yetzirah' | 'Assiyah';

export interface SephirahDefinition {
  id: number; // 1..10, 11 for Da'at
  code: SphereCode;
  name: string;
  hebrew: string;
  title: string;
  pillar: PillarType;
  world: WorldName;
  color: string;
  anchor: string;
  description: string;
  keyAptitudes: string[];
  strengths: string[];
  strongestAxis: string;
  kliphahName: string;
  kliphahTitle: string;
  weaknesses: string[];
  challenge51: string;
  somaticExercise: string;
  somaticDurationSec: number;
  tikkounQuestion: string;
  // Normalized coordinates in SVG viewBox (0..640 x 0..760)
  x: number;
  y: number;
  isHidden?: boolean;
}

export interface SphereProgress {
  code: SphereCode;
  score: number; // 0.0 - 10.0
  questsCompleted: number; // 0 - 3
  lastSealedAt: string | null;
  lastHash: string | null;
  challengeChecked: boolean;
  somaticCompleted: boolean;
}

export interface Path22 {
  id: number; // 11..32 traditional Kabbalah numbering
  index: number; // 1..22
  hebrewLetter: string;
  letterName: string;
  from: SphereCode;
  to: SphereCode;
  archetype: string;
  elementOrPlanet: string;
  category: 'Mère' | 'Double' | 'Simple';
  meaning: string;
}

export interface LedgerEntry {
  id: string;
  timestamp: string;
  type: 'ACTIVATION' | 'DIAGNOSTIC' | 'PARDES' | 'TIKKOUN' | 'GENESIS';
  sphereCode: SphereCode | 'ALL';
  summary: string;
  reflection?: string;
  scoreBefore?: number;
  scoreAfter?: number;
  prevHash: string;
  hash: string;
}

export type PardesLevel = 'Pshat' | 'Remez' | 'Drash' | 'Sod';

export interface PardesEntry {
  id: string;
  createdAt: string;
  sphereCode: SphereCode;
  title: string;
  pshat: string;
  remez: string;
  drash: string;
  sod: string;
  hash: string;
}

export type BuiltinSigilId =
  | 'metatron'
  | 'flowerOfLife'
  | 'hexagram'
  | 'sriYantra'
  | 'hebrewLetters'
  | 'pentagram'
  | 'fibonacci';

export interface VectorStroke {
  points: Array<{ x: number; y: number }>; // normalized -1..1
}

export interface CustomSigil {
  id: string;
  name: string;
  kind: 'vector' | 'image';
  enabled: boolean;
  createdAt: string;
  symmetry?: 1 | 4 | 6 | 8;
  strokes?: VectorStroke[];
  imageDataUrl?: string; // processed neon luminance silhouette PNG data URL
}

export type MatrixColorMode = 'green' | 'gold' | 'hybrid';

export interface MatrixSettings {
  speed: number; // 0.3 .. 2.5
  sigilDensity: number; // 0 .. 100
  brightness: number; // 0.3 .. 1.5
  colorMode: MatrixColorMode;
  showFloorGrid: boolean;
  builtinSigils: Record<BuiltinSigilId, boolean>;
}

export type FrequencyHz = number;

export type BrainwaveBand = 'Delta' | 'Theta' | 'Alpha' | 'Beta' | 'Gamma';

export interface SphereFrequencyProfile {
  code: SphereCode;
  carrierHz: number; // 33 Hz (Malkuth) .. 963 Hz (Kether)
  binauralBeatHz: number; // 0.5 .. 40 Hz
  brainwaveBand: BrainwaveBand;
  stateLabel: string;
  intention: string;
}

export interface AudioSettings {
  isPlaying: boolean;
  frequency: number; // 33..963 Hz
  volume: number; // 0..1
  binauralEnabled: boolean;
  binauralBeatHz: number; // 0.5..40 Hz
  autoSyncSphere: boolean;
  activeSphereCode: SphereCode;
}

export interface SealedCryptoSignature {
  algorithm: 'Ed25519-SIMULATED (SHA-256-DERIVED)';
  simulated: true;
  simulatedNotice: string;
  keyId: string;
  signerFingerprint: string;
  payloadSha256: string;
  signatureHex: string; // 128 hex chars (64 bytes, Ed25519-equivalent length)
  signedAt: string;
}

export interface SealedCryptoPayload {
  schema: 'thirty3.sephiroth.crypto-seal.v2';
  exportedAt: string;
  integrityAudit: {
    ledgerValid: boolean;
    checkedBlocks: number;
    genesisHash: string;
    headHash: string;
  };
  treeOfLife: {
    activatedCoreSpheres: number;
    totalCoreSpheres: number;
    daatUnlocked: boolean;
    illuminatedPathsCount: number;
    pillarBalance: PillarBalance;
    spheres: Array<
      SphereProgress & {
        name: string;
        title: string;
        pillar: PillarType;
        kliphah: string;
        status: SphereStatus;
        tunedFrequencyHz: number;
        binauralBeatHz: number;
      }
    >;
  };
  validatedSha256Ledger: LedgerEntry[];
  journalNotes: {
    pardesEntries: PardesEntry[];
    tikkounReflections: Array<{
      ledgerId: string;
      timestamp: string;
      sphereCode: SphereCode | 'ALL';
      summary: string;
      reflection: string;
      hash: string;
    }>;
  };
}

export interface SealedCryptoBundle {
  payload: SealedCryptoPayload;
  digitalSignature: SealedCryptoSignature;
}

export type NavSection =
  | 'graphe-score'
  | 'arbre-vivant'
  | 'diagnostic-thermique'
  | 'sentiers-22'
  | 'miroir-kliphoth'
  | 'journal-pardes'
  | 'equilibre-piliers'
  | 'bibliotheque'
  | 'studio-sigils'
  | 'frequences-somatique'
  | 'registre-sha256'
  | 'parametres';

export type CentralTab = 'sephiroth' | 'kliphoth' | 'convergence';

export interface PillarBalance {
  rigueur: number;
  equilibre: number;
  misericorde: number;
  overall: number;
  maxDelta: number;
  isBalanced: boolean;
  dominantPillar: PillarType;
  weakestPillar: PillarType;
}

export interface PersistedAppState {
  version: number;
  progress: Record<SphereCode, SphereProgress>;
  ledger: LedgerEntry[];
  pardesEntries: PardesEntry[];
  customSigils: CustomSigil[];
  matrixSettings: MatrixSettings;
}
