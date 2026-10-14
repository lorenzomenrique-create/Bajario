# Opens the local Bajario Android emulator and Expo Go. No global environment changes.
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/android-env.ps1"
Set-Location $projectRoot
$adb = Join-Path $env:ANDROID_HOME 'platform-tools/adb.exe'
$emulator = Join-Path $env:ANDROID_HOME 'emulator/emulator.exe'
if (-not (Test-Path $adb) -or -not (Test-Path $emulator)) {
  throw 'Falta el SDK local. Consulta docs/ANDROID_EMULATOR.md.'
}
New-Item -ItemType Directory -Force 'tmp/android' | Out-Null
& $adb start-server | Out-Null
$devices = & $adb devices
if (-not ($devices -match '^emulator-5554\s+device')) {
  Start-Process -FilePath $emulator -ArgumentList '-avd','Bajario_API_35','-port','5554','-no-snapshot-load','-gpu','auto' -RedirectStandardOutput 'tmp/android/emulator.log' -RedirectStandardError 'tmp/android/emulator-error.log' | Out-Null
}
$deadline = (Get-Date).AddMinutes(4)
do {
  Start-Sleep -Seconds 3
  $boot = & $adb -s emulator-5554 shell getprop sys.boot_completed 2>$null
} until ($boot -match '1' -or (Get-Date) -gt $deadline)
if (-not ($boot -match '1')) { throw 'El emulador no ha terminado de arrancar. Consulta tmp/android/emulator-error.log.' }
$expoInstalled = & $adb -s emulator-5554 shell pm path host.exp.exponent
if (-not ($expoInstalled -match 'package:')) {
  if (-not (Test-Path '.tools/expo-go-57.apk')) { throw 'Falta el APK de Expo Go SDK 57.' }
  & $adb -s emulator-5554 install '.tools/expo-go-57.apk'
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo instalar Expo Go en el emulador.' }
}
$metroRunning = $false
try {
  $status = Invoke-RestMethod 'http://127.0.0.1:8081/status' -TimeoutSec 15
  $metroRunning = $status -eq 'packager-status:running'
} catch { }
if (-not $metroRunning) {
  if (Get-NetTCPConnection -State Listen -LocalPort 8081 -ErrorAction SilentlyContinue) {
    throw 'El puerto 8081 está ocupado pero Metro no responde. Espera unos segundos y vuelve a abrir Bajario.'
  }
  $nodeExecutable = (Get-Command node).Source
  Start-Process -FilePath $nodeExecutable -ArgumentList 'node_modules/expo/bin/cli','start','--localhost','--port','8081' -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput 'tmp/android/metro.log' -RedirectStandardError 'tmp/android/metro-error.log' | Out-Null
  $deadline = (Get-Date).AddMinutes(1)
  do {
    Start-Sleep -Seconds 2
    try { $metroRunning = (Invoke-RestMethod 'http://127.0.0.1:8081/status' -TimeoutSec 10) -eq 'packager-status:running' } catch { }
  } until ($metroRunning -or (Get-Date) -gt $deadline)
  if (-not $metroRunning) { throw 'Metro no responde. Consulta tmp/android/metro-error.log.' }
}
& $adb -s emulator-5554 reverse tcp:8081 tcp:8081
& $adb -s emulator-5554 shell am start -W -a android.intent.action.VIEW -d 'exp://127.0.0.1:8081' host.exp.exponent
if ($LASTEXITCODE -ne 0) { throw 'Android no ha podido abrir Expo Go.' }
Write-Host 'Bajario abierto en el emulador. El primer arranque puede tardar mientras Metro compila.'
