<#
  tools/gates.ps1 - one-shot runner for the three verification gates + single-file sync check (docs-ai/AGENTS.md 1)

  Usage (from the project root, or anywhere - the script finds the root itself):
    powershell -ExecutionPolicy Bypass -File tools\gates.ps1
    powershell -ExecutionPolicy Bypass -File tools\gates.ps1 -SkipBrowser   # syntax + sim + sync check
    powershell -ExecutionPolicy Bypass -File tools\gates.ps1 -SkipBuild     # no index-mobile.html sync check

  Why this exists: node / python / git are NOT on PATH on this machine. `Get-Command node` returns the
  WindowsApps stub alias, which is only a shell: running it fails with "The system cannot find the path
  specified". This script resolves each runtime by "env var NODE_EXE / PYTHON_EXE -> PATH -> DSH runtime
  -> D:\wbdworkspace\.tools\MinGit", and PROBES each candidate with --version, so a stub is never used.
  If nothing works it exits with code 2 instead of silently skipping a gate.

  Browser gate (headless Edge + CDP) needs an unrestricted process environment: under a confined
  sandbox Edge's mojo named pipe is denied (platform_channel.cc:152 ... Access denied) and the
  DevTools port never opens. That is an environment limit, not a code bug.

  Deliberately ASCII-only: this file must survive being re-saved without a UTF-8 BOM
  (PowerShell 5.1 then reads non-ASCII bytes as ANSI and the parser breaks).

  Exit codes: 0 = every gate passed; 1 = at least one gate failed (SUMMARY names it); 2 = tool missing.
#>
param(
	[switch]$SkipBrowser,
	[switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot

function Test-ToolWorks {
	param([string]$Exe)
	try {
		$out = (& $Exe --version 2>&1 | Out-String)
		if ($LASTEXITCODE -ne 0) { return $false }
		return [bool]($out -match '\d+\.\d+')
	} catch { return $false }
}

function Resolve-Tool {
	param([string]$EnvName, [string]$CmdName, [string[]]$Fallbacks)
	$candidates = @()
	$v = [Environment]::GetEnvironmentVariable($EnvName)
	if ($v) { $candidates += $v }
	$c = Get-Command $CmdName -ErrorAction SilentlyContinue
	if ($c) { $candidates += $c.Source }
	foreach ($f in $Fallbacks) {
		Get-ChildItem -Path $f -ErrorAction SilentlyContinue |
			Sort-Object FullName |
			ForEach-Object { $candidates += $_.FullName }
	}
	foreach ($cand in $candidates) {
		if (-not (Test-Path $cand)) { continue }
		if (Test-ToolWorks -Exe $cand) { return $cand }
		if ($env:GATES_VERBOSE) { Write-Host "  [skip] not runnable: $cand" }
	}
	return $null
}

$DshDeps = 'D:\DSH\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies'

$node = Resolve-Tool -EnvName 'NODE_EXE' -CmdName 'node' -Fallbacks @(
	"$DshDeps\node\bin\node.exe",
	'D:\DSH\.dsh\dsh-runtimes\*\dependencies\node\bin\node.exe'
)
$python = Resolve-Tool -EnvName 'PYTHON_EXE' -CmdName 'python' -Fallbacks @(
	"$DshDeps\python\python.exe",
	'D:\DSH\.dsh\dsh-runtimes\*\dependencies\python\python.exe'
)

if (-not $node)   { Write-Host '[FATAL] node.exe not found: set NODE_EXE or put node on PATH'; exit 2 }
if (-not $python) { Write-Host '[FATAL] python.exe not found: set PYTHON_EXE or put python on PATH'; exit 2 }

Write-Host "root  : $Root"
Write-Host "node  : $node"
Write-Host "python: $python"
Write-Host ''

$failed = @()

# ---- gate 1: syntax ----
Write-Host '=== gate 1: syntax (node --check) ==='
$jsFiles = @()
$jsFiles += Get-ChildItem -Path (Join-Path $Root 'js') -Filter '*.js' -File -ErrorAction SilentlyContinue
foreach ($sub in @('layers', 'utils', 'technical')) {
	$jsFiles += Get-ChildItem -Path (Join-Path $Root "js\$sub") -Filter '*.js' -File -ErrorAction SilentlyContinue
}
$simPath = Join-Path $Root 'test\sim.js'
if (Test-Path $simPath) { $jsFiles += Get-Item $simPath }
if (-not $jsFiles) { Write-Host '[FAIL] no js files found'; $failed += 'syntax' }
foreach ($f in $jsFiles) {
	$rel = $f.FullName.Replace($Root + '\', '')
	& $node --check $f.FullName
	if ($LASTEXITCODE -ne 0) { Write-Host "[FAIL] $rel"; $failed += "syntax:$rel" }
}
if (-not ($failed | Where-Object { $_ -like 'syntax*' })) { Write-Host "[OK] $($jsFiles.Count) files passed" }
Write-Host ''

# ---- gate 2: headless regression ----
Write-Host '=== gate 2: regression (node test/sim.js) ==='
Push-Location $Root
try { & $node 'test\sim.js' } finally { Pop-Location }
if ($LASTEXITCODE -ne 0) { Write-Host "[FAIL] sim exit $LASTEXITCODE"; $failed += 'sim' } else { Write-Host '[OK] sim passed' }
Write-Host ''

# ---- gate 2.5: single-file build must match sources ----
# This used to *rebuild* index-mobile.html, which silently made a stale committed
# artifact look green. Now it only checks: if sources changed but index-mobile.html
# was not regenerated/committed, the gate fails with the command to fix it.
if (-not $SkipBuild) {
	Write-Host '=== gate 2.5: index-mobile.html in sync (python tools/build_mobile.py --check) ==='
	& $python (Join-Path $Root 'tools\build_mobile.py') --check
	if ($LASTEXITCODE -ne 0) {
		Write-Host '[FAIL] index-mobile.html is stale: run python tools/build_mobile.py, then commit the result'
		$failed += 'mobile-sync'
	} else { Write-Host '[OK] index-mobile.html matches sources' }
	Write-Host ''
} else {
	Write-Host '=== gate 2.5: single-file sync check skipped (-SkipBuild) ==='
	Write-Host ''
}

# ---- gate 3: browser ----
if (-not $SkipBrowser) {
	Write-Host '=== gate 3: browser (node tools/verify.mjs, Edge + CDP) ==='
	Push-Location $Root
	try { & $node 'tools\verify.mjs' } finally { Pop-Location }
	if ($LASTEXITCODE -ne 0) { Write-Host "[FAIL] browser gate exit $LASTEXITCODE"; $failed += 'browser' } else { Write-Host '[OK] browser gate passed' }
	Write-Host ''
} else {
	Write-Host '=== gate 3: browser skipped (-SkipBrowser) ==='
	Write-Host ''
}

# ---- summary ----
if ($failed.Count -eq 0) {
	Write-Host 'SUMMARY: all gates passed (syntax / sim / mobile-sync / browser)'
	exit 0
}
Write-Host ('SUMMARY: failed -> ' + ($failed -join ', '))
exit 1
