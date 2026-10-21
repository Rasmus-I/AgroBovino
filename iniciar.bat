@echo off
setlocal enabledelayedexpansion
title AgroBovino - Iniciando Sistema...
color 0A

echo.
echo =======================================================
echo   AgroBovino - Sistema de Manejo de Ganado Bovino
echo =======================================================
echo.

:: --------------------------------------------------------
:: 1. Verificar Node.js
:: --------------------------------------------------------
where node >nul 2>&1
if errorlevel 1 (
    color 0C
    echo [ERROR] Node.js no encontrado. Descargalo en https://nodejs.org
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('node --version') do set NODE_VER=%%v
echo [OK] Node.js %NODE_VER%

:: --------------------------------------------------------
:: 2. Verificar Python
:: --------------------------------------------------------
where python >nul 2>&1
if errorlevel 1 (
    color 0C
    echo [ERROR] Python no encontrado. Descargalo en https://python.org
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('python --version') do set PY_VER=%%v
echo [OK] %PY_VER%

:: --------------------------------------------------------
:: 3. Instalar dependencias Node si faltan
:: --------------------------------------------------------
if not exist "node_modules\" (
    echo.
    echo [INFO] Instalando dependencias Node.js (primera vez)...
    call npm install --silent
    if errorlevel 1 (
        color 0C
        echo [ERROR] Fallo npm install
        pause
        exit /b 1
    )
    echo [OK] Dependencias Node instaladas
) else (
    echo [OK] node_modules presente
)

:: --------------------------------------------------------
:: 4. Instalar dependencias Python si faltan
:: --------------------------------------------------------
python -c "import fastapi, uvicorn, requests, pydantic" >nul 2>&1
if errorlevel 1 (
    echo.
    echo [INFO] Instalando dependencias Python (primera vez)...
    python -m pip install fastapi uvicorn requests pydantic --quiet
    if errorlevel 1 (
        color 0C
        echo [ERROR] Fallo pip install
        pause
        exit /b 1
    )
    echo [OK] Dependencias Python instaladas
) else (
    echo [OK] Dependencias Python presentes
)

:: --------------------------------------------------------
:: 5. Construir el frontend si no existe dist/
:: --------------------------------------------------------
if not exist "dist\" (
    echo.
    echo [INFO] Construyendo frontend React (primera vez)...
    call npm run build
    if errorlevel 1 (
        color 0C
        echo [ERROR] Fallo vite build
        pause
        exit /b 1
    )
    echo [OK] Frontend construido en dist\
) else (
    echo [OK] dist\ presente (frontend ya compilado)
)

:: --------------------------------------------------------
:: 6. Arrancar el backend Python (FastAPI en puerto 8000)
:: --------------------------------------------------------
echo.
echo [INFO] Iniciando backend Python FastAPI en http://localhost:8000 ...
start "AgroBovino - Backend Python" cmd /k "cd /d "%~dp0backend" && python -m uvicorn Servidor:Aplicacion --host 0.0.0.0 --port 8000 --reload"

:: Esperar a que el backend este listo (maximo 15 segundos)
echo [INFO] Esperando al backend...
set RETRIES=0
:ESPERAR_BACKEND
timeout /t 1 /nobreak >nul
set /a RETRIES+=1
if !RETRIES! geq 15 (
    color 0C
    echo [ERROR] El backend Python no respondio tras 15 segundos.
    echo Revisa la ventana de terminal del Backend para ver el error.
    pause
    goto APAGAR
)
python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/v1/sitios', timeout=2)" >nul 2>&1
if errorlevel 1 goto ESPERAR_BACKEND

echo [OK] Backend Python listo en http://localhost:8000

:: --------------------------------------------------------
:: 7. Arrancar el servidor Node/Express (frontend + proxy)
:: --------------------------------------------------------
echo.
echo [INFO] Iniciando servidor Node.js en http://localhost:3000 ...
start "AgroBovino - Servidor Node" cmd /k "cd /d "%~dp0" && npx tsx server.ts"

timeout /t 3 /nobreak >nul

:: --------------------------------------------------------
:: 8. Abrir el navegador
:: --------------------------------------------------------
echo.
echo [INFO] Abriendo AgroBovino en el navegador...
timeout /t 2 /nobreak >nul
start http://localhost:3000

echo.
echo =======================================================
echo   AgroBovino esta en ejecucion
echo.
echo   Frontend + API Node : http://localhost:3000
echo   Backend Python      : http://localhost:8000
echo   Docs API (Swagger)  : http://localhost:8000/docs
echo.
echo   Cierra esta ventana para DETENER ambos servidores.
echo =======================================================
echo.
echo Presiona cualquier tecla para apagar todo y salir...
pause >nul

:: --------------------------------------------------------
:: 9. Apagar servidores al salir (Matar por puerto)
:: --------------------------------------------------------
:APAGAR
echo.
echo [INFO] Deteniendo servidores...

for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1

echo [OK] Servidores detenidos. Hasta luego.
timeout /t 2 /nobreak >nul
exit /b 0