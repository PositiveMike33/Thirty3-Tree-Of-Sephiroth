import { createInitialPersistedState, DEFAULT_MATRIX_SETTINGS } from '../data/sephirothData';
import { PersistedAppState } from '../types/sephiroth';

const STORAGE_KEY = 'thirty3_sephiroth_localdb_v1';
const IDB_NAME = 'thirty3_sephiroth_sqlite_mirror';
const IDB_STORE = 'state_kv';

function openMirrorDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadPersistedState(): PersistedAppState {
  const fallback = createInitialPersistedState();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.progress) {
      return fallback;
    }

    return {
      version: 1,
      progress: {
        ...fallback.progress,
        ...parsed.progress,
      },
      ledger: Array.isArray(parsed.ledger) && parsed.ledger.length > 0 ? parsed.ledger : fallback.ledger,
      pardesEntries: Array.isArray(parsed.pardesEntries) ? parsed.pardesEntries : fallback.pardesEntries,
      customSigils: Array.isArray(parsed.customSigils) ? parsed.customSigils : [],
      matrixSettings: {
        ...DEFAULT_MATRIX_SETTINGS,
        ...(parsed.matrixSettings ?? {}),
        builtinSigils: {
          ...DEFAULT_MATRIX_SETTINGS.builtinSigils,
          ...(parsed.matrixSettings?.builtinSigils ?? {}),
        },
      },
    };
  } catch {
    return fallback;
  }
}

export function savePersistedState(state: PersistedAppState): { ok: boolean; bytes: number } {
  if (typeof window === 'undefined') return { ok: false, bytes: 0 };
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, serialized);

    // Mirror asynchronously to IndexedDB for durable offline storage
    void openMirrorDb().then((db) => {
      if (!db) return;
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(serialized, 'primary');
      } catch {
        // localStorage already succeeded
      }
    });

    return { ok: true, bytes: new Blob([serialized]).size };
  } catch {
    return { ok: false, bytes: 0 };
  }
}

export function resetPersistedState(): PersistedAppState {
  const fresh = createInitialPersistedState();
  savePersistedState(fresh);
  return fresh;
}

export function estimateStorageBytes(state: PersistedAppState): number {
  try {
    return new Blob([JSON.stringify(state)]).size;
  } catch {
    return 0;
  }
}
