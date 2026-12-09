// WebAudio: gunshots, engines, ambient waves, calm Peace-mode music (all synthesized, no files)
const Snd = {
  c: null,
  init() { if (this.c) return; try { const C = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.m = C.createGain(); this.m.gain.value = .5; this.m.connect(C.destination);
    const n = this.nb = C.createBuffer(1, C.sampleRate, C.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1;
    this.eng = C.createOscillator(); this.eg = C.createGain(); this.eg.gain.value = 0; const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; this.eng.type = 'sawtooth'; this.eng.frequency.value = 50;
    this.eng.connect(f); f.connect(this.eg); this.eg.connect(this.m); this.eng.start();
    const s = C.createBufferSource(); s.buffer = n; s.loop = true; const wf = C.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 380; const wg = C.createGain(); wg.gain.value = .05; s.connect(wf); wf.connect(wg); wg.connect(this.m); s.start();
    const mk = (ty, fr, q) => { const b = C.createBufferSource(); b.buffer = n; b.loop = true; const f = C.createBiquadFilter(); f.type = ty; f.frequency.value = fr; f.Q.value = q; const g = C.createGain(); g.gain.value = 0; b.connect(f); f.connect(g); g.connect(this.m); b.start(); return g; };
    this.rg = mk('highpass', 2400, .7); this.fg = mk('bandpass', 650, .5); this.wd = mk('bandpass', 380, .4); } catch (e) { this.c = null; } },
  tone(f, d, v, type) { if (!this.c) return; const C = this.c, o = C.createOscillator(), g = C.createGain(), t = C.currentTime; o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t+d); o.connect(g); g.connect(this.m); o.start(t); o.stop(t+d+.05); },
  mix(r, f, w) { if (!this.c || !this.rg) return; const t = this.c.currentTime; this.rg.gain.setTargetAtTime(r*.16, t, .5); this.fg.gain.setTargetAtTime(f*.4, t, .3); this.wd.gain.setTargetAtTime(w*.09, t, .6); },
  shot(k, v = .7) { if (!this.c) return; const C = this.c, s = C.createBufferSource(), fl = C.createBiquadFilter(), g = C.createGain(), t = C.currentTime; s.buffer = this.nb; fl.type = 'lowpass'; fl.frequency.value = [2500, 4000, 1500][k];
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t+[.18, .1, .35][k]); s.connect(fl); fl.connect(g); g.connect(this.m); s.start(t); s.stop(t+.4); },
  engine(on, sp, kind) { if (!this.c) return; const t = this.c.currentTime; this.eg.gain.setTargetAtTime(on ? .05 : 0, t, .15); if (on) this.eng.frequency.setTargetAtTime(kind === 'plane' ? 80+Math.abs(sp)*2.4 : kind === 'heli' ? 70+Math.abs(sp)*1.5 : kind === 'car' ? 35+Math.abs(sp)*3.2 : 28+Math.abs(sp)*2, t, .1); },
  music(on) { if (on && !this.mt) { this.mt = setInterval(() => this.note(), 2600); this.note(); } else if (!on && this.mt) { clearInterval(this.mt); this.mt = 0; } },
  note() { const C = this.c; if (!C) return; const sc = [0, 2, 4, 7, 9, 12, 14]; this.mi = ((this.mi || 0)+1)%4; const root = [0, 5, 3, 7][this.mi];
    for (const k of [0, 2, 4]) { const o = C.createOscillator(), g = C.createGain(), t = C.currentTime; o.type = 'sine'; o.frequency.value = 174.6*Math.pow(2, (root+sc[(k+(Math.random()*3|0))%7])/12);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t+1.2); g.gain.linearRampToValueAtTime(0, t+4); o.connect(g); g.connect(this.m); o.start(t); o.stop(t+4.2); } }
};
