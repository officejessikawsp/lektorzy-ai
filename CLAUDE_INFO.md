# CLAUDE_INFO – dziennik projektu (aktualizuje Claude)

Ten plik prowadzi Claude. Przy każdej zmianie dopisuje wpis do „Historia zmian" i aktualizuje „Znane problemy". Gdy zgłaszasz błąd, wklej dane z menu Plik → Eksportuj dane diagnostyczne.

## Opis
Aplikacja desktopowa (Electron) dla menedżerki / głównego metodyka szkoły językowej: lektorzy, kursanci, import nagrań, analiza AI po polsku (AssemblyAI + Claude), standardy, raporty, feedback.

## Architektura
- `electron/main.js` – okno, menu, aktualizacje, dziennik, start serwera
- `server.js` – lokalny serwer (Express, 127.0.0.1:38417), SQLite, kolejka analiz
- `public/index.html` – interfejs
- Dane użytkownika (baza, nagrania, `.env`, dziennik): `%APPDATA%\Centrum jakości lektorów\` – aktualizacja programu ich nie rusza
- Dziennik błędów: `...\claude_info\app.log` (rotacja 2 MB)

## Wydanie nowej wersji
1. Podbij `version` w `package.json` i dopisz wpis w Historii zmian.
2. Wypchnij zmiany na `main` – GitHub Actions sam zbuduje instalator i opublikuje go w Releases (każda wersja musi mieć nowy numer).
3. Zainstalowane aplikacje pobiorą aktualizację same (dla repo prywatnego wymagany token – patrz Znane problemy).

## Repozytorium
https://github.com/officejessikawsp/lektorzy-ai (prywatne). UWAGA: automatyczne aktualizacje z repozytorium prywatnego wymagają tokenu w zainstalowanej aplikacji; przy braku tokenu aktualizacja się nie pobierze (patrz Znane problemy).

## Znane problemy
Hasło chroni dostęp przez interfejs, ale nie chroni plików przed osobą z dostępem do Twojego konta Windows (baza i nagrania nie są szyfrowane w spoczynku; usunięcie `auth.json` resetuje hasło). Do tego służy blokada konta Windows i szyfrowanie dysku (BitLocker).

| Data | Opis | Status |
|---|---|---|
| 2026-12-01 | Baner „Brak kompletu kluczy API" mimo posiadania kluczy: w wersji desktopowej klucze trzeba wpisać w pliku konfiguracji z menu Plik, nie w folderze projektu | wyjaśnione, do potwierdzenia |
| 2026-12-01 | Błąd 500 przy wgrywaniu nagrań (przyczyna niepotwierdzona; dodano czytelny komunikat i log) | do potwierdzenia |
| 2026-12-01 | Wersja desktopowa nieprzetestowana w tym środowisku (brak Windowsa/Electrona) | otwarte |
| 2026-12-01 | Repozytorium prywatne: electron-updater nie pobierze aktualizacji bez tokenu GitHub (do decyzji: repo publiczne albo token) | otwarte |
| 2026-12-01 | Instalator niepodpisany – Windows SmartScreen pokaże ostrzeżenie | otwarte |
| 2026-12-01 | Połączenia z AssemblyAI i Claude nietestowane na prawdziwych kluczach | otwarte |

## Historia zmian
- **1.3.0 (2026-12-02)** – (1) JĘZYKI TRANSKRYPCJI: zamiast jednego wymuszonego języka (np. niemieckiego, przez co polskie zdania wychodziły jako rosyjski/ukraiński) AssemblyAI dostaje tryb wielojęzyczny: dozwolone polski + angielski + języki z profilu kursanta i lektora (speech_models universal-2, language_detection z code_switching i expected_languages). Gdy ten tryb zwróci błąd, program automatycznie robi drugą próbę starym sposobem (jeden język z profilu) i zapisuje to w dzienniku. Fragmenty w cyrylicy są zastępowane znakiem […] (chyba że rosyjski/ukraiński jest językiem kursu), a Claude dostaje informację, że to błąd rozpoznawania. NIENIETESTOWANE na prawdziwym AssemblyAI (tylko atrapa): jeśli tryb wielojęzyczny nie działa z speaker_labels, w dzienniku będzie wpis „tryb wielojęzyczny nie zadziałał”. (2) OBRAZ Z WIDEO: przy wgrywaniu MP4/WEBM program w oknie (Chromium) wyciąga klatki co ok. 75 s (max 40, 960 px, JPEG) i wysyła je razem z nagraniem (POST /api/nagrania/:id/klatki, potem /start; status „Dodano” trzyma plik w kolejce do czasu zapisania klatek, po 10 min rusza sam). Claude ocenia na ich podstawie materiały: fiszki, ćwiczenia interaktywne, udostępniony ekran (pole materialy). Klatki są widoczne w widoku nagrania (miniatury, „▶” przewija do minuty). Brak obrazu (audio / błąd) = materiały nieoceniane i jest to napisane wprost. (3) NOWE POLA ANALIZY: podsumowanie_lekcji (temat, co omówiono, co planowane nieomówione, praca domowa, czy ustalono kolejny termin, zakończenie) oraz rozbudowany raport dla menedżerki z minutami (co było na lekcji, materiały, zakończenie, błędy, mocne strony, co zmienić, werdykt); wiadomość dla lektora (bez minut) zawiera mocne strony, błędy i co zmienić.
- **1.2.3 (2026-12-02)** – Mac: pliki .zip wysyłane do wydania poleceniem `gh release upload` (publikacja przez electron-builder dawała HTTP 422 already_exists przy dwóch architekturach).
- **1.2.2 (2026-12-02)** – Mac: zamiast .dmg (hdiutil/dmgbuild padał na runnerach GitHub macOS) budujemy .zip z aplikacją (arm64 i x64): rozpakować, przeciągnąć do Programów, pierwsze uruchomienie prawym przyciskiem → Otwórz.
- **1.2.1 (2026-12-02)** – naprawa budowania na Maca: nazwa woluminu .dmg bez polskich znaków (hdiutil detach padał), build Maca startuje po zakończeniu buildu Windows (wcześniej wyścig przy tworzeniu wydania dawał HTTP 422).
- **1.2.0 (2026-12-02)** – WERSJA NA MACA (.dmg, Apple Silicon arm64 i Intel x64; workflow Build Mac). Aplikacja nie jest podpisana certyfikatem Apple, więc przy pierwszym uruchomieniu trzeba ją otworzyć prawym przyciskiem → Otwórz (albo Ustawienia systemu → Prywatność i ochrona → „Otwórz mimo to”). Aktualizacje na Macu są ręczne (pobranie nowego .dmg), bo automatyczne wymagają podpisu. Dodano menu Edycja (Kopiuj/Wklej – bez niego na Macu nie działały skróty Cmd+C/V) i menu aplikacji na macOS.
- **1.1.1 (2026-12-02)** – Kursanci bez ręcznego dobierania lektorów: import CSV kursantów działa bez kolumny lektor, pomija duplikaty nazw (bez rozróżniania wielkości liter) i raportuje ich liczbę; przy wgraniu nagrania kursant bez lektora jest automatycznie przypisany do wybranego lektora (wpis w historii przypisań, nie liczy się jako przeniesienie w retencji); lista kursantów w Imporcie nagrań pokazuje też kursantów bez lektora.
- **1.0.3 (2026-12-01)** – hasło tylko jako skrót scrypt+sól w `auth.json` (zamiast jawnego `ADMIN_PASSWORD` w .env), ustawianie własnego hasła przy pierwszym uruchomieniu, kod odzyskiwania, blokada po 5 błędnych próbach. UWAGA przy aktualizacji z 1.0.0–1.0.2: stare hasło z .env przestaje działać, przy pierwszym starcie pojawi się ekran ustawienia nowego hasła (dane nie są ruszane).
- **1.1.0 (2026-12-02)** – PRACA ZESPOŁOWA. (1) Konta użytkowników (tabela uzytkownicy, hasła scrypt, kod odzyskiwania per konto, role admin/zespół), migracja z dotychczasowego auth.json do konta „Menedżer” (auth.json → auth.migrated.json; logowanie bez nazwy działa, gdy jest jedno konto). (2) Własność danych: owner_id w lektorzy/kursanci/nagrania/opinie; nagłówek x-widok = (puste: moje) | all | id konta filtruje listy, dashboard, SLA, retencję, quiz, zadania; wszystkie konta mają równe prawa do danych, admin dodatkowo: konta, klucze API, limit, kopia, usuń wszystko (adm). (3) UI: panel użytkownika z przełącznikiem widoku, wylogowanie, karta Konta zespołu w Ustawieniach. (4) Tryb serwera: Dockerfile, docker-compose (Caddy + HTTPS), TRUST_PROXY=1 (limit prób po IP z X-Forwarded-For), .env z kluczami leży obok bazy (ENVF), WDROZENIE_SERWER.md. (5) Electron: Plik → Połącz z serwerem zespołu (adres ze schowka, https), tryb klienta nie uruchamia lokalnego serwera. NIE przetestowano: Docker build/Caddy na prawdziwym serwerze, połączenie Electrona z serwerem, upload wielkich plików przez proxy.
- **1.0.10 (2026-12-01)** – Zasada: z NAGRAŃ oceniamy tylko lektorów, przebieg lekcji i dialog; opinie/zadowolenie kursantów pochodzą wyłącznie z ankiet wklejanych w Feedback → Opinie kursantów. Usunięto z analizy nagrania blok kursanta, notatkę od kursanta i status_poprzednich. Feedback: dla każdej lekcji dwa edytowalne teksty obok siebie: DLA MNIE (dokładny raport z minutami, kolumna nagrania.msg_men, wypełniana z podsumowanie_menedzer) i DLA LEKTORA (bez minut, luźna ale profesjonalna). Dashboard i raporty liczą problemy/satysfakcję kursantów z opinii (ankiet). Stare analizy zachowują blok kursanta, jeśli go mają.
- **1.0.9 (2026-12-01)** – BŁĄD z 1.0.8: „Cannot read properties of undefined (reading 'A')” po ponownej analizie. Przyczyna: model (przy tool_choice auto) zwrócił analizę bez pola role_map, a ratio() robiło rm[mówca] na undefined – analiza była już zrobiona (płatna), a wynik przepadał. Naprawa: role_map i role_pewnosc są teraz wymagane w schemacie; gdy mimo to brakuje poprawnego przypisania ról (musi zawierać Lektora i Kursanta), analiza jest zapisywana z role_conf=niska, bez proporcji mówienia i z wpisem w dzienniku; pusty role_map nie jest zapisywany (nie blokuje kolejnych ponowień). ratio() odporne na brak mapy.
- **1.0.8 (2026-12-01)** – Podział wyników: (A) dla menedżerki z minutami (podsumowanie_menedzer, werdykt z listami ok/nie_ok, checklista) i (B) osobna wiadomość dla lektora (pole wiadomosc) BEZ minut, luźna ale profesjonalna. Nowe pola analizy: struktura (plan lekcji, przebieg, pominięte elementy), poziom_jezyka (szacunek CEFR kursanta i lektora), poza_nauka. Feedback ma 3 zakładki: Dla lektora / Dla mnie / Dla kursantów. Dla kursantów: wklejanie opinii (tabela opinie, /api/opinie, narzędzie zapisz_opinie) i analiza satysfakcji z notatką dla lektora. Starsze analizy nie mają nowych pól (trzeba ponowić). Testowane na mockach.
- **1.0.7 (2026-12-01)** – BŁĄD z 1.0.6: Claude API 400 „tool_choice: type "tool" and "any" are not supported for this model” (model claude-sonnet-5-5 nie przyjmuje wymuszonego tool_choice; prawdopodobnie ma domyślne myślenie). Naprawa: tool_choice={type:'auto'} + prompt każe wywołać narzędzie; gdy brak tool_use, jedna ponowna prośba w tej samej rozmowie, potem awaryjnie parsowanie tekstu. Ucięcie (max_tokens) daje czytelny błąd. Lekcja: nie zakładać wsparcia parametrów API bez testu na prawdziwym modelu – mock tego nie wykrył. Mock w testach odrzuca teraz wymuszony tool_choice.
- **1.0.6 (2026-12-01)** – (1) Transkrypcja: język lekcji bierze się z profilu kursanta (a gdy go brak – z jedynego języka lektora) i jest przekazywany do AssemblyAI jako language_code; wcześniej automatyczne wykrywanie dało rosyjski/portugalski przy angielskiej lekcji z polskimi wtrętami. Bez języka w profilu nadal działa wykrywanie (ostrzeżenie w logu). (2) Analiza Claude przez tool use (wymuszone narzędzie zapisz_analize, max_tokens 12000) zamiast parsowania tekstu JSON – koniec błędu „Expected ',' or ']' after array element in JSON”. (3) Nowe pola analizy: werdykt (spełnia wymogi tak/częściowo/nie/nie da się ocenić, niespełnione wymogi, co zmienić, mocne strony) i jakosc_transkrypcji; widoczne na górze analizy. (4) Przycisk „Ponów od nowej transkrypcji” (stara transkrypcja była używana przy zwykłym ponowieniu). (5) Logi: prefiksy [STT]/[AI]/[KOLEJKA] (język, liczba wypowiedzi, tokeny, stop_reason, początek niepoprawnej odpowiedzi, stack błędu) + karta „Dziennik programu” w Ustawieniach (/api/log). Testowane na mockach; prawdziwe API nie sprawdzone.
- **1.0.5 (2026-12-01)** – limit rozmiaru pliku nagrania: domyślnie 3000 MB (było 500 MB, godzinne WEBM ~523 MB dawało „plik większy niż 500 MB"). Limit zmienia się w Ustawienia → Limit rozmiaru nagrania (`/api/limit`, zapis do `.env` jako MAX_MB, działa od razu). Stara wartość 500 w .env jest przy starcie automatycznie podnoszona do 3000. Przetestowane na shimach (multer shim nie egzekwuje limitu, więc samo odrzucanie dużych plików nie było sprawdzone end-to-end; mechanizm LIMIT_FILE_SIZE potwierdzony wcześniejszym błędem użytkowniczki).
- **1.0.4 (2026-12-01)** – klucze API wklejane w programie: Ustawienia → Klucze API (`/api/klucze`, `/api/klucze/test`). Zapis do `.env` (zachowuje komentarze i inne zmienne), działa bez restartu, status pokazuje tylko maskowany koniec klucza, walidacja formatu, przycisk „Sprawdź klucze" (zapytanie do Anthropic/AssemblyAI) i „Usuń klucz". Przetestowane na mockach, nie na prawdziwych usługach.
- **1.0.2 (2026-12-01)** – zmiana hasła w Ustawieniach (zapis do .env), podpowiedź na ekranie logowania, jak odczytać zapomniane hasło.
- **1.0.1 (2026-12-01)** – czytelny komunikat, którego klucza API brakuje; menu: Uruchom ponownie i przełącznik „Sprawdzaj aktualizacje przy uruchomieniu"; czystszy szablon .env (komentarze w osobnych liniach).
- **1.0.0 (2026-12-01)** – pierwsza wersja desktopowa: Electron, dziennik claude_info, eksport diagnostyki, automatyczne aktualizacje przez GitHub Releases, serwer tylko lokalnie (127.0.0.1).

## 1.4.0 – teczki, podsumowania okresów, import kursów
- Lektorzy/Kursanci: lista ze statystykami (lekcje, średnia, ostatnia lekcja, trend) i wyszukiwarką; osobna teczka każdej osoby z zakładkami (przegląd, wszystkie lekcje, zmiany, podsumowania okresów, wiadomości, notatki).
- Podsumowania okresów (tydzień/miesiąc/cały okres/własne daty) dla lektora, kursanta i całego zespołu: POST /api/podsumowania, tabela `podsumowania`, edytowalny raport dla menedżera i wiadomość dla lektora.
- Pamięć lekcji: analiza porównuje się z 5 ostatnimi lekcjami pary lektor–kursant i 4 innymi lekcjami lektora.
- Import kursów CSV (/api/import-kursy), pola kursanta kurs_typ/uczestnicy/kurs_nazwa; /api/statystyki.
- Opinie kursantów w osobnej zakładce; „Feedback” → „Wiadomości dla lektorów”.

## 1.4.1
- Analiza: limit odpowiedzi AI 12000 -> 20000 tokenów; przy ucięciu lub błędnym JSON automatyczne ponowienie w trybie zwięzłym (do 3 prób) zamiast błędu.

## 1.5.0 – raporty do pobrania
- Raporty: zakres (zespół / lektor / kursant), okresy (7 dni, poprzedni tydzień pn–nd, 31 dni, poprzedni miesiąc, cała historia, własny), opis ogólny, najlepszy i najsłabszy lektor, ranking, najczęstsze błędy lektorów z checklisty, mocne strony, problemy kursantów, opis i rekomendacje AI (opcjonalnie), pobranie jako Word (.doc) lub PDF (druk).

## 1.5.1
- Logowanie: pole „Zapamiętaj hasło na tym komputerze” (hasło szyfrowane przez system: Electron safeStorage, plik zapamietane.bin w folderze danych; preload electron/preload.js). Ekran logowania wyskakuje z wpisanymi danymi.

## 1.6.0 – spójne fakty z lekcji, druk i zakupy, porządek w analizie i raportach
- Analiza: nowe pola `elementy` (rozgrzewka, powtórka na początku i na końcu, pytania, poprawianie błędów, tempo), `zakazane` (druk, zakup), materiały rozdzielone na fiszki / gry interaktywne online / gry ogólnie, praca domowa i termin: tak / nie padło w nagraniu / jawnie brak.
- Serwer (`finalize`) nadpisuje punkty checklisty 3,4,5,6,7,10 na podstawie tych pól i proporcji mówienia, a do raportu menedżera dopisuje blok STAŁE FAKTY: te same wartości są w widoku analizy i w raportach.
- Widok analizy: 3 zakładki (wynik / teksty do wysłania / nagranie i transkrypcja), sekcje w stałej kolejności, brak sprzeczności.
- Raporty: kto mówi więcej (lektor/uczeń, 
## 1.6.0 – spójne fakty z lekcji, druk i zakupy, porządek w analizie i raportach
- Analiza: nowe pola `elementy` (rozgrzewka, powtórka na początku i na końcu, pytania, poprawianie błędów, tempo), `zakazane` (druk, zakup), materiały rozdzielone na fiszki / gry interaktywne online / gry ogólnie, praca domowa i termin: tak / nie padło w nagraniu / jawnie brak.
- Serwer (`finalize`) nadpisuje punkty checklisty 3,4,5,6,7,10 na podstawie tych pól i proporcji mówienia, a do raportu menedżera dopisuje blok STAŁE FAKTY: te same wartości są w widoku analizy i w raportach.
- Widok analizy: 3 zakładki (wynik / teksty do wysłania / nagranie i transkrypcja), sekcje w stałej kolejności, bez sprzeczności.
- Raporty: kto mówi więcej (lektor/uczeń, procenty), fakty z lekcji, pary lektor–kursant, naruszenia druk/zakupy.

## 1.7.0 – różnice w prowadzeniu między kursantami jednego lektora
- Raporty: sekcja „Różnice w prowadzeniu lekcji między kursantami jednego lektora” (tabela per kursant, lista różnic, co jest tak samo, werdykt: prowadzi podobnie / częściowo / wyraźnie różnie).
- Podsumowanie okresu lektora: pole roznice_miedzy_kursantami (AI, gdy lektor ma min. 2 kursantów).

## 1.7.1
- Czytelny komunikat po polsku przy braku środków / złym kluczu / limicie Claude API.
- Przycisk „Ponów wszystkie z błędem” w Analiza AI (POST /api/nagrania/retry-bledy).

## 1.8.0
- Nowa zakładka „Szkolenia”: prezentacja .pptx na miesięczne spotkanie z lektorem (szkolenie.js, pptxgenjs): liczby, mocne strony, elementy lekcji, braki, powtarzające się, klatki z nagrań, różnice między kursantami, postęp, cele, pytania, ustalenia. Ściąga z minutami w notatkach prelegenta. Opcjonalnie opracowanie AI.

## 1.8.1
- Lista w Analiza AI / Import: zamiast długiej nazwy pliku „Lektor → kursant”, cały wiersz otwiera analizę (nazwa pliku w podpowiedzi po najechaniu).

## 1.8.2
- Motyw kolorystyczny zmieniony z zielonego na różowy (aplikacja, raporty, prezentacje).

## 1.8.3
- Różowy motyw zmieniony na jaśniejszy, pudrowy (#c9748f, tła #fcedf2).

## 1.9.0
- Reguła szkoły: lektor wchodzi do rozmowy pierwszy, więc pierwszy mówca w nagraniu = Lektor. Wskazówka w prompcie analizy + wymuszenie po stronie serwera przy 2 mówcach, gdy AI nie jest pewne lub nie przypisało ról. Pewne AI (treść przeczy regule) nie jest nadpisywane, tylko dostaje uwagę.

## 1.9.1
- Rozpoznawanie lektora także po zwrotach prowadzących lekcję („teraz przejdziemy do powtórki”, „czy zrobiłaś zadanie”, odpowiedniki EN/DE/NO): wskazówka w prompcie + heurystyka serwera (gdy AI niepewne, a drugi mówca ma ≥3 takie zwroty więcej niż pierwszy, to on jest lektorem).

## 1.9.2
- Ekran logowania: pole wyboru „Pokaż hasło”, żeby zapamiętane hasło nie było zakropkowane.
