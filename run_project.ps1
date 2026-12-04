# BioVision AI Full-Stack Runner
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Starting BioVision AI System (Backend + Frontend)" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan

$root = $PSScriptRoot

# Start backend in a separate background window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root'; .\.venv\Scripts\Activate.ps1; cd backend; python main.py"

# Start frontend in current window
cd "$root\frontend"
npm run dev
