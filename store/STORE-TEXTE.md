# Store-Texte und Angaben für MapJump

Pakete vorher mit `node build.js` bauen.

| Store | Datei | Anmeldung |
|---|---|---|
| Firefox | `dist/mapjump-firefox.zip` | https://addons.mozilla.org/developers/ |
| Chrome | `dist/mapjump-chrome.zip` | https://chrome.google.com/webstore/devconsole |

## Name
MapJump: Kartenwechsler

## Kurzbeschreibung (Deutsch)
Wechselt per Klick zwischen Google Maps, TIM-online NRW und Apple Maps und nimmt Kartenposition und Zoom mit.

## Beschreibung (Deutsch)
MapJump öffnet den Kartenausschnitt, den du gerade ansiehst, mit einem Klick in einem anderen Kartendienst.

Die Buttons sitzen direkt in den Bedienelementen von Google Maps, TIM-online NRW und Apple Maps. Kartenmitte und Zoomstufe werden übernommen, du musst den Ort also nicht noch einmal suchen.

FUNKTIONEN
• Wechsel in alle Richtungen zwischen Google Maps, TIM-online NRW und Apple Maps
• Rechnet die Koordinaten von TIM-online (UTM) automatisch um
• Funktioniert auch in der Satellitenansicht von Google Maps
• Öffnet das Ziel in einem neuen Tab
• Auf Wunsch mit Beschriftung der Position in TIM-online

PRAKTISCH FÜR
Alle, die in Nordrhein-Westfalen mit amtlichen Karten, Flurstücken und Luftbildern arbeiten und dieselbe Stelle schnell in Google Maps oder Apple Maps sehen möchten.

DATENSCHUTZ
Keine Datensammlung, kein Tracking, keine Werbung. Die Kartenposition wird erst beim Klick gelesen und nur als Link an den gewählten Kartendienst übergeben.

GUT ZU WISSEN
TIM-online zeigt nur Nordrhein-Westfalen. Google Maps rundet auf ganze Zoomstufen, der Ausschnitt kann daher leicht abweichen.

QUELLCODE UND HILFE
Der Quellcode ist auf GitHub einsehbar. Fehler und Wünsche bitte dort melden:
https://github.com/CyboraOfficial/MapJump

MIT KI ERSTELLT
Code, Symbole und Texte dieser Erweiterung wurden größtenteils mit KI (Claude von Anthropic) generiert.

MapJump ist kein offizielles Produkt und steht in keiner Verbindung zu Google, Apple, der Bezirksregierung Köln oder Geobasis NRW.

## Short description (English)
Switch between Google Maps, TIM-online NRW and Apple Maps with one click, keeping map position and zoom.

## Description (English)
MapJump opens the map area you are looking at in another map service with a single click.

The buttons are built into the controls of Google Maps, TIM-online NRW (the official map portal of North Rhine-Westphalia, Germany) and Apple Maps. Map centre and zoom level are carried over, so you do not have to search for the place again.

FEATURES
• Switch in every direction between Google Maps, TIM-online NRW and Apple Maps
• Converts TIM-online coordinates (UTM) automatically
• Also works in the Google Maps satellite view
• Opens the destination in a new tab
• Optional label at the position in TIM-online

PRIVACY
No data collection, no tracking, no ads. The map position is read only when you click and is passed only to the map service you chose, as part of the link.

GOOD TO KNOW
TIM-online covers North Rhine-Westphalia only. Google Maps rounds to whole zoom levels, so the visible area may differ slightly. The interface is in German.

SOURCE CODE AND SUPPORT
https://github.com/CyboraOfficial/MapJump

MADE WITH AI
The code, icons and texts of this extension were largely generated with AI (Claude by Anthropic).

MapJump is not an official product and is not affiliated with Google, Apple, Bezirksregierung Köln or Geobasis NRW.

## Weitere Angaben
- **Startseite:** https://github.com/CyboraOfficial/MapJump
- **Support:** https://github.com/CyboraOfficial/MapJump/issues
- **Datenschutzerklärung:** https://github.com/CyboraOfficial/MapJump/blob/main/DATENSCHUTZ.md
- **Sprache:** Deutsch
- **Kategorie:** im Formular die passendste wählen, z. B. Tools bzw. Reisen/Navigation

## Bilder
- `store/bilder/screenshot-*.png` (1280 × 800): Screenshots für beide Stores
- `store/bilder/kachel-440x280.png`: kleine Werbekachel für Chrome
- Das 128er-Symbol steckt bereits im Paket (`icons/icon-128.png`)

## Chrome: Reiter „Datenschutz“
**Einziger Zweck (Single purpose):**
MapJump adds buttons to Google Maps, TIM-online NRW and Apple Maps that open the currently viewed map area in one of the other two map services.

**Begründung `storage`:**
Stores one user preference: whether a text label is shown at the position in TIM-online.

**Begründung Host-Berechtigungen:**
Access is limited to the three supported map services. It is needed to insert the buttons into the map controls and to read the map centre and zoom level when the user clicks a button. The popup uses it to show whether the current tab is a supported map.

**Remote Code:** Nein, der gesamte Code ist im Paket enthalten.

**Datennutzung:** MapJump sammelt nichts für den Entwickler. Die Kartenposition geht nur beim Klick als Link an den gewählten Kartendienst. Bitte die Fragen im Formular selbst prüfen und bestätigen.

## Firefox: Hinweise für Prüfer (Notes for Reviewers)
The package contains plain, unminified JavaScript without dependencies, so no separate source upload is needed. Repository: https://github.com/CyboraOfficial/MapJump

How to test: open https://www.google.de/maps/@51.48,7.46,16z and use the two new buttons above the location and zoom controls (bottom right). On https://www.tim-online.nrw.de/tim-online2/ they are in the top menu bar, on https://maps.apple.com/ above the zoom controls.

inject.js runs in the page context (world: MAIN) because the map objects of TIM-online (OpenLayers) and Apple Maps (MapKit JS) are only reachable there. It only reads the map centre and scale. The add-on makes no network requests. On click it opens a normal link containing the map centre and zoom level; the user's real location is never accessed. The code was largely generated with AI (Claude).
