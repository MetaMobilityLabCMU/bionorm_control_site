@echo off
rem Opens this site in your browser through a small local web server.
rem Uses Windows PowerShell, which is part of Windows; nothing is installed.
rem "-ExecutionPolicy Bypass" applies to this one run only and changes no settings.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\preview.ps1"
echo.
echo Preview stopped.
pause
