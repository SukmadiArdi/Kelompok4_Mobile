import { HiddenGem } from '../../types';

export interface LeafletUserLocation {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  address?: string | null;
}

export interface LeafletMapConfig {
  gems: HiddenGem[];
  selectedGemId: string | null;
  userLocation?: LeafletUserLocation | null;
  nearestGemId?: string | null;
  recommendedGemIds?: string[];
  distanceMap?: Record<string, string>;
  mapType?: 'streets' | 'satellite';
  center?: [number, number];
  zoom?: number;
  fitAllOnLoad?: boolean;
}

export function generateLeafletHtml(config: LeafletMapConfig): string {
  const {
    gems,
    selectedGemId,
    userLocation = null,
    nearestGemId = null,
    recommendedGemIds = [],
    distanceMap = {},
    mapType = 'streets',
    center = [-2.5, 118.0],
    zoom = 5,
    fitAllOnLoad = true,
  } = config;

  const recommendedSet = new Set(recommendedGemIds);

  const serializedGems = JSON.stringify(
    gems.map((g) => ({
      id: g.id,
      name: g.name,
      category: g.category,
      city: g.city,
      province: g.province,
      difficulty: g.difficulty,
      rating: g.rating,
      image: g.image,
      activities: g.activities ?? [],
      lat: g.mapCoords?.lat ?? -6.2,
      lng: g.mapCoords?.lng ?? 106.8,
      isNearest: g.id === nearestGemId,
      isRecommended: recommendedSet.has(g.id),
      distanceLabel: distanceMap[g.id] ?? null,
    }))
  );

  const serializedUserLocation = JSON.stringify(userLocation);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map {
      width: 100%;
      height: 100%;
      background: #E2E8F0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      touch-action: none;
      -webkit-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
      overflow: hidden;
    }

    /* User GPS Marker (Blue Pulsing Dot) */
    .user-pin-wrapper {
      position: relative;
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .user-pin-pulse {
      position: absolute;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: rgba(37, 99, 235, 0.28);
      border: 2px solid rgba(37, 99, 235, 0.45);
      animation: userPulse 1.9s ease-out infinite;
    }
    .user-pin-core {
      position: relative;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #2563EB;
      border: 3px solid #FFFFFF;
      box-shadow: 0 2px 8px rgba(37, 99, 235, 0.6);
      z-index: 2;
    }
    @keyframes userPulse {
      0% { transform: scale(0.65); opacity: 0.95; }
      100% { transform: scale(1.45); opacity: 0; }
    }

    /* Tourism Gem Marker */
    .gem-marker-wrap {
      position: relative;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .gem-marker-pin {
      width: 32px;
      height: 32px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #FFFFFF;
      font-size: 14px;
      font-weight: bold;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35);
      cursor: pointer;
      transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .gem-marker-pin:hover {
      transform: scale(1.16);
      box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45);
    }
    .gem-marker-pin.active {
      transform: scale(1.28);
      border-color: #1E293B;
      box-shadow: 0 0 0 4px rgba(217, 83, 56, 0.45), 0 8px 18px rgba(0, 0, 0, 0.4);
    }
    .gem-marker-pin.nearest {
      box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.55), 0 5px 12px rgba(0, 0, 0, 0.35);
    }
    .gem-badge-tag {
      position: absolute;
      top: -4px;
      right: -4px;
      width: 16px;
      height: 16px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 9px;
      font-weight: 800;
      color: #FFFFFF;
      border: 1.5px solid #FFFFFF;
      box-shadow: 0 2px 4px rgba(0,0,0,0.25);
      z-index: 3;
    }
    .gem-badge-nearest { background: #10B981; }
    .gem-badge-rec { background: #F59E0B; }

    /* Map Legend Overlay */
    .map-legend {
      position: fixed;
      left: 10px;
      bottom: 10px;
      z-index: 900;
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(255, 255, 255, 0.94);
      padding: 5px 10px;
      border-radius: 12px;
      border: 1px solid #E2E8F0;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.14);
      font-size: 10px;
      font-weight: 700;
      color: #334155;
      pointer-events: none;
    }
    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .legend-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
    }

    /* Popup Styling */
    .leaflet-popup-content-wrapper {
      border-radius: 14px;
      padding: 0;
      overflow: hidden;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
    }
    .leaflet-popup-content {
      margin: 0 !important;
      line-height: 1.35;
    }
    .popup-card {
      width: 224px;
      overflow: hidden;
    }
    .popup-img {
      width: 100%;
      height: 100px;
      object-fit: cover;
      display: block;
    }
    .popup-body {
      padding: 10px 12px;
    }
    .popup-badges-row {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-bottom: 5px;
    }
    .popup-badge {
      display: inline-block;
      font-size: 9px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .popup-badge-mudah { background: #E8F5EE; color: #1B4931; }
    .popup-badge-sedang { background: #FEF3C7; color: #B45309; }
    .popup-badge-menantang { background: #FEE2E2; color: #B91C1C; }
    .popup-badge-nearest { background: #D1FAE5; color: #065F46; }
    .popup-badge-rec { background: #FEF3C7; color: #92400E; }
    .popup-badge-act { background: #EFF6FF; color: #1D4ED8; text-transform: none; }

    .popup-title {
      font-size: 13px;
      font-weight: 800;
      color: #1E293B;
      margin-bottom: 3px;
      line-height: 1.25;
    }
    .popup-loc {
      font-size: 11px;
      color: #64748B;
      margin-bottom: 4px;
    }
    .popup-dist {
      font-size: 11px;
      font-weight: 700;
      color: #059669;
      margin-bottom: 8px;
    }
    .popup-btn {
      display: block;
      width: 100%;
      text-align: center;
      background: #D95338;
      color: #FFFFFF !important;
      text-decoration: none;
      padding: 6px 0;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      border: none;
    }
    .user-popup-box {
      padding: 10px 12px;
      width: 210px;
    }
    .user-popup-tag {
      font-size: 9px;
      font-weight: 800;
      color: #1D4ED8;
      background: #DBEAFE;
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      margin-bottom: 4px;
      text-transform: uppercase;
    }
    .user-popup-title {
      font-size: 12.5px;
      font-weight: 800;
      color: #0F172A;
      margin-bottom: 3px;
    }
    .user-popup-desc {
      font-size: 11px;
      color: #475569;
      line-height: 1.35;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <div class="map-legend">
    <span class="legend-item"><span class="legend-dot" style="background:#2563EB;"></span>Anda</span>
    <span class="legend-item"><span class="legend-dot" style="background:#10B981;"></span>Terdekat</span>
    <span class="legend-item"><span class="legend-dot" style="background:#F59E0B;"></span>Rekomendasi</span>
  </div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
  <script>
    const gemsData = ${serializedGems};
    const userLoc = ${serializedUserLocation};
    let initialSelectedId = ${JSON.stringify(selectedGemId)};
    const isSatellite = ${mapType === 'satellite' ? 'true' : 'false'};
    const fitAllOnLoad = ${fitAllOnLoad ? 'true' : 'false'};

    const map = L.map('map', {
      zoomControl: false,
      attributionControl: false,
      dragging: true,
      touchZoom: true,
      tap: false,
      scrollWheelZoom: true,
      inertia: true,
      inertiaDeceleration: 2500,
      inertiaMaxSpeed: 2500,
    }).setView([${center[0]}, ${center[1]}], ${zoom});

    if (isSatellite) {
      L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      }).addTo(map);
    } else {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);
    }

    const markersMap = {};
    let userMarker = null;
    let userAccuracyCircle = null;
    const activeRouteLayer = L.layerGroup().addTo(map);
    let lastRouteBounds = null;

    function getCategoryColor(cat) {
      if (cat === 'Pantai' || cat === 'Pantai Sunyi') return '#0EA5E9';
      if (cat === 'Pegunungan') return '#7C3AED';
      if (cat === 'Air Terjun') return '#0284C7';
      if (cat === 'Kampung Adat') return '#D95338';
      if (cat === 'Bukit' || cat === 'Tebing & Sunrise') return '#F59E0B';
      if (cat === 'Hutan & Lembah') return '#10B981';
      return '#D95338';
    }

    function getCategoryEmoji(cat) {
      if (cat === 'Pantai' || cat === 'Pantai Sunyi') return '🏖️';
      if (cat === 'Pegunungan') return '⛰️';
      if (cat === 'Air Terjun') return '💧';
      if (cat === 'Kampung Adat') return '🏡';
      if (cat === 'Bukit' || cat === 'Tebing & Sunrise') return '🌄';
      return '🌲';
    }

    function escapeHtml(text) {
      return String(text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function notifySelect(gemId) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SELECT_GEM', id: gemId }));
      }
      if (window.parent && window.parent.postMessage) {
        window.parent.postMessage({ type: 'SELECT_GEM', id: gemId }, '*');
      }
    }

    // 1. Render & Live-Update Titik Lokasi Pengguna (Blue Pulsing Dot + Accuracy Ring)
    function upsertUserLocation(loc) {
      if (!loc || typeof loc.latitude !== 'number' || typeof loc.longitude !== 'number') {
        return;
      }
      const latLng = [loc.latitude, loc.longitude];
      const accRadius = typeof loc.accuracy === 'number' && loc.accuracy > 0
        ? Math.min(Math.max(loc.accuracy, 20), 500)
        : 50;

      const userAddrText = loc.address
        ? escapeHtml(loc.address)
        : loc.latitude.toFixed(5) + ', ' + loc.longitude.toFixed(5);
      const accText = typeof loc.accuracy === 'number'
        ? 'Akurasi GPS: ±' + loc.accuracy.toFixed(1) + ' m'
        : 'Titik GPS perangkat Anda';
      const popupHtml = \`
        <div class="user-popup-box">
          <div class="user-popup-tag">📍 Posisi Live Anda</div>
          <div class="user-popup-title">Lokasi Anda Saat Ini</div>
          <div class="user-popup-desc">\${userAddrText}<br/><strong>\${accText}</strong></div>
        </div>
      \`;

      if (userAccuracyCircle) {
        userAccuracyCircle.setLatLng(latLng);
        userAccuracyCircle.setRadius(accRadius);
      } else {
        userAccuracyCircle = L.circle(latLng, {
          radius: accRadius,
          color: '#2563EB',
          weight: 1.5,
          fillColor: '#3B82F6',
          fillOpacity: 0.14,
        }).addTo(map);
      }

      if (userMarker) {
        userMarker.setLatLng(latLng);
        userMarker.setPopupContent(popupHtml);
      } else {
        const userIcon = L.divIcon({
          className: 'user-div-icon',
          html: '<div class="user-pin-wrapper"><div class="user-pin-pulse"></div><div class="user-pin-core"></div></div>',
          iconSize: [40, 40],
          iconAnchor: [20, 20],
          popupAnchor: [0, -16],
        });

        userMarker = L.marker(latLng, {
          icon: userIcon,
          zIndexOffset: 1000,
        }).addTo(map);
        userMarker.bindPopup(popupHtml);
      }
    }

    function drawRouteOnMap(routeData, shouldFit) {
      activeRouteLayer.clearLayers();
      lastRouteBounds = null;
      if (!routeData || !Array.isArray(routeData.coordinates) || routeData.coordinates.length < 2) {
        return;
      }
      var coords = routeData.coordinates;
      var isRoad = !!routeData.isRoadRoute;

      if (isRoad) {
        // White casing underneath blue Google-Maps-style route line
        L.polyline(coords, {
          color: '#FFFFFF',
          weight: 8,
          opacity: 0.9,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(activeRouteLayer);

        var mainLine = L.polyline(coords, {
          color: '#2563EB',
          weight: 4.5,
          opacity: 0.95,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(activeRouteLayer);

        lastRouteBounds = mainLine.getBounds();
      } else {
        var dashedLine = L.polyline(coords, {
          color: '#64748B',
          weight: 3,
          opacity: 0.8,
          dashArray: '8, 8',
          lineCap: 'round',
        }).addTo(activeRouteLayer);

        lastRouteBounds = dashedLine.getBounds();
      }

      if (shouldFit && lastRouteBounds && lastRouteBounds.isValid()) {
        map.fitBounds(lastRouteBounds, { padding: [44, 44], maxZoom: 15 });
      }
    }

    if (userLoc) {
      upsertUserLocation(userLoc);
    }

    // 2. Render Semua Marker Lokasi Wisata Sesuai Jenis/Filter yang Dicari
    gemsData.forEach((gem) => {
      const pinColor = getCategoryColor(gem.category);
      const isSelected = gem.id === initialSelectedId;
      const emoji = getCategoryEmoji(gem.category);

      let badgeHtml = '';
      if (gem.isNearest) {
        badgeHtml = '<span class="gem-badge-tag gem-badge-nearest" title="Terdekat">✓</span>';
      } else if (gem.isRecommended) {
        badgeHtml = '<span class="gem-badge-tag gem-badge-rec" title="Rekomendasi">★</span>';
      }

      const iconHtml = \`
        <div class="gem-marker-wrap">
          <div id="pin-\${gem.id}" class="gem-marker-pin \${isSelected ? 'active' : ''} \${gem.isNearest ? 'nearest' : ''}" style="background-color: \${pinColor};">
            <span>\${emoji}</span>
          </div>
          \${badgeHtml}
        </div>
      \`;

      const customIcon = L.divIcon({
        className: 'gem-div-icon',
        html: iconHtml,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -20]
      });

      const marker = L.marker([gem.lat, gem.lng], { icon: customIcon }).addTo(map);

      const diffClass = gem.difficulty === 'Mudah' ? 'popup-badge-mudah' : (gem.difficulty === 'Sedang' ? 'popup-badge-sedang' : 'popup-badge-menantang');
      const nearestBadge = gem.isNearest ? '<span class="popup-badge popup-badge-nearest">📍 Terdekat</span>' : '';
      const recBadge = gem.isRecommended ? '<span class="popup-badge popup-badge-rec">⭐ Rekomendasi</span>' : '';
      const actsHtml = Array.isArray(gem.activities) && gem.activities.length > 0
        ? '<div class="popup-badges-row">' + gem.activities.slice(0, 3).map(function(a) {
            return '<span class="popup-badge popup-badge-act">' + escapeHtml(a) + '</span>';
          }).join('') + '</div>'
        : '';
      const distLine = gem.distanceLabel ? '<div class="popup-dist">🧭 ' + escapeHtml(gem.distanceLabel) + ' dari lokasi Anda</div>' : '';

      const popupContent = \`
        <div class="popup-card">
          <img src="\${gem.image}" class="popup-img" alt="\${escapeHtml(gem.name)}" />
          <div class="popup-body">
            <div class="popup-badges-row">
              <span class="popup-badge \${diffClass}">\${escapeHtml(gem.category)}</span>
              \${nearestBadge}
              \${recBadge}
            </div>
            <div class="popup-title">\${escapeHtml(gem.name)}</div>
            <div class="popup-loc">📍 \${escapeHtml(gem.city)}, \${escapeHtml(gem.province)} • ★ \${Number(gem.rating || 0).toFixed(1)}</div>
            \${actsHtml}
            \${distLine}
            <button class="popup-btn" onclick="notifySelect('\${gem.id}')">Pilih Destinasi</button>
          </div>
        </div>
      \`;

      marker.bindPopup(popupContent);

      marker.on('click', () => {
        updateActivePin(gem.id);
        notifySelect(gem.id);
      });

      markersMap[gem.id] = marker;
    });

    function updateActivePin(gemId) {
      Object.keys(markersMap).forEach((id) => {
        const el = document.getElementById('pin-' + id);
        if (el) {
          if (id === gemId) {
            el.classList.add('active');
          } else {
            el.classList.remove('active');
          }
        }
      });
    }

    function fitAllMarkers(includeUser) {
      var list = Object.values(markersMap);
      if (includeUser && userMarker) {
        list.push(userMarker);
      }
      if (list.length > 0) {
        var group = L.featureGroup(list);
        if (group.getBounds().isValid()) {
          map.fitBounds(group.getBounds(), { padding: [36, 36], maxZoom: 12 });
          return;
        }
      }
      if (userMarker) {
        map.setView(userMarker.getLatLng(), 13);
        return;
      }
      map.flyTo([-2.5, 118.0], 5, { duration: 0.9 });
    }

    // Tampilkan semua marker wisata + titik pengguna sekaligus saat muat awal / ganti filter
    if (fitAllOnLoad) {
      fitAllMarkers(true);
    } else if (initialSelectedId && markersMap[initialSelectedId]) {
      const selected = gemsData.find((g) => g.id === initialSelectedId);
      if (selected) {
        map.setView([selected.lat, selected.lng], 9);
      }
    }

    function handleIncomingMapMessage(data) {
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch (e) {}
      }
      if (!data || typeof data !== 'object') return;

      if (data.type === 'FOCUS_GEM' && data.id) {
        var gem = gemsData.find(function(g) { return g.id === data.id; });
        if (gem) {
          updateActivePin(gem.id);
          map.flyTo([gem.lat, gem.lng], 11, { duration: 0.9 });
          if (markersMap[gem.id]) {
            markersMap[gem.id].openPopup();
          }
        }
      } else if (data.type === 'CENTER_USER') {
        if (userMarker) {
          map.flyTo(userMarker.getLatLng(), 14, { duration: 0.9 });
          userMarker.openPopup();
        }
      } else if (data.type === 'UPDATE_USER_LOCATION' && data.location) {
        upsertUserLocation(data.location);
      } else if (data.type === 'DRAW_ROUTE') {
        drawRouteOnMap(data.route, !!data.fitRoute);
      } else if (data.type === 'CLEAR_ROUTE') {
        activeRouteLayer.clearLayers();
        lastRouteBounds = null;
      } else if (data.type === 'FIT_ROUTE') {
        if (lastRouteBounds && lastRouteBounds.isValid()) {
          map.fitBounds(lastRouteBounds, { padding: [44, 44], maxZoom: 15 });
        }
      } else if (data.type === 'FIT_ALL') {
        fitAllMarkers(true);
      } else if (data.type === 'RESET_VIEW' || data.type === 'CENTER_TO') {
        if (data.lat && data.lng) {
          map.flyTo([data.lat, data.lng], data.zoom || 10, { duration: 0.9 });
          if (data.id && markersMap[data.id]) {
            updateActivePin(data.id);
            markersMap[data.id].openPopup();
          }
        } else {
          fitAllMarkers(true);
        }
      } else if (data.type === 'PAN_BY') {
        map.panBy([data.x || 0, data.y || 0], { animate: true, duration: 0.3 });
      } else if (data.type === 'ZOOM_IN') {
        map.zoomIn();
      } else if (data.type === 'ZOOM_OUT') {
        map.zoomOut();
      }
    }

    window.handleIncomingMapMessage = handleIncomingMapMessage;

    window.addEventListener('message', function(event) {
      handleIncomingMapMessage(event.data);
    });
    document.addEventListener('message', function(event) {
      handleIncomingMapMessage(event.data);
    });
  </script>
</body>
</html>`;
}
