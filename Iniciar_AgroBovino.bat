@echo off
setlocal
cd /d "%~dp0"
wscript //nologo "%~dp0iniciar_invisible.vbs"
exit /b 0
