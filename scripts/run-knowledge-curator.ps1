$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$log = Join-Path $root "knowledge\curator.log"
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::AppendAllText($log, "[" + (Get-Date -Format o) + "] scan start`n", $utf8)
$out = & "C:\Program Files\nodejs\node.exe" (Join-Path $root "scripts\knowledge_curator.mjs") scan --limit 2 2>&1 | Out-String
[System.IO.File]::AppendAllText($log, $out + "`n", $utf8)
[System.IO.File]::AppendAllText($log, "[" + (Get-Date -Format o) + "] scan exit=" + $LASTEXITCODE + "`n", $utf8)
