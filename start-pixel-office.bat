@echo off
title FOUNDRY GOD
cd /d "%~dp0"
echo Starting FOUNDRY GOD on http://127.0.0.1:3377 ...
start "" http://127.0.0.1:3377
node server.js
pause
