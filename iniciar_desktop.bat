@echo off
setlocal enabledelayedexpansion

:: 1. Limpieza preventiva de puertos 3000 y 8000
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

:: 2. Iniciar backend Python en modo completamente oculto (sin ventana CMD)
where python >nul 2>&1
if not errorlevel 1 (
    wscript //nologo "%~dp0ejecutar_oculto.vbs" "cmd /c cd /d ""%~dp0backend"" && python -m uvicorn Servidor:Aplicacion --host 127.0.0.1 --port 8000"
)

:: 3. Iniciar servidor Node.js en modo completamente oculto (sin ventana CMD)
wscript //nologo "%~dp0ejecutar_oculto.vbs" "cmd /c cd /d ""%~dp0"" && npx tsx server.ts"

:: 4. Esperar de forma silenciosa a que el puerto 3000 este listo (maximo 10s)
set INTENTOS=0
:ESPERAR_PUERTO
timeout /t 1 /nobreak >nul
set /a INTENTOS+=1
netstat -aon | findstr :3000 | findstr LISTENING >nul 2>&1
if not errorlevel 1 goto LISTO
if !INTENTOS! geq 10 goto LISTO
goto ESPERAR_PUERTO

:LISTO
:: 5. Iniciar la ventana de Electron
call npx electron electronPrincipal.cjs

:: 6. Al cerrar la ventana, terminar todos los servicios
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
exit /b 0
