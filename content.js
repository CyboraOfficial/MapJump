// MapJump Content Script - Floating Glassmorphic Theme
// Handles UI rendering, drag-and-drop mechanics, coordinate retrieval, and redirection.

(function() {
  const isGoogle = window.location.hostname.includes('google.com') || window.location.hostname.includes('google.de');
  const isTim = window.location.hostname.includes('tim-online.nrw.de');
  const isApple = window.location.hostname.includes('apple.com');

  // --- Inject Constructor Hooks inline at document_start ---
  // --- Inject Constructor Hooks inline at document_start ---
  const hookCode = `
    (function() {
      // Hook MapKit JS (Apple Maps)
      function hookMapKit() {
        if (window.mapkit && typeof window.mapkit.Map === 'function' && !window.mapkit.Map.__isHooked) {
          const OriginalMap = window.mapkit.Map;
          
          // Wir überschreiben nicht die Eigenschaft von 'mapkit' selbst, 
          // sondern nutzen die Factory-Funktion, um die Instanz abzugreifen.
          window.mapkit.Map = function(container, options) {
            const instance = new OriginalMap(container, options);
            window.__apple_map_instance = instance;
            return instance;
          };
          
          window.mapkit.Map.prototype = OriginalMap.prototype;
          Object.assign(window.mapkit.Map, OriginalMap);
          window.mapkit.Map.__isHooked = true;
          console.log("MapJump: Hooked MapKit Map constructor successfully");
        }
      }

      // Statt defineProperty, nutzen wir einen Intervall-Check, 
      // der sich selbst beendet, sobald der Hook sitzt.
      const interval = setInterval(() => {
        if (window.mapkit && window.mapkit.Map) {
          hookMapKit();
          clearInterval(interval);
        }
      }, 500);
      
      // Sicherheits-Timeout
      setTimeout(() => clearInterval(interval), 10000);

      // Hook OpenLayers Map (TIM-online) - Das war in deinem Code bereits stabiler
      function hookOl() {
        if (window.ol && window.ol.Map && !window.ol.Map.__isHooked) {
          const OriginalMap = window.ol.Map;
          window.ol.Map = function(...args) {
            const instance = new OriginalMap(...args);
            window.__ol_map_instance = instance;
            return instance;
          };
          window.ol.Map.prototype = OriginalMap.prototype;
          Object.assign(window.ol.Map, OriginalMap);
          window.ol.Map.__isHooked = true;
        }
      }
      
      if (window.ol) hookOl();
    })();
  `;

  // Inject hookCode synchronously into the DOM
  const script = document.createElement('script');
  script.textContent = hookCode;
  (document.head || document.documentElement).appendChild(script);
  script.remove();

  // --- Scale / Zoom Conversion Helpers ---
  function zoomToTimScale(zoom) {
    const scaleMap = {
      21: 100, 20: 250, 19: 500, 18: 1000, 17: 2500, 16: 5000,
      15: 10000, 14: 25000, 13: 50000, 12: 100000, 11: 250000,
      10: 500000, 9: 1000000, 8: 2000000, 7: 5000000
    };
    const z = Math.round(zoom);
    if (z in scaleMap) return scaleMap[z];
    if (z > 21) return 100;
    return 5000000;
  }

  function scaleToZoom(scale) {
    const scaleMap = [
      { maxScale: 150, zoom: 21 },
      { maxScale: 350, zoom: 20 },
      { maxScale: 750, zoom: 19 },
      { maxScale: 1500, zoom: 18 },
      { maxScale: 3500, zoom: 17 },
      { maxScale: 7500, zoom: 16 },
      { maxScale: 15000, zoom: 15 },
      { maxScale: 35000, zoom: 14 },
      { maxScale: 75000, zoom: 13 },
      { maxScale: 150000, zoom: 12 },
      { maxScale: 350000, zoom: 11 },
      { maxScale: 750000, zoom: 10 },
      { maxScale: 1500000, zoom: 9 },
      { maxScale: 3500000, zoom: 8 },
      { maxScale: 7500000, zoom: 7 }
    ];

    let closestZoom = 7;
    let minDifference = Infinity;

    for (const item of scaleMap) {
      const currentDifference = Math.abs(scale - item.maxScale);
      if (currentDifference < minDifference) {
        minDifference = currentDifference;
        closestZoom = item.zoom;
      }
    }

    for (const item of scaleMap) {
      if (scale <= item.maxScale) return item.zoom;
    }
    return closestZoom;
  }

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
    const mu = y / (a * (1.0 - (e * e) / 4.0 - (3.0 * e * e * e * e) / 64.0 - (5.0 * e * e * e * e * e * e) / 256.0));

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

  // --- Helper to search for coordinates recursively inside any state object ---
  function findCoordinatesInObject(obj, visited = new Set()) {
    if (!obj || typeof obj !== 'object' || visited.has(obj)) return null;
    visited.add(obj);

    if (Array.isArray(obj) && obj.length === 2 && typeof obj[0] === 'number' && typeof obj[1] === 'number') {
      const x = obj[0];
      const y = obj[1];
      
      if (((x >= 5.8 && x <= 9.8) && (y >= 50.0 && y <= 52.8)) ||
          ((y >= 5.8 && y <= 9.8) && (x >= 50.0 && x <= 52.8))) {
        return { coords: [x, y], type: 'wgs84' };
      }
      
      if (((x >= 270000 && x <= 530000) && (y >= 5500000 && y <= 5860000)) ||
          ((y >= 270000 && y <= 530000) && (x >= 5500000 && x <= 5860000))) {
        return { coords: [x, y], type: 'utm' };
      }
    }

    for (const key in obj) {
      try {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          const result = findCoordinatesInObject(obj[key], visited);
          if (result) return result;
        }
      } catch (e) {}
    }
    return null;
  }

  // --- Traverse DOM to find Vue Store instance ---
  function findVueStore() {
    const selectors = ['#masterportal-container', '#app', '#map', '.ol-viewport', 'body'];
    for (const selector of selectors) {
      const el = document.querySelector(selector);
      if (el) {
        try {
          const unwrappedEl = el.wrappedJSObject || el;
          
          if (unwrappedEl.__vue_app__) {
            const app = unwrappedEl.__vue_app__;
            if (app._instance && app._instance.proxy && app._instance.proxy.$store) {
              return app._instance.proxy.$store;
            }
          }
          if (unwrappedEl.__vueParentComponent) {
            const comp = unwrappedEl.__vueParentComponent;
            if (comp.proxy && comp.proxy.$store) {
              return comp.proxy.$store;
            }
          }
          if (unwrappedEl.__vue_instance__) {
            const inst = unwrappedEl.__vue_instance__;
            if (inst.proxy && inst.proxy.$store) {
              return inst.proxy.$store;
            }
          }
          
          if (unwrappedEl.__vue__ && unwrappedEl.__vue__.$store) {
            return unwrappedEl.__vue__.$store;
          }
        } catch (e) {}
      }
    }
    return null;
  }

  // --- Scan global window object safely for OpenLayers Map signature ---
  function findOlMap() {
    const unwrappedWindow = window.wrappedJSObject || window;
    if (!unwrappedWindow) return null;

    const directKeys = ['map', 'olMap', 'ol_map', 'viewer', 'mapInstance', 'mapObject', 'app', 'App', 'geosys'];
    for (const key of directKeys) {
      try {
        const obj = unwrappedWindow[key];
        if (obj && typeof obj === 'object') {
          if (typeof obj.getView === 'function' && typeof obj.getLayers === 'function') {
            return obj;
          }
          for (const childKey in obj) {
            const child = obj[childKey];
            if (child && typeof child === 'object' && typeof child.getView === 'function' && typeof child.getLayers === 'function') {
              return child;
            }
          }
        }
      } catch(e){}
    }

    try {
      const keys = Object.keys(unwrappedWindow);
      for (const key of keys) {
        if (directKeys.includes(key)) continue;
        if (/^(window|document|parent|top|self|chrome|mozilla|webkit|console|location|history|navigator)$/.test(key)) continue;
        
        const obj = unwrappedWindow[key];
        if (obj && typeof obj === 'object') {
          if (typeof obj.getView === 'function' && typeof obj.getLayers === 'function' && typeof obj.getTarget === 'function') {
            return obj;
          }
        }
      }
    } catch (e) {}

    return null;
  }

  // --- Read coordinates from OpenLayers map ---
  function getOlMapCoords() {
    const map = findOlMap();
    if (map) {
      try {
        const view = map.getView();
        if (view) {
          const center = view.getCenter();
          const projectionObj = view.getProjection();
          const projection = projectionObj ? projectionObj.getCode() : 'EPSG:25832';
          let scale = 10000;
          let rawZoom = null; 
          
          if (typeof view.getScale === 'function') {
            scale = view.getScale();
          } else if (typeof view.getZoom === 'function') {
            rawZoom = view.getZoom();
            if (rawZoom !== undefined && rawZoom !== null) {
              // Korrektur: TIM-interne Zoomstufe (0-14) in globale Skala übersetzen
              scale = zoomToTimScale(rawZoom < 15 ? (7 + rawZoom) : rawZoom);
            }
          }
          
          if (center && Array.isArray(center) && center.length === 2) {
            return { center, scale, projection, rawZoom };
          }
        }
      } catch (e) {
        console.warn("MapJump: Error reading from OpenLayers map", e);
      }
    }
    return null;
  }

  // --- Retrieve coords from Vue Store ---
  function getVueStoreCoords() {
    try {
      const store = findVueStore();
      if (store && store.state) {
        const mapsState = store.state.Maps || store.state.Map;
        if (mapsState) {
          const center = mapsState.center || mapsState.centerCoords;
          if (center && Array.isArray(center) && center.length === 2) {
            const scale = mapsState.scale || mapsState.currentScale || 10000;
            return { center, scale };
          }
        }
        const found = findCoordinatesInObject(store.state);
        if (found) {
          return { center: found.coords, scale: 10000 };
        }
      }
    } catch (e) {
      console.warn("MapJump: Error reading from Vue Store", e);
    }
    return null;
  }

  // --- Retrieve coords from mapCollection (Masterportal v3) ---
  function getMapCollectionCoords() {
    const unwrappedWindow = window.wrappedJSObject || window;
    if (unwrappedWindow.mapCollection && typeof unwrappedWindow.mapCollection.getMapView === 'function') {
      try {
        const mapView = unwrappedWindow.mapCollection.getMapView("2D");
        if (mapView && typeof mapView.getCenter === 'function') {
          const center = mapView.getCenter();
          const scale = typeof mapView.getScale === 'function' ? mapView.getScale() : 10000;
          if (center && Array.isArray(center) && center.length === 2) {
            return { center, scale, projection: 'EPSG:25832' };
          }
        }
      } catch (e) {
        console.warn("MapJump: Error reading from mapCollection", e);
      }
    }
    return null;
  }

  // --- Retrieve coords from Backbone Radio (Masterportal v2) ---
  function getRadioCoords() {
    const unwrappedWindow = window.wrappedJSObject || window;
    const RadioObj = unwrappedWindow.Radio || (unwrappedWindow.Backbone && unwrappedWindow.Backbone.Radio);
    if (RadioObj && typeof RadioObj.request === 'function') {
      try {
        const center = RadioObj.request("MapView", "getCenter") || RadioObj.request("Map", "getCenter");
        const scale = RadioObj.request("MapView", "getScale") || 10000;
        if (center && Array.isArray(center) && center.length === 2) {
          return { center, scale, projection: 'EPSG:25832' };
        }
      } catch (e) {
        console.warn("MapJump: Error reading from Backbone Radio", e);
      }
    }
    return null;
  }

  // --- Retrieve Google Maps URL coords ---
  function getGoogleCoords() {
    const url = window.location.href;
    const match = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+),([0-9.]+)z/);
    if (match) {
      return {
        lat: parseFloat(match[1]),
        lon: parseFloat(match[2]),
        zoom: parseFloat(match[3])
      };
    }
    try {
      const urlObj = new URL(url);
      const q = urlObj.searchParams.get('q') || urlObj.searchParams.get('ll');
      if (q) {
        const parts = q.split(',');
        if (parts.length >= 2) {
          const lat = parseFloat(parts[0]);
          const lon = parseFloat(parts[1]);
          if (!isNaN(lat) && !isNaN(lon)) {
            return { lat, lon, zoom: 15 };
          }
        }
      }
    } catch (e) {}
    return null;
  }

  // --- Retrieve Apple Maps Web mapkit coords ---
  function getAppleCoords() {
    const unwrappedWindow = window.wrappedJSObject || window;
    if (unwrappedWindow.mapkit && unwrappedWindow.mapkit.maps && unwrappedWindow.mapkit.maps.length > 0) {
      try {
        const map = unwrappedWindow.mapkit.maps[0];
        if (map && map.region && map.region.center) {
          const lat = map.region.center.latitude;
          const lon = map.region.center.longitude;
          const longitudeDelta = map.region.span ? map.region.span.longitudeDelta : 0.01;
          
          const mapWidth = map.element ? map.element.clientWidth : window.innerWidth;
          const zoomScale = Math.max(1, mapWidth / 256);
          let zoom = Math.log2((360 / longitudeDelta) * zoomScale);
          zoom = Math.round(zoom);
          zoom = Math.max(0, Math.min(21, zoom));
          
          return { lat, lon, zoom };
        }
      } catch (e) {
        console.warn("MapJump: Error reading from MapKit JS maps array", e);
      }
    }
    
    if (unwrappedWindow.__apple_map_instance) {
      try {
        const map = unwrappedWindow.__apple_map_instance;
        if (map && map.region && map.region.center) {
          const lat = map.region.center.latitude;
          const lon = map.region.center.longitude;
          const longitudeDelta = map.region.span ? map.region.span.longitudeDelta : 0.01;
          const mapWidth = map.element ? map.element.clientWidth : window.innerWidth;
          const zoomScale = Math.max(1, mapWidth / 256);
          let zoom = Math.log2((360 / longitudeDelta) * zoomScale);
          zoom = Math.round(zoom);
          zoom = Math.max(0, Math.min(21, zoom));
          return { lat, lon, zoom };
        }
      } catch(e){}
    }
    return null;
  }

  // --- Master Coordinate Grabber ---
  function getCoords() {
    if (isGoogle) {
      return getGoogleCoords();
    }

    if (isTim) {
      const unwrappedWindow = window.wrappedJSObject || window;
      
      let res = null;
      if (unwrappedWindow.__ol_map_instance) {
        try {
          const map = unwrappedWindow.__ol_map_instance;
          const view = map.getView();
          if (view) {
            const center = view.getCenter();
            const projObj = view.getProjection();
            const proj = projObj ? projObj.getCode() : 'EPSG:25832';
            let scale = 10000;
            let rawZoom = null;
            if (typeof view.getScale === 'function') {
              scale = view.getScale();
            } else if (typeof view.getZoom === 'function') {
              rawZoom = view.getZoom();
              // Korrektur: TIM-interne Zoomstufe (0-14) in globale Skala übersetzen
              if (rawZoom !== undefined) scale = zoomToTimScale(rawZoom < 15 ? (7 + rawZoom) : rawZoom);
            }
            if (center && Array.isArray(center) && center.length === 2) {
              res = { center, scale, projection: proj, rawZoom };
            }
          }
        } catch(e){}
      }

      if (!res) {
        res = getOlMapCoords();
      }

      if (!res) {
        res = getRadioCoords();
      }

      if (!res) {
        const storeRes = getVueStoreCoords();
        if (storeRes) {
          res = { center: storeRes.center, scale: storeRes.scale, projection: 'EPSG:25832' };
        }
      }

      if (!res) {
        res = getMapCollectionCoords();
      }

      if (res && res.center) {
        const center = res.center;
        const scale = res.scale;
        const projection = res.projection || 'EPSG:25832';
        
        let lat, lon;
        if (projection.includes('25832') || projection.includes('32632') || center[0] > 1000) {
          const converted = utmToLatLng(center[0], center[1]);
          lat = converted.lat;
          lon = converted.lon;
        } else {
          if (center[0] >= 5.0 && center[0] <= 15.0) {
            lon = center[0];
            lat = center[1];
          } else {
            lat = center[0];
            lon = center[1];
          }
        }
        
        // KORREKTUR: Bei TIM-online ignorieren wir den rohen, unveränderten rawZoom-Wert komplett,
        // da er dort ein interner Index (0-14) ist und kein Google-Zoomlevel. Wir nutzen immer scaleToZoom.
        const zoom = isTim ? scaleToZoom(scale) : ((res.rawZoom !== undefined && res.rawZoom !== null) ? Math.round(res.rawZoom) : scaleToZoom(scale));
        return { lat, lon, zoom };
      }
      return null;
    }

    if (isApple) {
      return getAppleCoords();
    }

    return null;
  }

  // --- Redirection Handler ---
  let timLabelEnabled = false;
  chrome.storage.sync.get({ timLabel: false }, (items) => {
    timLabelEnabled = items.timLabel;
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.timLabel) {
      timLabelEnabled = changes.timLabel.newValue;
    }
  });

  function redirectTo(target) {
    const coords = getCoords();
    if (!coords) {
      alert("Fehler: Kartenkoordinaten konnten nicht ausgelesen werden. Bitte bewege die Karte kurz und versuche es erneut.");
      return;
    }

    const { lat, lon, zoom } = coords;
    let url = '';

    const validZoom = (typeof zoom === 'number' && !isNaN(zoom)) ? Math.max(1, Math.min(21, Math.round(zoom))) : 15;

    if (target === 'google') {
      url = `https://www.google.de/maps/@${lat},${lon},${validZoom}z`;
    } else if (target === 'tim') {
      const utmCoords = latLngToUtm(lat, lon);
      url = `https://www.tim-online.nrw.de/tim-online2/?center=${utmCoords.easting},${utmCoords.northing}&scale=${zoomToTimScale(validZoom)}`;
      if (timLabelEnabled) {
        url += `&text=Google+Maps+Position`;
      }
    } else if (target === 'apple') {
      // Unbenutzter Code beibehalten um Löschverbot zu erfüllen
      const latSpan = (360 / Math.pow(2, validZoom + 1)).toFixed(6);  
      const lonSpan = (360 / Math.pow(2, validZoom)).toFixed(6);       
      
      // KORREKTUR: Absolut robuster und fehlerfreier Standard-Link für Apple Maps Web & Desktop Apps
      url = `https://maps.apple.com/?ll=${lat},${lon}&z=${validZoom}`;
    }

    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  }

  // --- SVG Icons ---
  const googleIcon = `<svg viewBox="0 0 24 24" width="20" height="20"><path fill="#4285F4" d="M12.5 3c-4.1 0-7.5 3.4-7.5 7.5 0 5.2 6.6 11.5 6.9 11.8.3.3.8.3 1.1 0 .3-.3 6.9-6.6 6.9-11.8 0-4.1-3.4-7.5-7.5-7.5zm0 10c-1.4 0-2.5-1.1-2.5-2.5S11.1 8 12.5 8s2.5 1.1 2.5 2.5-1.1 2.5-2.5 2.5z"/></svg>`;
  const appleIcon = `<svg viewBox="0 0 24 24" width="20" height="20"><path fill="#007AFF" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z"/></svg>`;
  const timIcon = `<svg viewBox="0 0 24 24" width="20" height="20"><path fill="#E65100" d="M12 2L2 22h20L12 2zm0 4l6.5 11h-13L12 6z"/></svg>`;

  // --- UI Creation ---
  function initWidget() {
    if (window.location.hostname.includes('tim-online.nrw.de')) {
      return; 
    }

    if (document.getElementById('mapjump-widget')) return;

    const widget = document.createElement('div');
    widget.id = 'mapjump-widget';
    widget.className = 'mapjump-glass';
    
    const handle = document.createElement('div');
    handle.className = 'mapjump-handle';
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("fill", "currentColor");
    path.setAttribute("d", "M9 3H11V5H9V3M13 3H15V5H13V3M9 7H11V9H9V7M13 7H15V9H13V7M9 11H11V13H9V11M13 11H15V13H13V11M9 15H11V17H9V15M13 15H15V17H13V15M9 19H11V21H9V19M13 19H15V21H13V19Z");
    svg.appendChild(path);
    handle.appendChild(svg);
    widget.appendChild(handle);

    const btnContainer = document.createElement('div');
    btnContainer.className = 'mapjump-buttons';

    function addButton(target, iconHtml, label) {
    const btn = document.createElement('button');
    btn.className = 'mapjump-btn';
    
    // Sicherere Alternative zu innerHTML für SVG-Strings:
    const parser = new DOMParser();
    const doc = parser.parseFromString(iconHtml, "image/svg+xml");
    btn.appendChild(doc.documentElement);

    const tooltip = document.createElement('span');
    tooltip.className = 'mapjump-tooltip';
    tooltip.textContent = label;
    btn.appendChild(tooltip);

      btn.addEventListener('click', () => {
        btn.classList.add('mapjump-loading');
        setTimeout(() => {
          redirectTo(target);
          btn.classList.remove('mapjump-loading');
        }, 50);
      });

      btnContainer.appendChild(btn);
    }

    if (isGoogle) {
      addButton('tim', timIcon, 'Zu TIM-online NRW');
      addButton('apple', appleIcon, 'Zu Apple Maps');
    } else if (isTim) {
      addButton('google', googleIcon, 'Zu Google Maps');
      addButton('apple', appleIcon, 'Zu Apple Maps');
    } else if (isApple) {
      addButton('google', googleIcon, 'Zu Google Maps');
      addButton('tim', timIcon, 'Zu TIM-online NRW');
    }

    widget.appendChild(btnContainer);

    let isDragging = false;
    let startX = 0, startY = 0;
    let initialX = 0, initialY = 0;

    const storageKey = `mapjump_pos_${isGoogle ? 'google' : isTim ? 'tim' : 'apple'}`;

    chrome.storage.local.get([storageKey], (res) => {
      if (res[storageKey]) {
        widget.style.left = res[storageKey].left;
        widget.style.top = res[storageKey].top;
      } else {
        if (isGoogle) {
          widget.style.left = '420px';
          widget.style.top = '12px';
        } else if (isTim) {
          widget.style.right = '16px';
          widget.style.top = '70px';
        } else if (isApple) {
          widget.style.right = '60px';
          widget.style.top = '16px';
        }
      }
      document.body.appendChild(widget);
    });

    handle.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      
      const rect = widget.getBoundingClientRect();
      initialX = rect.left;
      initialY = rect.top;
      
      widget.classList.add('mapjump-dragging');
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
      e.preventDefault();
    });

    function onMouseMove(e) {
      if (!isDragging) return;
      
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      
      let newLeft = initialX + deltaX;
      let newTop = initialY + deltaY;
      
      const rect = widget.getBoundingClientRect();
      newLeft = Math.max(0, Math.min(window.innerWidth - rect.width, newLeft));
      newTop = Math.max(0, Math.min(window.innerHeight - rect.height, newTop));
      
      widget.style.left = `${newLeft}px`;
      widget.style.top = `${newTop}px`;
      widget.style.right = 'auto'; 
    }

    function onMouseUp() {
      if (!isDragging) return;
      isDragging = false;
      widget.classList.remove('mapjump-dragging');
      
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      
      const pos = {
        left: widget.style.left,
        top: widget.style.top
      };
      chrome.storage.local.set({ [storageKey]: pos });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWidget);
  } else {
    initWidget();
  }

  setInterval(() => {
    if (!document.getElementById('mapjump-widget')) {
      initWidget();
    }
  }, 3000);

})();