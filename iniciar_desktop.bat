@echo off
setlocal
cd /d "%~dp0"

:: Limpieza preventiva rapida si habia un proceso colgado previo
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

:: Iniciar Electron directamente usando el binario local sin sobrecarga de npx
if exist "node_modules\electron\dist\electron.exe" (
    start "" "node_modules\electron\dist\electron.exe" "electronPrincipal.cjs"
) else (
    call npx.cmd electron electronPrincipal.cjs
)
exit /b 0
