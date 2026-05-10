@echo off
chcp 65001 >nul
cd /d "C:\Users\ZhuanZ\Desktop\Claude code\音乐Agent"

:: Start the backend server in a minimized window
start /min "Claudio Server" "C:\Users\ZhuanZ\Desktop\Claude code\音乐Agent\electron\start-server.bat"

:: Wait 3 seconds for server to start
ping -n 4 127.0.0.1 >nul

:: Launch Electron (no server spawn needed)
npx electron .

:: When Electron closes, also kill the server
taskkill /F /FI "WINDOWTITLE eq Claudio Server*" >nul 2>nul
