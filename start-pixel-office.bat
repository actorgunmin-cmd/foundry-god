@echo off
title T3 Code Pixel Office
cd /d "%~dp0"
echo Starting T3 Code Pixel Office on http://127.0.0.1:3377 ...
start "" http://127.0.0.1:3377
node server.js
pause
