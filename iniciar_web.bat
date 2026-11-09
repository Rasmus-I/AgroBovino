@echo off
setlocal enabledelayedexpansion
title AgroBovino - Modo Web

:: 1. Limpieza preventiva de puertos 3000 y 8000
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

:: 2. Iniciar backend Python en segundo plano si existe
where python >nul 2>&1
if not errorlevel 1 (
    if exist "%~dp0backend\Servidor.py" (
        wscript //nologo "%~dp0ejecutar_oculto.vbs" "cmd /c cd /d ""%~dp0backend"" && python -m uvicorn Servidor:Aplicacion --host 127.0.0.1 --port 8000"
    )
)

:: 3. Iniciar servidor principal Node.js/Vite en segundo plano
wscript //nologo "%~dp0ejecutar_oculto.vbs" "cmd /c cd /d ""%~dp0"" && npx tsx server.ts"

:: 4. Esperar a que el puerto 3000 este listo (maximo 10 segundos)
set INTENTOS=0
:ESPERAR_PUERTO
timeout /t 1 /nobreak >nul
set /a INTENTOS+=1
netstat -aon | findstr :3000 | findstr LISTENING >nul 2>&1
if not errorlevel 1 goto ABRIR_NAVEGADOR
if !INTENTOS! geq 10 goto ABRIR_NAVEGADOR
goto ESPERAR_PUERTO

:ABRIR_NAVEGADOR
:: 5. Abrir la direccion en el navegador predeterminado (Chrome, Edge, etc.)
start http://localhost:3000

echo ========================================================
echo   AgroBovino iniciado en modo Web
echo   URL: http://localhost:3000
echo.
echo   Presiona cualquier tecla para detener el servidor web...
echo ========================================================
pause >nul

:: 6. Al salir, apagar servidores
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
exit /b 0
