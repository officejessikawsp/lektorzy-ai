# Centrum jakości lektorów – aplikacja na Windows

## A. Użytkownik: instalacja
Uruchom `Centrum jakości lektorów Setup x.y.z.exe` (z zakładki Releases na GitHubie albo od administratora).
Przy pierwszym uruchomieniu ustawiasz **własne hasło** (min. 8 znaków) i dostajesz **kod odzyskiwania** – zapisz go w bezpiecznym miejscu, bo to jedyny sposób na reset zapomnianego hasła (ekran logowania → „Nie pamiętam hasła"). Hasło jest zapisane tylko jako zaszyfrowany skrót (scrypt) w pliku `auth.json` w folderze danych; po 5 błędnych próbach logowanie blokuje się na minutę. Klucze API wklej w programie: **Ustawienia → Klucze API** → „Zapisz klucze" (działają od razu, bez restartu; „Sprawdź klucze" testuje je w usługach). Alternatywnie można je wpisać ręcznie w pliku `.env` (menu **Plik → Otwórz plik konfiguracji**) i zrestartować program.
Windows może pokazać ostrzeżenie SmartScreen (instalator nie jest podpisany): „Więcej informacji → Uruchom mimo to".
Dane (baza, nagrania, .env) są w `%APPDATA%\Centrum jakości lektorów\` i zostają po aktualizacji. Każdy komputer ma własną bazę.

## B. Zgłaszanie błędów
Menu **Plik → Eksportuj dane diagnostyczne** kopiuje do schowka wersję, system i ostatni dziennik (bez kluczy). Wklej to Claude'owi.

## C. Budowa i aktualizacje (bez Visual Studio)
Każde wgranie zmian na gałąź `main` uruchamia w GitHub Actions budowę instalatora i publikuje go w Releases. Przed nowym wydaniem podbij `version` w `package.json`. Lokalnie (Windows, Node 20+): `npm install`, potem `npm run app` (test) albo `npm run dist` (instalator w `dist/`).

## D. Tryb przeglądarkowy
`start.bat` / `npm start` nadal działa (http://127.0.0.1:3000, dane w folderze projektu).
