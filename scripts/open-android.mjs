// Cross-platform Android launcher for Bajario (USB device or Android Emulator).
// Supports Windows, macOS, Linux, and WSL.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { buildProcessEnv, projectRoot, resolveAndroidSdk } from './env.mjs';

const args = process.argv.slice(2);
const forceColdBoot = args.includes('--cold') || args.includes('-ColdBoot');
const forceEmulator = args.includes('--emulator') || args.includes('-Emulator');
const stopMetroOnly = args.includes('--stop') || args.includes('-Stop');
const avdArgIndex = args.findIndex((arg) => arg === '--avd' || arg === '-Avd');
const requestedAvd = avdArgIndex >= 0 && args[avdArgIndex + 1] ? args[avdArgIndex + 1] : null;

const tmpAndroidDir = path.join(projectRoot, 'tmp', 'android');
const metroPidFile = path.join(tmpAndroidDir, 'metro.pid');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function execAdb(adbPath, adbArgs, env, allowFailure = false) {
  try {
    return execFileSync(adbPath, adbArgs, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 30000,
      env,
    }).trim();
  } catch (error) {
    if (allowFailure) return '';
    throw error;
  }
}

function listConnectedDevices(adbPath, env) {
  const out = execAdb(adbPath, ['devices'], env, true);
  const lines = out
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.trim())
    .filter(Boolean);

  const devices = [];
  for (const line of lines) {
    const [serial, status] = line.split(/\s+/);
    if (serial && status === 'device') {
      devices.push({
        serial,
        isEmulator: serial.startsWith('emulator-'),
      });
    }
  }
  return devices;
}

function checkPortListening(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1000);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

async function isMetroRunning() {
  try {
    const res = await fetch('http://127.0.0.1:8081/status', {
      signal: AbortSignal.timeout(4000),
    });
    const text = await res.text();
    return text.trim() === 'packager-status:running';
  } catch {
    return false;
  }
}

async function ensureExpoGoApk(localApkPath) {
  if (fs.existsSync(localApkPath)) {
    return localApkPath;
  }
  console.log('Descargando APK oficial de Expo Go compatible con SDK 57...');
  fs.mkdirSync(path.dirname(localApkPath), { recursive: true });

  const metaRes = await fetch('https://api.expo.dev/v2/versions/latest', {
    signal: AbortSignal.timeout(15000),
  });
  if (!metaRes.ok) {
    throw new Error(`No se pudo consultar api.expo.dev (${metaRes.status}).`);
  }
  const metaJson = await metaRes.json();
  const apkUrl = metaJson?.data?.sdkVersions?.['57.0.0']?.androidClientUrl;
  if (!apkUrl || typeof apkUrl !== 'string' || !apkUrl.startsWith('https://')) {
    throw new Error('No se encontró la URL oficial de Expo Go SDK 57 en api.expo.dev.');
  }

  const apkRes = await fetch(apkUrl, { signal: AbortSignal.timeout(180000) });
  if (!apkRes.ok) {
    throw new Error(`Error al descargar Expo Go desde ${apkUrl} (${apkRes.status}).`);
  }
  const buffer = Buffer.from(await apkRes.arrayBuffer());
  const tmpApkPath = `${localApkPath}.tmp`;
  fs.writeFileSync(tmpApkPath, buffer);
  fs.renameSync(tmpApkPath, localApkPath);
  console.log(`APK guardado en ${localApkPath}`);
  return localApkPath;
}

function stopBackgroundMetro() {
  if (!fs.existsSync(metroPidFile)) {
    console.log('No hay ningún PID de Metro registrado en tmp/android/metro.pid.');
    return;
  }
  const pid = Number.parseInt(fs.readFileSync(metroPidFile, 'utf8').trim(), 10);
  if (Number.isFinite(pid) && pid > 0) {
    try {
      process.kill(pid);
      console.log(`Servidor Metro detenido (PID ${pid}).`);
    } catch {
      console.log(`El proceso Metro (PID ${pid}) ya no estaba en ejecución.`);
    }
  }
  fs.rmSync(metroPidFile, { force: true });
}

