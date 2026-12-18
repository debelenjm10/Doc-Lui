param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,

  [string]$TargetDatabase = "doc_lui_restore_test",

  [string]$LoginPath = $(if ($env:MYSQL_BACKUP_LOGIN_PATH) { $env:MYSQL_BACKUP_LOGIN_PATH } else { "doc-lui-backup" })
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $BackupFile)) {
  throw "Backup file was not found: $BackupFile"
}
if (-not $TargetDatabase -or $TargetDatabase -notmatch '^[A-Za-z0-9_]+$') {
  throw "Use a simple test database name containing letters, numbers, and underscores."
}
if ($TargetDatabase -ieq "doc_lui" -or $TargetDatabase -ieq $env:MYSQL_DATABASE) {
  throw "Refuse to restore over the application or configured production database."
}

$mysql = Get-Command mysql -ErrorAction SilentlyContinue
if (-not $mysql) {
  $mysqlCandidates = @(
    "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe",
    "C:\Program Files\MySQL\MySQL Workbench 8.0\mysql.exe"
  )
  $mysqlPath = $mysqlCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
  if ($mysqlPath) {
    $mysql = Get-Item -LiteralPath $mysqlPath
  }
}
if (-not $mysql) {
  throw "mysql was not found. Add the MySQL Server bin directory to PATH."
}

$resolvedBackup = (Resolve-Path -LiteralPath $BackupFile).Path
$temporaryFile = [System.IO.Path]::Combine(
  [System.IO.Path]::GetTempPath(),
  "doc-lui-restore-$([guid]::NewGuid().ToString('N')).sql"
)

try {
  $dump = [System.IO.File]::ReadAllText($resolvedBackup)
  $dump = [regex]::Replace($dump, '(?i)\bdoc_lui\b', $TargetDatabase)
  [System.IO.File]::WriteAllText($temporaryFile, $dump, [System.Text.UTF8Encoding]::new($false))

  & $mysql.Source "--login-path=$LoginPath" "--execute=DROP DATABASE IF EXISTS $TargetDatabase; CREATE DATABASE $TargetDatabase CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
  if ($LASTEXITCODE -ne 0) {
    throw "Unable to prepare test database $TargetDatabase."
  }

  Get-Content -LiteralPath $temporaryFile -Raw | & $mysql.Source "--login-path=$LoginPath" "--database=$TargetDatabase"
  if ($LASTEXITCODE -ne 0) {
    throw "The backup restore verification failed."
  }

  & $mysql.Source "--login-path=$LoginPath" "--database=$TargetDatabase" "--execute=SELECT COUNT(*) AS appointment_rows FROM appointments;"
  if ($LASTEXITCODE -ne 0) {
    throw "The restored database could not be queried."
  }

  Write-Output "Restore verification succeeded in test database: $TargetDatabase"
  Write-Output "Remove the test database after review with: DROP DATABASE $TargetDatabase;"
}
finally {
  if (Test-Path -LiteralPath $temporaryFile) {
    Remove-Item -LiteralPath $temporaryFile -Force
  }
}
