import { useCallback, useEffect, useMemo, useState } from 'react';
import { LeftSidebar } from './components/LeftSidebar';
import { MatrixRainCanvas } from './components/MatrixRainCanvas';
import { RightInspector } from './components/RightInspector';
import {
  ExportModal,
  FrequenciesSomaticView,
  KabbalahLibraryView,
  KliphothWorkbenchView,
  LedgerSqliteView,
  PardesJournalView,
  Paths22View,
  PillarsAnalysisView,
  SettingsView,
  ThermalDiagnosticView,
} from './components/SecondaryViews';
import { SigilStudioView } from './components/SigilStudioView';
import { TopHud } from './components/TopHud';
import { TreeOfLifeGraph } from './components/TreeOfLifeGraph';
import { sacredAudioEngine } from './core/audioEngine';
import {
  clampScore,
  computeActivatedScoreAfterSeal,
  computeExecutiveSynthesis,
  computePillarBalance,
  countActivatedCoreSpheres,
  createSealedLedgerEntry,
  getSphereFrequencyProfile,
  isDaatUnlocked,
} from './core/engine';
import {
  loadPersistedState,
  resetPersistedState,
  savePersistedState,
} from './core/storage';
import { SEPHIROTH_MAP, SPHERE_ORDER } from './data/sephirothData';
import {
  AudioSettings,
  BuiltinSigilId,
  CentralTab,
  CustomSigil,
  LedgerEntry,
  MatrixSettings,
  NavSection,
  PardesEntry,
  PersistedAppState,
  SphereCode,
} from './types/sephiroth';

