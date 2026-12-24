@echo off
cd /d "%~dp0"
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
"%CSC%" /nologo /codepage:65001 /target:winexe /out:CS2Private.exe /r:System.Security.dll /r:System.Web.Extensions.dll Private.cs GameSetup.cs || exit /b 1
"%CSC%" /nologo /codepage:65001 Bridge.cs || exit /b 1
"%CSC%" /nologo /codepage:65001 /target:winexe /out:WindowPlacement.exe WindowPlacement.cs || exit /b 1
"%CSC%" /nologo /codepage:65001 /target:winexe /platform:x64 /optimize+ /r:System.Web.Extensions.dll /out:PlayerAbilitiesManager.exe AbilityPanel.cs || exit /b 1
for %%F in (*.js Cosmetics\*.js) do node --check "%%F" || exit /b 1
exit /b 0
