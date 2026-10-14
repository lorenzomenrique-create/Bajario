import { Directory, File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { randomUUID } from 'expo-crypto';
import { MAX_BACKUP_BYTES, parseBackup, utf8Size, type Backup } from '../features/backups/format';

export interface ExportFile {uri:string;name:string;kind:'json'|'geojson'}
const exportsFolder=()=>new Directory(Paths.document,'backups');
const recoveryFile=()=>new File(exportsFolder(),'before-import.json');
function write(file:File,text:string) {
  if(utf8Size(text)>MAX_BACKUP_BYTES)throw new Error('La exportación supera 20 MB. No se ha creado una copia parcial.');
  file.write(text);
}
export function writeExport(value:object,kind:'json'|'geojson'):ExportFile {
  const folder=exportsFolder();folder.create({intermediates:true,idempotent:true});
  const name=`bajario-${new Date().toISOString().replace(/[:.]/g,'-')}-${randomUUID().slice(0,8)}.${kind}`;
  const file=new File(folder,name);
  try {write(file,JSON.stringify(value,null,2));}catch(e){if(file.exists)file.delete();throw e;}
  return {uri:file.uri,name,kind};
}
export async function writeRecovery(backup:Backup) {
  const folder=exportsFolder();folder.create({intermediates:true,idempotent:true});
  // Keep the previous recovery file until the new one has been fully written.
  const temp=new File(folder,`recovery-${randomUUID()}.tmp`);
  try {write(temp,JSON.stringify(backup));await temp.move(recoveryFile(),{overwrite:true});}
  finally {if(temp.exists && temp.uri!==recoveryFile().uri)temp.delete();}
}
export async function readRecovery():Promise<Backup|null> {
  const file=recoveryFile();return file.exists?parseBackup(await file.text()):null;
}
export async function pickBackup():Promise<{name:string;backup:Backup}|null> {
  const result=await DocumentPicker.getDocumentAsync({type:'*/*',copyToCacheDirectory:true,multiple:false});
  if(result.canceled)return null;
  const asset=result.assets[0];const file=new File(asset.uri);
  try {
    if((asset.size??0)>MAX_BACKUP_BYTES || file.size>MAX_BACKUP_BYTES)throw new Error('El archivo supera el límite de 20 MB.');
    return {name:asset.name,backup:parseBackup(await file.text())};
  } finally {
    // Only remove the picker-owned cache copy, never the user's original document.
    if(file.uri.startsWith(`${Paths.cache.uri.replace(/\/$/,'')}/`) && file.exists) {
      try {file.delete();}catch { /* The OS may clear its cache later. */ }
    }
  }
}
export async function saveToFolder(exported:ExportFile):Promise<boolean> {
  let folder:Directory;
  try {folder=await Directory.pickDirectoryAsync();}
  catch(e) {
    if(e instanceof Error && /cancel/i.test(e.message))return false;
    throw new Error('No se pudo abrir la carpeta. Vuelve a intentarlo o usa Compartir archivo.');
  }
  const destination=folder.createFile(exported.name,exported.kind==='json'?'application/json':'application/geo+json');
  try {destination.write(await new File(exported.uri).text());return true;}
  catch(e){try {destination.delete();}catch { /* Preserve the original error. */ }throw e;}
}
export async function shareExport(exported:ExportFile) {
  if(!await Sharing.isAvailableAsync())throw new Error('El menú para compartir no está disponible. Usa Guardar en una carpeta.');
  await Sharing.shareAsync(exported.uri,{mimeType:exported.kind==='json'?'application/json':'application/geo+json',UTI:exported.kind==='json'?'public.json':'public.geojson',dialogTitle:'Guardar o compartir copia privada de Bajario'});
}
