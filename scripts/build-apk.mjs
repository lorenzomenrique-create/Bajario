// Local standalone Android APK builder for Bajario (no cloud/EAS required).
// Supports Windows, macOS, and Linux.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildProcessEnv,
  isWindows,
  projectRoot,
  resolveAndroidSdk,
  resolveJavaHome,
} from './env.mjs';

const args = process.argv.slice(2);
const isDebug = args.includes('--debug') || args.includes('-Debug');
const shouldInstall = args.includes('--install') || args.includes('-Install');
const forceClean = args.includes('--clean') || args.includes('-Clean');

function formatSdkDirForProperties(sdkPath) {
  return sdkPath.replace(/\\/g, '\\\\').replace(/:/g, '\\:');
}

function main() {
  const env = buildProcessEnv();
  const android = resolveAndroidSdk();
  const javaHome = resolveJavaHome();

  if (!android || !android.sdkRoot) {
    throw new Error(
      'No se encontró el SDK de Android. Instala Android Studio o configura .tools/android-sdk antes de compilar el APK.',
    );
  }

  if (!javaHome) {
    throw new Error(
      'No se encontró JAVA_HOME (JDK 17 o 21). Instala Android Studio (incluye JBR) o un JDK compatible.',
    );
  }

  const expoCli = path.join(projectRoot, 'node_modules', 'expo', 'bin', 'cli');
  if (!fs.existsSync(expoCli)) {
    throw new Error('Faltan las dependencias del proyecto (node_modules). Ejecuta primero: npm ci');
  }

  const androidDir = path.join(projectRoot, 'android');
  const gradlewName = isWindows ? 'gradlew.bat' : 'gradlew';
  const gradlewPath = path.join(androidDir, gradlewName);

  if (forceClean && fs.existsSync(androidDir)) {
    console.log('Limpiando directorio android/ previo...');
    fs.rmSync(androidDir, { recursive: true, force: true });
  }

  if (!fs.existsSync(gradlewPath)) {
    console.log('Generando proyecto nativo Android local (expo prebuild)...');
    const prebuild = spawnSync(
      process.execPath,
      [expoCli, 'prebuild', '--platform', 'android', '--no-install'],
      {
        cwd: projectRoot,
        env: { ...env, CI: '1' },
        stdio: 'inherit',
      },
    );
    if (prebuild.status !== 0) {
      throw new Error('Falló la generación del proyecto nativo Android (expo prebuild).');
    }
  }

  // Write local.properties so Gradle resolves the exact SDK on Windows, macOS, and Linux
  const localPropsPath = path.join(androidDir, 'local.properties');
  fs.writeFileSync(localPropsPath, `sdk.dir=${formatSdkDirForProperties(android.sdkRoot)}\n`, 'utf8');

  if (!isWindows) {
    try {
      fs.chmodSync(gradlewPath, 0o755);
    } catch {
      // Ignore chmod error if filesystem does not support POSIX permissions
    }
  }

  const variant = isDebug ? 'Debug' : 'Release';
  const variantLower = isDebug ? 'debug' : 'release';
  const gradleTask = `assemble${variant}`;

  console.log(`Compilando APK (${variant}) localmente con Gradle...`);
  const gradleArgs = [
    gradleTask,
    '-PreactNativeArchitectures=arm64-v8a,x86_64',
    '--console=plain',
  ];

  const gradleRun = isWindows
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', gradlewPath, ...gradleArgs], {
        cwd: androidDir,
        env,
        stdio: 'inherit',
      })
    : spawnSync(gradlewPath, gradleArgs, {
        cwd: androidDir,
        env,
        stdio: 'inherit',
      });

  if (gradleRun.status !== 0) {
    throw new Error(`La compilación Gradle (${gradleTask}) terminó con código ${gradleRun.status}.`);
  }

  const builtApkPath = path.join(
    androidDir,
    'app',
    'build',
    'outputs',
    'apk',
    variantLower,
    `app-${variantLower}.apk`,
  );

  if (!fs.existsSync(builtApkPath)) {
    throw new Error(`No se encontró el APK generado en ${builtApkPath}`);
  }

  const distDir = path.join(projectRoot, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const pkgJson = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
  const pkgVersion = pkgJson.version || '0.1.0';
  const targetApkPath = path.join(distDir, `bajario-${pkgVersion}-${variantLower}.apk`);
  const latestApkAlias = path.join(distDir, `bajario-${variantLower}.apk`);
  fs.copyFileSync(builtApkPath, targetApkPath);
  fs.copyFileSync(builtApkPath, latestApkAlias);

  const sizeMb = (fs.statSync(targetApkPath).size / (1024 * 1024)).toFixed(1);
  console.log(`\n[OK] APK generado correctamente (${sizeMb} MB): ${targetApkPath}`);

  if (shouldInstall && android.adbPath) {
    console.log('Instalando APK en el dispositivo/emulador conectado por ADB...');
    execFileSync(android.adbPath, ['install', '-r', targetApkPath], {
      cwd: projectRoot,
      env,
      stdio: 'inherit',
    });
    console.log('[OK] Bajario instalado en el dispositivo Android.');
  } else {
    console.log(
      `Para instalarlo por USB en tu teléfono: "${android.adbPath ?? 'adb'}" install -r "${targetApkPath}"`,
    );
  }
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
