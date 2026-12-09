# Laboratorium 9 – Gesty (React Native / Expo)
Interaktywny ekran zamkniętych drzwi do komnaty z mechanizmem zamka obsługującym

gesty (`Pan`, `Tap`, `LongPress`), animacje oraz sprzężenie haptyczne (`expo-
haptics`).

## Wymagania wstępne
* Node.js (zalecana wersja LTS)
* Aplikacja **Expo Go** na telefonie (Android / iOS) lub skonfigurowany emulator
(Android Studio / Xcode)
## Uruchomienie projektu
1. **Sklonuj repozytorium i przejdź do katalogu projektu:**
```bash
git clone <ADRES_TWOJEGO_REPO>
cd tham-lab9-gesty
```
2. **Zainstaluj zależności:**
```bash
npm install
```
3. **Uruchom serwer deweloperski Expo:**
```bash
npx expo start
```
4. **Otwórz aplikację:**
* **Na fizycznym urządzeniu:** zeskanuj kod QR w aplikacji **Expo Go**
(zalecane w celu odczucia wibracji `expo-haptics`).
* **Na emulatorze:** naciśnij `a` (Android) lub `i` (iOS) w oknie terminala.
## Rozwiązanie zagadki (instrukcja testowania)
1. Przeciągnij palcem (gest `Pan`) lub dotknij kolejno (gest `Tap`) 4 metalowe
płyty w sekwencji: **Góra → Prawo → Dół → Lewo**.
2. Po poprawnym wprowadzeniu sekwencji przytrzymaj środkową pieczęć przez **1
sekundę** (gest `LongPress`), aby przekręcić klucz i otworzyć komnatę.
3. W razie pomyłki mechanizm zasygnalizuje błąd wibracją, animacją szarpnięcia i
automatycznie zresetuje próbę.
