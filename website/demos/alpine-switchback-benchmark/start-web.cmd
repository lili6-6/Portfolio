@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if not errorlevel 1 (
  echo 正在启动本地网页服务（Z 字雪脊 Benchmark）...
  node serve.cjs 5192 --open
  pause
  exit /b 0
)
where python >nul 2>nul
if not errorlevel 1 (
  echo 未检测到 Node.js，使用 Python 启动本地网页服务...
  start "" "http://127.0.0.1:5192/"
  python -m http.server 5192 --bind 127.0.0.1
  pause
  exit /b 0
)
echo 需要安装 Node.js 或 Python 才能在本地通过 HTTP 打开（也可直接部署到任意静态网页服务器）。
pause
exit /b 1
