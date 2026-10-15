$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent

# 1. Resolve ANDROID_HOME (.tools/ portable first, then system installation)
$portableSdk = Join-Path $projectRoot '.tools\android-sdk'
$systemSdk = if ($env:LOCALAPPDATA) { Join-Path $env:LOCALAPPDATA 'Android\Sdk' } else { $null }
if (Test-Path $portableSdk) {
  $env:ANDROID_HOME = $portableSdk
} elseif ($env:ANDROID_HOME -and (Test-Path $env:ANDROID_HOME)) {
  # Keep user ANDROID_HOME
} elseif ($env:ANDROID_SDK_ROOT -and (Test-Path $env:ANDROID_SDK_ROOT)) {
  $env:ANDROID_HOME = $env:ANDROID_SDK_ROOT
} elseif ($systemSdk -and (Test-Path $systemSdk)) {
  $env:ANDROID_HOME = $systemSdk
} else {
  $env:ANDROID_HOME = $portableSdk
}
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME

# 2. Resolve ANDROID_AVD_HOME (.tools/ portable first, then user profile)
$portableAvd = Join-Path $projectRoot '.tools\android-avd'
$systemAvd = if ($env:USERPROFILE) { Join-Path $env:USERPROFILE '.android\avd' } else { $null }
if (Test-Path $portableAvd) {
  $env:ANDROID_AVD_HOME = $portableAvd
} elseif ($env:ANDROID_AVD_HOME -and (Test-Path $env:ANDROID_AVD_HOME)) {
  # Keep user ANDROID_AVD_HOME
} elseif ($systemAvd -and (Test-Path $systemAvd)) {
  $env:ANDROID_AVD_HOME = $systemAvd
} else {
  $env:ANDROID_AVD_HOME = $portableAvd
}

# 3. Resolve JAVA_HOME (.tools/ portable first, then Android Studio JBR / system JAVA_HOME)
$portableJbr = Join-Path $projectRoot '.tools\android-studio\jbr'
$programFilesJbr = if ($env:ProgramFiles) { Join-Path $env:ProgramFiles 'Android\Android Studio\jbr' } else { $null }
$localAppDataJbr = if ($env:LOCALAPPDATA) { Join-Path $env:LOCALAPPDATA 'Programs\Android Studio\jbr' } else { $null }
if (Test-Path $portableJbr) {
  $env:JAVA_HOME = $portableJbr
} elseif ($env:JAVA_HOME -and (Test-Path $env:JAVA_HOME)) {
  # Keep user JAVA_HOME
} elseif ($programFilesJbr -and (Test-Path $programFilesJbr)) {
  $env:JAVA_HOME = $programFilesJbr
} elseif ($localAppDataJbr -and (Test-Path $localAppDataJbr)) {
  $env:JAVA_HOME = $localAppDataJbr
} else {
  $env:JAVA_HOME = $portableJbr
}

# 4. Prepend SDK and Java tools to process PATH
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\emulator;$env:Path"

# 5. Ensure Node.js is available in PATH
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  $nodeCandidates = @(
    $(if ($env:ProgramFiles) { Join-Path $env:ProgramFiles 'nodejs' }),
    $(if ($env:LOCALAPPDATA) { Join-Path $env:LOCALAPPDATA 'Programs\nodejs' }),
    $(if ($env:USERPROFILE) { Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin' })
  )
  foreach ($candidate in $nodeCandidates) {
    if ($candidate -and (Test-Path (Join-Path $candidate 'node.exe'))) {
      $env:Path = "$candidate;$env:Path"
      break
    }
  }
}

$env:EXPO_NO_TELEMETRY = '1'
if (-not ($env:NODE_OPTIONS -match '--dns-result-order=ipv4first')) {
  $env:NODE_OPTIONS = "$env:NODE_OPTIONS --dns-result-order=ipv4first".Trim()
}
