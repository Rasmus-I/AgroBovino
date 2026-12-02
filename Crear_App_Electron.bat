@echo off
setlocal
cd /d "%~dp0"
title AgroBovino - Creador de Aplicacion Electron
color 0A

echo =======================================================
echo   AgroBovino - Creador de Aplicacion de Escritorio
echo =======================================================
echo.

:: 1. Desproteger atributos antes de empaquetar
call "%~dp0Mostrar_Archivos_Internos.bat" >nul 2>&1

echo [1/3] Compilando frontend React (dist)...
call npm.cmd run build
if errorlevel 1 (
    color 0C
    echo [ERROR] Fallo la compilacion del frontend.
    call "%~dp0Ocultar_Archivos_Internos.bat" >nul 2>&1
    pause
    exit /b 1
)

echo.
echo [2/3] Compilando servidor backend ultrarrapido (dist-server)...
call npm.cmd run build:server
if errorlevel 1 (
    color 0C
    echo [ERROR] Fallo la compilacion del servidor.
    call "%~dp0Ocultar_Archivos_Internos.bat" >nul 2>&1
    pause
    exit /b 1
)

echo.
echo [3/3] Empaquetando aplicacion ejecutable independiente de Windows...
call npm.cmd run package
if errorlevel 1 (
    color 0C
    echo [ERROR] Fallo el empaquetado con electron-packager.
    call "%~dp0Ocultar_Archivos_Internos.bat" >nul 2>&1
    pause
    exit /b 1
)

:: Re-ocultar archivos internos para mantener vista limpia
call "%~dp0Ocultar_Archivos_Internos.bat" >nul 2>&1

echo.
echo =======================================================
echo   AgroBovino ha sido creado exitosamente!
echo   Ubicacion: dist-app\AgroBovino-win32-x64\AgroBovino.exe
echo =======================================================
echo.
pause
exit /b 0
