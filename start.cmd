@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
set "STONE_NODE=node.exe"
where node.exe >nul 2>nul
if errorlevel 1 set "STONE_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
"%STONE_NODE%" server.mjs
if errorlevel 1 pause
