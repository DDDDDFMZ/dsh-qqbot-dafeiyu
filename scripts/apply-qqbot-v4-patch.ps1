param([string]$ProfileDir = (Join-Path $env:USERPROFILE ".dsh\profiles\qqbot"))
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$files = Join-Path $Root "patches\qqbot-v4-20261223\files"
$qq = Join-Path $ProfileDir "node_modules\@tencent-connect\dsh-qqbot"
$mm = Join-Path $ProfileDir "node_modules\dsh-meme"
if (-not (Test-Path $qq) -or -not (Test-Path $mm)) { throw "qqbot plugin packages not found under $ProfileDir" }
foreach ($f in (Get-ChildItem (Join-Path $files "dsh-qqbot") -Recurse -File)) {
  $rel = $f.FullName.Substring((Join-Path $files "dsh-qqbot").Length).TrimStart("\")
  $dst = Join-Path $qq $rel
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dst) | Out-Null
  Copy-Item $f.FullName $dst -Force
  Write-Output ("qqbot " + $rel)
}
foreach ($f in (Get-ChildItem (Join-Path $files "dsh-meme") -Recurse -File)) {
  $rel = $f.FullName.Substring((Join-Path $files "dsh-meme").Length).TrimStart("\")
  $dst = Join-Path $mm $rel
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dst) | Out-Null
  Copy-Item $f.FullName $dst -Force
  Write-Output ("dsh-meme " + $rel)
}
Write-Output "Patched v4. Now run: powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\qqbot-ctl.ps1 -Action refresh"
