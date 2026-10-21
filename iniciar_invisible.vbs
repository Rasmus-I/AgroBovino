Set oWS = CreateObject("Wscript.Shell")
sAppDir = "c:\Users\ib442\Downloads\agrobovino---sistema-de-manejo-de-ganado-bovino"
sBatPath = sAppDir & "\iniciar_desktop.bat"

' Ejecuta iniciar_desktop.bat de forma 100% invisible (parametro 0)
oWS.Run Chr(34) & sBatPath & Chr(34), 0, False
