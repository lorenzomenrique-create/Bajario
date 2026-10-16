// Desktop/web counterpart of backupFiles.ts.
// Writes go through the Electron save dialog when available, or a browser
// download otherwise. Photographs are never part of a JSON or GeoJSON backup.
import { randomUUID } from 'expo-crypto';
import { MAX_BACKUP_BYTES, parseBackup, utf8Size, type Backup } from '../features/backups/format';
import { RECOVERY_STORE, storageGet, storagePut } from './webStorage';
import { desktopBridge, downloadTextFile } from './desktopBridge';

export interface ExportFile { uri: string; name: string; kind: 'json' | 'geojson'; text: string }

const mime = (kind: 'json' | 'geojson') => (kind === 'json' ? 'application/json' : 'application/geo+json');

export function writeExport(value: object, kind: 'json' | 'geojson'): ExportFile {
  const text = JSON.stringify(value, null, 2);
  if (utf8Size(text) > MAX_BACKUP_BYTES) {
    throw new Error('La exportación supera 20 MB. No se ha creado una copia parcial.');
  }
  const name = `bajario-${new Date().toISOString().replace(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}.${kind}`;
  return { uri: '', name, kind, text };
}

export async function writeRecovery(backup: Backup): Promise<void> {
  await storagePut(RECOVERY_STORE, 'before-import', JSON.stringify(backup));
}

export async function readRecovery(): Promise<Backup | null> {
  const stored = await storageGet<string>(RECOVERY_STORE, 'before-import');
  return stored ? parseBackup(stored) : null;
}

export async function pickBackup(): Promise<{ name: string; backup: Backup } | null> {
  const bridge = desktopBridge();
  const picked = bridge
    ? await bridge.openTextFile()
    : await pickFromBrowser();
  if (!picked) return null;
  if (utf8Size(picked.text) > MAX_BACKUP_BYTES) throw new Error('El archivo supera el límite de 20 MB.');
  return { name: picked.name, backup: parseBackup(picked.text) };
}

function pickFromBrowser(): Promise<{ name: string; text: string } | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    document.body.appendChild(input);
    const finish = (value: { name: string; text: string } | null) => {
      input.remove();
      resolve(value);
    };
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) {
        finish(null);
        return;
      }
      file
        .text()
        .then((text) => finish({ name: file.name, text }))
        .catch((error) => {
          input.remove();
          reject(error instanceof Error ? error : new Error('No se pudo leer el archivo seleccionado.'));
        });
    });
    // Not every browser fires cancel; the dialog stays open until a choice is made.
    input.addEventListener('cancel', () => finish(null));
    input.click();
  });
}

export async function saveToFolder(exported: ExportFile): Promise<boolean> {
  const bridge = desktopBridge();
  if (bridge) {
    const path = await bridge.saveTextFile(exported.name, exported.text);
    if (!path) return false;
    return true;
  }
  downloadTextFile(exported.name, exported.text, mime(exported.kind));
  return true;
}

export async function shareExport(exported: ExportFile): Promise<void> {
  const shareData = navigator.share;
  if (typeof shareData === 'function' && typeof navigator.canShare === 'function') {
    const file = new File([exported.text], exported.name, { type: mime(exported.kind) });
    try {
      if (navigator.canShare({ files: [file] })) {
        await shareData({ files: [file], title: exported.name });
        return;
      }
    } catch {
      // Falling back to a direct download keeps the copy available.
    }
  }
  downloadTextFile(exported.name, exported.text, mime(exported.kind));
}
