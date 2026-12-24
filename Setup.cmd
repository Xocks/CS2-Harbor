@echo off
cd /d "%~dp0"
chcp 65001 >nul
for /f "delims=" %%L in ('powershell.exe -NoProfile -Command "(Get-UICulture).Name"') do set "HARBOR_WINDOWS_LANG=%%L"
call build.cmd || goto failure
node setup.js || goto failure
pause
exit /b 0
:failure
echo Setup failed. See README.md / 安装失败，请查阅 README.zh-CN.md
pause
exit /b 1
