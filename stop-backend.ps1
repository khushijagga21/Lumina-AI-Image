Write-Host "Stopping Lumina backend processes on ports 8000-8002 and 8080..."
$ports = 8000, 8001, 8002, 8080
foreach ($port in $ports) {
  $lines = netstat -ano | Select-String ":$port\s+.*LISTENING"
  foreach ($line in $lines) {
    $procId = ($line -split '\s+')[-1]
    if ($procId -match '^\d+$' -and $procId -ne '0') {
      taskkill /F /PID $procId 2>$null
      Write-Host "Stopped PID $procId on port $port"
    }
  }
}
Write-Host "Done. You can now run .\start-backend.ps1"
