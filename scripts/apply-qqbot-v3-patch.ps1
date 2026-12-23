param([string]$ProfileDir = (Join-Path $env:USERPROFILE ".dsh\profiles\qqbot"))
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$PatchFiles = Join-Path $Root "patches\qqbot-v3-20261223\files"
$Target = Join-Path $ProfileDir "node_modules\@tencent-connect\dsh-qqbot\lib"
if (-not (Test-Path $Target)) { throw "dsh-qqbot lib not found: $Target" }
$srcFiles = Get-ChildItem $PatchFiles -Recurse -File
foreach ($f in $srcFiles) {
  $rel = $f.FullName.Substring($PatchFiles.Length).TrimStart("\")
  $dst = Join-Path $Target $rel
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dst) | Out-Null
  Copy-Item $f.FullName $dst -Force
  Write-Output ("copied " + $rel)
}
Write-Output "Patched. Now run: powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\qqbot-ctl.ps1 -Action refresh"
