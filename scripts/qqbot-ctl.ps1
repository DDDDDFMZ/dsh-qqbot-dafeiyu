param(
  [ValidateSet('start','stop','status','refresh')]
  [string]$Action = 'status',
  [int]$Port = 61683,
  [switch]$Open
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$RunDir = Join-Path $Root 'run'
$LogDir = Join-Path $Root 'logs'
New-Item -ItemType Directory -Force -Path $RunDir,$LogDir | Out-Null
$PidFile = Join-Path $RunDir 'qqbot.pid'
$UrlFile = Join-Path $RunDir 'qqbot-url.txt'
$OutLog = Join-Path $LogDir 'qqbot-server.out.log'
$ErrLog = Join-Path $LogDir 'qqbot-server.err.log'
$DshHome = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $env:USERPROFILE '.dsh' }
$ProfileDir = Join-Path $DshHome 'profiles\qqbot'
$DshExe = if ($env:DSH_NODE_EXECUTABLE) { $env:DSH_NODE_EXECUTABLE } else { 'D:\DSH\DeepSeek Harness.exe' }
$DshInstall = if ($env:DSH_INSTALL_DIR) { $env:DSH_INSTALL_DIR } else { 'D:\DSH\resources\app.asar\dsh\node_modules\@deepseek-ai\dsh' }
$DshBin = Join-Path $DshInstall 'lib\bin.js'

function Get-QQBotUrl {
  if (Test-Path $UrlFile) {
    $u = (Get-Content -Raw $UrlFile).Trim()
    if ($u) { return $u }
  }
  if (Test-Path $OutLog) {
    $m = [regex]::Match((Get-Content -Raw $OutLog), 'dsh web: (http://\S+)')
    if ($m.Success) { return $m.Groups[1].Value }
  }
  return $null
}

function Invoke-QQBotRpc([string]$Endpoint, [string]$Method, [hashtable]$Payload = @{}) {
  $url = Get-QQBotUrl
  if (-not $url) { throw 'No qqbot Web URL is recorded. Start the profile with: scripts\qqbot-ctl.ps1 start' }
  $web = New-Object Microsoft.PowerShell.Commands.WebRequestSession
  $null = Invoke-WebRequest -Uri $url -WebSession $web -MaximumRedirection 5 -UseBasicParsing -TimeoutSec 20
  $base = ([uri]$url).GetLeftPart([System.UriPartial]::Authority)
  $body = @{ type='client-request'; rpcId=[guid]::NewGuid().ToString(); method=$Endpoint; payload=@{ method=$Method; payload=$Payload } } | ConvertTo-Json -Depth 12 -Compress
  $r = Invoke-WebRequest -Uri ($base + '/api/' + $Endpoint) -Method Post -WebSession $web -ContentType 'application/json' -Headers @{ Origin=$base; Referer=($base + '/') } -Body $body -TimeoutSec 20 -UseBasicParsing
  return ($r.Content | ConvertFrom-Json)
}

function Get-LiveStatus {
  $url = Get-QQBotUrl
  try {
    $state = Invoke-QQBotRpc 'dsh-qqbot/bind' 'bind.state' @{}
    $v = $state.result.value
    Write-Output ('QQBot phase: ' + $v.phase)
    if ($v.phase -eq 'waiting') {
      Write-Output ('Bind link: ' + $v.url)
      if ($v.qrSvg) {
        $svgPath = Join-Path $RunDir 'qqbot-bind-qr.svg'
        $b64 = [string]$v.qrSvg -replace '^data:image/svg\+xml;base64,', ''
        [IO.File]::WriteAllBytes($svgPath, [Convert]::FromBase64String($b64))
        Write-Output ('QR file: ' + $svgPath)
      }
      Set-Content -Path (Join-Path $RunDir 'qqbot-bind-link.txt') -Value $v.url -Encoding ASCII
    } elseif ($v.phase -eq 'bound') {
      Write-Output ('AppID: ' + $v.appId)
      if ($v.connection) { Write-Output ('Connection: ' + ($v.connection | ConvertTo-Json -Compress)) }
    }
    $cfg = Invoke-QQBotRpc 'dsh-qqbot/config' 'config.get' @{}
    if ($cfg.result.ok) {
      $c = $cfg.result.value.config
      Write-Output ('Model: ' + $c.provider + '/' + $c.model + ' | preset=' + $c.preset + ' | requireMention=' + $c.requireMention + ' | groupSmartReply=' + $c.groupSmartReply + ' | mode=' + $c.messageHandlingMode)
      Write-Output ('Access: c2c=' + $c.access.c2cMode + ' group=' + $c.access.groupMode + ' command=' + $c.access.commandMode)
      Write-Output ('Allow: c2c=' + @($c.access.c2cAllow).Count + ' group=' + @($c.access.groupAllow).Count + ' | cwd=' + $c.cwd)
    }
    if ($v.phase -eq 'bound') {
      $pair = Invoke-QQBotRpc 'dsh-qqbot/account' 'pair.status' @{}
      if ($pair.result.ok) {
        $p = $pair.result.value
        Write-Output ('Owners=' + @($p.owners).Count + ' c2cAllow=' + @($p.allowC2c).Count + ' groupAllow=' + @($p.allowGroup).Count)
      }
    }
  } catch {
    Write-Output ('Status query failed: ' + $_.Exception.Message)
  }
  Write-Output ('Web URL: ' + $url)
}

