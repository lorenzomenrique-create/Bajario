#!/usr/bin/env bash
# Cross-platform POSIX runner for macOS, Linux, and WSL.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

TASK="${1:-start}"

# When running inside WSL on a mounted Windows drive (/mnt/c, /mnt/d, etc.),
# delegating to Windows PowerShell avoids 9P filesystem slowdowns and OS binary mismatches in node_modules.
if [[ "$PROJECT_ROOT" == /mnt/[a-zA-Z]/* ]] && grep -qiE "microsoft|wsl" /proc/version 2>/dev/null; then
  if command -v pwsh.exe >/dev/null 2>&1; then
    exec pwsh.exe -NoProfile -ExecutionPolicy Bypass -File "scripts/dev.ps1" "$TASK"
  elif command -v powershell.exe >/dev/null 2>&1; then
    exec powershell.exe -NoProfile -ExecutionPolicy Bypass -File "scripts/dev.ps1" "$TASK"
  fi
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Instala Node.js LTS 24.x (>=22.5.0) desde https://nodejs.org y vuelve a intentarlo." >&2
  exit 1
fi

export EXPO_NO_TELEMETRY=1
if [[ "${NODE_OPTIONS:-}" != *"--dns-result-order=ipv4first"* ]]; then
  export NODE_OPTIONS="${NODE_OPTIONS:-} --dns-result-order=ipv4first"
fi

case "$TASK" in
  doctor)
    exec node scripts/doctor.mjs
    ;;
  android)
    shift || true
    exec node scripts/open-android.mjs "$@"
    ;;
  ios:open)
    exec node scripts/open-ios.mjs
    ;;
  apk)
    shift || true
    exec node scripts/build-apk.mjs "$@"
    ;;
  install)
    exec npm ci
    ;;
  start)
    if [[ -z "${REACT_NATIVE_PACKAGER_HOSTNAME:-}" ]]; then
      DETECTED_IP="$(node -e "import('./scripts/env.mjs').then(m => { const r = m.resolveLanIp(); if (r.best) process.stdout.write(r.best.ip); })" 2>/dev/null || true)"
      if [[ -n "$DETECTED_IP" ]]; then
        export REACT_NATIVE_PACKAGER_HOSTNAME="$DETECTED_IP"
        echo "IP LAN seleccionada para Expo: $DETECTED_IP"
      fi
    fi
    exec npm run start
    ;;
  test|typecheck|lint|check|export|ios)
    exec npm run "$TASK"
    ;;
  desktop)
    exec npm run desktop:dev
    ;;
  desktop:export|desktop:build|desktop:run)
    exec npm run "$TASK"
    ;;
  *)
    echo "Uso: ./scripts/dev.sh {start|android|ios|doctor|install|check|test|typecheck|lint|export|desktop|desktop:build}" >&2
    exit 1
    ;;
esac
