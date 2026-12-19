// Enjin Navigasi Suara Pintar TuJu+ (Web Speech API + Web Audio Chimes + Sarikata Langsung)
window.TujuVoice = (function () {
  const settings = {
    lang: "ms-MY", // "ms-MY" | "en-US"
    mode: "full", // "full" | "alerts" | "mute"
    rate: 1.02,
    pitch: 1.0,
    chimes: true
  };

  let audioCtx = null;
  let toastTimer = null;

  function ensureAudioCtx() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playChime(type = "info") {
    if (!settings.chimes || settings.mode === "mute") return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes =
        type === "camera"
          ? [880, 1174]
          : type === "hazard"
          ? [520, 420, 520]
          : type === "reroute"
          ? [587, 784, 987]
          : [660];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type === "hazard" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.08, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.15);
      });
    } catch (_) {
      // Abaikan jika browser menyekat audio automatik sebelum interaksi
    }
  }

  function showSubtitle(text) {
    const toast = document.getElementById("voiceToast");
    const label = document.getElementById("voiceToastText");
    if (!toast || !label) return;

    label.textContent = text;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
    }, 4800);
  }

  function speak(text, category = "nav") {
    if (settings.mode === "mute") return;
    if (settings.mode === "alerts" && category === "nav") return;

    if (category === "camera" || category === "hazard" || category === "reroute") {
      playChime(category);
    }

    showSubtitle(text);

    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = settings.lang;
      utter.rate = settings.rate;
      utter.pitch = settings.pitch;

      const voices = window.speechSynthesis.getVoices();
      const match =
        voices.find((v) => v.lang.toLowerCase().startsWith(settings.lang.slice(0, 2).toLowerCase())) ||
        voices.find((v) => v.lang.toLowerCase().includes("id")) ||
        null;
      if (match) utter.voice = match;

      window.speechSynthesis.speak(utter);
    } catch (_) {
      // Fallback sarikata visual sudah dipaparkan
    }
  }

  function toggleMute() {
    if (settings.mode === "mute") {
      settings.mode = "full";
    } else {
      settings.mode = "mute";
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    }
    return settings.mode;
  }

  return {
    settings,
    speak,
    playChime,
    toggleMute,
    showSubtitle
  };
})();
