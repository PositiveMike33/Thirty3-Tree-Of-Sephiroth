import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ASCENDING_SPHERE_FREQUENCIES,
  buildSealedCryptographicExport,
  classifyBrainwaveBand,
  computeActivatedScoreAfterSeal,
  computeExecutiveSynthesis,
  computePillarBalance,
  computeStereoChannels,
  countActivatedCoreSpheres,
  createSealedLedgerEntry,
  DAAT_PREREQUISITE_SPHERES,
  formatObsidianJson,
  formatObsidianMarkdown,
  generateIntentionSigil,
  getSphereFrequencyProfile,
  getSphereStatus,
  isDaatUnlocked,
  isPathIlluminated,
  SACRED_9_POINTS,
  verifyLedgerChain,
  verifySealedCryptographicExport,
} from './engine';
import { createInitialPersistedState, createInitialProgress, PATHS_22 } from '../data/sephirothData';

test('pillar balance calculates Rigueur, Équilibre, and Miséricorde accurately', () => {
  const progress = createInitialProgress();
  const balance = computePillarBalance(progress);

  // Rigueur: BI (6.9), GE (7.2), HO (7.9) => avg = 7.33 -> 7.3
  assert.equal(balance.rigueur, 7.3);
  // Miséricorde: CH (6.2), CS (7.4), NE (6.8) => avg = 6.8
  assert.equal(balance.misericorde, 6.8);
  // Équilibre: KE (4.8), TI (8.1), YE (7.5), MA (8.5) => avg = 7.225 -> 7.2
  assert.equal(balance.equilibre, 7.2);
  assert.equal(balance.isBalanced, true);
  assert.equal(balance.dominantPillar, 'Rigueur');
  assert.equal(balance.weakestPillar, 'Miséricorde');
});

test("Da'at remains locked until all spheres 10 down to 4 reach >= 7.0", () => {
  const progress = createInitialProgress();
  // Seed has NE = 6.8, so Da'at must start locked
  assert.equal(isDaatUnlocked(progress), false);
  assert.equal(getSphereStatus('DA', progress), 'Verrouillée');

  // Raise all prerequisites to >= 7.0
  for (const code of DAAT_PREREQUISITE_SPHERES) {
    progress[code].score = Math.max(progress[code].score, 7.0);
  }
  assert.equal(isDaatUnlocked(progress), true);
  assert.equal(getSphereStatus('DA', progress), 'En Éveil');

  progress.DA.score = 7.5;
  assert.equal(getSphereStatus('DA', progress), 'Activée');
});

test('sealing a sphere increases score, clamps at 10.0, and caps quests at 3', () => {
  const progress = createInitialProgress();
  const res = computeActivatedScoreAfterSeal({
    ...progress.NE,
    challengeChecked: true,
    somaticCompleted: true,
  });
  // 6.8 + 0.5 + 0.2 + 0.2 = 7.7
  assert.equal(res.nextScore, 7.7);
  assert.equal(res.nextQuests, 2);

  const maxed = computeActivatedScoreAfterSeal({
    ...progress.MA,
    score: 9.8,
    questsCompleted: 3,
    challengeChecked: true,
    somaticCompleted: true,
  });
  assert.equal(maxed.nextScore, 10);
  assert.equal(maxed.nextQuests, 3);
});

test('22 paths illuminate only when both endpoint spheres are Activated', () => {
  const progress = createInitialProgress();
  // Tav connects YE (7.5) and MA (8.5) -> both Activée
  const tav = PATHS_22.find((p) => p.letterName === 'Tav')!;
  assert.equal(isPathIlluminated(tav, progress), true);

  // Aleph connects KE (4.8) and CH (6.2) -> neither Activée
  const aleph = PATHS_22.find((p) => p.letterName === 'Aleph')!;
  assert.equal(isPathIlluminated(aleph, progress), false);

  // Count activated core spheres in seed: CS(7.4), GE(7.2), TI(8.1), HO(7.9), YE(7.5), MA(8.5) => 6
  assert.equal(countActivatedCoreSpheres(progress), 6);
});

