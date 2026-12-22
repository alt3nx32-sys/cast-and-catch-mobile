# Zmiany względem wersji v5 (cast-and-catch-v5.zip)

Wszystkie zmiany są w `src/` (po edycji uruchom `node build.js`, który skleja `index2.html`) oraz w `server.js`.

## 1. Nowa zawartość: wyspy (wędki, przynęty, NPC, zlecenia)

| Plik | Co zmieniono |
|---|---|
| `src/js/game/03-game-data.js` | 3 nowe wędki w `RODS` (`runic`, `stormcaller`, `leviathan`, `shop: 'isle'`, pole `minLevel`); 3 nowe przynęty w `BAITS` (`rune_shrimp`, `moon_jelly`, `leviathan_oil`) i pole `shop` przy starych (`'village'`); sloty enchantów w `ENCHANT_SLOTS`; na końcu pliku `NPC_QUESTS` (9 zleceń), `NPC_QUEST_BY_ID` i `sanitizeNpcQuests()` |
| `src/js/game/08-world-data.js` | nowi NPC: Kowalka Run Astrid i Alchemik Fiolek (Wyspa Run), Rozbitek Jonas, Kartografka Selene i Poławiaczka Kora (Wyspa Zgasłej Latarni); `shop: 'village'` przy `bait_vendor` |
| `src/js/game/12d-npc-quests.js` | **nowy plik**: postęp zleceń (`addNpcQuestProgress`), nagrody, okno rozmowy (`openNpcQuestModal`) |
| `src/js/game/11-fishing.js` | w `completeCatch` jedno wywołanie `addNpcQuestProgress(...)` |
| `src/js/game/14-modals-inventory-npc.js` | obsługa `kind: 'npcquest'`; sklep przynęt filtruje po `npc.shop`; blokada zakupu wędki poziomem (🔒 LV.x); w Ekwipunku nowa sekcja **NARZĘDZIA** |
| `src/js/game/05-state.js` | pole `npcQuests` w stanie i w `sanitizeGameState` |
| `src/js/game/17-hud.js` | aktywne zlecenia NPC pod głównym questem |
| `server.js` | nowe wędki, przynęty i sloty enchantów w białych listach; `NPC_QUEST_TARGETS` + `pickNpcQuests()`; `npcQuests` w `sanitizeProfile` (**po zmianie zrestartuj serwer**) |

## 2. Tryb mobilny

| Plik | Co zmieniono |
|---|---|
| `src/html/touch-controls.html` | **nowy plik**: joystick, przyciski RZUĆ / E / ekwipunek, ikona czatu |
| `src/template.html` | meta viewport (bez zoomu, `viewport-fit=cover`), `theme-color`, include `touch-controls.html` |
| `src/css/style.css` | na końcu pliku: pozycje HUD ze `safe-area`, tryb `body.touch` / `body.compact` / `body.portrait`, style joysticka i przycisków, pełnoekranowe okna na małych ekranach |
| `src/html/hud.html`, `chat-hotbar.html`, `menus-modals.html`, `main-menu.html` | mniejsze paddingi i czcionki, nowe `id` (`hud-top`, `gear-wrap`, `quest-hud`…), przyciski w menu ⚙: GRACZE ONLINE, MUZYKA, STEROWANIE DOTYKOWE |
| `src/js/game/01-config.js` | `VIEW_ZOOM` z `const` na `let` |
| `src/js/game/15-main-menu-and-view.js` | w `resizeCanvas()` zoom liczony z rozmiaru ekranu |
| `src/js/game/06-runtime.js` | `joy`, `touchMode`, `touchPref` (zapis w `localStorage` pod `cc_touch`, też `?touch=1`) |
| `src/js/game/20-game-loop.js` | wejście z joysticka dodawane do ruchu (działa też na łodzi) |
| `src/js/game/21-input.js` | `handleCanvasPress` (tap = rzut), zdarzenia pointer, joystick, przyciski dotykowe, przełączniki; E wywołuje `handleInteract()` (NPC, wsiadanie na łódź, zejście na ląd) |
| `src/js/game/17-hud.js` | etykieta przycisku rzutu wg fazy łowienia, widoczność przycisku E, teksty w menu |
| `src/js/game/22-boot.js` | `applyUiMode()` przed pierwszym `resizeCanvas()` |

## 3. Licznik FPS

- `src/html/hud.html` – element `#fps-counter`; `src/html/menus-modals.html` – przycisk ⚙ → LICZNIK FPS.
- `src/js/game/20-game-loop.js` – pomiar na początku `tick()` (FPS i najdłuższa klatka w ms, odświeżanie co 0,5 s, kolor zielony / żółty / czerwony).
- `src/js/game/06-runtime.js` (`showFps`, `fpsStat`), `21-input.js` (przełącznik, zapis w `localStorage` pod `cc_fps`), `17-hud.js` (etykieta), `src/css/style.css` (pozycja).

## 4. Nowy wygląd awatara i wędek

| Plik | Co zmieniono |
|---|---|
| `src/js/game/18-render-entities.js` | `drawCharacterEntity` przepisany: korpus ze strojem, ręce (jedna trzyma wędkę), buty z animacją kroku, oddychanie, mruganie, oczy z odblaskiem, rumieńce, buzia (otwarta przy braniu), nowe czapki i aury. Nowy argument `opts` (`moving`, `hideLabel`). `drawRodVisual` przepisany: tablice `ROD_STYLE` i `ROD_BOBBER`, dodatki zależne od modelu wędki (obręcz, mech, kieł, kryształ, poświata, runy, błyskawice, spirala z haczykiem) i kolor spławika |
| `src/js/game/01-config.js` | `SKIN_COLORS` (+4), `SKIN_HATS` (+bucket, straw, beanie, captain), `SKIN_AURAS` (+sparkle, bubbles), nowe `SKIN_OUTFITS` (jacket, vest, raincoat, hoodie) |
| `src/js/game/05-state.js` | pole `skin.outfit` w stanie i walidacji |
| `src/js/game/13-modals-profile.js` | okno „Nick i Skin”: podgląd postaci na żywo (`drawSkinPreview`), wybór stroju, polskie/angielskie nazwy opcji (`SKIN_NAMES`) |
| `src/js/game/19-render-world.js` | przekazanie `opts` do awatarów; chodzenie z joystickiem też animuje postać |
| `src/js/game/06-runtime.js` | `ctx` z `const` na `let` (potrzebne do podglądu) |
| `server.js` | te same listy skinów, pole `outfit` w czterech miejscach walidacji (**po zmianie zrestartuj serwer**, inaczej nowe opcje wrócą do domyślnych) |

## 5. Inne

- Narzędzia (Latarnia Bagienna, Zanęta Ziołowa, Rękawice Kwarcowe, Magnes Głębinowy): nie zmieniałem logiki, bo nie udało mi się odtworzyć błędu. Dodałem tylko ich widoczność w Ekwipunku.
- `README.md` – opis nowej zawartości i trybu mobilnego.
