param([string]$ArgsJson = $env:DSH_CLI_ARGS_JSON)
$ErrorActionPreference = 'Stop'
if (-not $ArgsJson) { Write-Error 'Set DSH_CLI_ARGS_JSON to a JSON array of dsh arguments.'; exit 2 }
$parsedArgs = ConvertFrom-Json -InputObject $ArgsJson
if ($parsedArgs -is [System.Array]) { $dshArgs = $parsedArgs } else { $dshArgs = @($parsedArgs) }
$dshInstallDir = if ($env:DSH_INSTALL_DIR) { $env:DSH_INSTALL_DIR } else { 'D:\DSH\resources\app.asar\dsh\node_modules\@deepseek-ai\dsh' }
$dshExe = if ($env:DSH_NODE_EXECUTABLE) { $env:DSH_NODE_EXECUTABLE } else { 'D:\DSH\DeepSeek Harness.exe' }
$bin = Join-Path $dshInstallDir 'lib/bin.js'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$psi = [System.Diagnostics.ProcessStartInfo]::new($dshExe)
$allArgs = @($bin) + $dshArgs
$psi.Arguments = (@($allArgs | ForEach-Object { '"' + ([string]$_).Replace('"','\"') + '"' }) -join ' ')
$psi.EnvironmentVariables['ELECTRON_RUN_AS_NODE'] = '1'
$psi.UseShellExecute = $false
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
$psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8
$p = [System.Diagnostics.Process]::Start($psi)
$err = $p.StandardError.ReadToEndAsync()
$out = $p.StandardOutput.ReadToEnd()
$p.WaitForExit()
if ($env:DSH_CLI_OUT) { [System.IO.File]::WriteAllText($env:DSH_CLI_OUT, $out, [System.Text.UTF8Encoding]::new($false)) }
if ($env:DSH_CLI_ERR) { [System.IO.File]::WriteAllText($env:DSH_CLI_ERR, $err.Result, [System.Text.UTF8Encoding]::new($false)) }
if ($env:DSH_CLI_SILENT -ne '1') { [Console]::Out.Write($out); [Console]::Error.Write($err.Result) }
exit $p.ExitCode
