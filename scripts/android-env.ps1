$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$env:ANDROID_HOME = Join-Path $projectRoot '.tools/android-sdk'
$env:ANDROID_AVD_HOME = Join-Path $projectRoot '.tools/android-avd'
$env:JAVA_HOME = Join-Path $projectRoot '.tools/android-studio/jbr'
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\emulator;$env:Path"
$bundledNode = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { $env:Path = "$bundledNode;$env:Path" }
$env:EXPO_NO_TELEMETRY = '1'
$env:NODE_OPTIONS = "$env:NODE_OPTIONS --dns-result-order=ipv4first".Trim()
