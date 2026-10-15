# Opens Bajario in a connected Android USB device or local Android emulator. No global environment changes.
param(
  [switch]$ColdBoot,
  [switch]$Emulator,
  [switch]$Stop,
  [string]$Avd = ''
)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/android-env.ps1"
Set-Location $projectRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Instala Node.js LTS 24.x desde https://nodejs.org y abre una nueva terminal.'
}

$scriptArgs = @('scripts/open-android.mjs')
if ($ColdBoot) { $scriptArgs += '--cold' }
if ($Emulator) { $scriptArgs += '--emulator' }
if ($Stop) { $scriptArgs += '--stop' }
if ($Avd) { $scriptArgs += @('--avd', $Avd) }

& node @scriptArgs
exit $LASTEXITCODE
