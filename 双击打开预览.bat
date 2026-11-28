@echo off
chcp 65001 >nul
cd /d "%~dp0"

set "NODE_BIN=node"
where node >nul 2>nul
if errorlevel 1 (
  if exist "C:\Program Files\nodejs\node.exe" (
    set "NODE_BIN=C:\Program Files\nodejs\node.exe"
  ) else (
    echo 未检测到 Node.js，请先安装 Node.js 后重试。
    pause
    exit /b 1
  )
)

echo 正在启动「黄斯亮个人简历网页」本地预览...
start "" http://127.0.0.1:3080/
"%NODE_BIN%" "%~dp0server.mjs"
pause
