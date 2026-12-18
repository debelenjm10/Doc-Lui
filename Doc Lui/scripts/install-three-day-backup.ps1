$ErrorActionPreference = "Stop"

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$backupScript = Join-Path $PSScriptRoot "backup-mysql.ps1"
$taskName = "DocLui-Mysql-Backup-Every-3-Days"
$action = New-ScheduledTaskAction `
  -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$backupScript`""
$settings = New-ScheduledTaskSettingsSet `
  -StartWhenAvailable `
  -MultipleInstances IgnoreNew
$trigger = New-ScheduledTaskTrigger `
  -Once `
  -At (Get-Date).AddMinutes(5) `
  -RepetitionInterval (New-TimeSpan -Days 3) `
  -RepetitionDuration (New-TimeSpan -Days 3650)

$runAsUser = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal `
  -UserId $runAsUser `
  -LogonType S4U `
  -RunLevel Highest

Register-ScheduledTask `
  -TaskName $taskName `
  -Action $action `
  -Trigger $trigger `
  -Settings $settings `
  -Principal $principal `
  -Description "Creates a Doc Lui MySQL backup every three days." `
  -Force | Out-Null

Write-Output "Scheduled Task '$taskName' created."
Write-Output "Backup script: $backupScript"
