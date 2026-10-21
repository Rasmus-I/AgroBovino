Set oWS = WScript.CreateObject("WScript.Shell")
sAppDir = "c:\Users\ib442\Downloads\agrobovino---sistema-de-manejo-de-ganado-bovino"
sTarget = "wscript.exe"
sArgs = "//nologo """ & sAppDir & "\iniciar_invisible.vbs"""
sIcoPath = sAppDir & "\AgroBovino.ico"

' 1. Acceso directo en la carpeta del proyecto
Set oLinkLocal = oWS.CreateShortcut(sAppDir & "\AgroBovino.lnk")
oLinkLocal.TargetPath = sTarget
oLinkLocal.Arguments = sArgs
oLinkLocal.WorkingDirectory = sAppDir
oLinkLocal.IconLocation = sIcoPath & ",0"
oLinkLocal.WindowStyle = 7
oLinkLocal.Description = "AgroBovino - Sistema de Manejo de Ganado Bovino"
oLinkLocal.Save

' 2. Acceso directo en el Escritorio de Windows (OneDrive / Desktop)
sDesktop = oWS.SpecialFolders("Desktop")
Set oLinkDesktop = oWS.CreateShortcut(sDesktop & "\AgroBovino.lnk")
oLinkDesktop.TargetPath = sTarget
oLinkDesktop.Arguments = sArgs
oLinkDesktop.WorkingDirectory = sAppDir
oLinkDesktop.IconLocation = sIcoPath & ",0"
oLinkDesktop.WindowStyle = 7
oLinkDesktop.Description = "AgroBovino - Sistema de Manejo de Ganado Bovino"
oLinkDesktop.Save

WScript.Echo "Accesos directos actualizados a modo 100% silencioso."
