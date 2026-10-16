param(
  [ValidateSet('start','test','typecheck','lint','check','install','export','doctor','android','apk','desktop','desktop:build')]
  [string]$Task = 'start'
)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/android-env.ps1"
Set-Location $projectRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Instala Node.js LTS 24.x desde https://nodejs.org y abre una nueva terminal.'
}

if ($Task -eq 'doctor') {
  & node scripts/doctor.mjs
  exit $LASTEXITCODE
}

if ($Task -eq 'android') {
  & node scripts/open-android.mjs
  exit $LASTEXITCODE
}

if ($Task -eq 'apk') {
  & node scripts/build-apk.mjs
  exit $LASTEXITCODE
}

if ($Task -eq 'start' -and -not $env:REACT_NATIVE_PACKAGER_HOSTNAME) {
  $detectedIp = & node -e "import('./scripts/env.mjs').then(m => { const r = m.resolveLanIp(); if (r.best) process.stdout.write(r.best.ip); })" 2>$null
  if ($detectedIp) {
    $env:REACT_NATIVE_PACKAGER_HOSTNAME = $detectedIp
    Write-Host "IP LAN seleccionada para Expo: $detectedIp"
  }
}

# 'desktop' compila la interfaz web y abre Electron en la misma pasada.
$npmTask = if ($Task -eq 'desktop') { 'desktop:dev' } else { $Task }

if (Test-Path '.tools/package/bin/npm-cli.js') {
  $env:Path = "$(Join-Path $PWD '.tools/bin');$env:Path"
  if (Test-Path '.tools/npm-cache') {
    $env:npm_config_cache = Join-Path $PWD '.tools/npm-cache'
  }
  if ($Task -eq 'install') { & node .tools/package/bin/npm-cli.js ci }
  else { & node .tools/package/bin/npm-cli.js run $npmTask }
} elseif (Get-Command npm.cmd -ErrorAction SilentlyContinue) {
  if ($Task -eq 'install') { & npm.cmd ci } else { & npm.cmd run $npmTask }
} elseif (Get-Command npm -ErrorAction SilentlyContinue) {
  if ($Task -eq 'install') { & npm ci } else { & npm run $npmTask }
} else {
  throw 'Instala Node.js LTS 24.x con npm desde https://nodejs.org y abre una nueva terminal.'
}
exit $LASTEXITCODE