test('SHA-256 ledger chaining seals validly and detects tampering', async () => {
  const state = createInitialPersistedState();
  const prev = state.ledger[state.ledger.length - 1];

  const sealed = await createSealedLedgerEntry({
    type: 'ACTIVATION',
    sphereCode: 'NE',
    summary: 'Activation Netzach 5:1',
    reflection: '48h sans dopamine artificielle accomplies.',
    scoreBefore: 6.8,
    scoreAfter: 7.7,
    prevHash: prev.hash,
  });

  assert.equal(sealed.hash.length, 64);
  const validResult = await verifyLedgerChain([...state.ledger, sealed]);
  assert.equal(validResult.valid, true);
  assert.equal(validResult.checkedCount, state.ledger.length + 1);

  // Tamper with the sealed reflection
  const tampered = { ...sealed, reflection: 'Texte modifié frauduleusement' };
  const invalidResult = await verifyLedgerChain([...state.ledger, tampered]);
  assert.equal(invalidResult.valid, false);
  assert.equal(invalidResult.brokenIndex, state.ledger.length);
});

test('Obsidian Markdown and JSON exports include unlocked achievements, SHA-256 hashes, and PaRDeS notes', () => {
  const state = createInitialPersistedState();
  const md = formatObsidianMarkdown(state);

  assert.ok(md.includes('---'));
  assert.ok(md.includes('activated_spheres: 6/10'));
  assert.ok(md.includes('[[Malkuth]]'));
  assert.ok(md.includes('[[Tiferet]]'));
  assert.ok(md.includes('Journal PaRDeS'));
  assert.ok(md.includes('c47f91a2e8b305d6'));

  const jsonStr = formatObsidianJson(state);
  const parsed = JSON.parse(jsonStr);
  assert.equal(parsed.schema, 'thirty3.sephiroth.obsidian.v1');
  assert.equal(parsed.summary.activatedSpheres, 6);
  assert.equal(parsed.spheres.length, 11);
  assert.equal(parsed.sha256Ledger.length, 3);
  assert.equal(parsed.pardesJournal.length, 1);
});

test('computeExecutiveSynthesis selects Netzach as Daat priority on seed state and generates 3 next actions', () => {
  const progress = createInitialProgress();
  const synthesis = computeExecutiveSynthesis(progress);

  assert.equal(synthesis.prioritySphere, 'NE');
  assert.equal(synthesis.activatedCount, 6);
  assert.equal(synthesis.nextActions.length, 3);
  assert.ok(synthesis.decision.includes('Netzach'));
  assert.ok(synthesis.risks.length >= 2);
  assert.ok(synthesis.inOtherWords.length > 40);
});

test('generateIntentionSigil strips diacritics, removes vowels and duplicates, and builds 9-point circle strokes', () => {
  assert.equal(SACRED_9_POINTS.length, 9);

  const res = generateIntentionSigil('Clarté absolue et maîtrise');
  assert.equal(res.isValid, true);
  // C L R T B S M (A, E, U, I, O removed; T, L, R, S deduplicated)
  assert.deepEqual(res.consonants, ['C', 'L', 'R', 'T', 'B', 'S', 'M']);
  assert.equal(res.pointSequence.length, 7);
  assert.ok(res.pointSequence.every((p) => p >= 1 && p <= 9));
  // Main polyline + start circle + end perpendicular bar
  assert.equal(res.strokes.length, 3);
  assert.ok(res.strokes[0].points.length >= 7);

  const empty = generateIntentionSigil('A E I O U Y');
  assert.equal(empty.isValid, false);
  assert.equal(empty.strokes.length, 0);
});

