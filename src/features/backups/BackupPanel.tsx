import { useRef, useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useSQLiteContext } from 'expo-sqlite';
import { AppButton, AppCard, AppText, ErrorState } from '../../components/ui';
import { useTheme } from '../../design/ThemeProvider';
import { Choice } from '../observations/components';
import { exportBackup, previewImport, restoreBackup, type ConflictPolicy, type ImportPreview } from '../../data/backups';
import { pickBackup, readRecovery, saveToFolder, shareExport, writeExport, writeRecovery, type ExportFile } from '../../services/backupFiles';
import { toGeoJSON, type Backup } from './format';
import { localDate } from '../../utils/dates';

interface Pending {backup:Backup;preview:ImportPreview;name:string}
export function BackupPanel() {
  const db=useSQLiteContext();const {reloadPreference,colors}=useTheme();
  const [busy,setBusy]=useState(false);const lock=useRef(false);
  const [error,setError]=useState('');const [message,setMessage]=useState('');
  const [exported,setExported]=useState<ExportFile|null>(null);const [pending,setPending]=useState<Pending|null>(null);
  const [policy,setPolicy]=useState<ConflictPolicy>('keep');const [appearance,setAppearance]=useState(false);
  usePreventRemove(busy,()=>{ /* Do not abandon a native picker or an in-flight transaction. */ });
  async function run(action:()=>Promise<void>) {
    if(lock.current)return;lock.current=true;setBusy(true);setError('');setMessage('');
    try {await action();}catch(e){setError(e instanceof Error?e.message:'No se pudo completar la operación. Tus datos locales se conservan.');}
    finally {lock.current=false;setBusy(false);}
  }
  function confirmExport(kind:'json'|'geojson') {
    Alert.alert('Esta copia contiene ubicaciones privadas',`${kind==='json'?'Incluye olas, jornadas, notas, swells, perfiles y preferencias.':'Incluye nombres, notas y coordenadas de tus olas; no permite restaurar el diario.'} No incluye fotografías. Se creará primero en el almacenamiento privado de Bajario. Tú eliges después dónde guardarla o compartirla.`,[
      {text:'Cancelar',style:'cancel'}, {text:'Crear archivo',onPress:()=>{void run(async()=>{
        const backup=await exportBackup(db);setExported(writeExport(kind==='json'?backup:toGeoJSON(backup),kind));
        setMessage('Archivo creado dentro de Bajario. Guárdalo en una carpeta externa para conservarlo al desinstalar la aplicación.');
      });}},
    ]);
  }
  function deliver(action:'save'|'share') {
    if(!exported)return;
    Alert.alert('Coordenadas privadas',`El archivo contiene ubicaciones y notas personales, sin cifrar. ${action==='share'?'La aplicación que elijas podrá recibirlas.':'Elige una carpeta de confianza.'} No incluye fotos.`,[{text:'Cancelar',style:'cancel'},{text:action==='share'?'Abrir menú':'Elegir carpeta',onPress:()=>{void run(async()=>{
      if(action==='save'){
        const saved=await saveToFolder(exported);
        setMessage(saved?'Archivo guardado en la carpeta elegida. Conserva también tus fotos por separado.':'Guardado cancelado. El archivo sigue dentro de Bajario.');
      }
      else {await shareExport(exported);setMessage('Menú de compartir cerrado. Comprueba el destino: Bajario no puede confirmar si guardaste, enviaste o cancelaste.');}
    });}}]);
  }
  async function load(recovery=false) {
    setPending(null);setPolicy('keep');setAppearance(false);
    const selected=recovery?{name:'Copia local anterior a la última importación',backup:await readRecovery()}:await pickBackup();
    if(!selected)return;
    if(!selected.backup)throw new Error('Todavía no hay una copia previa de importación en este dispositivo.');
    const preview=await previewImport(db,selected.backup);
    setPending({name:selected.name,backup:selected.backup,preview});
  }
  function confirmRestore() {
    if(!pending)return;
    const current=pending;
    Alert.alert('¿Restaurar esta copia?',policy==='keep'
      ? 'Se añadirán registros nuevos y se conservarán los existentes con el mismo ID. Los swells de jornadas existentes se conservarán. No se restauran fotografías.'
      : 'Se actualizarán las olas, jornadas y perfiles con el mismo ID. Los swells de cada jornada actualizada se sustituirán por los de la copia. Los demás registros y las fotos locales se conservan. Se guardará una copia previa local, sin fotos.',[
      {text:'Cancelar',style:'cancel'}, {text:policy==='keep'?'Añadir nuevos':'Actualizar existentes',style:policy==='update'?'destructive':'default',onPress:()=>{void run(async()=>{
        // Abort before changing SQLite if a recovery copy cannot be written.
        const before=await exportBackup(db);await writeRecovery(before);
        const result=await restoreBackup(db,current.backup,policy,current.preview.token,appearance);
        setPending(null);
        let themeNotice='';
        if(result.theme)try {await reloadPreference();}catch {themeNotice=' La apariencia se aplicará al reabrir la aplicación.';}
        setMessage(`Restauración terminada: ${result.added} olas/jornadas/perfiles añadidos, ${result.updated} actualizados y ${result.kept} conservados. No se restauraron fotografías.${themeNotice}`);
      });}},
    ]);
  }
  return <View style={{gap:24}}>
    <AppCard><AppText title>Copias de seguridad</AppText><AppText>JSON guarda el diario y sus preferencias. GeoJSON exporta solo las ubicaciones para herramientas cartográficas.</AppText>
      <AppText muted>Las fotografías no se incluyen. Tus datos son privados; ningún archivo se envía automáticamente.</AppText>
      <AppButton label="Crear copia JSON" disabled={busy} onPress={()=>confirmExport('json')}/>
      <AppButton secondary label="Exportar olas GeoJSON" disabled={busy} onPress={()=>confirmExport('geojson')}/>
      {exported && <><AppText>{exported.name}</AppText><AppButton label="Guardar en una carpeta" disabled={busy} onPress={()=>deliver('save')}/><AppButton secondary label="Compartir archivo" disabled={busy} onPress={()=>deliver('share')}/></>}
    </AppCard>
    <AppCard><AppText title>Restaurar diario</AppText><AppText muted>Selecciona una copia JSON de Bajario. Se valida antes de tocar tus datos. Máximo 20 MB y 100.000 registros. Los duplicados se identifican por ID, no por nombre o coordenadas.</AppText>
      <AppButton label="Seleccionar copia JSON" disabled={busy} onPress={()=>{void run(()=>load());}}/>
      <AppButton secondary label="Revisar copia previa de importación" disabled={busy} onPress={()=>{void run(()=>load(true));}}/>
      {pending && <><AppText title>Resumen de la copia</AppText><AppText>{pending.name}</AppText><AppText muted>{localDate(pending.backup.exportedAtUTC)} · Sin fotografías ({pending.backup.photos.omittedCount} omitidas)</AppText>
        {pending.preview.counts.map(c=><AppText key={c.label}>{c.label}: {c.added} IDs nuevos · {c.existing} existentes</AppText>)}
        <View pointerEvents={busy?'none':'auto'} style={{gap:16}}>
          <Choice label="Si un registro ya existe" value={policy} options={[{value:'keep',label:'Conservar el local'},{value:'update',label:'Usar el de la copia'}]} onChange={setPolicy}/>
          <AppText muted>Conservar el local mantiene también sus swells. Usar la copia sustituye los swells de las jornadas actualizadas. No se borran otras olas o jornadas.</AppText>
          <View style={{flexDirection:'row',gap:12,alignItems:'center'}}><View style={{flex:1}}><AppText>Restaurar también la apariencia</AppText></View><Switch accessibilityLabel="Restaurar apariencia" disabled={busy} value={appearance} onValueChange={setAppearance} trackColor={{true:colors.action}}/></View>
        </View>
        <AppButton label="Confirmar restauración" loading={busy} onPress={confirmRestore}/><AppButton secondary label="Descartar selección" disabled={busy} onPress={()=>setPending(null)}/>
      </>}
    </AppCard>
    {busy && <AppText muted>Procesando…</AppText>}{!!error && <ErrorState message={error}/>}{!!message && <AppText>{message}</AppText>}
  </View>;
}
