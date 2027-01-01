@echo off
cd /d "%~dp0"
echo Iniciando Vendra PDV em http://127.0.0.1:5180/
start "" "http://127.0.0.1:5180/"
call npm.cmd run dev
pause
