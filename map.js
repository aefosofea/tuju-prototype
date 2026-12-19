// Enjin Peta Sebenar Seluruh Malaysia TuJu+ (Leaflet + CartoDB Dark Matter)
window.TujuMap = (function () {
  let map = null;
  let baseLayer = null;
  let labelOverlay = null;
  let currentStyle = "buildings";
  let userMarker = null;
  let pickBanner = null;
  let pickMode = false;
  let onPinClickCb = null;
  let onMapPickCb = null;

  const layers = {
    cameras: true,
    hazards: true,
    community: true,
    rr: true
  };

  let groups = {};
  let userPos = { lat: 3.1342, lng: 101.6861 };
  let contactTickTimer = null;
  let contactTick = 0;
  let activeContacts = [];

  function init(containerEl, callbacks = {}) {
    onPinClickCb = callbacks.onPinClick || null;
    onMapPickCb = callbacks.onMapPick || null;

    if (typeof L === "undefined") {
      containerEl.innerHTML =
        '<div style="padding:40px;text-align:center;color:#94a3b8;">Gagal memuatkan pustaka peta Leaflet. Sila semak sambungan internet anda.</div>';
      return;
    }

    const start = window.TUJU_DATA.userStart;
    userPos = { lat: start.lat, lng: start.lng };

    map = L.map(containerEl, {
      center: [userPos.lat, userPos.lng],
      zoom: 16,
      zoomControl: false,
      attributionControl: false
    });

    setBaseStyle("buildings");

    groups = {
      routes: L.layerGroup().addTo(map),
      hazards: L.layerGroup().addTo(map),
      rr: L.layerGroup().addTo(map),
      cameras: L.layerGroup().addTo(map),
      community: L.layerGroup().addTo(map),
      contacts: L.layerGroup().addTo(map),
      search: L.layerGroup().addTo(map)
    };

    userMarker = L.marker([userPos.lat, userPos.lng], {
      icon: L.divIcon({
        className: "",
        html: '<div class="tuju-user-puck"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      }),
      zIndexOffset: 900
    }).addTo(map);

    map.on("click", (e) => {
      if (pickMode && onMapPickCb) {
        enablePickMode(false);
        onMapPickCb({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    });

    window.addEventListener("resize", () => {
      setTimeout(() => map && map.invalidateSize(), 150);
    });

    setTimeout(() => map && map.invalidateSize(), 250);
    refreshAllMarkers();
  }

  function isLocalProxy() {
    return window.location.protocol.startsWith("http") && window.location.port === "8765";
  }

  function getTileUrl(style) {
    if (isLocalProxy()) {
      if (style === "buildings") return "/tiles/street/{z}/{x}/{y}.png";
      return `/tiles/${style}/{z}/{x}/{y}.png`;
    }
    if (style === "street" || style === "buildings") {
      return "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
    }
    if (style === "sat") return "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
    return "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png";
  }

  function setBaseStyle(style) {
    if (!map) return;
    currentStyle = style || "buildings";
    if (baseLayer) map.removeLayer(baseLayer);
    if (labelOverlay) {
      map.removeLayer(labelOverlay);
      labelOverlay = null;
    }

    baseLayer = L.tileLayer(getTileUrl(currentStyle), {
      maxZoom: 19,
      className: currentStyle === "buildings" ? "osm-dark-tiles" : ""
    }).addTo(map);
    baseLayer.bringToBack();

    if (currentStyle === "sat") {
      const labelUrl = isLocalProxy()
        ? "/tiles/labels/{z}/{x}/{y}.png"
        : "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}";
      labelOverlay = L.tileLayer(labelUrl, { maxZoom: 19 }).addTo(map);
    }
  }

  function makePinIcon(emoji, bg, extraHtml = "") {
    return L.divIcon({
      className: "",
      html: `<div class="tuju-pin" style="background:${bg};">${emoji}${extraHtml}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
  }

  function refreshAllMarkers() {
    if (!map) return;
    const DATA = window.TUJU_DATA;

    // Banjir & Penutupan Jalan
    groups.hazards.clearLayers();
    if (layers.hazards) {
      DATA.hazards.forEach((h) => {
        if (!h.active) return;
        const isFlood = h.kind === "flood";
        L.circle([h.lat, h.lng], {
          radius: h.radiusMeters || 650,
          color: isFlood ? "#22d3ee" : "#ef4444",
          fillColor: isFlood ? "#06b6d4" : "#dc2626",
          fillOpacity: 0.28,
          weight: 2,
          dashArray: isFlood ? "6 4" : null
        }).addTo(groups.hazards);

        const m = L.marker([h.lat, h.lng], {
          icon: makePinIcon(isFlood ? "🌊" : "🚧", isFlood ? "#0891b2" : "#dc2626")
        }).addTo(groups.hazards);
        m.on("click", () => onPinClickCb && onPinClickCb("hazard", h));
      });
    }

    // R&R
    groups.rr.clearLayers();
    if (layers.rr) {
      DATA.rrStops.forEach((rr) => {
        const m = L.marker([rr.lat, rr.lng], {
          icon: makePinIcon("⛽", "#1e40af")
        }).addTo(groups.rr);
        m.on("click", () => onPinClickCb && onPinClickCb("rr", rr));
      });
    }

    // Kamera Had Laju & CCTV
    groups.cameras.clearLayers();
    if (layers.cameras) {
      DATA.speedCameras.forEach((cam) => {
        const icon = cam.type === "awas" ? "📸" : cam.type === "mobile" ? "🚓" : "📹";
        const bg = cam.type === "awas" ? "#f59e0b" : cam.type === "mobile" ? "#ef4444" : "#3b82f6";
        const extra = cam.limit ? `<span class="pin-limit">${cam.limit}</span>` : "";
        const m = L.marker([cam.lat, cam.lng], {
          icon: makePinIcon(icon, bg, extra)
        }).addTo(groups.cameras);
        m.on("click", () => onPinClickCb && onPinClickCb("camera", cam));
      });
    }

    // Laporan Komuniti
    groups.community.clearLayers();
    if (layers.community) {
      DATA.communityReports.forEach((rep) => {
        const bg =
          rep.category === "accident"
            ? "#dc2626"
            : rep.category === "pothole"
            ? "#9333ea"
            : rep.category === "traffic"
            ? "#ea580c"
            : "#0284c7";
        const m = L.marker([rep.lat, rep.lng], {
          icon: makePinIcon(rep.icon, bg)
        }).addTo(groups.community);
        m.on("click", () => onPinClickCb && onPinClickCb("report", rep));
      });
    }
  }

  function setRoutes(routesList) {
    if (!map) return;
    groups.routes.clearLayers();
    if (!routesList || !routesList.length) return;

    const ordered = [...routesList].sort((a, b) => (a.selected === b.selected ? 0 : a.selected ? 1 : -1));
    let selectedBounds = null;

    ordered.forEach(({ route, selected }) => {
      if (!route.coords || !route.coords.length) return;
      const latlngs = route.coords;

      if (selected) {
        L.polyline(latlngs, {
          color: route.isSmart ? "#10b981" : "#38bdf8",
          weight: 10,
          opacity: 0.3
        }).addTo(groups.routes);

        const mainLine = L.polyline(latlngs, {
          color: route.isSmart ? "#10b981" : "#38bdf8",
          weight: 5,
          opacity: 0.95
        }).addTo(groups.routes);

        selectedBounds = mainLine.getBounds();

        const end = latlngs[latlngs.length - 1];
        L.marker(end, {
          icon: makePinIcon("🏁", "#10b981"),
          zIndexOffset: 700
        }).addTo(groups.routes);
      } else {
        L.polyline(latlngs, {
          color: "#f59e0b",
          weight: 4,
          opacity: 0.65,
          dashArray: "8 8"
        }).addTo(groups.routes);
      }
    });

    if (selectedBounds && selectedBounds.isValid()) {
      map.fitBounds(selectedBounds, { padding: [70, 70] });
    }
  }

  function setUserPos(lat, lng) {
    userPos = { lat, lng };
    if (userMarker) userMarker.setLatLng([lat, lng]);
  }

  function centerOn(lat, lng, zoomVal) {
    if (!map) return;
    map.setView([lat, lng], zoomVal || Math.max(map.getZoom(), 13), { animate: true });
  }

  function recenter() {
    centerOn(userPos.lat, userPos.lng, 13);
  }

  function zoomIn() {
    map && map.zoomIn();
  }

  function zoomOut() {
    map && map.zoomOut();
  }

  function invalidate() {
    map && map.invalidateSize();
  }

  function setLayer(name, enabled) {
    layers[name] = enabled;
    refreshAllMarkers();
  }

  function setSearchedPlace(place) {
    if (!map) return;
    groups.search.clearLayers();
    if (!place) return;

    const safeName = String(place.name || "Lokasi")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const shortName = safeName.length > 26 ? safeName.slice(0, 24) + "…" : safeName;

    const m = L.marker([place.lat, place.lng], {
      icon: L.divIcon({
        className: "",
        html: `<div class="tuju-search-pin">
                 <div class="tuju-search-pin-badge">${shortName}</div>
                 <div class="tuju-search-pin-dot">${place.icon || "📍"}</div>
               </div>`,
        iconSize: [160, 62],
        iconAnchor: [80, 45]
      }),
      zIndexOffset: 850
    }).addTo(groups.search);

    m.on("click", () => onPinClickCb && onPinClickCb("searched", place));
  }

  function setSharedContacts(list) {
    activeContacts = list || [];
    renderContacts();
    clearInterval(contactTickTimer);
    if (activeContacts.length) {
      contactTickTimer = setInterval(() => {
        contactTick++;
        renderContacts();
      }, 1600);
    }
  }

  function renderContacts() {
    if (!map) return;
    groups.contacts.clearLayers();
    activeContacts.forEach((c, idx) => {
      const dLat = Math.sin(contactTick * 0.4 + idx) * 0.0012;
      const dLng = Math.cos(contactTick * 0.4 + idx) * 0.0012;
      const m = L.marker([c.lat + dLat, c.lng + dLng], {
        icon: L.divIcon({
          className: "",
          html: `<div class="tuju-pin" style="background:${c.color};font-weight:900;font-size:12px;">${c.avatar}</div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15]
        })
      }).addTo(groups.contacts);
      m.on("click", () => onPinClickCb && onPinClickCb("contact", c));
    });
  }

  function enablePickMode(enabled) {
    pickMode = enabled;
    const container = map && map.getContainer();
    if (container) container.style.cursor = enabled ? "crosshair" : "";
    if (pickBanner) {
      pickBanner.remove();
      pickBanner = null;
    }
    if (enabled) {
      pickBanner = document.createElement("div");
      pickBanner.className = "pick-mode-banner";
      pickBanner.textContent = "📍 Ketik mana-mana lokasi di peta Malaysia untuk letak laporan";
      document.getElementById("appShell").appendChild(pickBanner);
    }
  }

  return {
    init,
    zoomIn,
    zoomOut,
    recenter,
    centerOn,
    invalidate,
    setLayer,
    setBaseStyle,
    setRoutes,
    setUserPos,
    setSharedContacts,
    setSearchedPlace,
    enablePickMode,
    refreshAllMarkers
  };
})();
