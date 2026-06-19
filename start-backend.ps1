Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Lumina - start backend (port 8080)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Keep this window OPEN while using the app." -ForegroundColor Yellow
Write-Host ""

Set-Location "$PSScriptRoot\backend"

# Stop anything already on port 8080
$existing = netstat -ano | Select-String ":8080\s+.*LISTENING"
foreach ($line in $existing) {
  $procId = ($line -split '\s+')[-1]
  if ($procId -match '^\d+$') {
    taskkill /F /PID $procId 2>$null
    Write-Host "Stopped old process on port 8080 (PID $procId)"
  }
}

Write-Host "Starting API at http://127.0.0.1:8080 ..."
Write-Host "Test in browser: http://localhost:8080/health"
Write-Host ""

uvicorn app.main:app --host 127.0.0.1 --port 8080 --reload
