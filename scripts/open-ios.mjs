// macOS iOS Simulator launcher for Bajario.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { buildProcessEnv, isMac, projectRoot } from './env.mjs';

const tmpIosDir = path.join(projectRoot, 'tmp', 'ios');
const metroPidFile = path.join(tmpIosDir, 'metro.pid');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

async function main() {
  if (!isMac) {
    throw new Error(
      'El simulador de iOS requiere macOS con Xcode. En Windows o Linux usa un iPhone real con Expo Go por Wi-Fi (npm start) o el emulador Android (npm run android:open).',
    );
  }

  const env = buildProcessEnv();
  fs.mkdirSync(tmpIosDir, { recursive: true });

  let bootedSimFound = false;
  try {
    const listJson = execFileSync('xcrun', ['simctl', 'list', 'devices', 'available', '--json'], {
      encoding: 'utf8',
      env,
    });
    const parsed = JSON.parse(listJson);
    const devicesByRuntime = Object.values(parsed.devices ?? {}).flat();
    const booted = devicesByRuntime.find((d) => d.state === 'Booted');
    if (booted) {
      bootedSimFound = true;
      console.log(`Simulador iOS en ejecución detectado: ${booted.name} (${booted.udid})`);
    } else {
      const iphone =
        devicesByRuntime.find((d) => d.isAvailable && /iPhone/i.test(d.name)) ??
        devicesByRuntime.find((d) => d.isAvailable);
      if (!iphone) {
        throw new Error('No se encontraron simuladores de iPhone disponibles en Xcode.');
      }
      console.log(`Iniciando simulador iOS: ${iphone.name} (${iphone.udid})...`);
      execFileSync('xcrun', ['simctl', 'boot', iphone.udid], { env, stdio: 'ignore' });
      bootedSimFound = true;
    }
  } catch (error) {
    if (!bootedSimFound) {
      throw new Error(
        `No se pudo iniciar Xcode Simulator (${error instanceof Error ? error.message : String(error)}). Comprueba que Xcode y sus Command Line Tools están instalados.`,
      );
    }
  }

  execFileSync('open', ['-a', 'Simulator'], { env, stdio: 'ignore' });

  let metroRunning = await isMetroRunning();
  if (!metroRunning) {
    const portBusy = await checkPortListening(8081);
    if (!portBusy) {
      const expoCli = path.join(projectRoot, 'node_modules', 'expo', 'bin', 'cli');
      if (!fs.existsSync(expoCli)) {
        throw new Error('Faltan las dependencias del proyecto (node_modules). Ejecuta primero: npm ci');
      }

      console.log('Iniciando servidor Metro en http://127.0.0.1:8081 ...');
      const metroOutFd = fs.openSync(path.join(tmpIosDir, 'metro.log'), 'w');
      const metroErrFd = fs.openSync(path.join(tmpIosDir, 'metro-error.log'), 'w');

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

      const deadline = Date.now() + 60 * 1000;
      while (Date.now() < deadline) {
        await sleep(2000);
        if (await isMetroRunning()) {
          metroRunning = true;
          break;
        }
      }
    }
  }

  if (!metroRunning) {
    throw new Error('Metro no responde en el puerto 8081. Consulta tmp/ios/metro-error.log.');
  }

  execFileSync('xcrun', ['simctl', 'openurl', 'booted', 'exp://127.0.0.1:8081'], { env });
  console.log('Bajario abierto en el simulador de iOS.');
}

main().catch((error) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
