Set oWS = CreateObject("Wscript.Shell")
Set oFSO = CreateObject("Scripting.FileSystemObject")
sAppDir = oFSO.GetParentFolderName(WScript.ScriptFullName)

If WScript.Arguments.Count > 0 Then
    sComando = WScript.Arguments(0)
    oWS.CurrentDirectory = sAppDir
    oWS.Run sComando, 0, False
End If
