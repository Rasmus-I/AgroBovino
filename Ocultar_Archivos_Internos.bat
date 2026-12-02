@echo off
setlocal
cd /d "%~dp0"
echo Ocultando archivos internos del sistema para vista limpia de usuario...

attrib +h ".aistudio" /s /d >nul 2>&1
attrib +h "backend" /s /d >nul 2>&1
attrib +h "src" /s /d >nul 2>&1
attrib +h "public" /s /d >nul 2>&1
attrib +h "dist" /s /d >nul 2>&1
attrib +h "dist-server" /s /d >nul 2>&1
attrib +h "node_modules" /s /d >nul 2>&1

attrib +h ".dockerignore" >nul 2>&1
attrib +h ".env.example" >nul 2>&1
attrib +h ".gitignore" >nul 2>&1
attrib +h "bun.lock" >nul 2>&1
attrib +h "metadata.json" >nul 2>&1
attrib +h "package-lock.json" >nul 2>&1
attrib +h "package.json" >nul 2>&1
attrib +h "tsconfig.json" >nul 2>&1
attrib +h "vite.config.ts" >nul 2>&1
attrib +h "implementation_plan (2).md" >nul 2>&1
attrib +h "README.md" >nul 2>&1
attrib +h "index.html" >nul 2>&1
attrib +h "server.ts" >nul 2>&1
attrib +h "hosterServidor.mjs" >nul 2>&1
attrib +h "preload.cjs" >nul 2>&1
attrib +h "electronPrincipal.cjs" >nul 2>&1
attrib +h "iniciar.bat" >nul 2>&1
attrib +h "iniciar_desktop.bat" >nul 2>&1
attrib +h "iniciar_web.bat" >nul 2>&1
attrib +h "iniciar_invisible.vbs" >nul 2>&1
attrib +h "ejecutar_oculto.vbs" >nul 2>&1
attrib +h "crear_acceso_directo.vbs" >nul 2>&1
attrib +h "AgroBovinoDatos.db" >nul 2>&1
attrib +h "AgroBovinoDatos.db-shm" >nul 2>&1
attrib +h "AgroBovinoDatos.db-wal" >nul 2>&1

echo [OK] Archivos tecnicos ocultados exitosamente.
exit /b 0
