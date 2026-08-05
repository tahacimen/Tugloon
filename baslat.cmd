@echo off
setlocal

rem ---------------------------------------------------------------------------
rem  Tugloon - gelistirme sunucusunu baslatir.
rem
rem  Bu makinede node ve git PATH'te olmadigi icin "npm" komutu dogrudan
rem  calismaz. Bu betik PATH'i kendi icinde ayarlar; cift tiklayip
rem  kullanabilirsin. Tarayicida http://localhost:5173 adresini ac.
rem
rem  Kapatmak icin bu pencereyi kapat ya da Ctrl+C.
rem ---------------------------------------------------------------------------

set "NODE_DIR=C:\Program Files\nodejs"

if not exist "%NODE_DIR%\node.exe" (
  echo.
  echo  HATA: node.exe bulunamadi:
  echo    %NODE_DIR%\node.exe
  echo.
  echo  Node.js baska bir yere kuruluysa yukaridaki NODE_DIR satirini duzenle.
  echo.
  pause
  exit /b 1
)

set "PATH=%NODE_DIR%;%PATH%"
cd /d "%~dp0"

if not exist "node_modules\vite" (
  echo.
  echo  Bagimliliklar kuruluyor, ilk seferde biraz surer...
  echo.
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo  npm install basarisiz oldu.
    pause
    exit /b 1
  )
)

echo.
echo  ============================================
echo    Tugloon calisiyor
echo    Tarayicida ac:  http://localhost:5173
echo    Durdurmak icin: Ctrl+C
echo  ============================================
echo.

node "node_modules\vite\bin\vite.js" --host --port 5173

echo.
echo  Sunucu durdu.
pause
