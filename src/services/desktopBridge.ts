// Bridge to the optional Electron preload script. It only exists inside the
// packaged desktop application; the mobile build never loads this module.
export interface DesktopBridge {
  isDesktop: boolean;
  saveTextFile(name: string, text: string): Promise<string | null>;
  openTextFile(): Promise<{ name: string; text: string } | null>;
}

export function desktopBridge(): DesktopBridge | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { bajarioDesktop?: DesktopBridge }).bajarioDesktop ?? null;
}

export function downloadTextFile(name: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
