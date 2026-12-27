import { collection, doc, getDocs, setDoc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { AppClientState, AppServerState, AppStateSnapshot } from '../types/snapshot';
import { safeJsonParse, safeLocalStorageSet } from './errorHandler';
import { validateJsonText } from './validation';

const LOCAL_STORAGE_KEY = 'neoxz_app_snapshots';
const LAST_ACTIVE_SNAPSHOT_KEY = 'neoxz_last_active_snapshot_id';

/**
 * Computes a simple SHA-256 hash using the Web Crypto API
 */
export async function computeSha256(data: string): Promise<string> {
  try {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (_) {
    // Fallback simple checksum
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return 'dss_hash_' + Math.abs(hash).toString(16).padStart(16, '0');
  }
}

/**
 * Captures current client and server state into a complete snapshot object
 */
export async function captureCurrentAppState(
  clientState: AppClientState,
  name?: string,
  description?: string,
  tags: string[] = ['manual', 'sovereign-node']
): Promise<AppStateSnapshot> {
  let serverState: AppServerState | undefined;

  try {
    const res = await fetch('/api/state/export');
    if (res.ok) {
      const data = await res.json();
      serverState = data.serverState;
    }
  } catch (err) {
    console.warn('Could not fetch server state export:', err);
  }

  const now = new Date();
  const id = `snap_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  const snapshotName = name && name.trim().length > 0 
    ? name.trim() 
    : `Snapshot ${now.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

  const rawPayloadForHash = JSON.stringify({
    client: clientState,
    server: serverState,
    timestamp: now.toISOString(),
    name: snapshotName
  });

  const dssIntegrityHash = await computeSha256(rawPayloadForHash);

  const snapshot: AppStateSnapshot = {
    id,
    name: snapshotName,
    description: description || `Full state snapshot captured at ${now.toLocaleString()}`,
    createdAt: now.toISOString(),
    createdBy: 'neilbalog07@gmail.com',
    version: '1.0.0',
    activeTab: clientState.currentTab,
    dssIntegrityHash,
    source: 'cloud_firestore',
    tags,
    clientState,
    serverState,
    meta: {
      appletId: '6b23a1b1-2c34-4d9c-87e3-4d0de311039e',
      environment: 'production',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Node.js/SovereignMesh',
      sizeBytes: new Blob([rawPayloadForHash]).size
    }
  };

  return snapshot;
}

/**
 * Saves snapshot to Firestore, Local Storage, and Server memory in parallel
 */
export async function saveSnapshot(snapshot: AppStateSnapshot, userId: string = 'neilbalog07@gmail.com'): Promise<{
  firestoreSuccess: boolean;
  localSuccess: boolean;
  serverSuccess: boolean;
  snapshot: AppStateSnapshot;
}> {
  let firestoreSuccess = false;
  let localSuccess = false;
  let serverSuccess = false;

  // 1. Save to LocalStorage for instant zero-latency restoration
  try {
    const existingStr = localStorage.getItem(LOCAL_STORAGE_KEY);
    const existingList = safeJsonParse<AppStateSnapshot[]>(existingStr, []);
    const filtered = Array.isArray(existingList) ? existingList.filter(s => s?.id !== snapshot.id) : [];
    filtered.unshift(snapshot);
    localSuccess = safeLocalStorageSet(LOCAL_STORAGE_KEY, filtered);
    localStorage.setItem(LAST_ACTIVE_SNAPSHOT_KEY, snapshot.id);
  } catch (err) {
    console.warn('Local storage save failed:', err);
  }

  // 2. Save to Backend Server Registry
  try {
    const res = await fetch('/api/state/snapshots/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot)
    });
    if (res.ok) {
      serverSuccess = true;
    }
  } catch (err) {
    console.warn('Server storage save failed:', err);
  }

  // 3. Save to Cloud Firestore
  try {
    if (db) {
      const snapDoc = doc(db, 'appSnapshots', snapshot.id);
      // Clean undefined keys for Firestore
      const cleanSnapshot = JSON.parse(JSON.stringify(snapshot));
      await setDoc(snapDoc, cleanSnapshot);
      firestoreSuccess = true;
    }
  } catch (err) {
    console.warn('Firestore snapshot save encountered notice:', err);
    // Non-blocking: local and server copies are secure
  }

  return { firestoreSuccess, localSuccess, serverSuccess, snapshot };
}

/**
 * Lists all available snapshots merged across Firestore, Server API, and Local Storage
 */
export async function listAllSnapshots(): Promise<AppStateSnapshot[]> {
  const snapshotMap = new Map<string, AppStateSnapshot>();

  // 1. Fetch from Local Storage
  try {
    const localStr = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (localStr) {
      const list = safeJsonParse<AppStateSnapshot[]>(localStr, []);
      if (Array.isArray(list)) {
        list.forEach(s => {
          if (s?.id) snapshotMap.set(s.id, { ...s, source: 'local_storage' });
        });
      }
    }
  } catch (err) {
    console.warn('Error reading local snapshots:', err);
  }

  // 2. Fetch from Server Registry
  try {
    const res = await fetch('/api/state/snapshots');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.snapshots)) {
        data.snapshots.forEach((s: AppStateSnapshot) => {
          snapshotMap.set(s.id, { ...s, source: snapshotMap.has(s.id) ? 'cloud_firestore' : 'cloud_firestore' });
        });
      }
    }
  } catch (err) {
    console.warn('Error fetching server snapshots:', err);
  }

  // 3. Fetch from Cloud Firestore
  try {
    if (db) {
      const snapCollection = collection(db, 'appSnapshots');
      const querySnap = await getDocs(snapCollection);
      querySnap.forEach(docSnap => {
        const data = docSnap.data() as AppStateSnapshot;
        if (data && data.id) {
          snapshotMap.set(data.id, { ...data, source: 'cloud_firestore' });
        }
      });
    }
  } catch (err) {
    console.warn('Firestore snapshots fetch notice:', err);
  }

  // Sort by createdAt descending
  const sorted = Array.from(snapshotMap.values()).sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return sorted;
}