export default function App() {
  const [appState, setAppState] = useState<PersistedAppState>(() => loadPersistedState());
  const [activeSection, setActiveSection] = useState<NavSection>('graphe-score');
  const [centralTab, setCentralTab] = useState<CentralTab>('sephiroth');
  const [selectedSphere, setSelectedSphere] = useState<SphereCode>('TI');
  const [rightPanelMode, setRightPanelMode] = useState<'sphere' | 'synthesis'>('sphere');
  const [showExportModal, setShowExportModal] = useState(false);

  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => {
    const initialProfile = getSphereFrequencyProfile('TI');
    return {
      isPlaying: false,
      frequency: initialProfile.carrierHz,
      volume: 0.45,
      binauralEnabled: true,
      binauralBeatHz: initialProfile.binauralBeatHz,
      autoSyncSphere: true,
      activeSphereCode: 'TI',
    };
  });

  // Persist every state change to LocalDB (localStorage + IndexedDB mirror)
  useEffect(() => {
    savePersistedState(appState);
  }, [appState]);

  // Dynamically sync carrier frequency (33Hz Malkuth -> 963Hz Kether) and binaural beat with the active sphere
  useEffect(() => {
    if (!audioSettings.autoSyncSphere) return;
    const profile = getSphereFrequencyProfile(selectedSphere);
    setAudioSettings((prev) => {
      if (
        prev.activeSphereCode === selectedSphere &&
        prev.frequency === profile.carrierHz &&
        prev.binauralBeatHz === profile.binauralBeatHz
      ) {
        return prev;
      }
      return {
        ...prev,
        activeSphereCode: selectedSphere,
        frequency: profile.carrierHz,
        binauralBeatHz: profile.binauralBeatHz,
      };
    });
  }, [selectedSphere, audioSettings.autoSyncSphere]);

  // Keep Web Audio API engine synced with audio settings
  useEffect(() => {
    sacredAudioEngine.update(audioSettings);
  }, [audioSettings]);

  useEffect(() => {
    return () => {
      sacredAudioEngine.stop();
    };
  }, []);

  const pillarBalance = useMemo(
    () => computePillarBalance(appState.progress),
    [appState.progress]
  );

  const executiveSynthesis = useMemo(
    () => computeExecutiveSynthesis(appState.progress, pillarBalance),
    [appState.progress, pillarBalance]
  );

  const activatedCount = useMemo(
    () => countActivatedCoreSpheres(appState.progress),
    [appState.progress]
  );

  const daatUnlocked = useMemo(
    () => isDaatUnlocked(appState.progress),
    [appState.progress]
  );

  const latestHash = appState.ledger[appState.ledger.length - 1]?.hash ?? '';

  const isKliphothVisual =
    centralTab === 'kliphoth' || activeSection === 'miroir-kliphoth';

  const handleNavigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    if (section === 'arbre-vivant' || section === 'graphe-score') {
      setCentralTab('sephiroth');
    }
  }, []);

  const handleSelectSphere = useCallback((code: SphereCode) => {
    setSelectedSphere(code);
  }, []);

  const handleUpdateAudio = useCallback(
    (patch: Partial<AudioSettings>) => {
      setAudioSettings((prev) => {
        if (patch.autoSyncSphere === true) {
          const targetSphere = patch.activeSphereCode ?? selectedSphere;
          const profile = getSphereFrequencyProfile(targetSphere);
          return {
            ...prev,
            ...patch,
            autoSyncSphere: true,
            activeSphereCode: targetSphere,
            frequency: profile.carrierHz,
            binauralBeatHz: profile.binauralBeatHz,
          };
        }
        return { ...prev, ...patch };
      });
    },
    [selectedSphere]
  );

  const handleUpdateMatrixSettings = useCallback((patch: Partial<MatrixSettings>) => {
    setAppState((prev) => ({
      ...prev,
      matrixSettings: {
        ...prev.matrixSettings,
        ...patch,
      },
    }));
  }, []);

  const handleToggleBuiltinSigil = useCallback((id: BuiltinSigilId) => {
    setAppState((prev) => ({
      ...prev,
      matrixSettings: {
        ...prev.matrixSettings,
        builtinSigils: {
          ...prev.matrixSettings.builtinSigils,
          [id]: !prev.matrixSettings.builtinSigils[id],
        },
      },
    }));
  }, []);

  const handleAddCustomSigil = useCallback((sigil: CustomSigil) => {
    setAppState((prev) => ({
      ...prev,
      customSigils: [sigil, ...prev.customSigils],
    }));
  }, []);

  const handleToggleCustomSigil = useCallback((id: string) => {
    setAppState((prev) => ({
      ...prev,
      customSigils: prev.customSigils.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      ),
    }));
  }, []);

  const handleDeleteCustomSigil = useCallback((id: string) => {
    setAppState((prev) => ({
      ...prev,
      customSigils: prev.customSigils.filter((s) => s.id !== id),
    }));
  }, []);

  const handleToggleChallenge = useCallback((code: SphereCode) => {
    setAppState((prev) => ({
      ...prev,
      progress: {
        ...prev.progress,
        [code]: {
          ...prev.progress[code],
          challengeChecked: !prev.progress[code].challengeChecked,
        },
      },
    }));
  }, []);

  const handleMarkSomaticComplete = useCallback((code: SphereCode) => {
    setAppState((prev) => ({
      ...prev,
      progress: {
        ...prev.progress,
        [code]: {
          ...prev.progress[code],
          somaticCompleted: true,
        },
      },
    }));
  }, []);

  const handleSealSphere = useCallback(
    async (code: SphereCode, reflection: string): Promise<LedgerEntry> => {
      const current = appState.progress[code];
      const def = SEPHIROTH_MAP[code];
      const prevHash = appState.ledger[appState.ledger.length - 1]?.hash ?? '0'.repeat(64);
      const { nextScore, nextQuests } = computeActivatedScoreAfterSeal(current);

      const sealed = await createSealedLedgerEntry({
        type: 'ACTIVATION',
        sphereCode: code,
        summary: `Scellement ${def.name} (${def.title}) — Protocole 5:1 validé`,
        reflection,
        scoreBefore: current.score,
        scoreAfter: nextScore,
        prevHash,
      });

      setAppState((prev) => ({
        ...prev,
        progress: {
          ...prev.progress,
          [code]: {
            ...prev.progress[code],
            score: nextScore,
            questsCompleted: nextQuests,
            lastSealedAt: sealed.timestamp,
            lastHash: sealed.hash,
            challengeChecked: false,
            somaticCompleted: false,
          },
        },
        ledger: [...prev.ledger, sealed],
      }));

      return sealed;
    },
    [appState.progress, appState.ledger]
  );

  const handleValidateSynthesisActions = useCallback(async (): Promise<LedgerEntry> => {
    const prevHash = appState.ledger[appState.ledger.length - 1]?.hash ?? '0'.repeat(64);
    const pCode = executiveSynthesis.prioritySphere;
    const sCode = executiveSynthesis.secondarySphere;
    const pDef = SEPHIROTH_MAP[pCode];
    const sDef = SEPHIROTH_MAP[sCode];

    const pBefore = appState.progress[pCode].score;
    const pAfter = clampScore(pBefore + 0.6);
    const sBefore = appState.progress[sCode].score;
    const sAfter = clampScore(sBefore + 0.2);

    const sealed = await createSealedLedgerEntry({
      type: 'ACTIVATION',
      sphereCode: pCode,
      summary: `Validation Lot Synthèse 5:1 — ${pDef.name} (${pBefore.toFixed(1)}→${pAfter.toFixed(1)}) & ${sDef.name} (${sBefore.toFixed(1)}→${sAfter.toFixed(1)})`,
      reflection: executiveSynthesis.nextActions.map((a) => a.label).join(' | '),
      scoreBefore: pBefore,
      scoreAfter: pAfter,
      prevHash,
    });

    setAppState((prev) => ({
      ...prev,
      progress: {
        ...prev.progress,
        [pCode]: {
          ...prev.progress[pCode],
          score: pAfter,
          questsCompleted: Math.min(3, prev.progress[pCode].questsCompleted + 1),
          lastSealedAt: sealed.timestamp,
          lastHash: sealed.hash,
        },
        [sCode]: {
          ...prev.progress[sCode],
          score: sAfter,
          lastSealedAt: sealed.timestamp,
          lastHash: sealed.hash,
        },
      },
      ledger: [...prev.ledger, sealed],
    }));

    return sealed;
  }, [appState.ledger, appState.progress, executiveSynthesis]);

  const handleApplyDiagnostic = useCallback(
    async (scores: Record<SphereCode, number>) => {
      const prevHash = appState.ledger[appState.ledger.length - 1]?.hash ?? '0'.repeat(64);
      const sealed = await createSealedLedgerEntry({
        type: 'DIAGNOSTIC',
        sphereCode: 'ALL',
        summary: 'Calibration Thermique complète des 10 Sphères',
        reflection: `Profil appliqué — Rigueur/Équilibre/Miséricorde recalculés.`,
        prevHash,
      });

      setAppState((prev) => {
        const nextProgress = { ...prev.progress };
        for (const code of SPHERE_ORDER) {
          if (code === 'DA') continue;
          nextProgress[code] = {
            ...nextProgress[code],
            score: clampScore(scores[code]),
          };
        }
        return {
          ...prev,
          progress: nextProgress,
          ledger: [...prev.ledger, sealed],
        };
      });
    },
    [appState.ledger]
  );

  const handleAddPardesEntry = useCallback(
    async (draft: Omit<PardesEntry, 'id' | 'createdAt' | 'hash'>) => {
      const prevHash = appState.ledger[appState.ledger.length - 1]?.hash ?? '0'.repeat(64);
      const def = SEPHIROTH_MAP[draft.sphereCode];
      const sealed = await createSealedLedgerEntry({
        type: 'PARDES',
        sphereCode: draft.sphereCode,
        summary: `Journal PaRDeS (${def.name}) — ${draft.title}`,
        reflection: draft.sod,
        prevHash,
      });

      const entry: PardesEntry = {
        ...draft,
        id: `pardes-${Date.now()}`,
        createdAt: sealed.timestamp,
        hash: sealed.hash,
      };

      setAppState((prev) => ({
        ...prev,
        pardesEntries: [entry, ...prev.pardesEntries],
        ledger: [...prev.ledger, sealed],
      }));
    },
    [appState.ledger]
  );

  const handleResetAll = useCallback(() => {
    const fresh = resetPersistedState();
    setAppState(fresh);
    setSelectedSphere('TI');
    setActiveSection('graphe-score');
    setCentralTab('sephiroth');
    setRightPanelMode('sphere');
  }, []);

  const renderCentralWorkspace = () => {
    switch (activeSection) {
      case 'graphe-score':
      case 'arbre-vivant':
        return (
          <TreeOfLifeGraph
            selectedSphere={selectedSphere}
            prioritySphere={executiveSynthesis.prioritySphere}
            onSelectSphere={handleSelectSphere}
            progress={appState.progress}
            pillarBalance={pillarBalance}
            activeTab={centralTab}
            onChangeTab={setCentralTab}
            onNavigate={handleNavigate}
            rightPanelMode={rightPanelMode}
            onToggleSynthesis={() =>
              setRightPanelMode((m) => (m === 'synthesis' ? 'sphere' : 'synthesis'))
            }
            onOpenSpherePanel={() => setRightPanelMode('sphere')}
          />
        );
      case 'studio-sigils':
        return (
          <SigilStudioView
            matrixSettings={appState.matrixSettings}
            customSigils={appState.customSigils}
            onUpdateMatrixSettings={handleUpdateMatrixSettings}
            onToggleBuiltinSigil={handleToggleBuiltinSigil}
            onAddCustomSigil={handleAddCustomSigil}
            onToggleCustomSigil={handleToggleCustomSigil}
            onDeleteCustomSigil={handleDeleteCustomSigil}
          />
        );
      case 'diagnostic-thermique':
        return (
          <ThermalDiagnosticView
            progress={appState.progress}
            onApplyDiagnostic={handleApplyDiagnostic}
          />
        );
      case 'sentiers-22':
        return (
          <Paths22View
            progress={appState.progress}
            onSelectSphere={handleSelectSphere}
          />
        );
      case 'miroir-kliphoth':
        return (
          <KliphothWorkbenchView
            progress={appState.progress}
            selectedSphere={selectedSphere}
            onSelectSphere={handleSelectSphere}
            onOpenKliphothGraph={() => {
              setActiveSection('graphe-score');
              setCentralTab('kliphoth');
            }}
          />
        );
      case 'journal-pardes':
        return (
          <PardesJournalView
            entries={appState.pardesEntries}
            selectedSphere={selectedSphere}
            onAddEntry={handleAddPardesEntry}
          />
        );
      case 'equilibre-piliers':
        return (
          <PillarsAnalysisView
            progress={appState.progress}
            pillarBalance={pillarBalance}
            onSelectSphere={handleSelectSphere}
          />
        );
      case 'bibliotheque':
        return <KabbalahLibraryView />;
      case 'frequences-somatique':
        return (
          <FrequenciesSomaticView
            selectedSphere={selectedSphere}
            onSelectSphere={handleSelectSphere}
            audioSettings={audioSettings}
            onUpdateAudio={handleUpdateAudio}
          />
        );
      case 'registre-sha256':
        return <LedgerSqliteView state={appState} />;
      case 'parametres':
        return (
          <SettingsView
            state={appState}
            onImportState={(imported) => setAppState(imported)}
            onResetAll={handleResetAll}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black text-zinc-100 flex flex-col">
      {/* Live 60 FPS Matrix Rain + 3D Perspective Floor + Sigil Injector */}
      <MatrixRainCanvas
        settings={appState.matrixSettings}
        customSigils={appState.customSigils}
        kliphothMode={isKliphothVisual}
      />

      {/* Zone A: Compact 2-Line Top HUD */}
      <TopHud
        pillarBalance={pillarBalance}
        activatedCount={activatedCount}
        daatUnlocked={daatUnlocked}
        latestHash={latestHash}
        selectedSphere={selectedSphere}
        audioSettings={audioSettings}
        onUpdateAudio={handleUpdateAudio}
        onNavigate={handleNavigate}
        onOpenExport={() => setShowExportModal(true)}
      />

      {/* Main 3-Column Cockpit Body (No Global Page Scroll) */}
      <div className="relative z-10 flex-1 min-h-0 flex overflow-hidden">
        {/* Zone B: Translucent Left Sidebar */}
        <LeftSidebar
          activeSection={activeSection}
          onSelectSection={handleNavigate}
          ledgerCount={appState.ledger.length}
          pardesCount={appState.pardesEntries.length}
          customSigilCount={appState.customSigils.length}
        />

        {/* Zone C: Central Sacred Graph / Active Workspace */}
        <main className="relative z-10 flex-1 min-w-0 h-full overflow-hidden">
          {renderCentralWorkspace()}
        </main>

        {/* Zone D: Neon Green Bordered Right Inspector (Dual Mode: Fiche Sphère / Synthèse Exécutive + Oracle IA) */}
        <RightInspector
          panelMode={rightPanelMode}
          onCloseSynthesis={() => setRightPanelMode('sphere')}
          synthesis={executiveSynthesis}
          latestHash={latestHash}
          selectedSphere={selectedSphere}
          onSelectSphere={handleSelectSphere}
          progress={appState.progress}
          pillarBalance={pillarBalance}
          ledger={appState.ledger}
          kliphothMode={isKliphothVisual}
          audioSettings={audioSettings}
          onUpdateAudio={handleUpdateAudio}
          onOpenFrequencies={() => setActiveSection('frequences-somatique')}
          onToggleChallenge={handleToggleChallenge}
          onMarkSomaticComplete={handleMarkSomaticComplete}
          onSealSphere={handleSealSphere}
          onValidateNextActions={handleValidateSynthesisActions}
        />
      </div>

      {showExportModal && (
        <ExportModal state={appState} onClose={() => setShowExportModal(false)} />
      )}
    </div>
  );
}
