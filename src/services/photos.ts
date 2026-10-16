import { Directory, File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';

// Store a relative filename: the app sandbox path can change after an iOS update.
const photoName=/^[a-f0-9-]+\.(jpg|jpeg|png|webp|heic|heif)$/i;
const directory=()=>new Directory(Paths.document,'observation-photos');
export function isStoredPhoto(name:string):boolean {
  return photoName.test(name);
}
export function photoUri(name:string):string {
  return photoName.test(name)?new File(directory(),name).uri:name;
}
// Native photos are plain files, so resolving a stored name is synchronous.
export async function loadPhotoUrl(name:string):Promise<string> {
  return photoUri(name);
}
export async function persistPhoto(uri:string):Promise<string> {
  const ext=uri.split('?')[0].split('.').pop()?.toLowerCase();
  const name=`${randomUUID()}.${ext && /^(jpg|jpeg|png|webp|heic|heif)$/.test(ext)?ext:'jpg'}`;
  const folder=directory();folder.create({idempotent:true,intermediates:true});
  const file=new File(folder,name);
  try {await new File(uri).copy(file);return name;} catch(e) {if(file.exists)file.delete();throw e;}
}
export function removePhoto(name:string|null) {
  if(!name || !photoName.test(name))return;
  try {const file=new File(directory(),name);if(file.exists)file.delete();} catch { /* A cleanup failure must never undo a committed record. */ }
}
