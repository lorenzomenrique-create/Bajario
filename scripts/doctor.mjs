// Cross-platform diagnostic tool for Bajario (Windows, macOS, Linux, WSL).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {
  buildProcessEnv,
  isMac,
  isNodeVersionSupported,
  isWindows,
  isWSL,
  projectRoot,
  resolveAndroidAvdHome,
  resolveAndroidSdk,
  resolveJavaHome,
  resolveLanIp,
} from './env.mjs';

function runCommand(cmd, args = [], env = process.env) {
  try {
    return execFileSync(cmd, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 8000,
      env,
    }).trim();
  } catch {
    return null;
  }
}

function checkPort8081() {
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
    socket.connect(8081, '127.0.0.1');
  });
}

async function checkMetroStatus() {
  try {
    const res = await fetch('http://127.0.0.1:8081/status', {
      signal: AbortSignal.timeout(2000),
    });
    const text = await res.text();
    return text.trim() === 'packager-status:running';
  } catch {
    return false;
  }
}

async function main() {
  const env = buildProcessEnv();
  let warnings = 0;
  let errors = 0;

  const ok = (msg) => console.log(`  [OK]   ${msg}`);
  const warn = (msg) => {
    warnings += 1;
    console.log(`  [AVISO] ${msg}`);
  };
  const fail = (msg) => {
    errors += 1;
    console.log(`  [ERROR] ${msg}`);
  };
  const info = (msg) => console.log(`  [INFO] ${msg}`);

  console.log('\n=== Bajario Doctor — Diagnóstico de instalación ===\n');

  // 1. OS & Runtime
  const osLabel = isWindows
    ? `Windows (${os.release()})`
    : isWSL
      ? `Linux / WSL (${os.release()})`
      : isMac
        ? `macOS (${os.release()})`
        : `Linux (${os.release()})`;
  info(`Sistema operativo: ${osLabel} [${process.arch}]`);
  info(`Directorio del proyecto: ${projectRoot}`);

  if (isWSL && projectRoot.startsWith('/mnt/')) {
    warn(
      'Estás ejecutando desde WSL sobre una unidad montada de Windows (/mnt/...). ' +
        'No compartas la misma carpeta node_modules entre PowerShell de Windows y Linux/WSL, ya que los binarios nativos difieren por sistema.',
    );
  }

  // 2. Node.js & SQLite
  if (isNodeVersionSupported(process.versions.node)) {
    ok(`Node.js v${process.versions.node} (compatible con >=22.5.0)`);
  } else {
    fail(`Node.js v${process.versions.node} no es compatible. Instala Node.js LTS 24.x (>=22.5.0).`);
  }

  try {
    await import('node:sqlite');
    ok('Motor nativo node:sqlite disponible para las pruebas del repositorio');
  } catch {
    fail('No se pudo cargar node:sqlite. Se requiere Node.js >=22.5.0 (recomendado 24 LTS).');
  }

  // 3. Project dependencies & Leaflet bundle
  const expoCliPath = path.join(projectRoot, 'node_modules', 'expo', 'bin', 'cli');
  if (fs.existsSync(expoCliPath)) {
    ok('Dependencias npm instaladas (node_modules presente)');
  } else {
    warn(
      'Falta instalar dependencias en node_modules. Ejecuta: ' +
        (isWindows ? '.\\scripts\\dev.ps1 install (o npm ci)' : 'npm ci'),
    );
  }

  const leafletBundlePath = path.join(projectRoot, 'src', 'components', 'map', 'leafletBundle.ts');
  if (fs.existsSync(leafletBundlePath)) {
    ok('Bundle local de OpenStreetMap/Leaflet verificado');
  } else {
    warn('Falta src/components/map/leafletBundle.ts. Ejecuta: npm run bundle:leaflet');
  }

  // 4. Network & LAN IP
  const { best, all } = resolveLanIp();
  const virtualCount = all.filter((item) => item.isVirtual).length;
  if (best) {
    ok(`IP LAN principal detectada para Wi-Fi: ${best.ip} (${best.name})`);
    if (virtualCount > 0) {
      info(
        `Se detectaron ${virtualCount} adaptadores virtuales (WSL/Hyper-V/Docker/VPN). ` +
          'Los scripts de Bajario fijan REACT_NATIVE_PACKAGER_HOSTNAME automáticamente a tu IP real.',
      );
    }
  } else {
    warn('No se detectó una IP LAN activa. Podrás usar el emulador o un móvil por cable USB (adb reverse).');
  }

  const portBusy = await checkPort8081();
  if (portBusy) {
    const metroRunning = await checkMetroStatus();
    if (metroRunning) {
      ok('Puerto 8081: Servidor Metro de Expo activo y respondiendo');
    } else {
      warn('El puerto 8081 está ocupado por otro proceso que no responde como Metro.');
    }
  } else {
    ok('Puerto 8081 libre para iniciar Metro');
  }

  // 5. Java & Android SDK / Emulator / USB
  const javaHome = resolveJavaHome();
  if (javaHome) {
    ok(`Java (JAVA_HOME): ${javaHome}`);
  } else {
    info('JAVA_HOME no detectado (solo necesario para compilar APK o herramientas avanzadas del SDK).');
  }

  const android = resolveAndroidSdk();
  if (android && android.adbPath) {
    const modeLabel = android.isPortable ? 'portable en .tools/' : 'instalación del sistema';
    ok(`Android SDK (${modeLabel}): ${android.sdkRoot}`);

    const devicesOutput = runCommand(android.adbPath, ['devices'], env);
    if (devicesOutput) {
      const lines = devicesOutput
        .split(/\r?\n/)
        .slice(1)
        .map((line) => line.trim())
        .filter(Boolean);
      if (lines.length > 0) {
        ok(`Dispositivos Android activos (${lines.length}): ${lines.join(', ')}`);
      } else {
        info('No hay móviles por USB ni emuladores encendidos en este momento.');
      }
    }

    if (android.emulatorPath) {
      const avdHome = resolveAndroidAvdHome();
      if (avdHome) {
        info(`Carpeta de dispositivos virtuales (AVD): ${avdHome}`);
      }
      const avdsOutput = runCommand(android.emulatorPath, ['-list-avds'], env);
      const avds = avdsOutput
        ? avdsOutput
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
        : [];
      if (avds.length > 0) {
        ok(`Emuladores Android (AVD) configurados: ${avds.join(', ')}`);
      } else {
        warn('Android Emulator está instalado, pero no hay ningún dispositivo virtual (AVD) creado.');
      }
    } else {
      info('Android Emulator no instalado en este SDK (puedes usar un móvil real por USB o Wi-Fi).');
    }
  } else {
    info(
      'Android SDK / ADB no detectado. Puedes usar Bajario en tu móvil con la app Expo Go por Wi-Fi, ' +
        'o instalar Android Studio / .tools/android-sdk para usar emulador o cable USB.',
    );
  }

  if (isMac) {
    const xcrunOut = runCommand('xcrun', ['simctl', 'list', 'devices', 'available']);
    if (xcrunOut) {
      ok('Xcode iOS Simulator disponible en macOS');
    } else {
      info('Xcode Simulator no detectado en macOS.');
    }
  }

  // Summary
  console.log('\n=== Resumen y comandos rápidos ===');
  if (!fs.existsSync(expoCliPath)) {
    console.log(
      isWindows
        ? '  1. Instalar dependencias:  .\\scripts\\dev.ps1 install   (o: npm ci)'
        : '  1. Instalar dependencias:  ./scripts/dev.sh install     (o: npm ci)',
    );
  }
  console.log(
    isWindows
      ? '  • Verificar código y tests: .\\scripts\\dev.ps1 check     (o: npm run check)\n' +
        '  • Abrir en Android (USB/Emu): .\\scripts\\open-android.ps1 (o: npm run android:open)\n' +
        '  • Abrir servidor por Wi-Fi:   .\\scripts\\dev.ps1 start     (o: npm start)'
      : '  • Verificar código y tests: ./scripts/dev.sh check       (o: npm run check)\n' +
        '  • Abrir en Android (USB/Emu): ./scripts/dev.sh android   (o: npm run android:open)\n' +
        '  • Abrir servidor por Wi-Fi:   ./scripts/dev.sh start     (o: npm start)',
  );
  console.log('');

  if (errors > 0) {
    process.exitCode = 1;
  } else if (warnings > 0) {
    process.exitCode = 0;
  }
}

main();
