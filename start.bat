@echo off
chcp 65001 >nul
title Centrum jakosci lektorow
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Nie znaleziono Node.js. Zainstaluj wersje LTS z https://nodejs.org i uruchom ten plik ponownie.
  start https://nodejs.org
  pause
  exit /b
)
if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo Uzupelnij haslo i klucze API w otwartym pliku .env, zapisz go i zamknij Notatnik.
  notepad ".env"
)
if not exist "node_modules" (
  echo Pierwsze uruchomienie: instaluje potrzebne pakiety, to moze potrwac kilka minut...
  call npm install
  if errorlevel 1 (
    echo Instalacja nie powiodla sie. Sprawdz polaczenie z internetem.
    pause
    exit /b
  )
)
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3000"
echo Aplikacja dziala na http://localhost:3000 - nie zamykaj tego okna. Zamkniecie okna wylacza aplikacje.
node server.js
pause
