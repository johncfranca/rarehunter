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

  function playImpactSound(type) {
    try {
      const c = getCtx();
      if (!c) return fallbackTone(type);
      if (c.state === "suspended") c.resume();
      const now = c.currentTime;
      const shatter = type === "cardShatter";

      // Corpo grave do impacto: queda rápida de frequência, como pancada física.
      const bodyOsc = c.createOscillator();
      const bodyGain = c.createGain();
      bodyOsc.type = "sine";
      bodyOsc.frequency.setValueAtTime(shatter ? 118 : 86, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(shatter ? 42 : 34, now + (shatter ? .28 : .19));
      bodyGain.gain.setValueAtTime(shatter ? .2 : .3, now);
      bodyGain.gain.exponentialRampToValueAtTime(.001, now + (shatter ? .32 : .2));
      bodyOsc.connect(bodyGain);
      bodyGain.connect(c.destination);
      bodyOsc.start(now);
      bodyOsc.stop(now + (shatter ? .33 : .21));

      // Ruído filtrado cria o estalo seco e o arrasto dos fragmentos.
      const duration = shatter ? .48 : .13;
      const length = Math.floor(c.sampleRate * duration);
      const buffer = c.createBuffer(1, length, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const envelope = Math.pow(1 - i / length, shatter ? 1.65 : 3.8);
        data[i] = (Math.random() * 2 - 1) * envelope;
      }
      const noise = c.createBufferSource();
      noise.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = shatter ? "highpass" : "lowpass";
      filter.frequency.setValueAtTime(shatter ? 1650 : 460, now);
      if (shatter) filter.frequency.exponentialRampToValueAtTime(520, now + duration);
      const noiseGain = c.createGain();
      noiseGain.gain.setValueAtTime(shatter ? .24 : .3, now);
      noiseGain.gain.exponentialRampToValueAtTime(.001, now + duration);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(c.destination);
      noise.start(now);
      noise.stop(now + duration);

      // Pequeno estalo agudo, separado do grave, para marcar a ruptura.
      if (shatter) {
        const crack = c.createOscillator();
        const crackGain = c.createGain();
        crack.type = "triangle";
        crack.frequency.setValueAtTime(1850, now);
        crack.frequency.exponentialRampToValueAtTime(310, now + .095);
        crackGain.gain.setValueAtTime(.075, now);
        crackGain.gain.exponentialRampToValueAtTime(.001, now + .11);
        crack.connect(crackGain);
        crackGain.connect(c.destination);
        crack.start(now);
        crack.stop(now + .12);
      }
    } catch {}
  }

  function playSfx(type) {
    if (!sfxOn) return;
    if (type==="cardImpact" || type==="cardShatter") return playImpactSound(type);
    const file=FILES[type];
    if (!file) return fallbackTone(type);
    const candidates=DIRS.map((d)=>`${d}/${file}`);
    let i=0;
    const next=()=>{
      if(i>=candidates.length) return fallbackTone(type);
      const a=new Audio(candidates[i++]); a.volume=type==="click"?.45:.75;
      a.play().catch(()=>next());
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