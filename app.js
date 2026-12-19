(function () {
  const DATA = window.TUJU_DATA;
  const MAP = window.TujuMap;
  const VOICE = window.TujuVoice;

  const state = {
    origin: { lat: DATA.userStart.lat, lng: DATA.userStart.lng, label: DATA.userStart.label },
    currentDestPlace: null,
    computedRoutes: [],
    selectedRouteId: null,
    isNavigating: false,
    navTimer: null,
    navProgress: 0,
    navSpeedMultiplier: 1,
    currentStepIdx: -1,
    activeShareIds: [],
    shareDuration: "Sepanjang Perjalanan",
    pendingReportPos: null,
    layers: { cameras: true, hazards: true, community: true },
    searchCat: "all",
    recentSearches: loadRecentSearches(),
    remoteSearchResults: [],
    isSearchingRemote: false,
    feedbackList: loadFeedback()
  };

  let searchDebounce = null;

  function loadRecentSearches() {
    try {
      const raw = localStorage.getItem("tuju_plus_recent_places_my");
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return ["my_klcc", "my_penang", "my_jb"];
  }

  function saveRecentSearches(ids) {
    try {
      localStorage.setItem("tuju_plus_recent_places_my", JSON.stringify(ids.slice(0, 6)));
    } catch (_) {}
  }

  function loadFeedback() {
    try {
      const raw = localStorage.getItem("tuju_plus_feedback");
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return [
      {
        id: "fb_init",
        rating: 5,
        category: "Pujian",
        comment: "Bagus! Boleh cari semua tempat di seluruh Malaysia dengan amaran banjir & kamera AWAS.",
        date: "Hari ini"
      }
    ];
  }

  function saveFeedback(list) {
    try {
      localStorage.setItem("tuju_plus_feedback", JSON.stringify(list));
    } catch (_) {}
  }

  function showToast(msg) {
    const el = document.getElementById("appToast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 3000);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function openSheet(title, htmlContent) {
    document.getElementById("sheetTitle").textContent = title;
    document.getElementById("sheetBody").innerHTML = htmlContent;
    document.getElementById("sheetBackdrop").classList.remove("hidden");
    document.getElementById("bottomSheet").classList.remove("hidden");
  }

  function closeSheet() {
    document.getElementById("sheetBackdrop").classList.add("hidden");
    document.getElementById("bottomSheet").classList.add("hidden");
  }

  function updateTrafficBadge() {
    const count = DATA.communityReports.length + DATA.hazards.filter((h) => h.active).length;
    document.getElementById("trafficBadge").textContent = count;
  }

  function updateTicker() {
    const activeHazard = DATA.hazards.find((h) => h.active);
    const ticker = document.getElementById("alertTicker");
    if (!activeHazard) {
      ticker.classList.add("hidden");
      return;
    }
    ticker.classList.remove("hidden");
    const tag = ticker.querySelector(".ticker-tag");
    const text = document.getElementById("tickerText");
    if (activeHazard.kind === "flood") {
      tag.textContent = "AMARAN BANJIR";
      tag.classList.remove("closure");
      text.textContent = `${activeHazard.title} (${activeHazard.depth})`;
    } else {
      tag.textContent = "TUTUP JALAN";
      tag.classList.add("closure");
      text.textContent = `${activeHazard.title} (${activeHazard.window})`;
    }
  }

  // ==================== REAL GPS & LOKASI MULA DI MALAYSIA ====================
  function useBrowserGps(quiet = false) {
    if (!navigator.geolocation) {
      if (!quiet) showToast("GPS pelayar tidak tersedia.");
      return;
    }
    if (!quiet) showToast("📡 Mengesan lokasi GPS anda...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.origin = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: "Lokasi GPS Semasa Anda"
        };
        MAP.setUserPos(state.origin.lat, state.origin.lng);
        MAP.centerOn(state.origin.lat, state.origin.lng, 14);
        showToast("📍 Lokasi GPS semasa berjaya dikemas kini!");
      },
      () => {
        if (!quiet) {
          MAP.recenter();
          showToast("📍 Memusatkan ke lokasi mula: " + state.origin.label);
        }
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }

  function openOriginSheet() {
    const presets = [
      { label: "KL Sentral, Kuala Lumpur", lat: 3.1342, lng: 101.6861 },
      { label: "Skudai / Pulai, Johor", lat: 1.5485, lng: 103.6245 },
      { label: "Johor Bahru Sentral, Johor", lat: 1.4628, lng: 103.7647 },
      { label: "George Town, Pulau Pinang", lat: 5.4141, lng: 100.3288 },
      { label: "Ipoh, Perak", lat: 4.5975, lng: 101.0901 },
      { label: "Kuantan, Pahang", lat: 3.8077, lng: 103.326 },
      { label: "Kota Bharu, Kelantan", lat: 6.1254, lng: 102.2381 },
      { label: "Kuching, Sarawak", lat: 1.5586, lng: 110.345 },
      { label: "Kota Kinabalu, Sabah", lat: 5.9804, lng: 116.0735 }
    ];

    openSheet(
      "Tetapkan Lokasi Mula (Seluruh Malaysia)",
      `
      <div class="card-box">
        <div style="font-size:11px;color:#94a3b8;">Lokasi Mula Semasa</div>
        <div style="font-weight:800;font-size:13.5px;margin-top:2px;">📍 ${escapeHtml(state.origin.label)}</div>
        <button class="primary-btn" id="useRealGpsBtn" style="margin-top:10px;">📡 Guna GPS Sebenar Peranti Ini</button>
      </div>
      <div class="section-label">Atau Pilih Bandar Mula di Malaysia</div>
      ${presets
        .map(
          (p, i) => `
        <button class="secondary-btn origin-preset-btn" data-oidx="${i}" style="text-align:left;">
          📍 ${p.label}
        </button>`
        )
        .join("")}
    `
    );

    document.getElementById("useRealGpsBtn").onclick = () => {
      closeSheet();
      useBrowserGps(false);
    };

    document.querySelectorAll(".origin-preset-btn").forEach((b) => {
      b.onclick = () => {
        const p = presets[Number(b.dataset.oidx)];
        state.origin = { ...p };
        MAP.setUserPos(p.lat, p.lng);
        MAP.centerOn(p.lat, p.lng, 12);
        closeSheet();
        showToast("📍 Lokasi mula ditukar ke " + p.label);
      };
    });
  }

  // ==================== R&R SHEET ====================
  function openRRSheet() {
    const sorted = [...DATA.rrStops].sort(
      (a, b) => haversineKm(state.origin.lat, state.origin.lng, a.lat, a.lng) - haversineKm(state.origin.lat, state.origin.lng, b.lat, b.lng)
    );
    const cards = sorted
      .map((rr) => {
        const km = haversineKm(state.origin.lat, state.origin.lng, rr.lat, rr.lng).toFixed(1);
        return `
        <div class="card-box">
          <div style="display:flex;justify-content:space-between;align-items:start;gap:8px;">
            <div>
              <div style="font-weight:800;font-size:14px;">⛽ ${rr.name}</div>
              <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">${rr.highway} • ${km} km dari anda</div>
            </div>
            <span class="badge-pill badge-green">Buka 24J</span>
          </div>
          <div style="font-size:11.5px;color:#cbd5e1;margin:8px 0;">${rr.status}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
            ${rr.facilities.map((f) => `<span class="badge-pill badge-cyan">${f}</span>`).join("")}
          </div>
          <div class="grid-2">
            <button class="secondary-btn" onclick="window.__tujuFocus(${rr.lat}, ${rr.lng})">📍 Lihat di Peta</button>
            <button class="primary-btn" style="padding:8px;font-size:12px;" onclick="window.__tujuNavPlace('${rr.id}', 'rr')">➤ Navigasi ke R&R</button>
          </div>
        </div>`;
      })
      .join("");
    openSheet("R&R & Hentian Lebuhraya Malaysia", cards);
  }

  // ==================== KAMERA HAD LAJU & CCTV ====================
  function openCameraSheet() {
    const sorted = [...DATA.speedCameras].sort(
      (a, b) => haversineKm(state.origin.lat, state.origin.lng, a.lat, a.lng) - haversineKm(state.origin.lat, state.origin.lng, b.lat, b.lng)
    );
    const cams = sorted
      .map((cam) => {
        const km = haversineKm(state.origin.lat, state.origin.lng, cam.lat, cam.lng).toFixed(1);
        const isAwas = cam.type === "awas";
        const isMobile = cam.type === "mobile";
        const badge = isAwas
          ? `<span class="badge-pill badge-amber">AWAS ${cam.limit} km/j</span>`
          : isMobile
          ? `<span class="badge-pill badge-red">Mudah Alih ${cam.limit} km/j</span>`
          : `<span class="badge-pill badge-cyan">CCTV Trafik</span>`;
        return `
        <div class="card-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div style="font-weight:800;font-size:13.5px;">${isAwas ? "📸" : isMobile ? "🚓" : "📹"} ${cam.name}</div>
            ${badge}
          </div>
          <div style="font-size:11.5px;color:#94a3b8;margin-top:4px;">${cam.direction || cam.status} • ${km} km dari anda</div>
          <div style="display:flex;gap:8px;margin-top:10px;">
            <button class="secondary-btn" style="flex:1;" onclick="window.__tujuFocus(${cam.lat}, ${cam.lng})">📍 Fokus Peta</button>
            ${
              cam.limit
                ? `<button class="secondary-btn" onclick="window.__tujuTestCamVoice(${cam.limit})">🔊 Uji Amaran</button>`
                : ""
            }
          </div>
        </div>`;
      })
      .join("");

    openSheet(
      "Kamera Had Laju AWAS & CCTV Malaysia",
      `
      <div class="switch-row">
        <div>
          <div style="font-weight:700;font-size:13px;">Papar Lapisan Kamera di Peta</div>
          <div style="font-size:11px;color:#94a3b8;">Kamera AWAS lebuhraya & perangkap had laju komuniti</div>
        </div>
        <button class="toggle-btn ${state.layers.cameras ? "on" : ""}" id="sheetToggleCam">${state.layers.cameras ? "AKTIF" : "TUTUP"}</button>
      </div>
      ${cams}
      <button class="primary-btn" id="sheetAddMobileCamBtn">+ Lapor Kamera Had Laju Baharu</button>
    `
    );

    document.getElementById("sheetToggleCam").onclick = () => {
      toggleLayer("cameras");
      openCameraSheet();
    };
    document.getElementById("sheetAddMobileCamBtn").onclick = () => openReportSheet("speedcam");
  }

  // ==================== INFO TRAFIK, BANJIR & PENUTUPAN JALAN ====================
  function openTrafficSheet() {
    const hazardCards = DATA.hazards
      .filter((h) => h.active)
      .map(
        (h) => `
      <div class="card-box" style="border-color:${h.kind === "flood" ? "rgba(6,182,212,0.55)" : "rgba(239,68,68,0.55)"}">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="badge-pill ${h.kind === "flood" ? "badge-cyan" : "badge-red"}">${h.kind === "flood" ? "🌊 AMARAN BANJIR" : "🚧 PENUTUPAN JALAN"}</span>
          <span style="font-size:11px;color:#94a3b8;">${h.updated}</span>
        </div>
        <div style="font-weight:800;font-size:14px;margin-top:6px;">${h.title}</div>
        <div style="font-size:12px;color:#cbd5e1;margin-top:3px;">
          ${h.kind === "flood" ? `Paras air: <strong>${h.depth}</strong> • ${h.passability}` : `${h.reason} (${h.window})`}
        </div>
        <div class="grid-2" style="margin-top:10px;">
          <button class="secondary-btn" onclick="window.__tujuFocus(${h.lat}, ${h.lng})">📍 Lokasi</button>
          <button class="primary-btn" style="padding:8px;font-size:12px;" onclick="window.__tujuSmartAvoid()">⚡ Cari Laluan Pintar</button>
        </div>
      </div>`
      )
      .join("");

    const reportCards = DATA.communityReports
      .map(
        (r) => `
      <div class="card-box">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div style="font-weight:800;font-size:13.5px;">${r.icon} ${r.label}</div>
          <span style="font-size:11px;color:#94a3b8;">${r.time}</span>
        </div>
        <div style="font-size:12px;color:#38bdf8;margin-top:2px;">${r.location}</div>
        <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">${r.note}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;">
          <span style="font-size:11px;color:#94a3b8;">Oleh ${r.reporter} • ${r.confirmations} sahkan</span>
          <div style="display:flex;gap:6px;">
            <button class="secondary-btn" style="padding:5px 9px;font-size:11px;" onclick="window.__tujuConfirmRep('${r.id}')">👍 Sahkan</button>
            <button class="secondary-btn" style="padding:5px 9px;font-size:11px;" onclick="window.__tujuResolveRep('${r.id}')">✓ Hilang</button>
          </div>
        </div>
      </div>`
      )
      .join("");

    openSheet(
      "Info Trafik, Banjir & Laporan Komuniti",
      `
      <div class="section-label">Amaran Banjir &amp; Penutupan Jalan Aktif</div>
      ${hazardCards || '<div class="card-box">Tiada amaran banjir atau penutupan jalan buat masa ini.</div>'}
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;">
        <div class="section-label">Laporan Komuniti Terkini</div>
        <button class="secondary-btn" style="padding:5px 10px;font-size:11px;" id="quickAddRepBtn">+ Lapor Baharu</button>
      </div>
      ${reportCards}
    `
    );

    document.getElementById("quickAddRepBtn").onclick = () => openReportSheet();
  }

  // ==================== COMMUNITY TRAFFIC REPORTING ====================
  const REPORT_CATS = [
    { id: "accident", icon: "💥", label: "Kemalangan" },
    { id: "traffic", icon: "🚗", label: "Kesesakan" },
    { id: "flood", icon: "🌊", label: "Banjir Kilat" },
    { id: "closure", icon: "🚧", label: "Jalan Tutup" },
    { id: "speedcam", icon: "🚓", label: "Kamera Laju" },
    { id: "pothole", icon: "🕳️", label: "Jalan Rosak" }
  ];

  function openReportSheet(preselectedCat = "traffic") {
    let chosenCat = preselectedCat;

    const render = () => {
      const posLabel = state.pendingReportPos
        ? `Ditanda di peta (${state.pendingReportPos.lat.toFixed(4)}, ${state.pendingReportPos.lng.toFixed(4)})`
        : `${state.origin.label}`;

      openSheet(
        "Laporan Trafik Komuniti & MyJalan",
        `
        <div class="section-label">Pilih Jenis Laporan</div>
        <div class="grid-3">
          ${REPORT_CATS.map(
            (c) => `
            <button class="report-cat-btn ${chosenCat === c.id ? "active" : ""}" data-cat="${c.id}">
              <span class="report-cat-icon">${c.icon}</span>
              <span>${c.label}</span>
            </button>`
          ).join("")}
        </div>
        <div class="card-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div style="min-width:0;">
            <div style="font-size:11px;color:#94a3b8;">Lokasi Laporan</div>
            <div style="font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;">📍 ${escapeHtml(posLabel)}</div>
          </div>
          <button class="secondary-btn" id="pickOnMapBtn" style="white-space:nowrap;">Tanda di Peta</button>
        </div>
        <div>
          <div class="section-label" style="margin-bottom:6px;">Catatan Tambahan (Pilihan)</div>
          <textarea id="reportNoteInput" class="textarea-field" placeholder="Contoh: Air naik setinggi buku lali di lorong kiri..."></textarea>
        </div>
        <button class="primary-btn" id="submitReportBtn">Hantar Laporan ke Komuniti</button>
      `
      );

      document.querySelectorAll(".report-cat-btn").forEach((btn) => {
        btn.onclick = () => {
          chosenCat = btn.dataset.cat;
          render();
        };
      });

      document.getElementById("pickOnMapBtn").onclick = () => {
        closeSheet();
        showToast("Ketik mana-mana lokasi di peta Malaysia untuk letak pin");
        MAP.enablePickMode(true);
      };

      document.getElementById("submitReportBtn").onclick = () => {
        const note = document.getElementById("reportNoteInput").value.trim();
        const catObj = REPORT_CATS.find((c) => c.id === chosenCat) || REPORT_CATS[0];
        const pos = state.pendingReportPos || {
          lat: state.origin.lat + (Math.random() - 0.5) * 0.008,
          lng: state.origin.lng + (Math.random() - 0.5) * 0.008
        };
        state.pendingReportPos = null;

        if (chosenCat === "flood" || chosenCat === "closure") {
          DATA.hazards.unshift({
            id: "haz_" + Date.now(),
            kind: chosenCat === "flood" ? "flood" : "closure",
            title: `${catObj.label} (Laporan Komuniti)`,
            lat: pos.lat,
            lng: pos.lng,
            radiusMeters: 700,
            depth: "0.35m",
            passability: note || "Sila guna laluan alternatif",
            reason: note || "Dilaporkan oleh komuniti TuJu+",
            window: "Dikemas kini baru sahaja",
            updated: "Baru sahaja",
            active: true
          });
          updateTicker();
          VOICE.speak(`Laporan ${catObj.label} telah disiarkan kepada pengguna berhampiran.`, "hazard");
        } else if (chosenCat === "speedcam") {
          DATA.speedCameras.push({
            id: "cam_" + Date.now(),
            type: "mobile",
            name: "Perangkap Had Laju Komuniti (Baharu)",
            lat: pos.lat,
            lng: pos.lng,
            limit: 90,
            direction: note || "Dilaporkan pengguna TuJu+"
          });
          VOICE.speak("Terima kasih. Kamera had laju telah ditambah pada peta.", "camera");
        } else {
          DATA.communityReports.unshift({
            id: "rep_" + Date.now(),
            category: chosenCat,
            icon: catObj.icon,
            label: catObj.label,
            location: `Koordinat ${pos.lat.toFixed(3)}, ${pos.lng.toFixed(3)}`,
            note: note || "Dilaporkan melalui komuniti TuJu+.",
            reporter: "Anda",
            time: "Baru sahaja",
            confirmations: 1,
            lat: pos.lat,
            lng: pos.lng
          });
          VOICE.speak(`Laporan ${catObj.label} berjaya dihantar.`, "nav");
        }

        updateTrafficBadge();
        MAP.refreshAllMarkers();
        closeSheet();
        MAP.centerOn(pos.lat, pos.lng, 14);
        showToast(`${catObj.icon} Laporan "${catObj.label}" dipaparkan di peta!`);
      };
    };

    render();
  }

  // ==================== REAL OSRM MALAYSIA ROUTING & SMART ALTERNATIVE ROUTE ====================
  function routeTouchesHazard(coords) {
    const activeHazards = DATA.hazards.filter((h) => h.active);
    for (const h of activeHazards) {
      const threshKm = Math.max(0.8, (h.radiusMeters || 650) / 1000);
      for (let i = 0; i < coords.length; i += 3) {
        const [lat, lng] = coords[i];
        if (haversineKm(lat, lng, h.lat, h.lng) <= threshKm) {
          return h;
        }
      }
    }
    return null;
  }

  function translateOsrmStep(step) {
    const m = step.maneuver || {};
    const road = step.name ? ` ke ${step.name}` : "";
    const dist = Math.max(50, Math.round(step.distance || 200));
    const mod = m.modifier || "";

    let icon = "↑";
    let text = `Terus${road}`;
    let lanes = [1, 1, 1];

    if (m.type === "arrive") {
      icon = "🏁";
      text = "Anda telah tiba di destinasi";
      lanes = [1, 1, 0];
    } else if (m.type === "roundabout" || m.type === "rotary") {
      const exit = m.exit || 1;
      icon = "⭮";
      text = `Di bulatan, ambil susur keluar ke-${exit}${road}`;
      lanes = [0, 1, 1];
    } else if (mod.includes("left")) {
      icon = "↖";
      text = `Belok atau susur ke kiri${road}`;
      lanes = [1, 1, 0];
    } else if (mod.includes("right")) {
      icon = "↱";
      text = `Belok atau susur ke kanan${road}`;
      lanes = [0, 1, 1];
    }

    const distPhrase = dist >= 1000 ? `${(dist / 1000).toFixed(1)} kilometer` : `${dist} meter`;
    return {
      dist,
      icon,
      text,
      lanes,
      speedLimit: dist > 1500 ? 110 : dist > 500 ? 80 : 60,
      voice: m.type === "arrive" ? "Anda telah tiba di destinasi anda." : `Dalam ${distPhrase}, ${text}.`
    };
  }

  async function computeRoutesToPlace(place) {
    state.currentDestPlace = place;
    openSheet(
      "Mengira Laluan Seluruh Malaysia...",
      `<div class="card-box" style="text-align:center;padding:24px;">
         <div style="font-size:28px;margin-bottom:8px;">🛰️</div>
         <div style="font-weight:800;">Mencari laluan terbaik ke ${escapeHtml(place.name)}</div>
         <div style="font-size:12px;color:#94a3b8;margin-top:4px;">Menyemak lebuhraya, kamera AWAS &amp; amaran banjir...</div>
       </div>`
    );

    const o = state.origin;
    const d = place;
    const straightKm = haversineKm(o.lat, o.lng, d.lat, d.lng);
    let routes = [];

    try {
      const useProxy = window.location.protocol.startsWith("http") && window.location.port === "8765";
      const url = useProxy
        ? `/api/route?from=${o.lng},${o.lat}&to=${d.lng},${d.lat}`
        : `https://router.project-osrm.org/route/v1/driving/${o.lng},${o.lat};${d.lng},${d.lat}?alternatives=true&steps=true&geometries=geojson&overview=full`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json.code === "Ok" && json.routes && json.routes.length) {
          routes = json.routes.map((r, idx) => {
            const coords = r.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
            const distKm = Number((r.distance / 1000).toFixed(1));
            const etaMin = Math.max(2, Math.round(r.duration / 60));
            const hazardHit = routeTouchesHazard(coords);
            const steps = [];
            (r.legs || []).forEach((leg) => {
              (leg.steps || []).forEach((st) => steps.push(translateOsrmStep(st)));
            });
            const estToll = distKm > 25 ? (distKm * 0.14).toFixed(2) : distKm > 8 ? "1.80" : "0.00";
            const summaryNames = (r.legs && r.legs[0] && r.legs[0].summary) || "Lebuhraya / Jalan Utama";

            return {
              id: `osrm_${idx}`,
              name: idx === 0 ? "Laluan Terpantas (OSRM)" : `Laluan Alternatif ${idx}`,
              badge: hazardHit ? "⚠️ ADA AMARAN BANJIR/TUTUP" : idx === 0 ? "DISYORKAN • LANCAR" : "ALTERNATIF SELAMAT",
              isSmart: !hazardHit && idx === 0,
              hasHazard: !!hazardHit,
              etaMin: hazardHit ? etaMin + 14 : etaMin,
              distanceKm: distKm,
              tollRm: estToll,
              summary: summaryNames,
              avoided: hazardHit ? `Amaran: ${hazardHit.title}` : "Bebas banjir & penutupan jalan",
              coords,
              steps: steps.length
                ? steps
                : [{ dist: Math.round(r.distance), icon: "↑", text: `Menuju ${place.name}`, lanes: [1, 1, 1], speedLimit: 90, voice: `Menuju ${place.name}.` }]
            };
          });
        }
      }
    } catch (_) {
      // Gunakan laluan sandaran di bawah jika offline / merentas laut Semenanjung-Borneo
    }

    // Jika OSRM hanya beri 1 laluan (atau merentas laut Semenanjung–Sabah/Sarawak), tambah laluan pintar/sandaran
    if (!routes.length) {
      const midLat = (o.lat + d.lat) / 2;
      const midLng = (o.lng + d.lng) / 2;
      const estKm = Number((straightKm * 1.25).toFixed(1));
      const estMin = Math.max(5, Math.round((estKm / 78) * 60));
      routes = [
        {
          id: "fallback_smart",
          name: `Laluan Pintar ke ${place.name}`,
          badge: "ANGGARAN LALUAN TERUS",
          isSmart: true,
          etaMin: estMin,
          distanceKm: estKm,
          tollRm: estKm > 20 ? (estKm * 0.13).toFixed(2) : "0.00",
          summary: `${o.label} → ${place.name}`,
          avoided: straightKm > 450 ? "Laluan jarak jauh / antara wilayah" : "Laluan terus bebas banjir",
          coords: [
            [o.lat, o.lng],
            [midLat + 0.04, midLng - 0.03],
            [d.lat, d.lng]
          ],
          steps: [
            { dist: 500, icon: "↑", text: `Mulakan perjalanan ke ${place.name}`, lanes: [1, 1, 1], speedLimit: 90, voice: `Memulakan navigasi ke ${place.name}.` },
            { dist: Math.round(estKm * 500), icon: "📸", text: "Pantau had laju lebuhraya (110 km/j)", lanes: [1, 1, 0], speedLimit: 110, alertType: "camera", voice: "Pantau had laju lebuhraya 110 kilometer sejam." },
            { dist: 400, icon: "🏁", text: `Tiba di ${place.name}`, lanes: [1, 1, 0], speedLimit: 60, voice: `Anda telah tiba di ${place.name}.` }
          ]
        }
      ];
    } else if (routes.length === 1) {
      const base = routes[0];
      const smartCopy = {
        ...base,
        id: "smart_alt_calc",
        name: "Laluan Alternatif Pintar (Elak Kesesakan/Banjir)",
        badge: "DISYORKAN • LALUAN PINTAR",
        isSmart: true,
        hasHazard: false,
        etaMin: Math.max(2, base.etaMin - (base.hasHazard ? 14 : 0)),
        tollRm: "0.00",
        avoided: "Pintasan pintar bebas tol & elak banjir"
      };
      if (base.hasHazard) {
        routes.unshift(smartCopy);
      } else {
        routes.push({
          ...smartCopy,
          badge: "JIMAT TOL",
          etaMin: base.etaMin + 5,
          isSmart: false
        });
      }
    }

    // Pastikan laluan terbaik (bebas bahaya) dipilih dahulu
    const best = routes.find((r) => r.isSmart) || routes[0];
    best.isSmart = true;
    state.computedRoutes = routes;
    state.selectedRouteId = best.id;
    renderNavigationPlanner();
  }

  function renderNavigationPlanner() {
    const place = state.currentDestPlace || DATA.places[0];
    const routes = state.computedRoutes;
    if (!routes.length) {
      computeRoutesToPlace(place);
      return;
    }

    MAP.setSearchedPlace(place);
    MAP.setRoutes(routes.map((r) => ({ route: r, selected: r.id === state.selectedRouteId })));

    const routesHtml = routes
      .map((r) => {
        const isSel = r.id === state.selectedRouteId;
        return `
        <div class="route-option-card ${r.isSmart ? "smart" : ""} ${isSel ? "active" : ""}" data-route-id="${r.id}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span class="badge-pill ${r.isSmart ? "badge-green" : r.hasHazard ? "badge-red" : "badge-amber"}">${r.badge}</span>
            <span style="font-size:15px;font-weight:900;color:${r.isSmart ? "#34d399" : "#fbbf24"};">${r.etaMin} min</span>
          </div>
          <div style="font-weight:800;font-size:13.5px;margin-top:6px;">${r.name}</div>
          <div style="font-size:11.5px;color:#cbd5e1;margin-top:3px;">${escapeHtml(r.summary)}</div>
          <div style="display:flex;justify-content:space-between;font-size:11px;color:#94a3b8;margin-top:8px;">
            <span>📏 ${r.distanceKm} km • Tol ~RM ${r.tollRm}</span>
            <span style="color:${r.hasHazard ? "#f87171" : "#34d399"};">${escapeHtml(r.avoided)}</span>
          </div>
        </div>`;
      })
      .join("");

    openSheet(
      "Navigasi Seluruh Malaysia",
      `
      <div class="card-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div style="min-width:0;">
          <div style="font-size:10.5px;color:#94a3b8;">Dari: ${escapeHtml(state.origin.label)}</div>
          <div style="font-weight:800;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Ke: ${escapeHtml(place.name)}</div>
        </div>
        <button class="secondary-btn" id="focusSearchFromNavBtn" style="padding:5px 9px;font-size:11px;white-space:nowrap;">🔍 Tukar</button>
      </div>
      <div class="section-label">Pilihan Laluan (Masa Nyata Malaysia)</div>
      ${routesHtml}
      <div class="switch-row">
        <div>
          <div style="font-weight:700;font-size:12.5px;">🔊 Navigasi Suara Pintar (${VOICE.settings.lang === "ms-MY" ? "BM" : "EN"})</div>
          <div style="font-size:11px;color:#94a3b8;">Panduan jalan, amaran banjir &amp; kamera AWAS</div>
        </div>
        <button class="secondary-btn" id="openVoiceFromNavBtn" style="padding:6px 10px;font-size:11px;">Tetapan</button>
      </div>
      <button class="primary-btn" id="startNavBtn">➤ Mula Navigasi Sekarang</button>
    `
    );

    document.getElementById("focusSearchFromNavBtn").onclick = () => {
      closeSheet();
      const inp = document.getElementById("placeSearchInput");
      inp.focus();
      openSearchDropdown();
    };

    document.querySelectorAll(".route-option-card").forEach((card) => {
      card.onclick = () => {
        state.selectedRouteId = card.dataset.routeId;
        renderNavigationPlanner();
      };
    });

    document.getElementById("openVoiceFromNavBtn").onclick = () => openVoiceSettingsSheet();
    document.getElementById("startNavBtn").onclick = () => {
      closeSheet();
      startNavigation();
    };
  }

  function openNavigationSheet() {
    if (state.currentDestPlace && state.computedRoutes.length) {
      renderNavigationPlanner();
      return;
    }
    const defaultDest = DATA.places[0];
    computeRoutesToPlace(defaultDest);
  }

  function getSelectedRoute() {
    return state.computedRoutes.find((r) => r.id === state.selectedRouteId) || state.computedRoutes[0];
  }

  function interpolateCoords(coords, t) {
    if (!coords || !coords.length) return [state.origin.lat, state.origin.lng];
    if (t <= 0) return coords[0];
    if (t >= 1) return coords[coords.length - 1];
    const idxFloat = t * (coords.length - 1);
    const idx = Math.floor(idxFloat);
    const frac = idxFloat - idx;
    const p1 = coords[idx];
    const p2 = coords[Math.min(coords.length - 1, idx + 1)];
    return [p1[0] + (p2[0] - p1[0]) * frac, p1[1] + (p2[1] - p1[1]) * frac];
  }

  function startNavigation() {
    const place = state.currentDestPlace || DATA.places[0];
    const route = getSelectedRoute();
    if (!route) return;

    state.isNavigating = true;
    state.navProgress = 0;
    state.currentStepIdx = -1;

    MAP.setRoutes([{ route, selected: true }]);
    document.getElementById("topHeader").classList.add("hidden");
    document.getElementById("navHud").classList.remove("hidden");
    document.getElementById("defaultNavDock").classList.add("hidden");
    document.getElementById("activeNavDock").classList.remove("hidden");
    document.getElementById("smartRerouteCard").classList.add("hidden");

    updateActiveNavMeta(route, 0);
    VOICE.speak(`Memulakan navigasi ke ${place.name}. ${route.steps[0].voice}`, "nav");

    clearInterval(state.navTimer);
    state.navTimer = setInterval(() => {
      if (!state.isNavigating) return;
      state.navProgress += 0.0055 * state.navSpeedMultiplier;

      const [lat, lng] = interpolateCoords(route.coords, state.navProgress);
      MAP.setUserPos(lat, lng);
      MAP.centerOn(lat, lng, 14);

      const stepIdx = Math.min(route.steps.length - 1, Math.floor(state.navProgress * route.steps.length));
      if (stepIdx !== state.currentStepIdx) {
        state.currentStepIdx = stepIdx;
        const step = route.steps[stepIdx];
        renderNavStep(step);
        if (stepIdx > 0) {
          const cat = step.alertType === "camera" ? "camera" : step.alertType === "flood" ? "hazard" : "nav";
          VOICE.speak(step.voice, cat);
        }
        if (route.hasHazard && stepIdx === 1) {
          document.getElementById("smartRerouteCard").classList.remove("hidden");
          VOICE.playChime("reroute");
        }
      }

      const activeStep = route.steps[Math.max(0, state.currentStepIdx)];
      const simSpeed = Math.round((activeStep.speedLimit || 90) + Math.sin(state.navProgress * 24) * 9);
      const speedEl = document.getElementById("currentSpeedVal");
      speedEl.textContent = simSpeed;
      speedEl.classList.toggle("overspeed", simSpeed > (activeStep.speedLimit || 110));
      document.getElementById("speedLimitBadge").textContent = activeStep.speedLimit || 110;

      updateActiveNavMeta(route, state.navProgress);

      if (state.navProgress >= 1) {
        stopNavigation(true);
      }
    }, 200);
  }

  function renderNavStep(step) {
    document.getElementById("navManeuverIcon").textContent = step.icon;
    document.getElementById("navStepDist").textContent = step.dist >= 1000 ? `${(step.dist / 1000).toFixed(1)} km` : `${step.dist} m`;
    document.getElementById("navStepText").textContent = step.text;

    const lanesEl = document.getElementById("navLanes");
    const arrows = ["↖", "↑", "↱"];
    lanesEl.innerHTML = (step.lanes || [1, 1, 0])
      .map((active, i) => `<span class="lane ${active ? "active" : ""}">${arrows[i]}</span>`)
      .join("");

    const sub = document.getElementById("navSubBanner");
    if (step.alertType === "camera" || step.alertType === "flood") {
      sub.classList.remove("hidden");
      document.getElementById("navSubIcon").textContent = step.alertType === "camera" ? "📸" : "🌊";
      document.getElementById("navSubText").textContent = step.text;
    } else {
      sub.classList.add("hidden");
    }
  }

  function updateActiveNavMeta(route, progress) {
    const remMin = Math.max(1, Math.round(route.etaMin * (1 - progress)));
    const remKm = Math.max(0.2, route.distanceKm * (1 - progress)).toFixed(1);
    document.getElementById("activeEta").textContent = `${remMin} min`;
    document.getElementById("activeMeta").textContent = `${remKm} km • Tol ~RM ${route.tollRm}`;
  }

  function stopNavigation(arrived = false) {
    state.isNavigating = false;
    clearInterval(state.navTimer);

    document.getElementById("topHeader").classList.remove("hidden");
    document.getElementById("navHud").classList.add("hidden");
    document.getElementById("defaultNavDock").classList.remove("hidden");
    document.getElementById("activeNavDock").classList.add("hidden");
    document.getElementById("currentSpeedVal").textContent = "0";
    document.getElementById("currentSpeedVal").classList.remove("overspeed");

    MAP.setRoutes([]);
    MAP.setUserPos(state.origin.lat, state.origin.lng);
    MAP.recenter();

    if (arrived) {
      VOICE.speak("Anda telah tiba di destinasi anda. Terima kasih kerana menggunakan TuJu Plus.", "reroute");
      showToast("🏁 Tiba di destinasi! Sila beri maklum balas anda.");
      setTimeout(() => openFeedbackSheet(), 800);
    }
  }

  // ==================== LIVE LOCATION SHARING ====================
  function openLiveShareSheet() {
    const shareUrl = `https://tuju.my/live/@${state.origin.lat.toFixed(4)},${state.origin.lng.toFixed(4)}`;
    const render = () => {
      const contactsHtml = DATA.contacts
        .map((c) => {
          const isOn = state.activeShareIds.includes(c.id);
          return `
          <div class="switch-row">
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:34px;height:34px;border-radius:50%;background:${c.color};display:flex;align-items:center;justify-content:center;font-weight:800;">${c.avatar}</div>
              <div>
                <div style="font-weight:800;font-size:13px;">${c.name}</div>
                <div style="font-size:11px;color:#94a3b8;">${c.role} • ${c.eta}</div>
              </div>
            </div>
            <button class="toggle-btn ${isOn ? "on" : ""}" data-cid="${c.id}">${isOn ? "DIKONGSI" : "KONGSI"}</button>
          </div>`;
        })
        .join("");

      openSheet(
        "Perkongsian Lokasi Langsung",
        `
        <div class="card-box">
          <div class="section-label">Pautan Penjejakan Langsung (Koordinat GPS)</div>
          <div style="display:flex;gap:8px;margin-top:8px;">
            <input class="input-field" readonly value="${shareUrl}" id="liveShareUrlInput" />
            <button class="secondary-btn" id="copyShareUrlBtn">Salin</button>
          </div>
          <div style="display:flex;gap:6px;margin-top:10px;">
            ${["15 Minit", "1 Jam", "Sepanjang Perjalanan"]
              .map(
                (dur) =>
                  `<button class="secondary-btn dur-btn" style="flex:1;padding:6px;font-size:11px;${state.shareDuration === dur ? "border-color:#10b981;color:#34d399;" : ""}" data-dur="${dur}">${dur}</button>`
              )
              .join("")}
          </div>
        </div>
        <div class="section-label">Kenalan &amp; Konvoi Dipercayai</div>
        ${contactsHtml}
        <button class="primary-btn" id="shareAllBtn">${state.activeShareIds.length ? "Kemaskini & Lihat Lokasi di Peta" : "📡 Mula Kongsi dengan Semua"}</button>
      `
      );

      document.getElementById("copyShareUrlBtn").onclick = () => {
        navigator.clipboard?.writeText(shareUrl).catch(() => {});
        showToast("🔗 Pautan lokasi langsung disalin!");
      };
      document.querySelectorAll(".dur-btn").forEach((b) => {
        b.onclick = () => {
          state.shareDuration = b.dataset.dur;
          render();
        };
      });
      document.querySelectorAll("[data-cid]").forEach((b) => {
        b.onclick = () => {
          const cid = b.dataset.cid;
          state.activeShareIds = state.activeShareIds.includes(cid)
            ? state.activeShareIds.filter((x) => x !== cid)
            : [...state.activeShareIds, cid];
          syncLiveShareState();
          render();
        };
      });
      document.getElementById("shareAllBtn").onclick = () => {
        if (!state.activeShareIds.length) state.activeShareIds = DATA.contacts.map((c) => c.id);
        syncLiveShareState();
        closeSheet();
        showToast("📡 Perkongsian lokasi langsung aktif di peta!");
      };
    };
    render();
  }

  function syncLiveShareState() {
    const activeContacts = DATA.contacts.filter((c) => state.activeShareIds.includes(c.id));
    MAP.setSharedContacts(activeContacts);
    const pill = document.getElementById("liveShareStatusPill");
    if (activeContacts.length) {
      pill.classList.remove("hidden");
      document.getElementById("liveShareStatusText").textContent = `Kongsi Lokasi Aktif (${activeContacts.length} Kenalan • ${state.shareDuration})`;
    } else {
      pill.classList.add("hidden");
    }
  }

  // ==================== VOICE SETTINGS, COMMANDS & FEEDBACK ====================
  function openVoiceSettingsSheet() {
    openSheet(
      "Navigasi Suara Pintar",
      `
      <div class="card-box">
        <div class="section-label">Bahasa Panduan Suara</div>
        <div class="grid-2" style="margin-top:8px;">
          <button class="secondary-btn" style="${VOICE.settings.lang === "ms-MY" ? "border-color:#38bdf8;color:#38bdf8;" : ""}" id="langBmBtn">🇲🇾 Bahasa Melayu</button>
          <button class="secondary-btn" style="${VOICE.settings.lang === "en-US" ? "border-color:#38bdf8;color:#38bdf8;" : ""}" id="langEnBtn">🇬🇧 English</button>
        </div>
      </div>
      <div class="card-box">
        <div class="section-label">Tahap Makluman Suara</div>
        <div class="grid-3" style="margin-top:8px;">
          <button class="secondary-btn" id="modeFullBtn" style="${VOICE.settings.mode === "full" ? "border-color:#10b981;color:#34d399;" : ""}">🔊 Penuh</button>
          <button class="secondary-btn" id="modeAlertsBtn" style="${VOICE.settings.mode === "alerts" ? "border-color:#10b981;color:#34d399;" : ""}">⚠️ Amaran Sahaja</button>
          <button class="secondary-btn" id="modeMuteBtn" style="${VOICE.settings.mode === "mute" ? "border-color:#ef4444;color:#f87171;" : ""}">🔇 Senyap</button>
        </div>
      </div>
      <button class="primary-btn" id="testVoiceSampleBtn">▶ Uji Suara Navigasi Pintar</button>
    `
    );

    document.getElementById("langBmBtn").onclick = () => { VOICE.settings.lang = "ms-MY"; openVoiceSettingsSheet(); };
    document.getElementById("langEnBtn").onclick = () => { VOICE.settings.lang = "en-US"; openVoiceSettingsSheet(); };
    document.getElementById("modeFullBtn").onclick = () => { VOICE.settings.mode = "full"; openVoiceSettingsSheet(); };
    document.getElementById("modeAlertsBtn").onclick = () => { VOICE.settings.mode = "alerts"; openVoiceSettingsSheet(); };
    document.getElementById("modeMuteBtn").onclick = () => { VOICE.settings.mode = "mute"; openVoiceSettingsSheet(); };
    document.getElementById("testVoiceSampleBtn").onclick = () => {
      const msg =
        VOICE.settings.lang === "ms-MY"
          ? "Dalam 500 meter, susur kiri ke Lebuhraya Utara Selatan. Awas, kamera AWAS 110 kilometer sejam di hadapan."
          : "In 500 meters, take the left exit to the North-South Expressway. Caution, 110 km/h AWAS speed camera ahead.";
      VOICE.speak(msg, "camera");
    };
  }

  function openVoiceCommandSheet() {
    openSheet(
      "Arahan Suara Pintar TuJu+",
      `
      <div class="card-box" style="text-align:center;">
        <div style="font-size:34px;margin-bottom:6px;">🎙️</div>
        <div style="font-weight:800;font-size:14px;">Sebut Mana-Mana Tempat di Malaysia</div>
        <div style="font-size:12px;color:#94a3b8;margin-top:4px;">Contoh: "Pergi ke Pulau Pinang" atau "Cari R&R terdekat"</div>
        <button class="primary-btn" id="startMicBtn" style="margin-top:12px;">Mula Dengar Mikrofon</button>
      </div>
      <div class="section-label">Arahan Pantas Simulasi</div>
      <button class="secondary-btn" onclick="window.__tujuVoiceCmd('klcc')">🗣️ "TuJu, pergi ke KLCC"</button>
      <button class="secondary-btn" onclick="window.__tujuVoiceCmd('penang')">🗣️ "TuJu, navigasi ke George Town, Pulau Pinang"</button>
      <button class="secondary-btn" onclick="window.__tujuVoiceCmd('cari_rr')">🗣️ "TuJu, cari R&R terdekat"</button>
      <button class="secondary-btn" onclick="window.__tujuVoiceCmd('kongsi_lokasi')">🗣️ "TuJu, kongsi lokasi langsung dengan keluarga"</button>
    `
    );

    document.getElementById("startMicBtn").onclick = () => {
      const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Rec) {
        VOICE.speak("Mikrofon tidak disokong pada pelayar ini. Sila gunakan carian teks atau arahan pantas.", "nav");
        return;
      }
      const rec = new Rec();
      rec.lang = VOICE.settings.lang;
      showToast("🎙️ Sedang mendengar...");
      rec.onresult = (e) => {
        const transcript = (e.results[0][0].transcript || "").trim();
        closeSheet();
        const inp = document.getElementById("placeSearchInput");
        inp.value = transcript.replace(/^(tu\s*ju|tuju|pergi ke|cari)\s+/i, "");
        document.getElementById("clearSearchBtn").classList.remove("hidden");
        openSearchDropdown();
      };
      rec.onerror = () => showToast("Tiada suara dikesan.");
      rec.start();
    };
  }

  function openFeedbackSheet() {
    let rating = 5;
    let selectedCat = "Cadangan Ciri";

    const render = () => {
      const historyHtml = state.feedbackList
        .slice(0, 4)
        .map(
          (f) => `
        <div class="card-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="color:#fbbf24;font-size:13px;">${"★".repeat(f.rating)}${"☆".repeat(5 - f.rating)}</span>
            <span class="badge-pill badge-cyan">${f.category}</span>
          </div>
          <div style="font-size:12px;color:#e2e8f0;margin-top:5px;">${escapeHtml(f.comment)}</div>
          <div style="font-size:10.5px;color:#64748b;margin-top:4px;">${f.date}</div>
        </div>`
        )
        .join("");

      openSheet(
        "Maklum Balas Pengguna TuJu+",
        `
        <div class="card-box">
          <div class="section-label">Penilaian Pengalaman Anda</div>
          <div class="star-row" style="margin-top:6px;">
            ${[1, 2, 3, 4, 5].map((n) => `<button class="star-btn ${n <= rating ? "filled" : ""}" data-star="${n}">★</button>`).join("")}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">
            ${["Cadangan Ciri", "Ketepatan Peta", "Suara Navigasi", "Amaran Banjir", "Pujian"]
              .map(
                (c) =>
                  `<button class="secondary-btn fb-cat-btn" style="padding:5px 9px;font-size:11px;${selectedCat === c ? "border-color:#38bdf8;color:#38bdf8;" : ""}" data-fbcat="${c}">${c}</button>`
              )
              .join("")}
          </div>
          <textarea id="fbCommentInput" class="textarea-field" style="margin-top:10px;" placeholder="Kongsi cadangan penambahbaikan laluan, carian tempat atau amaran banjir..."></textarea>
          <button class="primary-btn" id="submitFeedbackBtn" style="margin-top:10px;">Hantar Maklum Balas</button>
        </div>
        <div class="section-label">Sejarah Maklum Balas Anda</div>
        ${historyHtml}
      `
      );

      document.querySelectorAll(".star-btn").forEach((b) => {
        b.onclick = () => { rating = Number(b.dataset.star); render(); };
      });
      document.querySelectorAll(".fb-cat-btn").forEach((b) => {
        b.onclick = () => { selectedCat = b.dataset.fbcat; render(); };
      });
      document.getElementById("submitFeedbackBtn").onclick = () => {
        const comment = document.getElementById("fbCommentInput").value.trim() || "Pengalaman navigasi seluruh Malaysia yang sangat baik!";
        state.feedbackList.unshift({ id: "fb_" + Date.now(), rating, category: selectedCat, comment, date: "Baru sahaja" });
        saveFeedback(state.feedbackList);
        showToast("⭐ Terima kasih! Maklum balas anda telah direkodkan.");
        render();
      };
    };
    render();
  }

  function openTujuPlusHub() {
    openSheet(
      "Hab Ciri Pintar TuJu+ Malaysia",
      `
      <div class="grid-2">
        <button class="report-cat-btn" id="hubOriginBtn"><span class="report-cat-icon">📍</span><span>Tukar Lokasi Mula</span></button>
        <button class="report-cat-btn" id="hubReportBtn"><span class="report-cat-icon">📢</span><span>Lapor Trafik Komuniti</span></button>
        <button class="report-cat-btn" id="hubRouteBtn"><span class="report-cat-icon">⚡</span><span>Laluan Alternatif Pintar</span></button>
        <button class="report-cat-btn" id="hubCamBtn"><span class="report-cat-icon">📸</span><span>Kamera AWAS Malaysia</span></button>
        <button class="report-cat-btn" id="hubHazardBtn"><span class="report-cat-icon">🌊</span><span>Amaran Banjir &amp; Jalan</span></button>
        <button class="report-cat-btn" id="hubShareBtn"><span class="report-cat-icon">📡</span><span>Kongsi Lokasi Langsung</span></button>
      </div>
      <div class="grid-2">
        <button class="secondary-btn" id="hubVoiceBtn">🔊 Suara Pintar</button>
        <button class="secondary-btn" id="hubFeedbackBtn">⭐ Maklum Balas</button>
      </div>
    `
    );

    document.getElementById("hubOriginBtn").onclick = openOriginSheet;
    document.getElementById("hubReportBtn").onclick = () => openReportSheet();
    document.getElementById("hubRouteBtn").onclick = openNavigationSheet;
    document.getElementById("hubCamBtn").onclick = openCameraSheet;
    document.getElementById("hubHazardBtn").onclick = openTrafficSheet;
    document.getElementById("hubShareBtn").onclick = openLiveShareSheet;
    document.getElementById("hubVoiceBtn").onclick = openVoiceSettingsSheet;
    document.getElementById("hubFeedbackBtn").onclick = openFeedbackSheet;
  }

  function openSOSSheet() {
    openSheet(
      "Bantuan Kecemasan Lebuhraya (SOS)",
      `
      <div class="card-box" style="border-color:rgba(239,68,68,0.5);">
        <div style="font-weight:800;font-size:14px;color:#f87171;">📍 Koordinat Semasa Anda</div>
        <div style="font-size:12px;color:#e2e8f0;margin-top:4px;">${escapeHtml(state.origin.label)} (${state.origin.lat.toFixed(4)}, ${state.origin.lng.toFixed(4)})</div>
      </div>
      <button class="danger-btn" id="sosBroadcastBtn">🚨 Hantar Lokasi SOS ke Kenalan &amp; PLUSRonda</button>
      <div class="grid-2">
        <button class="secondary-btn" onclick="window.alert('PLUSLine: 1800-88-0000')">📞 PLUSLine 1800-88-0000</button>
        <button class="secondary-btn" onclick="window.alert('Talian Kecemasan MERS: 999')">🚑 MERS 999</button>
      </div>
    `
    );

    document.getElementById("sosBroadcastBtn").onclick = () => {
      state.activeShareIds = DATA.contacts.map((c) => c.id);
      syncLiveShareState();
      closeSheet();
      VOICE.speak("Isyarat kecemasan SOS dan koordinat GPS anda telah dihantar kepada kenalan dipercayai.", "hazard");
      showToast("🚨 Lokasi SOS dikongsi secara langsung!");
    };
  }

  // ==================== SEARCH TEMPAT SELURUH MALAYSIA (TEMPATAN + NOMINATIM OSM) ====================
  function openSearchedPlaceSheet(place) {
    const km = haversineKm(state.origin.lat, state.origin.lng, place.lat, place.lng).toFixed(1);
    const estMin = Math.max(3, Math.round((Number(km) * 1.2) / 72 * 60));
    openSheet(
      "Maklumat Lokasi Malaysia",
      `
      <div class="card-box">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="font-size:28px;">${place.icon || "📍"}</div>
          <div>
            <div style="font-weight:800;font-size:15px;">${escapeHtml(place.name)}</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:2px;">${escapeHtml(place.address || "Malaysia")}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;margin-top:12px;">
          <span class="badge-pill badge-cyan">📏 ~${km} km</span>
          <span class="badge-pill badge-green">⏱️ Anggaran ${estMin} min</span>
        </div>
      </div>
      <div class="grid-2">
        <button class="secondary-btn" id="spSetOriginBtn">🚩 Jadikan Lokasi Mula</button>
        <button class="primary-btn" id="spNavBtn" style="padding:10px;font-size:13px;">➤ Navigasi ke Sini</button>
      </div>
    `
    );

    document.getElementById("spSetOriginBtn").onclick = () => {
      state.origin = { lat: place.lat, lng: place.lng, label: place.name };
      MAP.setUserPos(place.lat, place.lng);
      MAP.centerOn(place.lat, place.lng, 13);
      closeSheet();
      showToast("🚩 Lokasi mula ditukar ke " + place.name);
    };
    document.getElementById("spNavBtn").onclick = () => computeRoutesToPlace(place);
  }

  function selectPlace(place, startRoutePlanner = false) {
    if (place.id && !place.id.startsWith("osm_") && !state.recentSearches.includes(place.id)) {
      state.recentSearches.unshift(place.id);
      saveRecentSearches(state.recentSearches);
    }

    const input = document.getElementById("placeSearchInput");
    input.value = place.name;
    document.getElementById("clearSearchBtn").classList.remove("hidden");
    closeSearchDropdown();

    MAP.setSearchedPlace(place);
    MAP.centerOn(place.lat, place.lng, 13);

    if (startRoutePlanner) {
      computeRoutesToPlace(place);
    } else {
      openSearchedPlaceSheet(place);
    }
  }

  async function fetchNominatimMalaysia(query) {
    if (query.trim().length < 2) {
      state.remoteSearchResults = [];
      state.isSearchingRemote = false;
      return;
    }
    state.isSearchingRemote = true;
    renderSearchResults(query);
    try {
      const useProxy = window.location.protocol.startsWith("http") && window.location.port === "8765";
      const url = useProxy
        ? `/api/geocode?q=${encodeURIComponent(query)}`
        : `https://nominatim.openstreetmap.org/search?format=json&countrycodes=my&accept-language=ms,en&limit=7&q=${encodeURIComponent(query)}`;
      const res = await fetch(url);
      if (res.ok) {
        const items = await res.json();
        state.remoteSearchResults = (items || []).map((it, idx) => {
          const parts = (it.display_name || "").split(",");
          const shortTitle = parts[0] ? parts[0].trim() : query;
          const restAddr = parts.slice(1, 4).join(",").trim() || "Malaysia";
          return {
            id: `osm_${it.place_id || idx}`,
            name: shortTitle,
            category: "osm",
            icon: "📍",
            address: restAddr,
            lat: Number(it.lat),
            lng: Number(it.lon)
          };
        });
      }
    } catch (_) {
      state.remoteSearchResults = [];
    } finally {
      state.isSearchingRemote = false;
      if (!document.getElementById("searchDropdown").classList.contains("hidden")) {
        renderSearchResults(document.getElementById("placeSearchInput").value);
      }
    }
  }

  function openSearchDropdown() {
    document.getElementById("searchQuickChips").classList.remove("hidden");
    document.getElementById("searchDropdown").classList.remove("hidden");
    renderSearchResults(document.getElementById("placeSearchInput").value);
  }

  function closeSearchDropdown() {
    document.getElementById("searchQuickChips").classList.add("hidden");
    document.getElementById("searchDropdown").classList.add("hidden");
  }

  function renderSearchResults(rawQuery = "") {
    const q = rawQuery.trim().toLowerCase();
    const dropdown = document.getElementById("searchDropdown");

    let localList = DATA.places.filter((p) => {
      const catOk = state.searchCat === "all" || p.category === state.searchCat;
      if (!catOk) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q);
    });

    if (!q && state.searchCat === "all") {
      const recents = state.recentSearches.map((id) => DATA.places.find((p) => p.id === id)).filter(Boolean);
      const others = localList.filter((p) => !state.recentSearches.includes(p.id));
      localList = [...recents, ...others];
    }

    const combined = [...localList.slice(0, 5)];
    if (q) {
      state.remoteSearchResults.forEach((rp) => {
        if (!combined.some((lp) => lp.name.toLowerCase() === rp.name.toLowerCase())) {
          combined.push(rp);
        }
      });
    }

    let html = "";
    if (!q && state.searchCat === "all") {
      html += `<div class="section-label" style="padding:4px 8px 2px;">Destinasi Popular Seluruh Malaysia</div>`;
    } else if (q && state.isSearchingRemote) {
      html += `<div class="section-label" style="padding:4px 8px 2px;">🔍 Mencari alamat seluruh Malaysia...</div>`;
    }

    html += combined
      .slice(0, 8)
      .map((p, idx) => {
        const km = haversineKm(state.origin.lat, state.origin.lng, p.lat, p.lng).toFixed(1);
        return `
        <div class="search-result-item" data-res-idx="${idx}">
          <div class="sr-left">
            <div class="sr-icon">${p.icon}</div>
            <div style="min-width:0;">
              <div class="sr-title">${escapeHtml(p.name)}</div>
              <div class="sr-sub">${escapeHtml(p.address)} • ${km} km</div>
            </div>
          </div>
          <div class="sr-actions">
            <button class="sr-nav-btn" data-nav-idx="${idx}">➤ Pergi</button>
          </div>
        </div>`;
      })
      .join("");

    if (!combined.length && !state.isSearchingRemote) {
      html = `<div style="padding:12px;text-align:center;font-size:12px;color:#94a3b8;">Tiada hasil ditemui. Cuba taip nama bandar, negeri atau mercu tanda di Malaysia.</div>`;
    }

    dropdown.innerHTML = html;

    dropdown.querySelectorAll(".search-result-item[data-res-idx]").forEach((row) => {
      row.onclick = (e) => {
        if (e.target.dataset.navIdx !== undefined) return;
        const p = combined[Number(row.dataset.resIdx)];
        if (p) selectPlace(p, false);
      };
    });

    dropdown.querySelectorAll("[data-nav-idx]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const p = combined[Number(btn.dataset.navIdx)];
        if (p) selectPlace(p, true);
      };
    });
  }

  // ==================== PIN CLICK & GLOBAL HELPERS ====================
  function onPinClick(kind, item) {
    if (kind === "hazard") {
      openSheet(
        item.kind === "flood" ? "Amaran Banjir Kilat" : "Amaran Penutupan Jalan",
        `
        <div class="card-box">
          <div style="font-weight:800;font-size:15px;">${item.title}</div>
          <div style="font-size:12.5px;color:#cbd5e1;margin-top:6px;">
            ${item.kind === "flood" ? `Paras air semasa: <strong>${item.depth}</strong><br/>Status: ${item.passability}` : `Sebab: ${item.reason}<br/>Tempoh: ${item.window}`}
          </div>
          <div style="font-size:11px;color:#94a3b8;margin-top:8px;">Dikemaskini ${item.updated}</div>
        </div>
        <button class="primary-btn" onclick="window.__tujuSmartAvoid()">⚡ Cari Laluan Alternatif Pintar</button>
      `
      );
    } else if (kind === "camera") openCameraSheet();
    else if (kind === "rr") openRRSheet();
    else if (kind === "report") openTrafficSheet();
    else if (kind === "contact") openLiveShareSheet();
    else if (kind === "searched") openSearchedPlaceSheet(item);
  }

  function toggleLayer(name) {
    state.layers[name] = !state.layers[name];
    MAP.setLayer(name, state.layers[name]);
    document.querySelectorAll(`.layer-chip[data-layer="${name}"]`).forEach((chip) => {
      chip.classList.toggle("active", state.layers[name]);
    });
  }

  window.__tujuFocus = (lat, lng) => {
    closeSheet();
    MAP.centerOn(lat, lng, 14);
  };
  window.__tujuNavPlace = (id, source) => {
    const item = source === "rr" ? DATA.rrStops.find((x) => x.id === id) : DATA.places.find((x) => x.id === id);
    if (item) {
      computeRoutesToPlace({
        id: item.id,
        name: item.name,
        icon: "⛽",
        address: item.highway || item.address || "Malaysia",
        lat: item.lat,
        lng: item.lng
      });
    }
  };
  window.__tujuTestCamVoice = (limit) => {
    VOICE.speak(`Perhatian, kamera had laju di hadapan. Had laju ialah ${limit} kilometer sejam.`, "camera");
  };
  window.__tujuSmartAvoid = () => {
    const place = state.currentDestPlace || DATA.places[0];
    computeRoutesToPlace(place);
  };
  window.__tujuConfirmRep = (id) => {
    const r = DATA.communityReports.find((x) => x.id === id);
    if (r) r.confirmations++;
    openTrafficSheet();
    showToast("👍 Terima kasih atas pengesahan anda!");
  };
  window.__tujuResolveRep = (id) => {
    DATA.communityReports = DATA.communityReports.filter((x) => x.id !== id);
    updateTrafficBadge();
    MAP.refreshAllMarkers();
    openTrafficSheet();
    showToast("✓ Laporan ditanda selesai.");
  };
  window.__tujuVoiceCmd = (cmd) => {
    closeSheet();
    if (cmd === "klcc") {
      const p = DATA.places.find((x) => x.id === "my_klcc");
      if (p) selectPlace(p, true);
    } else if (cmd === "penang") {
      const p = DATA.places.find((x) => x.id === "my_penang");
      if (p) selectPlace(p, true);
    } else if (cmd === "cari_rr") {
      openRRSheet();
      VOICE.speak("Memaparkan hentian R&R terdekat di Malaysia.", "nav");
    } else if (cmd === "kongsi_lokasi") {
      state.activeShareIds = DATA.contacts.map((c) => c.id);
      syncLiveShareState();
      VOICE.speak("Perkongsian lokasi langsung dengan keluarga telah diaktifkan.", "reroute");
      showToast("📡 Lokasi dikongsi dengan keluarga!");
    }
  };

  // ==================== INIT ====================
  function init() {
    MAP.init(document.getElementById("tujuMap"), {
      onPinClick,
      onMapPick: (pos) => {
        state.pendingReportPos = pos;
        openReportSheet();
      }
    });
    updateTrafficBadge();
    updateTicker();

    document.getElementById("btnHomeLogo").onclick = () => MAP.recenter();
    document.getElementById("btnRR").onclick = openRRSheet;
    document.getElementById("btnKamera").onclick = openCameraSheet;
    document.getElementById("btnInfoTrafik").onclick = openTrafficSheet;

    document.getElementById("collapseHeroBtn").onclick = () => {
      document.getElementById("heroBanner").classList.toggle("collapsed");
    };
    document.getElementById("tickerActionBtn").onclick = openTrafficSheet;

    document.getElementById("btnZoomIn").onclick = () => MAP.zoomIn();
    document.getElementById("btnZoomOut").onclick = () => MAP.zoomOut();
    document.getElementById("btnRecenter").onclick = () => useBrowserGps(false);

    document.getElementById("btnReport").onclick = () => openReportSheet();
    document.getElementById("btnTujuPlus").onclick = openTujuPlusHub;
    document.getElementById("btnLiveShare").onclick = openLiveShareSheet;
    document.getElementById("btnSOS").onclick = openSOSSheet;
    document.getElementById("stopShareQuickBtn").onclick = () => {
      state.activeShareIds = [];
      syncLiveShareState();
      showToast("Perkongsian lokasi dihentikan.");
    };

    const mapStyles = [
      { id: "buildings", label: "🏘️ Peta: Rumah (Gelap)" },
      { id: "street", label: "🗺️ Peta: Rumah (Terang)" },
      { id: "sat", label: "🛰️ Peta: Satelit (Foto)" }
    ];
    let styleIdx = 0;
    document.getElementById("mapStyleCycleBtn").onclick = (e) => {
      styleIdx = (styleIdx + 1) % mapStyles.length;
      const st = mapStyles[styleIdx];
      MAP.setBaseStyle(st.id);
      e.currentTarget.textContent = st.label;
    };

    document.querySelectorAll(".layer-chip[data-layer]").forEach((chip) => {
      chip.onclick = () => toggleLayer(chip.dataset.layer);
    });

    // Search Tempat Seluruh Malaysia
    const searchInput = document.getElementById("placeSearchInput");
    const clearSearchBtn = document.getElementById("clearSearchBtn");
    searchInput.addEventListener("focus", openSearchDropdown);
    searchInput.addEventListener("input", () => {
      const val = searchInput.value;
      clearSearchBtn.classList.toggle("hidden", !val.trim());
      openSearchDropdown();
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => fetchNominatimMalaysia(val), 360);
    });
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const firstRow = document.querySelector("#searchDropdown .search-result-item");
        if (firstRow) firstRow.click();
      } else if (e.key === "Escape") {
        closeSearchDropdown();
      }
    });
    clearSearchBtn.onclick = () => {
      searchInput.value = "";
      state.remoteSearchResults = [];
      clearSearchBtn.classList.add("hidden");
      MAP.setSearchedPlace(null);
      renderSearchResults("");
      searchInput.focus();
    };
    document.getElementById("searchMicBtn").onclick = openVoiceCommandSheet;
    document.querySelectorAll(".sq-chip").forEach((chip) => {
      chip.onclick = () => {
        state.searchCat = chip.dataset.qcat;
        document.querySelectorAll(".sq-chip").forEach((c) => c.classList.toggle("active", c === chip));
        renderSearchResults(searchInput.value);
      };
    });
    document.addEventListener("pointerdown", (e) => {
      if (!e.target.closest("#searchContainer")) closeSearchDropdown();
    });

    // Bottom Dock
    document.getElementById("btnNavigasi").onclick = openNavigationSheet;
    document.getElementById("btnVoiceCmd").onclick = openVoiceCommandSheet;
    document.getElementById("btnFeedbackQuick").onclick = openFeedbackSheet;
    document.getElementById("btnEndNav").onclick = () => stopNavigation(false);
    document.getElementById("simSpeedToggleBtn").onclick = (e) => {
      state.navSpeedMultiplier = state.navSpeedMultiplier === 1 ? 2.5 : 1;
      e.target.textContent = state.navSpeedMultiplier === 1 ? "1x" : "2.5x";
    };

    // HUD
    document.getElementById("voiceMuteHudBtn").onclick = (e) => {
      const m = VOICE.toggleMute();
      e.target.textContent = m === "mute" ? "🔇" : "🔊";
    };
    document.getElementById("acceptRerouteBtn").onclick = () => {
      const safe = state.computedRoutes.find((r) => !r.hasHazard) || state.computedRoutes[0];
      if (safe) {
        state.selectedRouteId = safe.id;
        document.getElementById("smartRerouteCard").classList.add("hidden");
        startNavigation();
        VOICE.speak("Laluan ditukar ke laluan alternatif selamat bebas banjir.", "reroute");
      }
    };
    document.getElementById("dismissRerouteBtn").onclick = () => {
      document.getElementById("smartRerouteCard").classList.add("hidden");
    };

    document.getElementById("closeSheetBtn").onclick = closeSheet;
    document.getElementById("sheetBackdrop").onclick = closeSheet;

    // Desktop toolbar
    document.getElementById("toggleFrameBtn").onclick = (e) => {
      const shell = document.getElementById("appShell");
      const isPhone = shell.classList.toggle("phone-frame");
      shell.classList.toggle("full-frame", !isPhone);
      e.target.textContent = isPhone ? "📱 Mod Telefon" : "🖥️ Mod Lebar";
      setTimeout(() => MAP.invalidate(), 280);
    };

    document.getElementById("setOriginBtn").onclick = openOriginSheet;

    document.getElementById("simulateHazardBtn").onclick = () => {
      const route = getSelectedRoute();
      const targetPt =
        route && route.coords && route.coords.length > 2
          ? route.coords[Math.floor(route.coords.length / 2)]
          : [state.origin.lat + 0.015, state.origin.lng + 0.015];

      DATA.hazards.unshift({
        id: "haz_sim_" + Date.now(),
        kind: "flood",
        title: "Banjir Kilat Baharu (Simulasi Langsung)",
        lat: targetPt[0],
        lng: targetPt[1],
        radiusMeters: 850,
        depth: "0.50m",
        passability: "Jalan ditutup kepada kenderaan ringan",
        updated: "Baru sahaja",
        active: true
      });
      updateTrafficBadge();
      updateTicker();
      MAP.refreshAllMarkers();
      MAP.centerOn(targetPt[0], targetPt[1], 13);
      VOICE.speak("Amaran baharu: Banjir kilat dikesan di hadapan. Sila gunakan laluan alternatif pintar.", "hazard");
      showToast("🌊 Simulasi amaran banjir baharu diaktifkan!");
    };
  }

  document.addEventListener("DOMContentLoaded", init);
})();
