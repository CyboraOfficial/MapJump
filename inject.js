// MapJump Page Script – läuft im Kontext der Webseite (world: "MAIN").
// Nur hier sind die Kartenobjekte von TIM-online (OpenLayers) und Apple Maps (MapKit) erreichbar.
// content.js löst "mapjump-request" aus und liest das Ergebnis direkt danach aus dem data-Attribut.

(() => {
  function readTim() {
    const view = window.timonline.getMap().getView();
    const [easting, northing] = view.getCenter();
    return { easting, northing, resolution: view.getResolution() };
  }

  function readApple() {
    const map = window.mapkit.maps[0];
    const { latitude: lat, longitude: lon } = map.center;
    // Abstand zweier Punkte in Pixeln messen; das stimmt auch bei gedrehter Karte und offener Seitenleiste.
    const delta = map.region.span.latitudeDelta / 4;
    const a = map.convertCoordinateToPointOnPage(new window.mapkit.Coordinate(lat - delta, lon));
    const b = map.convertCoordinateToPointOnPage(new window.mapkit.Coordinate(lat + delta, lon));
    return { lat, lon, pxPerLatDegree: Math.hypot(a.x - b.x, a.y - b.y) / (2 * delta) };
  }

  document.addEventListener('mapjump-request', () => {
    let result = null;
    try {
      result = location.hostname.endsWith('tim-online.nrw.de') ? readTim() : readApple();
    } catch (e) {
      console.warn('MapJump: Kartenposition nicht lesbar', e);
    }
    document.documentElement.dataset.mapjump = JSON.stringify(result);
  });
})();
