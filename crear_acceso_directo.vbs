Set oWS = WScript.CreateObject("WScript.Shell")
Set oFSO = CreateObject("Scripting.FileSystemObject")

' Detectar dinamicamente la ruta del directorio del proyecto actual
sAppDir = oFSO.GetParentFolderName(WScript.ScriptFullName)
sIcoPath = sAppDir & "\AgroBovino.ico"
sElectronExe = sAppDir & "\node_modules\electron\dist\electron.exe"

If oFSO.FileExists(sElectronExe) Then
    sTarget = sElectronExe
    sArgs = """" & sAppDir & "\electronPrincipal.cjs"""
Else
    sTarget = "wscript.exe"
    sArgs = "//nologo """ & sAppDir & "\iniciar_invisible.vbs"""
End If

sDesktop = oWS.SpecialFolders("Desktop")

' 1. Acceso directo de AgroBovino Desktop (App de Escritorio) en Escritorio y Local
Set oLinkDesk = oWS.CreateShortcut(sDesktop & "\AgroBovino.lnk")
oLinkDesk.TargetPath = sTarget
oLinkDesk.Arguments = sArgs
oLinkDesk.WorkingDirectory = sAppDir
oLinkDesk.IconLocation = sIcoPath & ",0"
oLinkDesk.WindowStyle = 1
oLinkDesk.Description = "AgroBovino - Sistema de Manejo de Ganado Bovino (Desktop)"
oLinkDesk.Save

Set oLinkLocal = oWS.CreateShortcut(sAppDir & "\AgroBovino.lnk")
oLinkLocal.TargetPath = sTarget
oLinkLocal.Arguments = sArgs
oLinkLocal.WorkingDirectory = sAppDir
oLinkLocal.IconLocation = sIcoPath & ",0"
oLinkLocal.WindowStyle = 1
oLinkLocal.Description = "AgroBovino - Sistema de Manejo de Ganado Bovino (Desktop)"
oLinkLocal.Save

' 2. Acceso directo de Servidor Web Hoster (Puerto 8000 + Radmin VPN) en Escritorio y Local
Set oLinkWeb = oWS.CreateShortcut(sDesktop & "\AgroBovino Servidor Web.lnk")
oLinkWeb.TargetPath = sAppDir & "\Iniciar_Servidor_Web.bat"
oLinkWeb.WorkingDirectory = sAppDir
oLinkWeb.IconLocation = sIcoPath & ",0"
oLinkWeb.WindowStyle = 1
oLinkWeb.Description = "AgroBovino - Servidor Web Host (Puerto 8000 y Radmin VPN)"
oLinkWeb.Save

Set oLinkWebLocal = oWS.CreateShortcut(sAppDir & "\AgroBovino Servidor Web.lnk")
oLinkWebLocal.TargetPath = sAppDir & "\Iniciar_Servidor_Web.bat"
oLinkWebLocal.WorkingDirectory = sAppDir
oLinkWebLocal.IconLocation = sIcoPath & ",0"
oLinkWebLocal.WindowStyle = 1
oLinkWebLocal.Description = "AgroBovino - Servidor Web Host (Puerto 8000 y Radmin VPN)"
oLinkWebLocal.Save

WScript.Echo "Accesos directos de AgroBovino (Escritorio y Servidor Web) creados exitosamente en el Escritorio con sus iconos."