test('dynamic binaural frequency profiles span 33Hz (Malkuth) to 963Hz (Kether) with valid stereo detuning', () => {
  assert.equal(ASCENDING_SPHERE_FREQUENCIES.length, 11);
  assert.equal(ASCENDING_SPHERE_FREQUENCIES[0], 'MA');
  assert.equal(ASCENDING_SPHERE_FREQUENCIES[10], 'KE');

  const malkuth = getSphereFrequencyProfile('MA');
  const tiferet = getSphereFrequencyProfile('TI');
  const kether = getSphereFrequencyProfile('KE');

  assert.equal(malkuth.carrierHz, 33);
  assert.equal(malkuth.brainwaveBand, 'Delta');
  assert.equal(tiferet.carrierHz, 528);
  assert.equal(tiferet.brainwaveBand, 'Alpha');
  assert.equal(kether.carrierHz, 963);
  assert.equal(kether.brainwaveBand, 'Gamma');

  // Verify strictly ascending carrier frequencies across all 11 spheres
  for (let i = 1; i < ASCENDING_SPHERE_FREQUENCIES.length; i++) {
    const prev = getSphereFrequencyProfile(ASCENDING_SPHERE_FREQUENCIES[i - 1]);
    const curr = getSphereFrequencyProfile(ASCENDING_SPHERE_FREQUENCIES[i]);
    assert.ok(curr.carrierHz > prev.carrierHz, `${curr.code} (${curr.carrierHz}) should exceed ${prev.code} (${prev.carrierHz})`);
  }

  // Stereo channel calculations
  const maStereo = computeStereoChannels(33, 2.5, true);
  assert.equal(maStereo.leftHz, 31.75);
  assert.equal(maStereo.rightHz, 34.25);
  assert.equal(maStereo.effectiveBeatHz, 2.5);

  const keStereo = computeStereoChannels(963, 40, true);
  assert.equal(keStereo.leftHz, 943);
  assert.equal(keStereo.rightHz, 983);
  assert.equal(keStereo.effectiveBeatHz, 40);

  const mono = computeStereoChannels(528, 10, false);
  assert.equal(mono.leftHz, 528);
  assert.equal(mono.rightHz, 528);
  assert.equal(mono.effectiveBeatHz, 0);

  assert.equal(classifyBrainwaveBand(2.5), 'Delta');
  assert.equal(classifyBrainwaveBand(6.0), 'Theta');
  assert.equal(classifyBrainwaveBand(10.0), 'Alpha');
  assert.equal(classifyBrainwaveBand(16.0), 'Beta');
  assert.equal(classifyBrainwaveBand(40.0), 'Gamma');
});

test('sealed cryptographic export compiles all scores, SHA-256 hashes, and journal notes with verifiable simulated signature', async () => {
  const state = createInitialPersistedState();
  const bundle = await buildSealedCryptographicExport(state, '2026-12-18T12:00:00.000Z');

  assert.equal(bundle.payload.schema, 'thirty3.sephiroth.crypto-seal.v2');
  assert.equal(bundle.payload.treeOfLife.spheres.length, 11);
  assert.equal(bundle.payload.validatedSha256Ledger.length, state.ledger.length);
  assert.equal(bundle.payload.journalNotes.pardesEntries.length, state.pardesEntries.length);
  assert.ok(bundle.payload.journalNotes.tikkounReflections.length >= 1);
  assert.equal(bundle.digitalSignature.simulated, true);
  assert.equal(bundle.digitalSignature.payloadSha256.length, 64);
  assert.equal(bundle.digitalSignature.signatureHex.length, 128);

  const verified = await verifySealedCryptographicExport(bundle);
  assert.equal(verified.valid, true);
  assert.equal(verified.payloadDigestMatches, true);
  assert.equal(verified.signatureMatches, true);
  assert.equal(verified.ledgerValid, true);

  // Tampering with a score must break verification
  const tamperedBundle = structuredClone(bundle);
  tamperedBundle.payload.treeOfLife.spheres[0].score = 10.0;
  const tamperedCheck = await verifySealedCryptographicExport(tamperedBundle);
  assert.equal(tamperedCheck.valid, false);
  assert.equal(tamperedCheck.payloadDigestMatches, false);
});

