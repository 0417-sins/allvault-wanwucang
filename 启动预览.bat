@echo off
chcp 65001 >nul
title 万物藏 (AllVault) 本地预览服务器
cd /d "%~dp0"
echo ========================================================
echo   万物藏 AllVault — 正在启动本地开发预览服务...
echo   启动后请在浏览器打开 http://localhost:5173
echo ========================================================
call npm.cmd run dev
pause