function Open-QQBotWeb {
  if ($env:QQBOT_NO_OPEN -eq '1') { return }
  $u = Get-QQBotUrl
  if ($u) {
    try { Start-Process $u | Out-Null; Write-Output 'Opened the QQ Bot Web UI in your browser.' }
    catch { Write-Output ('Could not open browser automatically: ' + $_.Exception.Message) }
  }
}

function Stop-QQBotProfile {
  if (-not (Test-Path $PidFile)) { Write-Output 'No qqbot.pid file; nothing to stop.'; return $false }
  $procId = [int](Get-Content $PidFile -ErrorAction SilentlyContinue | Select-Object -First 1)
  $proc = Get-CimInstance Win32_Process -Filter ("ProcessId = {0}" -f $procId) -ErrorAction SilentlyContinue
  if ($proc -and $proc.CommandLine -match '--profile\s+qqbot') {
    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    for ($i = 0; $i -lt 40; $i++) {
      Start-Sleep -Milliseconds 250
      $still = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue
      if (-not $still) { break }
    }
    Write-Output ('Stopped qqbot profile (PID ' + $procId + ').')
  } else {
    Write-Output ('PID ' + $procId + ' is not a qqbot profile process; no process stopped.')
  }
  Remove-Item $PidFile,$UrlFile -Force -ErrorAction SilentlyContinue
  return $true
}

if ($Action -eq 'stop') {
  Stop-QQBotProfile | Out-Null
  exit 0
}

if ($Action -eq 'refresh') {
  Write-Output 'Refreshing qqbot profile: stopping old process, then starting a fresh one...'
  Stop-QQBotProfile | Out-Null
  $Action = 'start'
}

if ($Action -eq 'status') {
  $procId = $null
  if (Test-Path $PidFile) { $procId = [int](Get-Content $PidFile | Select-Object -First 1) }
  $alive = $false
  if ($procId) { $alive = [bool](Get-Process -Id $procId -ErrorAction SilentlyContinue) }
  Write-Output ('Process: ' + $(if ($alive) { 'running (PID ' + $procId + ')' } else { 'not running' }))
  if (-not $alive) { exit 1 }
  Get-LiveStatus
  exit 0
}

# start
if (-not (Test-Path (Join-Path $ProfileDir 'package.json'))) { throw ('qqbot profile not found: ' + $ProfileDir) }
if (Test-Path $PidFile) {
  $oldId = [int](Get-Content $PidFile | Select-Object -First 1)
  if (Get-Process -Id $oldId -ErrorAction SilentlyContinue) { Write-Output ('Already running (PID ' + $oldId + ').'); Get-LiveStatus; if ($Open) { Open-QQBotWeb }; exit 0 }
  Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}
$listener = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue
if ($listener) { throw ('Port ' + $Port + ' is already in use by PID ' + $listener.OwningProcess) }
if (Test-Path $OutLog) { Copy-Item $OutLog ($OutLog + '.prev') -Force }
if (Test-Path $ErrLog) { Copy-Item $ErrLog ($ErrLog + '.prev') -Force }
$env:ELECTRON_RUN_AS_NODE = '1'
try {
  $p = Start-Process -FilePath $DshExe -ArgumentList @($DshBin,'--profile','qqbot','--no-open','--port',[string]$Port) -WorkingDirectory $Root -RedirectStandardOutput $OutLog -RedirectStandardError $ErrLog -WindowStyle Hidden -PassThru
} finally { Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue }
Set-Content -Path $PidFile -Value $p.Id -Encoding ASCII
$ready = $false
for ($i = 0; $i -lt 90; $i++) {
  Start-Sleep -Seconds 1
  if (Test-Path $OutLog) {
    $txt = Get-Content -Raw $OutLog -ErrorAction SilentlyContinue
    if ($txt -match 'dsh web: (http://\S+)') { $ready = $true; break }
  }
  if ($p.HasExited) { break }
}
if (-not $ready) {
  Write-Output ('qqbot profile did not become ready. Exited=' + $p.HasExited)
  if (Test-Path $ErrLog) { Get-Content $ErrLog -Tail 40 }
  exit 1
}
$u = [regex]::Match((Get-Content -Raw $OutLog), 'dsh web: (http://\S+)').Groups[1].Value
Set-Content -Path $UrlFile -Value $u -Encoding ASCII
Write-Output ('Started qqbot profile (PID ' + $p.Id + ').')
Write-Output ('Web URL: ' + $u)
Write-Output 'Next: open the Web URL, then go to Settings -> QQ Bot to scan the binding QR code.'
if ($Open) { Open-QQBotWeb }
exit 0