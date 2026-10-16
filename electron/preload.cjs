// Preload for the desktop shell. It only exposes the local file dialogs the
// app already needs for JSON/GeoJSON copies; no network or telemetry access.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bajarioDesktop', {
  isDesktop: true,
  saveTextFile: (name, text) => ipcRenderer.invoke('bajario:save-text-file', name, text),
  openTextFile: () => ipcRenderer.invoke('bajario:open-text-file'),
});
