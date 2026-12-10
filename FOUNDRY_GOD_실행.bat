@echo off
chcp 65001 >nul
title FOUNDRY GOD — 104x104 천공 군도 서버
cd /d "%~dp0"
echo [FOUNDRY GOD] 로컬 서버를 시작합니다 (http://127.0.0.1:3377) ...
start "" "http://127.0.0.1:3377"
node server.js
pause
