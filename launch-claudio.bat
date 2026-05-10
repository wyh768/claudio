@echo off
chcp 65001 >nul

cd /d "%~dp0"

:: Kill existing Claudio server if running
taskkill /F /FI "WINDOWTITLE eq Claudio Server*" >nul 2>nul

:: Start the backend server in a minimized window
set "BASE=%~dp0"
start /min "Claudio Server" cmd /c "cd /d %BASE%server && npx tsx src/index.ts"

:: Wait for server to start (4 seconds)
ping -n 5 127.0.0.1 >nul

:: Open Chrome in app mode (no address bar, standalone window feel)
start "" chrome --app=http://localhost:3000 --window-size=420,800