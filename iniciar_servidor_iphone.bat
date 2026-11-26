@echo off
chcp 65001 >nul
title Metro-ON PWA - Servidor para iPhone y PC
echo ============================================================================
echo   METRO-ON (Grupo 9) - Servidor Web Progresivo (PWA) para iPhone / PC
echo ============================================================================
echo.
echo Direcciones IP de tu computador en la red Wi-Fi:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /R /C:"IPv4"') do (
    echo   👉 En Safari de tu iPhone abre: http:%%a:8080
)
echo.
echo   👉 En este computador abre:     http://localhost:8080
echo.
echo Para instalar como App en tu iPhone:
echo   1. Abre el link en Safari desde tu iPhone (conectado al mismo Wi-Fi)
echo      o sube esta carpeta "App" a https://app.netlify.com/drop
echo   2. Toca el boton "Compartir" (icono cuadrado con flecha hacia arriba)
echo   3. Selecciona "Agregar a inicio" (Add to Home Screen)
echo ============================================================================
echo.
start http://localhost:8080
python -m http.server 8080 --bind 0.0.0.0
pause

