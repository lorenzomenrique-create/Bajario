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
const isUniversal = args.includes('--universal') || args.includes('-Universal');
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

  const pkgPath = path.join(projectRoot, 'package.json');
  const originalPkgContent = fs.readFileSync(pkgPath, 'utf8');
  const pkgJson = JSON.parse(originalPkgContent);
  const pkgVersion = pkgJson.version || '0.1.0';

  const androidDir = path.join(projectRoot, 'android');
  const gradlewName = isWindows ? 'gradlew.bat' : 'gradlew';
  const gradlewPath = path.join(androidDir, gradlewName);

  if (forceClean && fs.existsSync(androidDir)) {
    console.log('Limpiando directorio android/ previo...');
    fs.rmSync(androidDir, { recursive: true, force: true });
  }

  if (!fs.existsSync(gradlewPath)) {
    console.log('Generando proyecto nativo Android local (expo prebuild)...');
    try {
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
    } finally {
      // Restore package.json so expo prebuild does not alter scripts in the repository
      fs.writeFileSync(pkgPath, originalPkgContent, 'utf8');
    }
  }

  // Write local.properties so Gradle resolves the exact SDK on Windows, macOS, and Linux
  const localPropsPath = path.join(androidDir, 'local.properties');
  fs.writeFileSync(localPropsPath, `sdk.dir=${formatSdkDirForProperties(android.sdkRoot)}\n`, 'utf8');

  // Optional custom keystore signing via environment variables
  if (
    !isDebug &&
    env.ANDROID_KEYSTORE_BASE64 &&
    env.ANDROID_KEYSTORE_PASSWORD &&
    env.ANDROID_KEY_ALIAS &&
    env.ANDROID_KEY_PASSWORD
  ) {
    const keystorePath = path.join(androidDir, 'app', 'release.keystore');
    fs.writeFileSync(keystorePath, Buffer.from(env.ANDROID_KEYSTORE_BASE64, 'base64'));
    const buildGradlePath = path.join(androidDir, 'app', 'build.gradle');
    if (fs.existsSync(buildGradlePath)) {
      const buildGradle = fs.readFileSync(buildGradlePath, 'utf8');
      if (!buildGradle.includes('storeFile file(\'release.keystore\')')) {
        const updated = buildGradle.replace(
          /signingConfigs\s*\{\s*debug\s*\{[\s\S]*?\}\s*\}/,
          `$&
        release {
            storeFile file('release.keystore')
            storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')
            keyAlias System.getenv('ANDROID_KEY_ALIAS')
            keyPassword System.getenv('ANDROID_KEY_PASSWORD')
        }`,
        ).replace(
          /release\s*\{\s*\/\/[^\n]*\n\s*\/\/[^\n]*\n\s*signingConfig signingConfigs\.debug/,
          'release {\n            signingConfig signingConfigs.release',
        );
        fs.writeFileSync(buildGradlePath, updated, 'utf8');
      }
    }
    console.log('Keystore de producción configurado para firmar el APK Release.');
  }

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
  const architectures = isDebug || isUniversal ? 'arm64-v8a,x86_64' : 'arm64-v8a';

  console.log(`Compilando APK (${variant}, arquitecturas: ${architectures}) con Gradle...`);
  const gradleArgs = [
    gradleTask,
    `-PreactNativeArchitectures=${architectures}`,
    '--console=plain',
    '--no-daemon',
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
