$ErrorActionPreference = 'Stop'
$root = $null
try {
  $root = Start-Process cmd.exe -ArgumentList '/d','/c','Start.bat --no-browser' -PassThru
  $ok = $false
  for ($i=0; $i -lt 50; $i++) {
    try {
      $r=Invoke-WebRequest http://127.0.0.1:8000/healthz -TimeoutSec 2
      $ok = ($r.Headers['X-Khukh-Tenger'] -contains 'demo') -and (($r.Content | ConvertFrom-Json).status -eq 'ok')
    } catch {}
    if ($ok) { break }
    Start-Sleep -Milliseconds 200
  }
  if (-not $ok) { throw 'Demo health check failed' }
  $before=(Get-NetTCPConnection -LocalPort 8000 -State Listen).OwningProcess
  & .\Start.bat --no-browser
  if ($LASTEXITCODE -ne 0) { throw 'Second launch failed' }
  if ($before -ne (Get-NetTCPConnection -LocalPort 8000 -State Listen).OwningProcess) { throw 'Listener changed' }
  Write-Output 'PASS Windows launcher opens and reuses the demo'
} finally {
  if ($root -and -not $root.HasExited) { taskkill /PID $root.Id /T /F | Out-Null }
}
$listener=[System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,8000)
try {
  $listener.Start()
  & .\Start.bat --no-browser
  if ($LASTEXITCODE -eq 0 -or -not $listener.Server.IsBound) { throw 'Wrong response to an occupied port' }
} finally { $listener.Stop() }
exit 0
