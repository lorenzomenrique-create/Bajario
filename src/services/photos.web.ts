// Desktop/web photo store. Photos are kept as blobs in IndexedDB so that the
// JSON backups stay free of photographs, exactly like the mobile build.
import { randomUUID } from 'expo-crypto';
import { FILES_STORE, storageDelete, storageGet, storagePut } from './webStorage';

const photoName = /^[a-f0-9-]+\.(jpg|jpeg|png|webp|heic|heif)$/i;

// Object URLs are cached so re-rendering a photo does not allocate a new blob URL.
const urlCache = new Map<string, string>();

export function isStoredPhoto(name: string): boolean {
  return photoName.test(name);
}

export function photoUri(name: string): string {
  // Desktop resolves stored photos asynchronously through loadPhotoUrl.
  return name;
}

export async function persistPhoto(uri: string): Promise<string> {
  const ext = uri.split('?')[0].split('.').pop()?.toLowerCase();
  const name = `${randomUUID()}.${ext && /^(jpg|jpeg|png|webp|heic|heif)$/.test(ext) ? ext : 'jpg'}`;
  const response = await fetch(uri);
  if (!response.ok) throw new Error('No se pudo leer la foto seleccionada.');
  const blob = await response.blob();
  try {
    await storagePut(FILES_STORE, name, blob);
  } catch (e) {
    if (e instanceof Error) throw e;
    throw new Error('No se pudo guardar la foto en este dispositivo.');
  }
  return name;
}

export function removePhoto(name: string | null): void {
  if (!name || !photoName.test(name)) return;
  const cached = urlCache.get(name);
  if (cached) {
    urlCache.delete(name);
    URL.revokeObjectURL(cached);
  }
  // A cleanup failure must never undo a committed record.
  storageDelete(FILES_STORE, name).catch(() => undefined);
}

export async function loadPhotoUrl(name: string): Promise<string | null> {
  if (!photoName.test(name)) return name;
  const cached = urlCache.get(name);
  if (cached) return cached;
  const blob = await storageGet<Blob>(FILES_STORE, name);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urlCache.set(name, url);
  return url;
}
