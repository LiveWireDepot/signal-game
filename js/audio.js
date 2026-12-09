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
  let duckGain = null;
  let duckTimer = null;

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
    duckGain = actx.createGain();
    duckGain.gain.value = 1;
    musicBus.connect(musicFilter);
    musicFilter.connect(duckGain);
    duckGain.connect(master);

    // a small room, so the band is not glued to the speaker cone
    const revLen = Math.floor(actx.sampleRate * 1.4);
    const revBuf = actx.createBuffer(2, revLen, actx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = revBuf.getChannelData(ch);
      for (let i = 0; i < revLen; i++) {
        const k = i / revLen;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 2.8);
      }
    }
    const conv = actx.createConvolver();
    conv.buffer = revBuf;
    const revLp = actx.createBiquadFilter();
    revLp.type = 'lowpass';
    revLp.frequency.value = 2600;
    const revOut = actx.createGain();
    revOut.gain.value = 0.2;
    musicFilter.connect(conv);
    conv.connect(revLp);
    revLp.connect(revOut);
    revOut.connect(duckGain);

    // slow tape wow on the music bus, small enough to feel like tape
    const wow = actx.createOscillator();
    const wowGain = actx.createGain();
    wow.frequency.value = 0.34;
    wowGain.gain.value = 0.03;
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
    f.frequency.value = 1900;
    f.Q.value = 0.5;
    const g = actx.createGain();
    g.gain.value = 0.013;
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

  function kickAt(at, vol) {
    if (!actx) return;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, at);
    o.frequency.exponentialRampToValueAtTime(46, at + 0.14);
    g.gain.setValueAtTime(0.001, at);
    g.gain.exponentialRampToValueAtTime(vol || 0.36, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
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

  function sfx(name, kind) {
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
      case 'part': {
        /* a small click and a chime: each part has its own pitch */
        const f = kind === 'transistor' ? 1174 : kind === 'tube' ? 784 : kind === 'capacitor' ? 1046 : 988;
        blip(f, 0.09, 'triangle', 0.09);
        setTimeout(() => blip(f * 1.5, 0.15, 'triangle', 0.05), 55);
        break;
      }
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

  /* --- music --------------------------------------------------
     A bar is sixteen steps and a section is four bars. Each decade has four
     sections, so the form runs sixteen bars (A B C D) before it repeats:
     statement, answer, bridge, homecoming. The chord changes once a bar and
     the pad holds it.
     ------------------------------------------------------------ */
  function osc(type, freq, detune) {
    const o = actx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    if (detune) o.detune.value = detune;
    return o;
  }

  function pan(v) {
    if (!actx.createStereoPanner) return null;
    const p = actx.createStereoPanner();
    p.pan.value = v;
    return p;
  }

  /* sustained chord for one bar, two detuned voices per note */
  function pad(chord, at, dur, gain) {
    const m = cfg;
    const level = (m.padVol || 0.08) * (gain || 1);
    const out = actx.createGain();
    out.gain.setValueAtTime(0.0001, at);
    out.gain.linearRampToValueAtTime(level, at + 0.2);
    out.gain.setValueAtTime(level, at + dur * 0.62);
    out.gain.exponentialRampToValueAtTime(0.0006, at + dur);
    const f = actx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(m.cutoff * 0.55, at);
    f.frequency.linearRampToValueAtTime(m.cutoff * 1.05, at + dur * 0.6);
    f.Q.value = 0.6;
    out.connect(f);
    f.connect(musicBus);
    chord.forEach((off, i) => {
      const base = midiFreq(m.root - 12 + off);
      const p = pan((i - (chord.length - 1) / 2) * 0.45);
      const g = actx.createGain();
      g.gain.value = 0.85 / chord.length;
      g.connect(out);
      [-7, 6].forEach((d) => {
        const s = osc(m.padWave || 'triangle', base, d + (Math.random() - 0.5) * 5);
        if (p) { s.connect(p); p.connect(g); } else s.connect(g);
        s.start(at);
        s.stop(at + dur + 0.06);
      });
    });
  }

  /* the tune: one oscillator, a soft filter and a late vibrato */
  function lead(freq, at, dur, vol, wave) {
    const m = cfg;
    const o = osc(wave || m.leadWave || 'triangle', freq, (Math.random() - 0.5) * 6);
    const f = actx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(Math.min(5200, m.cutoff * 1.5), at);
    f.frequency.exponentialRampToValueAtTime(Math.max(300, m.cutoff * 0.6), at + dur);
    f.Q.value = 0.7;
    const vib = actx.createOscillator();
    const vibG = actx.createGain();
    vib.frequency.value = 5.1 + Math.random() * 0.7;
    vibG.gain.setValueAtTime(0, at);
    vibG.gain.linearRampToValueAtTime(3.2, at + Math.min(0.45, dur * 0.6));
    vib.connect(vibG);
    vibG.connect(o.detune);
    vib.start(at);
    vib.stop(at + dur + 0.03);
    const peak = Math.max(0.0004, vol);
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + 0.022);
    g.gain.setValueAtTime(peak * 0.9, at + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0006, at + dur);
    o.connect(f);
    f.connect(g);
    g.connect(musicBus);
    o.start(at);
    o.stop(at + dur + 0.04);
  }

  /* round bass: sine body with a little wood on top */
  function bass(freq, at, dur, vol) {
    const o = osc('sine', freq);
    const o2 = osc('triangle', freq);
    const g2 = actx.createGain();
    g2.gain.value = 0.32;
    const f = actx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 560;
    f.Q.value = 0.7;
    o.connect(f);
    o2.connect(g2);
    g2.connect(f);
    const peak = Math.max(0.004, vol);
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0006, at + dur);
    f.connect(g);
    g.connect(musicBus);
    o.start(at);
    o.stop(at + dur + 0.03);
    o2.start(at);
    o2.stop(at + dur + 0.03);
  }

  function duckMusic(on) {
    if (!actx || !duckGain) return;
    duckGain.gain.setTargetAtTime(on ? 0.34 : 1, actx.currentTime, 0.16);
  }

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
    const BAR = 16;
    const bar = Math.floor(s / BAR);
    const secs = m.sections;
    /* sixteen-bar form: four bars per section, in order, then back to A */
    const sec = secs[Math.floor(bar / 4) % secs.length];
    const chord = sec.chords[bar % 4];
    const pos = s % BAR;
    const stepDur = 60 / m.bpm / 4;
    const jitter = (Math.random() - 0.5) * 0.012;

    if (pos === 0) pad(chord, at, stepDur * BAR * 1.04, sec.level);

    const mel = sec.melody;
    const deg = mel[s % mel.length];
    if (deg >= 0) {
      const len = m.scale.length;
      const f = midiFreq(m.root + 12 + m.scale[deg % len] + 12 * Math.floor(deg / len));
      const long = pos % 4 === 0;
      const vol = (m.leadVol || 0.11) * (0.82 + Math.random() * 0.34);
      lead(f, at + jitter, stepDur * (long ? 3.4 : 1.8) * (0.9 + Math.random() * 0.2), vol);
    }

    /* bass walks the chord: root on one and two, fifth on three, root on four */
    if (pos % 4 === 0) {
      const beat = pos / 4;
      const pick = beat === 2 ? chord[2] || chord[0] : chord[0];
      bass(midiFreq(m.root - 24 + pick), at + jitter * 0.5, stepDur * 3.3, m.bassVol || 0.19);
    }

    if (m.drums !== false) {
      if (pos === 0) kickAt(at, 0.34);
      if (pos === 8) noiseAt(at, 0.14, 0.042, 1900, 0.8);
      if (m.hats && pos % 2 === 1) noiseAt(at + jitter, 0.045, 0.024 * (0.7 + Math.random() * 0.6), 8200, 1.6);
      /* a small fill turns the form at eight bars, a bigger one closes it */
      const lastBar = bar % 16 === 15;
      if (!lastBar && bar % 8 === 7 && pos >= 8 && pos % 2 === 0) noiseAt(at + jitter, 0.06, 0.016, 5200, 1.2);
      if (lastBar) {
        if (pos >= 8 && pos % 2 === 0) noiseAt(at + jitter, 0.07, 0.028, 4200, 1.1);
        if (pos % 4 === 2) noiseAt(at + jitter, 0.09, 0.024, 2600, 1.0);
      }
    }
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
    if (muted) duckMusic(false);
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
      u.rate = 0.92;
      u.pitch = pitch || 0.8;
      u.volume = 0.95;
      /* a low male voice reads less like a cartoon than the default voice */
      const vs = S.getVoices ? S.getVoices() : [];
      const pick = vs.find((v) => v.lang && v.lang.indexOf('en') === 0 &&
        /Daniel|Alex|Fred|Ralph|David|Guy|George|Arthur|Male/i.test(v.name)) ||
        vs.find((v) => v.lang && v.lang.indexOf('en') === 0);
      if (pick) u.voice = pick;
      /* step the music back while the announcer talks */
      const back = () => duckMusic(false);
      u.onstart = () => duckMusic(true);
      u.onend = back;
      u.onerror = back;
      clearTimeout(duckTimer);
      duckTimer = setTimeout(back, 2600 + text.length * 95);
      S.speak(u);
    } catch (e) { /* no voice on this browser */ }
  }

  function toggleVoice() {
    voiceOn = !voiceOn;
    if (!voiceOn && window.speechSynthesis) window.speechSynthesis.cancel();
    if (!voiceOn) duckMusic(false);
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
