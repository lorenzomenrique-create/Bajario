// Cross-platform environment and toolchain resolver (Windows, macOS, Linux, WSL).
// Zero external dependencies so it can run before `npm ci`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const projectRoot = path.resolve(__dirname, '..');
export const isWindows = process.platform === 'win32';
export const isMac = process.platform === 'darwin';
export const isLinux = process.platform === 'linux';
export const isWSL =
  isLinux &&
  (Boolean(process.env.WSL_DISTRO_NAME) ||
    Boolean(process.env.WSL_INTEROP) ||
    (() => {
      try {
        return /microsoft|wsl/i.test(fs.readFileSync('/proc/version', 'utf8'));
      } catch {
        return false;
      }
    })());

function exists(targetPath) {
  if (!targetPath) return false;
  try {
    return fs.existsSync(targetPath);
  } catch {
    return false;
  }
}

function firstExisting(candidates) {
  for (const candidate of candidates) {
    if (candidate && exists(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function parseNodeVersion(versionString = process.versions.node) {
  const [major = 0, minor = 0, patch = 0] = String(versionString)
    .replace(/^v/, '')
    .split('.')
    .map((part) => Number.parseInt(part, 10) || 0);
  return { major, minor, patch, raw: versionString };
}

export function isNodeVersionSupported(versionString = process.versions.node) {
  const { major, minor } = parseNodeVersion(versionString);
  return major > 22 || (major === 22 && minor >= 5);
}

export function resolveJavaHome() {
  const home = os.homedir();
  const candidates = [
    path.join(projectRoot, '.tools', 'android-studio', 'jbr'),
    process.env.JAVA_HOME,
    ...(isWindows
      ? [
          process.env.ProgramFiles &&
            path.join(process.env.ProgramFiles, 'Android', 'Android Studio', 'jbr'),
          process.env.LOCALAPPDATA &&
            path.join(process.env.LOCALAPPDATA, 'Programs', 'Android Studio', 'jbr'),
        ]
      : []),
    ...(isMac
      ? [
          '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
          path.join(home, 'Applications', 'Android Studio.app', 'Contents', 'jbr', 'Contents', 'Home'),
        ]
      : []),
    ...(isLinux
      ? [
          '/opt/android-studio/jbr',
          '/usr/local/android-studio/jbr',
          '/snap/android-studio/current/jbr',
          '/usr/lib/jvm/default-java',
        ]
      : []),
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const javaBin = path.join(candidate, 'bin', isWindows ? 'java.exe' : 'java');
    const javaWinBin = path.join(candidate, 'bin', 'java.exe');
    if (exists(javaBin) || (isWSL && exists(javaWinBin))) {
      return candidate;
    }
  }
  return null;
}

function detectWslWindowsSdkCandidates() {
  if (!isWSL) return [];
  const results = [];
  try {
    const usersDir = '/mnt/c/Users';
    if (exists(usersDir)) {
      for (const entry of fs.readdirSync(usersDir, { withFileTypes: true })) {
        if (!entry.isDirectory() || ['Public', 'Default', 'Default User', 'All Users'].includes(entry.name)) {
          continue;
        }
        results.push(path.join(usersDir, entry.name, 'AppData', 'Local', 'Android', 'Sdk'));
      }
    }
  } catch {
    // Ignore permission errors on /mnt/c/Users
  }
  return results;
}

export function resolveAndroidSdk() {
  const home = os.homedir();
  const candidates = [
    path.join(projectRoot, '.tools', 'android-sdk'),
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    ...(isWindows
      ? [
          process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
          path.join(home, 'AppData', 'Local', 'Android', 'Sdk'),
        ]
      : []),
    ...(isMac ? [path.join(home, 'Library', 'Android', 'sdk')] : []),
    ...(isLinux ? [path.join(home, 'Android', 'Sdk'), ...detectWslWindowsSdkCandidates()] : []),
  ];

  for (const candidate of candidates) {
    if (!candidate || !exists(candidate)) continue;
    const adbNative = path.join(candidate, 'platform-tools', isWindows ? 'adb.exe' : 'adb');
    const adbWin = path.join(candidate, 'platform-tools', 'adb.exe');
    const adbPosix = path.join(candidate, 'platform-tools', 'adb');
    if (exists(adbNative) || exists(adbPosix) || (isWSL && exists(adbWin))) {
      const usesWinBinaries = !exists(adbPosix) && exists(adbWin);
      const ext = isWindows || usesWinBinaries ? '.exe' : '';
      const emulatorPath = firstExisting([
        path.join(candidate, 'emulator', `emulator${ext}`),
        path.join(candidate, 'emulator', 'emulator.exe'),
        path.join(candidate, 'emulator', 'emulator'),
      ]);
      const adbPath = firstExisting([
        path.join(candidate, 'platform-tools', `adb${ext}`),
        adbPosix,
        adbWin,
      ]);
      return {
        sdkRoot: candidate,
        adbPath,
        emulatorPath,
        isPortable: candidate.startsWith(path.join(projectRoot, '.tools')),
        usesWinBinaries,
      };
    }
  }
  return null;
}

export function resolveAndroidAvdHome() {
  const portableAvd = path.join(projectRoot, '.tools', 'android-avd');
  if (exists(portableAvd)) {
    return portableAvd;
  }
  if (process.env.ANDROID_AVD_HOME && exists(process.env.ANDROID_AVD_HOME)) {
    return process.env.ANDROID_AVD_HOME;
  }
  const defaultAvd = path.join(os.homedir(), '.android', 'avd');
  if (exists(defaultAvd)) {
    return defaultAvd;
  }
  return null;
}

const VIRTUAL_IFACE_PATTERN =
  /vethernet|wsl|hyper-v|docker|vbox|virtualbox|vmware|tailscale|zerotier|hamachi|loopback|tun|tap|wg|utun|bridge|br-|virbr/i;
const PREFERRED_IFACE_PATTERN = /wi-?fi|wlan|wireless|ethernet|eth|en0|en1|enp|wlp/i;

/**
 * @param {Record<string, Array<{ address: string; family: string | number; internal: boolean }> | undefined>} [interfaces]
 */
export function resolveLanIp(interfaces = os.networkInterfaces()) {
  const candidates = [];

  for (const [name, addresses] of Object.entries(interfaces)) {
    if (!addresses) continue;
    const isVirtual = VIRTUAL_IFACE_PATTERN.test(name);
    const isPreferredName = PREFERRED_IFACE_PATTERN.test(name);

    for (const addr of addresses) {
      const family = typeof addr.family === 'string' ? addr.family : addr.family === 4 ? 'IPv4' : 'IPv6';
      if (family !== 'IPv4' || addr.internal) continue;
      const ip = addr.address;
      if (!ip || ip.startsWith('169.254.')) continue;

      let score = 0;
      if (!isVirtual) score += 100;
      else score -= 100;

      if (isPreferredName) score += 30;
      if (ip.startsWith('192.168.')) score += 25;
      else if (ip.startsWith('10.')) score += 15;
      else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) score += 5;

      candidates.push({ name, ip, isVirtual, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return {
    best: candidates.find((c) => !c.isVirtual) ?? candidates[0] ?? null,
    all: candidates,
  };
}

export function buildProcessEnv() {
  const env = { ...process.env };
  const pathKey = Object.keys(env).find((key) => key.toLowerCase() === 'path') ?? 'PATH';
  const extraPaths = [];

  const javaHome = resolveJavaHome();
  if (javaHome) {
    env.JAVA_HOME = javaHome;
    extraPaths.push(path.join(javaHome, 'bin'));
  }

  const android = resolveAndroidSdk();
  if (android) {
    env.ANDROID_HOME = android.sdkRoot;
    env.ANDROID_SDK_ROOT = android.sdkRoot;
    extraPaths.push(path.join(android.sdkRoot, 'platform-tools'));
    extraPaths.push(path.join(android.sdkRoot, 'emulator'));
  }

  const avdHome = resolveAndroidAvdHome();
  if (avdHome) {
    env.ANDROID_AVD_HOME = avdHome;
  }

  const portableBin = path.join(projectRoot, '.tools', 'bin');
  if (exists(portableBin)) {
    extraPaths.push(portableBin);
  }

  if (extraPaths.length > 0) {
    env[pathKey] = [...extraPaths, env[pathKey] ?? ''].filter(Boolean).join(path.delimiter);
  }

  env.EXPO_NO_TELEMETRY = '1';
  const currentNodeOptions = env.NODE_OPTIONS ?? '';
  if (!currentNodeOptions.includes('--dns-result-order=ipv4first')) {
    env.NODE_OPTIONS = `${currentNodeOptions} --dns-result-order=ipv4first`.trim();
  }

  return env;
}
