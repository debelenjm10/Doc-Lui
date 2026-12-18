$ErrorActionPreference = "Stop"

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$backupDirectory = Join-Path $projectRoot "backups\mysql"
$database = if ($env:MYSQL_DATABASE) { $env:MYSQL_DATABASE } else { "doc_lui" }
$loginPath = if ($env:MYSQL_BACKUP_LOGIN_PATH) { $env:MYSQL_BACKUP_LOGIN_PATH } else { "doc-lui-backup" }
$mysqldump = Get-Command mysqldump -ErrorAction SilentlyContinue
if (-not $mysqldump) {
  $mysqldumpCandidates = @(
    "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe",
    "C:\Program Files\MySQL\MySQL Workbench 8.0\mysqldump.exe"
  )
  $mysqldumpPath = $mysqldumpCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
  if ($mysqldumpPath) {
    $mysqldump = Get-Item -LiteralPath $mysqldumpPath
  }
}

if (-not $mysqldump) {
  throw "mysqldump was not found. Add the MySQL Server bin directory to PATH."
}

New-Item -ItemType Directory -Path $backupDirectory -Force | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupFile = Join-Path $backupDirectory "doc-lui-$timestamp.sql"
$temporaryFile = "$backupFile.partial"

& $mysqldump.Source "--login-path=$loginPath" --single-transaction --routines --triggers --events --databases $database "--result-file=$temporaryFile"
$dumpExitCode = $LASTEXITCODE
if ($dumpExitCode -ne 0) {
  if (Test-Path -LiteralPath $temporaryFile) {
    Remove-Item -LiteralPath $temporaryFile -Force
  }
  throw "mysqldump failed with exit code $dumpExitCode. No successful backup was created."
}
if (-not (Test-Path -LiteralPath $temporaryFile) -or (Get-Item -LiteralPath $temporaryFile).Length -eq 0) {
  if (Test-Path -LiteralPath $temporaryFile) {
    Remove-Item -LiteralPath $temporaryFile -Force
  }
  throw "mysqldump returned success but the backup file is missing or empty."
}
Move-Item -LiteralPath $temporaryFile -Destination $backupFile -ErrorAction Stop

Write-Output "MySQL backup created: $backupFile"
