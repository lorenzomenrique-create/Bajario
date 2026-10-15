# Asistente de configuración inicial para Windows.
# Verifica Node.js, instala dependencias npm, prepara Expo Go SDK 57 y ejecuta las comprobaciones.
param([switch]$ForceInstall)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/android-env.ps1"
Set-Location $projectRoot

Write-Host "`n=== Configuración de Bajario en Windows ===`n"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "[ERROR] No se encontró Node.js en el equipo." -ForegroundColor Red
  Write-Host "Instala Node.js LTS 24.x ejecutando en PowerShell:"
  Write-Host "  winget install OpenJS.NodeJS.LTS"
  Write-Host "O descárgalo desde https://nodejs.org y abre una nueva ventana de terminal."
  exit 1
}

if ($ForceInstall -or -not (Test-Path 'node_modules/expo/bin/cli')) {
  Write-Host "1. Instalando dependencias del proyecto (npm ci)..."
  & "$PSScriptRoot/dev.ps1" install
  if ($LASTEXITCODE -ne 0) { throw 'Falló la instalación de dependencias.' }
} else {
  Write-Host "1. Dependencias npm ya presentes en node_modules."
}

if (-not (Test-Path 'src/components/map/leafletBundle.ts')) {
  Write-Host "2. Generando bundle local de Leaflet..."
  & node scripts/bundle-leaflet.cjs
}

Write-Host "`n2. Ejecutando diagnóstico del entorno (doctor)..."
& node scripts/doctor.mjs

Write-Host "3. Ejecutando verificaciones de TypeScript, ESLint y pruebas SQLite (check)..."
& "$PSScriptRoot/dev.ps1" check
if ($LASTEXITCODE -ne 0) { throw 'Fallaron las comprobaciones del proyecto.' }

Write-Host "`n[OK] Bajario está listo en este equipo Windows."
Write-Host "  • Para abrir en emulador o móvil por USB: .\scripts\open-android.ps1"
Write-Host "  • Para abrir servidor por Wi-Fi (QR):     .\scripts\dev.ps1 start`n"
