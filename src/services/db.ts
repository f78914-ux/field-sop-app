import {
  CURRENT_SCHEMA_VERSION,
  type IncidentRecord,
} from '../types/incident';

const DB_NAME = 'FieldSOPDB';
const DB_VERSION = 1;
const STORE_NAME = 'incidents';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('status', 'status', { unique: false });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      // Future schema upgrades: add version migration steps here without breaking existing records
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });

  return dbPromise;
}

/**
 * Normalize and migrate older incident records forward if schema evolves.
 */
export function migrateIncident(raw: IncidentRecord): IncidentRecord {
  return {
    ...raw,
    schemaVersion: raw.schemaVersion ?? CURRENT_SCHEMA_VERSION,
    attachedTypes: Array.isArray(raw.attachedTypes) ? raw.attachedTypes : [],
    checklist: raw.checklist ?? {},
    patients: Array.isArray(raw.patients) ? raw.patients : [],
    manualTriageOffset: raw.manualTriageOffset ?? {
      red: 0,
      yellow: 0,
      green: 0,
      black: 0,
    },
    timers: Array.isArray(raw.timers) ? raw.timers : [],
    hotWashNotes: raw.hotWashNotes ?? '',
  };
}

export async function getAllIncidents(): Promise<IncidentRecord[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const list = (req.result as IncidentRecord[])
        .map(migrateIncident)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getIncident(id: string): Promise<IncidentRecord | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => {
      resolve(req.result ? migrateIncident(req.result as IncidentRecord) : null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveIncident(incident: IncidentRecord): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(incident);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteIncident(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
