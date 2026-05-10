# Use script location to resolve project directory (avoids encoding issues)
$projectDir = Split-Path -Parent $PSScriptRoot

# Start the backend server in a background job
$serverJob = Start-Job -ScriptBlock {
  param($dir)
  Set-Location "$dir\server"
  npx tsx src/index.ts
} -ArgumentList $projectDir

# Wait for server to start
Write-Host "Starting server..."
Start-Sleep -Seconds 4

# Launch Electron
Set-Location $projectDir
npx electron .

# When Electron closes, stop the server
Stop-Job $serverJob -ErrorAction SilentlyContinue
Remove-Job $serverJob -ErrorAction SilentlyContinue
