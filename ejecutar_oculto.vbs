Set oWS = CreateObject("Wscript.Shell")
sAppDir = "c:\Users\ib442\Downloads\agrobovino---sistema-de-manejo-de-ganado-bovino"

If WScript.Arguments.Count > 0 Then
    sComando = WScript.Arguments(0)
    oWS.Run sComando, 0, False
End If
