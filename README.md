<p align="center"><img src="icons/icon-128.png" alt="" width="96"></p>

# MapJump

Browser-Erweiterung, die per Klick zwischen **Google Maps**, **TIM-online NRW** und **Apple Maps** wechselt. Kartenmitte und Zoomstufe werden mitgenommen.

Die Buttons sitzen direkt in den Bedienelementen der jeweiligen Seite:

| Seite | Position der Buttons |
|---|---|
| Google Maps | unten rechts, über Standort und Zoom |
| TIM-online NRW | obere Menüleiste, neben der Suche |
| Apple Maps | unten rechts, über dem Zoom |

| Symbol | Ziel |
|---|---|
| blauer Globus | Google Maps |
| grüne Flurstücke | TIM-online NRW |
| orange Karte | Apple Maps |

![MapJump in TIM-online NRW](store/bilder/screenshot-tim.png)

<details>
<summary>Weitere Bilder</summary>

![MapJump in Google Maps](store/bilder/screenshot-google.png)
![MapJump in Apple Maps](store/bilder/screenshot-apple.png)

</details>

## Installation

### Zen Browser
1. In `about:config` den Wert `xpinstall.signatures.required` auf `false` stellen. Zen lässt danach auch andere unsignierte Add-ons zu.
2. [mapjump.xpi](mapjump.xpi) herunterladen.
3. `about:addons` öffnen, Zahnrad, „Add-on aus Datei installieren“.

### Firefox (zum Testen)
Firefox installiert dauerhaft nur signierte Add-ons. Zum Ausprobieren `about:debugging#/runtime/this-firefox` öffnen, „Temporäres Add-on laden“ und `mapjump.xpi` auswählen. Benötigt Firefox 142 oder neuer.

### Chrome, Edge und andere Chromium-Browser
1. `node build.js` ausführen.
2. `chrome://extensions` öffnen und den Entwicklermodus einschalten.
3. „Entpackte Erweiterung laden“ und den Ordner `dist/chrome` auswählen.

## Bekannte Grenzen
- TIM-online zeigt nur Nordrhein-Westfalen.
- Google Maps rundet beim Öffnen auf ganze Zoomstufen, der Ausschnitt kann daher leicht abweichen.
- Ändert eine Kartenseite ihren Aufbau, können die Buttons fehlen. Bitte dann ein [Issue](https://github.com/CyboraOfficial/MapJump/issues) anlegen.

## Datenschutz
Keine Datensammlung, kein Tracking, kein eigener Server. Details: [DATENSCHUTZ.md](DATENSCHUTZ.md)

## Entwicklung
Reines JavaScript ohne Abhängigkeiten. Für den Build wird nur Node.js gebraucht.

| Datei | Aufgabe |
|---|---|
| `manifest.json` | Firefox-Manifest, Grundlage für beide Pakete |
| `content.js`, `content.css` | Buttons, Umrechnung und Weiterleitung |
| `inject.js` | liest die Kartenposition aus TIM-online und Apple Maps |
| `popup.*`, `options.*` | Popup und Einstellungen |
| `build.js` | baut `dist/mapjump-firefox.zip`, `dist/mapjump-chrome.zip` und `mapjump.xpi` |
| `store/` | Texte und Bilder für die Add-on-Stores |

## Mit KI erstellt
Code, Symbole und Texte dieses Projekts wurden größtenteils mit KI (Claude von Anthropic) generiert.

## Rechtliches
MapJump ist kein offizielles Produkt und steht in keiner Verbindung zu Google, Apple, der Bezirksregierung Köln oder Geobasis NRW. Google Maps ist eine Marke von Google LLC, Apple Maps eine Marke von Apple Inc. Die Namen dienen nur zur Beschreibung der verlinkten Dienste.
