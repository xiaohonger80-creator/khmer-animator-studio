' Silent launcher for Khmer Animator AI Studio Desktop App (no black CMD window)
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
rootDir = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = rootDir
shell.Run "cmd /c """ & rootDir & "\start-desktop.bat""", 0, False
