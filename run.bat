@echo off
setlocal
pushd "%~dp0"
set "ROOT=%CD%"
set "PY=%ROOT%\.venv\Scripts\python.exe"

if not exist "%PY%" (
  echo [run.bat] 未找到虚拟环境: %PY%
  echo 请先在项目根目录创建 .venv 并安装 backend\requirements.txt
  popd
  exit /b 1
)

echo [run.bat] 启动后端（Flask，同时托管 frontend 静态资源）…
start "log_view-backend" cmd /k pushd "%ROOT%" ^& "%PY%" "%ROOT%\backend\app.py"

echo [run.bat] 等待服务就绪后打开浏览器…
timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:5000/api/docs"
start "" "http://127.0.0.1:5000/"

echo [run.bat] 已在新窗口启动后端；本窗口可关闭。
popd
endlocal
