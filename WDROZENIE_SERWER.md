# Serwer zespołu – wdrożenie krok po kroku

Dzięki serwerowi wszystkie osoby z zespołu pracują na tych samych danych (lektorzy, kursanci, nagrania, analizy). Każda ma własne konto, a w programie przełącza widok: **Moje dane / Cały zespół / Konto: koleżanki**.

Wersja 1.1.0. Konta i przełączanie widoków przetestowano lokalnie. **Samo wdrożenie na serwerze (Docker + HTTPS) nie było testowane na prawdziwym serwerze** – przy pierwszym uruchomieniu możliwe są poprawki.

## Czego potrzebujesz
1. **Mały serwer wirtualny (VPS) w UE**, system Ubuntu 22.04/24.04, min. 2 GB RAM i dysk dopasowany do nagrań (godzinna lekcja to ok. 0,5 GB).
2. **Domena** (lub subdomena, np. `lektorzy.twojadomena.pl`) z rekordem A wskazującym na adres IP serwera.
3. Otwarte porty **80 i 443** na serwerze.

## Instalacja
1. Zaloguj się na serwer przez SSH i zainstaluj Dockera: `curl -fsSL https://get.docker.com | sh`
2. Pobierz projekt: `git clone https://github.com/officejessikawsp/lektorzy-ai.git && cd lektorzy-ai`
3. Utwórz plik `.env` w tym folderze z jedną linią: `DOMAIN=lektorzy.twojadomena.pl`
4. Uruchom: `docker compose up -d --build`
5. Otwórz `https://lektorzy.twojadomena.pl`. Certyfikat HTTPS Caddy załatwia sam.
6. Utwórz konto administratora (Menedżer), zapisz kod odzyskiwania, wejdź w **Ustawienia → Klucze API** i wklej klucze.
7. W **Ustawienia → Konta zespołu** dodaj konta koleżankom.

## Podłączenie programu na komputerach
1. Zainstaluj ten sam program co dotąd.
2. Skopiuj adres serwera (`https://lektorzy.twojadomena.pl`) do schowka.
3. W programie: **Plik → Połącz z serwerem zespołu (adres ze schowka)…** i potwierdź. Program uruchomi się ponownie i będzie pokazywał dane z serwera.
4. Zaloguj się na swoje konto. (Przeglądarka też zadziała, ale program ma aktualizacje.)
5. Powrót do pracy lokalnej: **Plik → Wróć do trybu lokalnego**.

## Przeniesienie dotychczasowych danych z komputera na serwer
Na komputerze zamknij program i skopiuj z folderu `%APPDATA%\Centrum jakości lektorów` pliki **data.db**, **auth.json** oraz folder **storage** do folderu `dane` na serwerze (przed pierwszym uruchomieniem lub po `docker compose stop`). Dotychczasowe hasło stanie się hasłem konta „Menedżer”, a wszystkie dane zostaną do niego przypisane. Potem `docker compose up -d`.

## Kopie zapasowe i bezpieczeństwo
- Wszystko leży w folderze `dane` (baza, nagrania, klucze API w `dane/.env`). Rób jego regularną kopię poza serwerem.
- W Ustawieniach administrator pobiera też kopię bazy (.db).
- Nagrania to dane osobowe: potrzebna umowa powierzenia z firmą hostingową, aktualny system na serwerze (`apt update && apt upgrade`), logowanie na serwer kluczem SSH i szyfrowanie dysku, jeśli hosting to oferuje.
- Aktualizacja serwera: `git pull && docker compose up -d --build`.
