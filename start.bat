@echo off
title OSCA INDIA STUDIO Server
cd /d "%~dp0"
echo Starting OSCA INDIA STUDIO on http://localhost:3000 ...
start "" "http://localhost:3000"
node server.js
pause
