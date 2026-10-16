// Minimal IndexedDB helper used by the desktop/web build.
// The mobile build never loads this file: only `.web.*` modules import it.
const DB_NAME = 'bajario-storage';
const DB_VERSION = 1;
export const FILES_STORE = 'files';
export const RECOVERY_STORE = 'recovery';

let dbPromise: Promise<IDBDatabase> | null = null;

export function openStorage(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Este navegador no admite almacenamiento local IndexedDB.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FILES_STORE)) db.createObjectStore(FILES_STORE);
      if (!db.objectStoreNames.contains(RECOVERY_STORE)) db.createObjectStore(RECOVERY_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(new Error('No se pudo abrir el almacenamiento local del navegador.'));
    };
  });
  return dbPromise;
}

export async function storagePut(store: string, key: string, value: Blob | string): Promise<void> {
  const db = await openStorage();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new Error('No se pudo guardar el archivo local.'));
    tx.onabort = () => reject(new Error('No se pudo guardar el archivo local.'));
  });
}

export async function storageGet<T>(store: string, key: string): Promise<T | undefined> {
  const db = await openStorage();
  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const request = tx.objectStore(store).get(key);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(new Error('No se pudo leer el archivo local.'));
  });
}

export async function storageDelete(store: string, key: string): Promise<void> {
  const db = await openStorage();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new Error('No se pudo eliminar el archivo local.'));
  });
}
