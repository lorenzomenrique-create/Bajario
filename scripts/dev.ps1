param([ValidateSet('start','test','typecheck','lint','check','install','export')][string]$Task = 'start')
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$bundledNode = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin'
if (-not (Get-Command node -ErrorAction SilentlyContinue) -and (Test-Path "$bundledNode\node.exe")) {
  $env:Path = "$bundledNode;$env:Path"
}
if (Test-Path '.tools/package/bin/npm-cli.js') {
  $env:Path = "$(Join-Path $PWD '.tools/bin');$env:Path"
  if ($Task -eq 'install') { node .tools/package/bin/npm-cli.js ci }
  else { node .tools/package/bin/npm-cli.js run $Task }
} elseif (Get-Command npm.cmd -ErrorAction SilentlyContinue) {
  if ($Task -eq 'install') { npm.cmd ci } else { npm.cmd run $Task }
} else {
  throw 'Instala Node.js LTS desde https://nodejs.org y abre una nueva terminal.'
}
exit $LASTEXITCODE
