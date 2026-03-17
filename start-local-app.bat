@echo off
setlocal
cd /d "%~dp0"

start "Personal Year App Server" py -m http.server 8000
timeout /t 2 /nobreak >nul
start "" "http://localhost:8000/index.html"
