Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Lumina - start frontend" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Make sure the backend is running first (start-backend.ps1)" -ForegroundColor Yellow
Write-Host ""

Set-Location "$PSScriptRoot\frontend"
npm run dev
