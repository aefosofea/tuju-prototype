// Pangkalan Data Seluruh Malaysia TuJu+ (Koordinat GPS Sebenar lat/lng)
window.TUJU_DATA = {
  // Lokasi mula lalai (Kuala Lumpur Sentral — boleh ditukar ke GPS sebenar atau mana-mana bandar di Malaysia)
  userStart: { lat: 3.1342, lng: 101.6861, label: "KL Sentral, Kuala Lumpur" },

  // R&R & Hentian Rehat Lebuhraya Utama Seluruh Malaysia
  rrStops: [
    {
      id: "rr_sgbuloh",
      name: "R&R Sungai Buloh (Jejantas)",
      lat: 3.1897,
      lng: 101.5861,
      highway: "PLUS E1 KM 458.4",
      facilities: ["⛽ Petronas", "🕌 Surau", "🍜 Medan Selera", "⚡ Pengecas EV"],
      status: "Lancar • Banyak tempat letak kereta"
    },
    {
      id: "rr_rawang",
      name: "R&R Rawang (Arah Utara)",
      lat: 3.3145,
      lng: 101.5522,
      highway: "PLUS E1 KM 440.0",
      facilities: ["⛽ Petron", "🕌 Surau", "🍔 Pandu Lalu", "⚡ EV 120kW"],
      status: "Lancar • Tempat letak kereta tersedia"
    },
    {
      id: "rr_seremban",
      name: "R&R Seremban (Arah Selatan)",
      lat: 2.7489,
      lng: 101.9082,
      highway: "PLUS E2 KM 272.2",
      facilities: ["⛽ Shell", "🕌 Surau", "🍜 Medan Selera", "⚡ Gentari EV"],
      status: "Sederhana • Ramai pengunjung"
    },
    {
      id: "rr_tapah",
      name: "R&R Tapah (Arah Utara)",
      lat: 4.1984,
      lng: 101.2426,
      highway: "PLUS E1 KM 331.2",
      facilities: ["⛽ Petronas", "🕌 Surau", "🍉 Buah-buahan", "⚡ EV 50kW"],
      status: "Lancar • Stesen minyak beroperasi 24J"
    },
    {
      id: "rr_ayerkeroh",
      name: "R&R Ayer Keroh (Jejantas)",
      lat: 2.3456,
      lng: 102.2758,
      highway: "PLUS E2 KM 210.0",
      facilities: ["⛽ BHP", "🕌 Surau", "🍜 Medan Selera", "⚡ EV Charger"],
      status: "Lancar"
    },
    {
      id: "rr_skudai",
      name: "R&R Skudai (Arah Utara)",
      lat: 1.5641,
      lng: 103.6584,
      highway: "PLUS E2 KM 18.4",
      facilities: ["⛽ Petronas", "🕌 Surau", "🍜 Medan Selera", "⚡ EV 120kW"],
      status: "Lancar • Tempat letak kereta tersedia"
    },
    {
      id: "rr_machap",
      name: "R&R Machap (Arah Selatan)",
      lat: 1.8825,
      lng: 103.2614,
      highway: "PLUS E2 KM 74.0",
      facilities: ["⛽ Shell", "🕌 Surau", "☕ Kedai Kopi", "⚡ EV 50kW"],
      status: "Lancar"
    },
    {
      id: "rr_temerloh",
      name: "R&R Temerloh (LPT1)",
      lat: 3.4914,
      lng: 102.4163,
      highway: "Lebuhraya Pantai Timur E8 KM 130",
      facilities: ["⛽ Petronas", "🕌 Surau", "🐟 Patin Tempoyak", "⚡ EV Charger"],
      status: "Lancar"
    },
    {
      id: "rr_gurun",
      name: "R&R Gurun (Arah Utara)",
      lat: 5.8031,
      lng: 100.4832,
      highway: "PLUS E1 KM 80.5",
      facilities: ["⛽ Petronas", "🕌 Surau", "🍜 Medan Selera"],
      status: "Lancar"
    }
  ],

  // Kamera Had Laju (AWAS Tetap & Mudah Alih Komuniti + CCTV)
  speedCameras: [
    {
      id: "cam_kajang",
      type: "awas",
      name: "Kamera AWAS Kajang (PLUS E2 KM 301.6)",
      lat: 2.9718,
      lng: 101.7372,
      limit: 110,
      direction: "Arah Utara & Selatan"
    },
    {
      id: "cam_slim",
      type: "awas",
      name: "Kamera AWAS Slim River (PLUS E1 KM 375.9)",
      lat: 3.8351,
      lng: 101.4048,
      limit: 110,
      direction: "Arah Utara"
    },
    {
      id: "cam_menora",
      type: "awas",
      name: "Kamera AWAS Terowong Menora (E1 KM 257)",
      lat: 4.7032,
      lng: 101.0355,
      limit: 80,
      direction: "Zon Cerun Curam"
    },
    {
      id: "cam_pagoh",
      type: "awas",
      name: "Kamera AWAS Pagoh (PLUS E2 KM 146.8)",
      lat: 2.1384,
      lng: 102.7712,
      limit: 110,
      direction: "Arah Selatan"
    },
    {
      id: "cam_skudai",
      type: "awas",
      name: "Kamera AWAS Senai / Skudai (E2 KM 19)",
      lat: 1.5844,
      lng: 103.6492,
      limit: 110,
      direction: "Arah Utara"
    },
    {
      id: "cam_juru",
      type: "awas",
      name: "Kamera AWAS Juru (PLUS E1 KM 141)",
      lat: 5.3189,
      lng: 100.4316,
      limit: 90,
      direction: "Menghala Jambatan Pulau Pinang"
    },
    {
      id: "cam_kl_mobile",
      type: "mobile",
      name: "Perangkap Had Laju Komuniti — Jalan Tun Razak",
      lat: 3.1628,
      lng: 101.7185,
      limit: 70,
      direction: "Pusat Bandaraya KL"
    },
    {
      id: "cam_cctv_kl",
      type: "cctv",
      name: "CCTV Trafik Lebuhraya Persekutuan / Kerinchi",
      lat: 3.1125,
      lng: 101.6634,
      limit: null,
      status: "Trafik Sederhana • Cuaca Baik"
    }
  ],

  // Amaran Banjir & Penutupan Jalan Aktif di Malaysia
  hazards: [
    {
      id: "haz_srimuda",
      kind: "flood",
      title: "Banjir Kilat — Taman Sri Muda, Shah Alam",
      lat: 3.0252,
      lng: 101.5359,
      radiusMeters: 900,
      depth: "0.45m",
      passability: "Tidak boleh dilalui kereta kecil",
      updated: "4 minit lalu",
      active: true
    },
    {
      id: "haz_jelawai",
      kind: "flood",
      title: "Banjir Kilat — Jalan Jelawai / Pulai, Skudai",
      lat: 1.5515,
      lng: 103.6338,
      radiusMeters: 750,
      depth: "0.40m",
      passability: "Air bertakung di lorong kiri",
      updated: "6 minit lalu",
      active: true
    },
    {
      id: "haz_kl_closure",
      kind: "closure",
      title: "Penutupan Lorong — Lebuhraya AKLEH / Jalan Tun Razak",
      lat: 3.1585,
      lng: 101.7204,
      radiusMeters: 500,
      reason: "Kerja penyelenggaraan jalan malam",
      window: "22:30 – 05:00",
      updated: "12 minit lalu",
      active: true
    },
    {
      id: "haz_temerloh",
      kind: "flood",
      title: "Amaran Paras Air — Jalan Persekutuan Temerloh",
      lat: 3.4506,
      lng: 102.4175,
      radiusMeters: 950,
      depth: "0.35m",
      passability: "Kenderaan berat sahaja",
      updated: "19 minit lalu",
      active: true
    }
  ],

  // Laporan Trafik Komuniti
  communityReports: [
    {
      id: "rep1",
      category: "traffic",
      icon: "🚗",
      label: "Kesesakan Teruk",
      location: "Lebuhraya Persekutuan (Menghala PJ)",
      note: "Kenderaan bergerak perlahan selepas hujan lebat.",
      reporter: "Hafiz_KL",
      time: "5 min lalu",
      confirmations: 18,
      lat: 3.1162,
      lng: 101.6524
    },
    {
      id: "rep2",
      category: "pothole",
      icon: "🕳️",
      label: "Jalan Berlubang (MyJalan)",
      location: "Jalan Pulai 1, Skudai",
      note: "Lubang agak dalam di lorong kiri.",
      reporter: "NurulAina",
      time: "15 min lalu",
      confirmations: 11,
      lat: 1.5478,
      lng: 103.6251
    },
    {
      id: "rep3",
      category: "accident",
      icon: "💥",
      label: "Kemalangan Kecil",
      location: "PLUS E1 Berhampiran Tol Jalan Duta",
      note: "2 kenderaan di lorong kecemasan. Trafik perlahan 2 km.",
      reporter: "Suresh_MY",
      time: "9 min lalu",
      confirmations: 24,
      lat: 3.1738,
      lng: 101.6638
    }
  ],

  // Kenalan untuk Perkongsian Lokasi Langsung
  contacts: [
    { id: "c1", name: "Aisyah (Isteri)", role: "Keluarga", color: "#ec4899", avatar: "A", lat: 3.1495, lng: 101.6945, eta: "11 min ke KLCC" },
    { id: "c2", name: "Konvoi Utara (3 Kereta)", role: "Kumpulan Konvoi", color: "#f59e0b", avatar: "K", lat: 3.2150, lng: 101.5820, eta: "Berhampiran Sg. Buloh" },
    { id: "c3", name: "Ibu", role: "Keluarga", color: "#8b5cf6", avatar: "I", lat: 2.9264, lng: 101.6964, eta: "Di Putrajaya" }
  ],

  // Direktori Pantas Bandar, Negeri, Tol, R&R, Hospital & Lapangan Terbang Seluruh Malaysia
  places: [
    // Kuala Lumpur & Lembah Klang
    { id: "my_klcc", name: "KLCC / Menara Berkembar Petronas", category: "bandar", icon: "🏙️", address: "Kuala Lumpur City Centre, WP Kuala Lumpur", lat: 3.1579, lng: 101.7116 },
    { id: "my_putrajaya", name: "Putrajaya (Dataran Putra)", category: "bandar", icon: "🏛️", address: "Presint 1, WP Putrajaya", lat: 2.9364, lng: 101.6911 },
    { id: "my_shahalam", name: "Shah Alam (Pusat Bandar)", category: "bandar", icon: "🕌", address: "Seksyen 14, Shah Alam, Selangor", lat: 3.0733, lng: 101.5185 },
    { id: "my_klia", name: "KLIA Terminal 1 & 2", category: "airport", icon: "✈️", address: "Sepang, Selangor", lat: 2.7456, lng: 101.7099 },
    { id: "my_subang", name: "Lapangan Terbang Sultan Abdul Aziz Shah (Subang)", category: "airport", icon: "✈️", address: "Subang, Selangor", lat: 3.1306, lng: 101.5493 },
    { id: "my_hkl", name: "Hospital Kuala Lumpur (HKL)", category: "hospital", icon: "🏥", address: "Jalan Pahang, Kuala Lumpur", lat: 3.1716, lng: 101.7024 },
    { id: "my_tolduta", name: "Plaza Tol Jalan Duta (PLUS E1)", category: "tol", icon: "🛣️", address: "Lebuhraya Utara-Selatan, Kuala Lumpur", lat: 3.1753, lng: 101.6626 },
    { id: "my_tolsgbesi", name: "Plaza Tol Sungai Besi (PLUS E2)", category: "tol", icon: "🛣️", address: "Lebuhraya Utara-Selatan Arah Selatan", lat: 3.0472, lng: 101.7039 },

    // Johor
    { id: "my_jb", name: "Johor Bahru (JB Sentral / CIQ)", category: "bandar", icon: "🏙️", address: "Bandar Johor Bahru, Johor", lat: 1.4628, lng: 103.7647 },
    { id: "my_skudai_pulai", name: "Taman Pulai / Skudai (Jalan Pulai 1)", category: "bandar", icon: "🏘️", address: "Kangkar Pulai / Skudai, Johor", lat: 1.5485, lng: 103.6245 },
    { id: "my_tolskudai", name: "Plaza Tol Skudai (PLUS E2)", category: "tol", icon: "🛣️", address: "Lebuhraya PLUS E2, Skudai, Johor", lat: 1.5882, lng: 103.6478 },
    { id: "my_senai", name: "Lapangan Terbang Antarabangsa Senai", category: "airport", icon: "✈️", address: "Senai, Kulai, Johor", lat: 1.6413, lng: 103.6696 },
    { id: "my_hsa", name: "Hospital Sultanah Aminah (HSA)", category: "hospital", icon: "🏥", address: "Johor Bahru, Johor", lat: 1.4586, lng: 103.7463 },
    { id: "my_legoland", name: "LEGOLAND Malaysia / Iskandar Puteri", category: "bandar", icon: "🎢", address: "Iskandar Puteri, Johor", lat: 1.4274, lng: 103.6299 },

    // Melaka & Negeri Sembilan
    { id: "my_melaka", name: "Bandaraya Melaka (Jonker Walk / A Famosa)", category: "bandar", icon: "🏛️", address: "Melaka Tengah, Melaka", lat: 2.1944, lng: 102.2491 },
    { id: "my_seremban", name: "Seremban (Pusat Bandar)", category: "bandar", icon: "🏙️", address: "Seremban, Negeri Sembilan", lat: 2.7258, lng: 101.9424 },

    // Perak, Pulau Pinang, Kedah, Perlis (Utara)
    { id: "my_ipoh", name: "Ipoh (Bandaraya Perak)", category: "bandar", icon: "🏙️", address: "Ipoh, Perak", lat: 4.5975, lng: 101.0901 },
    { id: "my_cameron", name: "Cameron Highlands (Tanah Rata)", category: "bandar", icon: "🍓", address: "Cameron Highlands, Pahang", lat: 4.4718, lng: 101.3767 },
    { id: "my_penang", name: "George Town, Pulau Pinang", category: "bandar", icon: "🌉", address: "George Town, Pulau Pinang", lat: 5.4141, lng: 100.3288 },
    { id: "my_penang_apt", name: "Lapangan Terbang Antarabangsa Pulau Pinang", category: "airport", icon: "✈️", address: "Bayan Lepas, Pulau Pinang", lat: 5.2971, lng: 100.2769 },
    { id: "my_alorsetar", name: "Alor Setar (Menara Alor Setar)", category: "bandar", icon: "🏙️", address: "Alor Setar, Kedah", lat: 6.1248, lng: 100.3678 },
    { id: "my_langkawi", name: "Jeti Kuala Perlis / Feri Langkawi", category: "bandar", icon: "⛴️", address: "Kuala Perlis, Perlis", lat: 6.3982, lng: 100.1306 },
    { id: "my_kangar", name: "Kangar (Pusat Bandar)", category: "bandar", icon: "🏙️", address: "Kangar, Perlis", lat: 6.4414, lng: 100.1986 },

    // Pantai Timur (Pahang, Terengganu, Kelantan)
    { id: "my_genting", name: "Genting Highlands", category: "bandar", icon: "⛰️", address: "Bentong, Pahang", lat: 3.4236, lng: 101.7932 },
    { id: "my_kuantan", name: "Kuantan (Pusat Bandar / Teluk Cempedak)", category: "bandar", icon: "🏖️", address: "Kuantan, Pahang", lat: 3.8077, lng: 103.3260 },
    { id: "my_kt", name: "Kuala Terengganu (Drawbridge)", category: "bandar", icon: "🌉", address: "Kuala Terengganu, Terengganu", lat: 5.3302, lng: 103.1408 },
    { id: "my_kb", name: "Kota Bharu (Pusat Bandar)", category: "bandar", icon: "🏙️", address: "Kota Bharu, Kelantan", lat: 6.1254, lng: 102.2381 },

    // Sabah & Sarawak
    { id: "my_kuching", name: "Kuching Waterfront, Sarawak", category: "bandar", icon: "🐊", address: "Kuching, Sarawak", lat: 1.5586, lng: 110.3450 },
    { id: "my_miri", name: "Miri (Pusat Bandar), Sarawak", category: "bandar", icon: "🏙️", address: "Miri, Sarawak", lat: 4.3995, lng: 113.9914 },
    { id: "my_sibu", name: "Sibu, Sarawak", category: "bandar", icon: "🏙️", address: "Sibu, Sarawak", lat: 2.2873, lng: 111.8305 },
    { id: "my_kk", name: "Kota Kinabalu (KK Waterfront), Sabah", category: "bandar", icon: "🏔️", address: "Kota Kinabalu, Sabah", lat: 5.9804, lng: 116.0735 },
    { id: "my_kundasang", name: "Kundasang / Kinabalu Park, Sabah", category: "bandar", icon: "⛰️", address: "Ranau, Sabah", lat: 5.9862, lng: 116.5762 },
    { id: "my_sandakan", name: "Sandakan, Sabah", category: "bandar", icon: "🦧", address: "Sandakan, Sabah", lat: 5.8402, lng: 118.1179 },

    // R&R & Hospital Tambahan
    { id: "my_rr_sgbuloh", name: "R&R Sungai Buloh (Jejantas)", category: "rr", icon: "⛽", address: "PLUS E1 KM 458.4, Selangor", lat: 3.1897, lng: 101.5861 },
    { id: "my_rr_seremban", name: "R&R Seremban (Arah Selatan)", category: "rr", icon: "⛽", address: "PLUS E2 KM 272.2, Negeri Sembilan", lat: 2.7489, lng: 101.9082 },
    { id: "my_rr_tapah", name: "R&R Tapah (Arah Utara)", category: "rr", icon: "⛽", address: "PLUS E1 KM 331.2, Perak", lat: 4.1984, lng: 101.2426 },
    { id: "my_rr_skudai", name: "R&R Skudai (Arah Utara)", category: "rr", icon: "⛽", address: "PLUS E2 KM 18.4, Johor", lat: 1.5641, lng: 103.6584 },
    { id: "my_rr_temerloh", name: "R&R Temerloh (LPT1)", category: "rr", icon: "⛽", address: "LPT1 E8 KM 130, Pahang", lat: 3.4914, lng: 102.4163 },
    { id: "my_hsp", name: "Hospital Pulau Pinang", category: "hospital", icon: "🏥", address: "George Town, Pulau Pinang", lat: 5.4169, lng: 100.3112 }
  ]
};