async function main() {
  if (stopMetroOnly) {
    stopBackgroundMetro();
    return;
  }

  const env = buildProcessEnv();
  const android = resolveAndroidSdk();

  if (!android || !android.adbPath) {
    throw new Error(
      'No se encontró el SDK de Android (adb). ' +
        'Instala Android Studio o coloca el SDK portable en .tools/android-sdk. Consulta docs/ANDROID_EMULATOR.md.',
    );
  }

  fs.mkdirSync(tmpAndroidDir, { recursive: true });
  execAdb(android.adbPath, ['start-server'], env, true);

  let devices = listConnectedDevices(android.adbPath, env);
  const physicalDevice = !forceEmulator ? devices.find((d) => !d.isEmulator) : null;
  const runningEmulator = devices.find((d) => d.isEmulator);

  let targetSerial = null;

  if (physicalDevice) {
    targetSerial = physicalDevice.serial;
    console.log(`Dispositivo Android físico detectado por USB: ${targetSerial}`);
  } else if (runningEmulator) {
    targetSerial = runningEmulator.serial;
    console.log(`Emulador Android ya en ejecución detectado: ${targetSerial}`);
  } else {
    if (!android.emulatorPath) {
      throw new Error(
        'No hay ningún dispositivo conectado por USB y falta el ejecutable del emulador en el SDK. Consulta docs/ANDROID_EMULATOR.md.',
      );
    }

    let avds = [];
    try {
      const avdOut = execFileSync(android.emulatorPath, ['-list-avds'], {
        encoding: 'utf8',
        env,
        timeout: 10000,
      });
      avds = avdOut
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
    } catch {
      avds = [];
    }

    const targetAvd =
      requestedAvd ?? (avds.includes('Bajario_API_35') ? 'Bajario_API_35' : avds[0] ?? 'Bajario_API_35');

    console.log(
      `Iniciando emulador '${targetAvd}' (${forceColdBoot ? 'arranque en frío' : 'arranque rápido'})...`,
    );

    const emuOutFd = fs.openSync(path.join(tmpAndroidDir, 'emulator.log'), 'w');
    const emuErrFd = fs.openSync(path.join(tmpAndroidDir, 'emulator-error.log'), 'w');

    const emuArgs = ['-avd', targetAvd, '-gpu', 'auto'];
    if (forceColdBoot) {
      emuArgs.push('-no-snapshot-load');
    }

    const child = spawn(android.emulatorPath, emuArgs, {
      cwd: projectRoot,
      env,
      detached: true,
      stdio: ['ignore', emuOutFd, emuErrFd],
    });
    child.unref();

    const deadline = Date.now() + 4 * 60 * 1000;
    let booted = false;

    while (Date.now() < deadline) {
      await sleep(3000);
      devices = listConnectedDevices(android.adbPath, env);
      const emu = devices.find((d) => d.isEmulator);
      if (emu) {
        targetSerial = emu.serial;
        const prop = execAdb(
          android.adbPath,
          ['-s', targetSerial, 'shell', 'getprop', 'sys.boot_completed'],
          env,
          true,
        );
        if (prop === '1') {
          booted = true;
          break;
        }
      }
    }

    if (!booted || !targetSerial) {
      throw new Error(
        'El emulador no ha terminado de arrancar a tiempo. Consulta tmp/android/emulator-error.log.',
      );
    }
  }

  // Ensure device boot completed if it was already listed
  const bootDeadline = Date.now() + 2 * 60 * 1000;
  while (Date.now() < bootDeadline) {
    const prop = execAdb(
      android.adbPath,
      ['-s', targetSerial, 'shell', 'getprop', 'sys.boot_completed'],
      env,
      true,
    );
    if (prop === '1') break;
    await sleep(2000);
  }

  // Verify Expo Go installation on target device
  const pmPath = execAdb(
    android.adbPath,
    ['-s', targetSerial, 'shell', 'pm', 'path', 'host.exp.exponent'],
    env,
    true,
  );

  if (!pmPath.includes('package:')) {
    const localApk = path.join(projectRoot, '.tools', 'expo-go-57.apk');
    await ensureExpoGoApk(localApk);
    console.log(`Instalando Expo Go SDK 57 en ${targetSerial}...`);
    execAdb(android.adbPath, ['-s', targetSerial, 'install', localApk], env);
  }

  // Ensure Metro is running on 127.0.0.1:8081
  let metroRunning = await isMetroRunning();
  if (!metroRunning) {
    const portBusy = await checkPortListening(8081);
    if (portBusy) {
      // Wait briefly in case Metro is still initializing
      await sleep(3000);
      metroRunning = await isMetroRunning();
      if (!metroRunning) {
        throw new Error(
          'El puerto 8081 está ocupado pero Metro no responde. ' +
            'Cierra el proceso que usa el puerto 8081 o espera unos segundos y vuelve a intentarlo.',
        );
      }
    } else {
      const expoCli = path.join(projectRoot, 'node_modules', 'expo', 'bin', 'cli');
      if (!fs.existsSync(expoCli)) {
        throw new Error('Faltan las dependencias del proyecto (node_modules). Ejecuta primero: npm ci');
      }

      console.log('Iniciando servidor Metro en http://127.0.0.1:8081 ...');
      const metroOutFd = fs.openSync(path.join(tmpAndroidDir, 'metro.log'), 'w');
      const metroErrFd = fs.openSync(path.join(tmpAndroidDir, 'metro-error.log'), 'w');

      const metroChild = spawn(
        process.execPath,
        [expoCli, 'start', '--localhost', '--port', '8081'],
        {
          cwd: projectRoot,
          env,
          detached: true,
          stdio: ['ignore', metroOutFd, metroErrFd],
        },
      );
      if (metroChild.pid) {
        fs.writeFileSync(metroPidFile, `${metroChild.pid}\n`, 'utf8');
      }
      metroChild.unref();

      const metroDeadline = Date.now() + 60 * 1000;
      while (Date.now() < metroDeadline) {
        await sleep(2000);
        if (await isMetroRunning()) {
          metroRunning = true;
          break;
        }
      }

      if (!metroRunning) {
        throw new Error('Metro no responde tras 60 segundos. Consulta tmp/android/metro-error.log.');
      }
    }
  }

  // Forward port 8081 over ADB and launch Bajario in Expo Go
  execAdb(android.adbPath, ['-s', targetSerial, 'reverse', 'tcp:8081', 'tcp:8081'], env);
  execAdb(
    android.adbPath,
    [
      '-s',
      targetSerial,
      'shell',
      'am',
      'start',
      '-W',
      '-a',
      'android.intent.action.VIEW',
      '-d',
      'exp://127.0.0.1:8081',
      'host.exp.exponent',
    ],
    env,
  );

  console.log(
    `Bajario abierto en ${targetSerial}. El primer arranque puede tardar unos segundos mientras Metro compila el bundle.`,
  );
}

main().catch((error) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
