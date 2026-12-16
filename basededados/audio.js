window.DuelAudio = (function () {
  const DIRS = ["../sons"];
  const FILES = {
    click: "clique.mp3",
    summon: "invocar.mp3",
    attack: "ataque.mp3",
    fusionStep: "fusao_carta.mp3",
    fusionFlash: "fusao_flash.mp3",
    discard: "descarte.mp3",
    draw: "comprar.mp3",
    victory: "vitoria.mp3",
    defeat: "derrota.mp3"
  };

  let sfxOn = true;
  let musicOn = true;
  let musicStarted = false;
  let musicRequest = 0;
  let ctx = null;

  const bgm = new Audio();
  bgm.loop = true;
  bgm.volume = 0.35;

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    return ctx;
  }

  function startMusic(ended = false) {
    if (!musicOn || musicStarted || ended) return;
    const request = ++musicRequest;
    bgm.src = `${DIRS[0]}/duelo.mp3`;
    const attempt = bgm.play();
    if (attempt && typeof attempt.then === "function") {
      attempt.then(() => { if (request === musicRequest) musicStarted = true; })
        .catch(() => { if (request === musicRequest) musicStarted = false; });
    } else musicStarted = true;
  }

  function stopMusic() {
    musicRequest++;
    bgm.pause();
    bgm.currentTime = 0;
    musicStarted = false;
  }

  function fallbackTone(type) {
    try {
      const c = getCtx();
      if (!c) return;
      if (c.state === "suspended") c.resume();
      const osc = c.createOscillator();
      const gain = c.createGain();
      const t = c.currentTime;

      if (type === "click") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(920, t);
        osc.frequency.exponentialRampToValueAtTime(420, t + 0.045);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        osc.start(t);
        osc.stop(t + 0.045);
      } else if (type === "victory") {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          osc.frequency.setValueAtTime(freq, t + idx * 0.12);
        });
        osc.type = "triangle";
        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
        osc.start(t);
        osc.stop(t + 0.65);
      } else if (type === "defeat") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(280, t);
        osc.frequency.linearRampToValueAtTime(110, t + 0.55);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.start(t);
        osc.stop(t + 0.55);
      } else {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(720, t);
        osc.frequency.exponentialRampToValueAtTime(180, t + 0.2);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.start(t);
        osc.stop(t + 0.2);
      }

      osc.connect(gain);
      gain.connect(c.destination);
    } catch {}
  }

  function playSfx(type) {
    if (!sfxOn) return;
    const file = FILES[type];
    if (!file) return fallbackTone(type);

    const candidates = DIRS.map((d) => `${d}/${file}`);
    let i = 0;
    const next = () => {
      if (i >= candidates.length) return fallbackTone(type);
      const a = new Audio(candidates[i++]);
      a.volume = type === "click" ? 0.45 : 0.75;
      a.play().catch(() => next());
    };
    next();
  }

  function setMusicEnabled(on, ended = false) {
    musicOn = Boolean(on);
    if (musicOn) startMusic(ended);
    else stopMusic();
    return musicOn;
  }

  function setSfxEnabled(on) {
    sfxOn = Boolean(on);
    if (sfxOn) playSfx("click");
    return sfxOn;
  }

  document.addEventListener("pointerdown", () => {
    if (musicOn && bgm.paused) startMusic(false);
  }, { passive: true });

  return {
    playSfx,
    startMusic,
    stopMusic,
    setMusicEnabled,
    setSfxEnabled,
    isMusicEnabled: () => musicOn,
    isSfxEnabled: () => sfxOn
  };
})();