/* ============================================================
   SIGNAL — procedural audio (Web Audio, no samples)
   A tiny sequencer plays a different motif per decade.
   ============================================================ */

const Sound = (() => {
  let actx = null;
  let master = null;
  let musicBus = null;
  let noiseBuf = null;
  let crackleGain = null;
  let analyser = null;
  let analyserData = null;
  let steps = 0;
  let muted = false;
  let voiceOn = true;
  let musicFilter = null;

  let cfg = null;
  let step = 0;
  let nextTime = 0;

  const midiFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function ensure() {
    if (actx) return actx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();

    // gentle limiter so stacked voices stay warm, never brittle
    const comp = actx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 24;
    comp.ratio.value = 3;
    comp.attack.value = 0.005;
    comp.release.value = 0.25;

    analyser = actx.createAnalyser();
    analyser.fftSize = 1024;
    analyserData = new Float32Array(analyser.fftSize);

    master = actx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(comp);
    comp.connect(analyser);
    analyser.connect(actx.destination);

    musicBus = actx.createGain();
    musicBus.gain.value = 0.86;

    // the music comes out of a radio set in the level, so it can go thin
    // and quiet when the player walks away from it
    musicFilter = actx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 18000;
    musicFilter.Q.value = 0.6;
    musicBus.connect(musicFilter);
    musicFilter.connect(master);

    // slow tape wow on the music bus
    const wow = actx.createOscillator();
    const wowGain = actx.createGain();
    wow.frequency.value = 0.34;
    wowGain.gain.value = 0.07;
    wow.connect(wowGain);
    wowGain.connect(musicBus.gain);
    wow.start();

    const len = Math.floor(actx.sampleRate * 1.2);
    noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    startCrackle();
    return actx;
  }

  /* soft vinyl crackle bed */
  function startCrackle() {
    if (!actx || crackleGain) return;
    const src = actx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = actx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2400;
    f.Q.value = 0.5;
    const g = actx.createGain();
    g.gain.value = 0.02;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
    crackleGain = g;
  }

  function unlock() {
    ensure();
    if (actx && actx.state === 'suspended') actx.resume();
  }

  /* --- voices -------------------------------------------------- */
  function voice(freq, at, dur, type, vol, cutoff, bus) {
    if (!actx) return;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, at);
    o.detune.setValueAtTime((Math.random() - 0.5) * 16, at);
    let head = o;
    if (cutoff) {
      const f = actx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cutoff;
      f.Q.value = 0.9;
      o.connect(f);
      head = f;
    }
    const peak = Math.max(0.0002, vol);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + 0.014);
    g.gain.setValueAtTime(peak, at + Math.max(0.03, dur * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0008, at + dur);
    head.connect(g);
    g.connect(bus || musicBus);
    o.start(at);
    o.stop(at + dur + 0.03);
  }

  function noiseAt(at, dur, vol, freq, q, bus) {
    if (!actx || !noiseBuf) return;
    const s = actx.createBufferSource();
    s.buffer = noiseBuf;
    const f = actx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q || 0.9;
    const g = actx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f);
    f.connect(g);
    g.connect(bus || musicBus);
    s.start(at);
    s.stop(at + dur + 0.02);
  }

  function kickAt(at) {
    if (!actx) return;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(130, at);
    o.frequency.exponentialRampToValueAtTime(42, at + 0.16);
    g.gain.setValueAtTime(0.001, at);
    g.gain.exponentialRampToValueAtTime(0.5, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
    o.connect(g);
    g.connect(musicBus);
    o.start(at);
    o.stop(at + 0.3);
  }

  /* --- effects ------------------------------------------------ */
  function blip(freq, dur, type, vol, slideTo) {
    if (!ensure()) return;
    const t = actx.currentTime;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  function sfx(name) {
    if (!ensure() || muted) return;
    const t = actx.currentTime;
    switch (name) {
      case 'jump':
        blip(250, 0.12, 'square', 0.1, 560);
        break;
      case 'hop':
        blip(430, 0.14, 'triangle', 0.09, 880);
        noiseAt(t, 0.1, 0.05, 4000, 1.2, master);
        break;
      case 'land':
        noiseAt(t, 0.09, 0.07, 700, 0.8, master);
        break;
      case 'note':
        blip(1046, 0.1, 'triangle', 0.1);
        setTimeout(() => blip(1568, 0.16, 'triangle', 0.07), 60);
        break;
      case 'hurt':
        blip(190, 0.3, 'sawtooth', 0.13, 55);
        noiseAt(t, 0.24, 0.1, 500, 0.7, master);
        break;
      case 'deny':
        blip(170, 0.14, 'square', 0.09, 120);
        break;
      case 'lock':
        blip(1320, 0.08, 'square', 0.1, 1760);
        noiseAt(t, 0.05, 0.055, 3200, 1.6, master);
        break;
      case 'miss':
        blip(150, 0.16, 'sawtooth', 0.09, 90);
        noiseAt(t, 0.2, 0.07, 900, 0.7, master);
        break;
      case 'clear':
        [523, 659, 784, 1046].forEach((f, i) => voice(f, t + i * 0.12, 0.5, 'triangle', 0.16, 4000, master));
        break;
      case 'win':
        [392, 523, 659, 784, 1046, 1318].forEach((f, i) => voice(f, t + i * 0.16, 0.7, 'triangle', 0.15, 5000, master));
        break;
    }
  }

  /* --- music -------------------------------------------------- */
  function startMusic(decadeIndex) {
    ensure();
    if (!actx) return;
    cfg = DECADES[decadeIndex].music;
    step = 0;
    nextTime = actx.currentTime + 0.15;
  }

  function stopMusic() { cfg = null; }

  function playStep(s, at) {
    const m = cfg;
    if (!m) return;
    const pat = m.pattern;
    const idx = s % pat.length;
    const p = pat[idx];

    if (p >= 0) {
      const deg = m.degrees[p % m.degrees.length];
      const oct = 12 * Math.floor(p / m.degrees.length);
      voice(midiFreq(m.root + deg + oct + 12), at, m.dur, m.wave, 0.2, m.cutoff);
    }
    if (s % 4 === 0) {
      const b = m.bass[Math.floor(s / 4) % m.bass.length];
      voice(midiFreq(m.root - 12 + b), at, 0.28, 'triangle', 0.22, 800);
    }
    if (s % 8 === 0) kickAt(at);
    if (m.hats && s % 2 === 1) noiseAt(at, 0.05, 0.05, 7000, 1.4);
  }

  function tick() {
    if (!actx || !cfg || actx.state !== 'running') return;
    if (nextTime < actx.currentTime - 0.25) nextTime = actx.currentTime + 0.05;
    while (nextTime < actx.currentTime + 0.22) {
      playStep(step, nextTime);
      steps++;
      const m = cfg;
      const stepDur = 60 / m.bpm / 4;
      const swing = m.swing || 0;
      nextTime += stepDur * (step % 2 === 0 ? 1 + swing : 1 - swing);
      step++;
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.8;
    if (muted && window.speechSynthesis) window.speechSynthesis.cancel();
    return muted;
  }

  /* how close the player is to the radio set: 1 = next to it, 0 = far */
  function setProximity(v) {
    if (!actx || !musicFilter || !musicBus) return;
    const k = Math.max(0, Math.min(1, v));
    const f = 420 + 15600 * Math.pow(k, 1.7);
    const g = 0.3 + 0.7 * k;
    const t = actx.currentTime;
    musicFilter.frequency.setTargetAtTime(f, t, 0.12);
    musicBus.gain.setTargetAtTime(0.86 * g, t, 0.12);
  }

  /* station announcer: the browser speaks the line in a radio voice */
  function announce(text, pitch) {
    if (muted || !voiceOn || !text) return;
    const S = window.speechSynthesis;
    if (!S) return;
    try {
      S.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.94;
      u.pitch = pitch || 0.9;
      u.volume = 0.9;
      S.speak(u);
    } catch (e) { /* no voice on this browser */ }
  }

  function toggleVoice() {
    voiceOn = !voiceOn;
    if (!voiceOn && window.speechSynthesis) window.speechSynthesis.cancel();
    return voiceOn;
  }

  function rms() {
    if (!actx || !analyser) return 0;
    analyser.getFloatTimeDomainData(analyserData);
    let sum = 0;
    for (let i = 0; i < analyserData.length; i++) sum += analyserData[i] * analyserData[i];
    return Math.sqrt(sum / analyserData.length);
  }

  function debug() {
    return {
      state: actx ? actx.state : 'none',
      sequenced: steps,
      music: !!cfg,
      muted,
      voice: voiceOn,
      rms: rms()
    };
  }

  return {
    unlock, sfx, startMusic, stopMusic, tick, toggleMute, rms, debug,
    setProximity, announce, toggleVoice,
    isMuted: () => muted,
    isVoiceOn: () => voiceOn
  };
})();
