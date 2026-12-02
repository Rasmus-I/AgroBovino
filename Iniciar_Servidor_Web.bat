@echo off
setlocal
title AgroBovino - Servidor Web Multiusuario (Puerto 8000)
cd /d "%~dp0"
color 0A

:: Verificar si node esta instalado
where node >nul 2>&1
if errorlevel 1 (
    color 0C
    echo [ERROR] Node.js no esta instalado o no se encuentra en el PATH del sistema.
    pause
    exit /b 1
)

:: Si dist-server/server.mjs no existe, compilarlo rapidamente
if not exist "dist-server\server.mjs" (
    echo [INFO] Generando bundle de servidor rapido...
    call npm.cmd run build:all
)

:: Lanzar hoster con deteccion automatica de Radmin VPN e IPs
node hosterServidor.mjs
