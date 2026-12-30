// MapJump Content Script
// Baut Buttons zum Wechseln des Kartendienstes in die Bedienelemente der jeweiligen Seite ein
// und überträgt dabei Position und Zoomstufe.

(function() {
  const host = window.location.hostname;
  const site = host.endsWith('tim-online.nrw.de') ? 'tim' : host.endsWith('apple.com') ? 'apple' : 'google';

  // --- Zoom / Maßstab ---
  // Meter pro Pixel bei Zoomstufe 0 am Äquator (Web-Mercator, 256er-Kacheln)
  const BASE_RESOLUTION = 156543.03392;
  // TIM-online rechnet mit 0,28 mm pro Pixel
  const METERS_PER_PIXEL = 0.00028;
  const cosLat = (lat) => Math.cos(lat * Math.PI / 180);
  const resolutionToZoom = (resolution, lat) => Math.log2(BASE_RESOLUTION * cosLat(lat) / resolution);
  const zoomToTimScale = (zoom, lat) =>
    Math.round(BASE_RESOLUTION * cosLat(lat) / Math.pow(2, zoom) / METERS_PER_PIXEL);

  // Converts UTM Zone 32N (EPSG:25832) to WGS84 (EPSG:4326)
  function utmToLatLng(easting, northing) {
    const a = 6378137.0; 
    const f = 1 / 298.257223563; 
    const b = a * (1.0 - f); 
    const e = Math.sqrt(1.0 - (b * b) / (a * a));
    const ePrime = Math.sqrt((a * a) / (b * b) - 1.0);
    const e1 = (1.0 - Math.sqrt(1.0 - e * e)) / (1.0 + Math.sqrt(1.0 - e * e));

    const x = easting - 500000.0;
    const y = northing;

    const k0 = 0.9996;
    const mu = y / k0 / (a * (1.0 - (e * e) / 4.0 - (3.0 * e * e * e * e) / 64.0 - (5.0 * e * e * e * e * e * e) / 256.0));

    const phi1Rad = mu + (3.0 * e1 / 2.0 - 27.0 * e1 * e1 * e1 / 32.0) * Math.sin(2.0 * mu)
                  + (21.0 * e1 * e1 / 16.0 - 55.0 * e1 * e1 * e1 * e1 / 32.0) * Math.sin(4.0 * mu)
                  + (151.0 * e1 * e1 * e1 / 96.0) * Math.sin(6.0 * mu)
                  + (1097.0 * e1 * e1 * e1 * e1 / 512.0) * Math.sin(8.0 * mu);

    const phi1 = phi1Rad;
    const C1 = ePrime * ePrime * Math.cos(phi1) * Math.cos(phi1);
    const T1 = Math.tan(phi1) * Math.tan(phi1);
    const N1 = a / Math.sqrt(1.0 - e * e * Math.sin(phi1) * Math.sin(phi1));
    const R1 = a * (1.0 - e * e) / Math.pow(1.0 - e * e * Math.sin(phi1) * Math.sin(phi1), 1.5);
    const D = x / (N1 * k0);

    let lat = phi1 - (N1 * Math.tan(phi1) / R1) * (
      (D * D) / 2.0 - (5.0 + 3.0 * T1 + 10.0 * C1 - 4.0 * C1 * C1 - 9.0 * ePrime * ePrime) * Math.pow(D, 4.0) / 24.0
      + (61.0 + 90.0 * T1 + 298.0 * C1 + 45.0 * T1 * T1 - 252.0 * ePrime * ePrime - 3.0 * C1 * C1) * Math.pow(D, 6.0) / 720.0
    );

    let lon = (D - (1.0 + 2.0 * T1 + C1) * Math.pow(D, 3.0) / 6.0 + (5.0 - 2.0 * C1 + 28.0 * T1 - 3.0 * C1 * C1 + 8.0 * ePrime * ePrime + 24.0 * T1 * T1) * Math.pow(D, 5.0) / 120.0) / Math.cos(phi1);

    const zone = 32;
    const lonOrigin = (zone - 1) * 6 - 180 + 3;
    lon = lonOrigin + lon * (180.0 / Math.PI);
    lat = lat * (180.0 / Math.PI);

    return { lat, lon };
  }

  // Converts WGS84 (EPSG:4326) to UTM Zone 32N (EPSG:25832)
  function latLngToUtm(lat, lon) {
    const a = 6378137.0;
    const f = 1 / 298.257223563;
    const b = a * (1.0 - f);
    const e2 = 1.0 - (b * b) / (a * a);
    const e = Math.sqrt(e2);
    const k0 = 0.9996;
    const zone = 32;
    const lonOrigin = (zone - 1) * 6 - 180 + 3; 

    const latRad = lat * (Math.PI / 180.0);
    const lonRad = lon * (Math.PI / 180.0);
    const lonOriginRad = lonOrigin * (Math.PI / 180.0);

    const N = a / Math.sqrt(1.0 - e2 * Math.sin(latRad) * Math.sin(latRad));
    const T = Math.tan(latRad) * Math.tan(latRad);
    const C = (e2 / (1.0 - e2)) * Math.cos(latRad) * Math.cos(latRad);
    const A = Math.cos(latRad) * (lonRad - lonOriginRad);
    const e4 = e2 * e2;
    const e6 = e4 * e2;
    const M = a * (
      (1.0 - e2 / 4.0 - 3.0 * e4 / 64.0 - 5.0 * e6 / 256.0) * latRad
      - (3.0 * e2 / 8.0 + 3.0 * e4 / 32.0 + 45.0 * e6 / 1024.0) * Math.sin(2.0 * latRad)
      + (15.0 * e4 / 256.0 + 45.0 * e6 / 1024.0) * Math.sin(4.0 * latRad)
      - (35.0 * e6 / 3072.0) * Math.sin(6.0 * latRad)
    );

    const easting = k0 * N * (
      A
      + (1.0 - T + C) * Math.pow(A, 3.0) / 6.0
      + (5.0 - 18.0 * T + T * T + 72.0 * C - 58.0 * (e2 / (1.0 - e2))) * Math.pow(A, 5.0) / 120.0
    ) + 500000.0;

    const northing = k0 * (
      M + N * Math.tan(latRad) * (
        A * A / 2.0
        + (5.0 - T + 9.0 * C + 4.0 * C * C) * Math.pow(A, 4.0) / 24.0
        + (61.0 - 58.0 * T + T * T + 600.0 * C - 330.0 * (e2 / (1.0 - e2))) * Math.pow(A, 6.0) / 720.0
      )
    );

    return { easting: Math.round(easting), northing: Math.round(northing) };
  }

  // --- Aktuelle Kartenposition lesen ---
  function readFromPage() {
    delete document.documentElement.dataset.mapjump;
    document.dispatchEvent(new CustomEvent('mapjump-request'));
    const json = document.documentElement.dataset.mapjump;
    delete document.documentElement.dataset.mapjump;
    return json ? JSON.parse(json) : null;
  }

  function getGoogleCoords() {
    // Karte: @lat,lon,16z – Satellit: @lat,lon,1200m – Street View: @lat,lon,3a,75y,...
    const match = window.location.href.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(\d+(?:\.\d+)?)([zma])/);
    if (!match) return null;
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);
    const value = parseFloat(match[3]);
    let zoom = 18;
    if (match[4] === 'z') zoom = value;
    // In der Satellitenansicht steht die sichtbare Höhe in Metern in der URL
    if (match[4] === 'm') zoom = resolutionToZoom(value / window.innerHeight, lat);
    return { lat, lon, zoom };
  }

  function getCoords() {
    if (site === 'google') return getGoogleCoords();
    const data = readFromPage();
    if (!data) return null;
    if (site === 'tim') {
      const { lat, lon } = utmToLatLng(data.easting, data.northing);
      return { lat, lon, zoom: resolutionToZoom(data.resolution, lat) };
    }
    return {
      lat: data.lat,
      lon: data.lon,
      zoom: Math.log2(data.pxPerLatDegree * 360 * cosLat(data.lat) / 256)
    };
  }

  // --- Weiterleitung ---
  let timLabelEnabled = false;
  chrome.storage.sync.get({ timLabel: false }, (items) => {
    timLabelEnabled = items.timLabel;
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.timLabel) {
      timLabelEnabled = changes.timLabel.newValue;
    }
  });

  function buildUrl(target, { lat, lon, zoom }) {
    const z = Math.max(3, Math.min(21, zoom));
    const position = `${lat.toFixed(6)},${lon.toFixed(6)}`;
    if (target === 'google') {
      return `https://www.google.de/maps/@${position},${z.toFixed(2)}z`;
    }
    if (target === 'apple') {
      return `https://maps.apple.com/?ll=${position}&z=${z.toFixed(2)}`;
    }
    const { easting, northing } = latLngToUtm(lat, lon);
    const label = timLabelEnabled ? '&text=Position' : '';
    return `https://www.tim-online.nrw.de/tim-online2/?center=${easting},${northing}&scale=${zoomToTimScale(z, lat)}${label}`;
  }

  function redirectTo(target) {
    const coords = getCoords();
    if (!coords || ![coords.lat, coords.lon, coords.zoom].every(Number.isFinite)) {
      alert('Die Kartenposition konnte nicht ausgelesen werden. Bitte bewege die Karte kurz und versuche es erneut.');
      return;
    }
    window.open(buildUrl(target, coords), '_blank', 'noopener');
  }

  // --- Buttons ---
  const SVG_NS = 'http://www.w3.org/2000/svg';
  // Eigene, neutrale Symbole: keine Logos oder Marken der Kartendienste verwenden
  const TARGETS = {
    // Globus
    google: {
      label: 'In Google Maps öffnen',
      color: '#3B82F6',
      path: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zM2.5 12h19M12 2.5c-5.5 5.500-5.500 13.500 0 19M12 2.500c5.500 5.500 5.500 13.500 0 19'
    },
    // Flurstücke
    tim: {
      label: 'In TIM-online NRW öffnen',
      color: '#16A34A',
      path: 'M3 3h18v18H3zM3 13l8-2 10 3M11 11L9.500 3M13 11.600L12 21'
    },
    // gefaltete Karte
    apple: {
      label: 'In Apple Maps öffnen',
      color: '#F59E0B',
      path: 'M2.500 6.500L9 3.500l6 3 6.500-3v14L15 20.500l-6-3-6.500 3zM9 3.500v14M15 6.500v14'
    }
  };

  function createButton(target) {
    const { label, color, path: shape } = TARGETS[target];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mapjump-btn';
    button.title = label;
    button.setAttribute('aria-label', label);

    // Mit Namespace erzeugen, sonst zeigt der Browser die Grafik nicht an
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', color);
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linejoin', 'round');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', shape);
    svg.appendChild(path);
    button.appendChild(svg);

    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      redirectTo(target);
    });
    return button;
  }

  // Liefert Einfügepunkt { parent, before } in den Bedienelementen der Seite oder null, wenn sie (noch) fehlen
  const findSlot = {
    google() {
      const zoom = document.querySelector('button[jsaction*="onZoomInClick"]');
      let row = zoom;
      while (row && row.parentElement && getComputedStyle(row.parentElement).flexDirection !== 'column') {
        row = row.parentElement;
      }
      if (!row || !row.parentElement) return null;
      const column = row.parentElement;
      const location = [...column.children].find((el) => el.querySelector('[jsaction*="mylocation"]'));
      return { parent: column, before: location || row };
    },
    tim() {
      const nav = document.querySelector('#navigation ul.navbar-nav');
      return nav && { parent: nav, before: nav.firstElementChild };
    },
    apple() {
      const controls = document.querySelector('.map-controls');
      return controls && { parent: controls, before: null };
    }
  };

  // Google färbt seine Buttons je nach Kartenansicht hell oder dunkel; die Farben werden übernommen
  function matchGoogleColors() {
    const zoom = document.querySelector('button[jsaction*="onZoomInClick"]');
    if (!zoom) return;
    group.style.setProperty('--mapjump-bg', getComputedStyle(zoom).backgroundColor);
    group.style.setProperty('--mapjump-fg', getComputedStyle(zoom.querySelector('span') || zoom).color);
  }

  let group = null;

  function ensureButtons() {
    if (group && group.isConnected) {
      if (site === 'google') matchGoogleColors();
      return;
    }
    const slot = findSlot[site]();
    if (!slot) return;
    if (!group) {
      group = document.createElement(site === 'tim' ? 'li' : 'div');
      group.id = 'mapjump-group';
      group.className = `mapjump-${site}`;
      Object.keys(TARGETS).filter((t) => t !== site).forEach((t) => group.appendChild(createButton(t)));
    }
    slot.parent.insertBefore(group, slot.before);
    if (site === 'google') matchGoogleColors();
  }

  // Die Seiten bauen ihre Bedienelemente verzögert und teils mehrfach auf
  ensureButtons();
  setInterval(ensureButtons, 1000);
})();
