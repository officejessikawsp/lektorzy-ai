# Centrum jakości lektorów – aplikacja na Windows

## A. Użytkownik: instalacja
Uruchom `Centrum jakości lektorów Setup x.y.z.exe` (z zakładki Releases na GitHubie albo od administratora).
Przy pierwszym starcie dostaniesz hasło logowania. Klucze API wpisz w menu **Plik → Otwórz plik konfiguracji (.env)** (`ASSEMBLYAI_API_KEY`, `ANTHROPIC_API_KEY`) i zrestartuj program.
Windows może pokazać ostrzeżenie SmartScreen (instalator nie jest podpisany): „Więcej informacji → Uruchom mimo to".
Dane (baza, nagrania, .env) są w `%APPDATA%\Centrum jakości lektorów\` i zostają po aktualizacji. Każdy komputer ma własną bazę.

## B. Zgłaszanie błędów
Menu **Plik → Eksportuj dane diagnostyczne** kopiuje do schowka wersję, system i ostatni dziennik (bez kluczy). Wklej to Claude'owi.

## C. Budowa i aktualizacje (bez Visual Studio)
1. Załóż konto na github.com i puste repozytorium `lektorzy-ai` (prywatne wymaga tokenu do aktualizacji – najprościej publiczne, ale nie wrzucaj tam `.env` ani danych; `.gitignore` je pomija).
2. W `package.json` w sekcji `build.publish` wpisz swój login GitHub w `owner`.
3. Wgraj projekt: `git init`, `git add .`, `git commit -m "v1.0.0"`, `git remote add origin ...`, `git push -u origin main`.
4. `git tag v1.0.0` i `git push --tags` – GitHub Actions zbuduje instalator (zakładka Actions, kilka minut) i wystawi go w Releases.
5. Kolejne wersje: podbij `version`, nowy tag. Zainstalowane programy zaktualizują się same.

Lokalnie (Windows, Node 20+): `npm install`, potem `npm run app` (test) albo `npm run dist` (instalator w `dist/`).

## D. Tryb przeglądarkowy
`start.bat` / `npm start` nadal działa (http://127.0.0.1:3000, dane w folderze projektu).
