Set oWS = CreateObject("Wscript.Shell")
Set oFSO = CreateObject("Scripting.FileSystemObject")
sAppDir = oFSO.GetParentFolderName(WScript.ScriptFullName)
sBatPath = sAppDir & "\iniciar_desktop.bat"

oWS.CurrentDirectory = sAppDir
oWS.Run Chr(34) & sBatPath & Chr(34), 0, False