/**
 * Restores the complete application state from a snapshot
 */
export async function restoreStateFromSnapshot(
  snapshot: AppStateSnapshot,
  applyClientState: (clientState: AppClientState) => void
): Promise<{
  clientRestored: boolean;
  serverRestored: boolean;
  message: string;
}> {
  let clientRestored = false;
  let serverRestored = false;

  // 1. Apply client-side state
  try {
    if (snapshot.clientState) {
      applyClientState(snapshot.clientState);
      
      // Update persistent local keys
      if (snapshot.clientState.amdProfile) {
        localStorage.setItem('neoxz_amd_profile', JSON.stringify(snapshot.clientState.amdProfile));
      }
      localStorage.setItem(LAST_ACTIVE_SNAPSHOT_KEY, snapshot.id);
      clientRestored = true;
    }
  } catch (err) {
    console.error('Failed to apply client state:', err);
  }

  // 2. Apply server-side state
  if (snapshot.serverState) {
    try {
      const res = await fetch('/api/state/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverState: snapshot.serverState,
          snapshotId: snapshot.id,
          snapshotName: snapshot.name
        })
      });
      if (res.ok) {
        serverRestored = true;
      }
    } catch (err) {
      console.warn('Failed to restore server state:', err);
    }
  } else {
    serverRestored = true; // No server state needed
  }

  return {
    clientRestored,
    serverRestored,
    message: `State restored to "${snapshot.name}" (${new Date(snapshot.createdAt).toLocaleDateString()}).`
  };
}

/**
 * Deletes a snapshot from Firestore, Server storage, and Local Storage
 */
export async function deleteSnapshot(snapshotId: string): Promise<boolean> {
  let deletedAny = false;

  // 1. Remove from Local Storage
  try {
    const localStr = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (localStr) {
      const list = safeJsonParse<AppStateSnapshot[]>(localStr, []);
      const filtered = Array.isArray(list) ? list.filter(s => s?.id !== snapshotId) : [];
      safeLocalStorageSet(LOCAL_STORAGE_KEY, filtered);
      deletedAny = true;
    }
  } catch (err) {
    console.warn('Error removing snapshot locally:', err);
  }

  // 2. Remove from Server Registry
  try {
    await fetch(`/api/state/snapshots/${snapshotId}`, { method: 'DELETE' });
    deletedAny = true;
  } catch (err) {
    console.warn('Error deleting snapshot on server:', err);
  }

  // 3. Remove from Firestore
  try {
    if (db) {
      const snapDoc = doc(db, 'appSnapshots', snapshotId);
      await deleteDoc(snapDoc);
      deletedAny = true;
    }
  } catch (err) {
    console.warn('Firestore snapshot delete notice:', err);
  }

  return deletedAny;
}

/**
 * Exports a snapshot as a downloadable .json file
 */
export function exportSnapshotAsJsonFile(snapshot: AppStateSnapshot) {
  const jsonString = JSON.stringify(snapshot, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const safeName = snapshot.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
  const filename = `neoxz-state-snapshot-${safeName}-${snapshot.id.slice(-6)}.json`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Imports and parses a snapshot from a JSON file or string
 */
export async function importSnapshotFromJson(fileOrContent: File | string): Promise<AppStateSnapshot> {
  let text = '';
  if (typeof fileOrContent === 'string') {
    text = fileOrContent;
  } else {
    text = await fileOrContent.text();
  }

  const jsonCheck = validateJsonText<Partial<AppStateSnapshot>>(text, 'Snapshot JSON');
  if (!jsonCheck.valid || !jsonCheck.value) {
    throw new Error(jsonCheck.error || 'Snapshot JSON is invalid.');
  }
  const parsed = jsonCheck.value;

  if (!parsed || !parsed.name || !parsed.clientState) {
    throw new Error('Invalid snapshot format: missing name or clientState payload.');
  }

  // Ensure ID and timestamps exist
  const importedSnapshot: AppStateSnapshot = {
    id: parsed.id || `snap_import_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name: parsed.name.includes('(Imported)') ? parsed.name : `${parsed.name} (Imported)`,
    description: parsed.description || 'Imported external state snapshot',
    createdAt: parsed.createdAt || new Date().toISOString(),
    createdBy: parsed.createdBy || 'neilbalog07@gmail.com',
    version: parsed.version || '1.0.0',
    activeTab: parsed.activeTab || parsed.clientState?.currentTab || 'dashboard',
    dssIntegrityHash: parsed.dssIntegrityHash || await computeSha256(text),
    source: 'imported_file',
    tags: Array.isArray(parsed.tags) ? [...parsed.tags, 'imported'] : ['imported'],
    clientState: parsed.clientState,
    serverState: parsed.serverState,
    meta: {
      appletId: '6b23a1b1-2c34-4d9c-87e3-4d0de311039e',
      environment: 'production',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Node.js',
      sizeBytes: new Blob([text]).size
    }
  };

  return importedSnapshot;
}
