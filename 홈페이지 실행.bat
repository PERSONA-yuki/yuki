@echo off
chcp 65001 >nul
setlocal
title 홈페이지 실행
cd /d "%~dp0"

set "BUNDLED_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
set "NEXT_CLI=%~dp0node_modules\next\dist\bin\next"

if exist "%BUNDLED_NODE%" (
  set "NODE_EXE=%BUNDLED_NODE%"
) else (
  where node >nul 2>nul
  if errorlevel 1 goto no_node
  set "NODE_EXE=node"
)

if not exist "%NEXT_CLI%" goto no_dependencies

echo.
echo 홈페이지를 여는 중입니다...
echo 이 창을 닫으면 홈페이지도 종료됩니다.
echo.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://localhost:3000'"
"%NODE_EXE%" "%NEXT_CLI%" dev --webpack -H 127.0.0.1 -p 3000
goto finished

:no_node
echo.
echo [실행 실패] 홈페이지 실행 프로그램을 찾지 못했습니다.
echo Codex에서 다시 실행을 요청하거나 Node.js LTS를 설치해주세요.
goto finished

:no_dependencies
echo.
echo [실행 실패] 홈페이지에 필요한 파일을 찾지 못했습니다.
echo Codex에서 "홈페이지 실행 파일 복구해줘"라고 요청해주세요.
goto finished

:finished
echo.
echo 홈페이지가 종료되었거나 실행하지 못했습니다.
echo 아래 오류가 있다면 화면을 캡처해 보내주세요.
pause
endlocal
