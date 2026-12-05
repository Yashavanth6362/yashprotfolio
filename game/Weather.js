// Weather controller: rain / storm / snow (particles live in Rain.js + Snow.js), lighting, thunder, wet ground, snow cover, ambience
const Weather = {
  rain: 0, target: 0, snow: 0, starget: 0, t: 40, flash: 0, mode: 0, wind: .3,
  init() { Rain.init(); Snow.init(); },
  reset() { this.rain = this.target = this.snow = this.starget = 0; this.mode = 0; this.t = 40+Math.random()*50; Snow.cover = 0; },
  cycle() { this.mode = (this.mode+1)%4; this.target = [0, .55, 1, 0][this.mode]; this.starget = this.mode === 3 ? 1 : 0; this.t = 160; Game.toast('Weather: ' + ['☀ Clear', '🌧 Rain', '⛈ Storm', '❄ Snow'][this.mode]); },
  update(dt) {
    this.t -= dt;
    if (this.t <= 0) { this.t = 50+Math.random()*90; const b = Land.biome, r = Math.random(); let rn = 0, sn = 0;
      if (b === 2) sn = r < .5 ? .5+Math.random()*.5 : 0; else if (b === 1) rn = r < .08 ? .5 : 0; else if (r < .35) rn = .5+Math.random()*.5; else if (b === 0 && r > .92) sn = .6;
      this.target = rn; this.starget = sn; this.mode = sn ? 3 : rn > .7 ? 2 : rn ? 1 : 0;
      if (sn) Game.toast('❄ Snow is falling'); else if (rn) Game.toast('🌧 Rain is coming'); else if (this.rain > .2 || this.snow > .2) Game.toast('☀ The weather clears'); }
    this.rain += (this.target-this.rain)*dt*.15; this.snow += (this.starget-this.snow)*dt*.15;
    if (this.rain > .7 && Math.random() < dt*.08) { this.flash = 1; setTimeout(() => Snd.shot(2, .9), 700+Math.random()*900); }
    this.flash = Math.max(0, this.flash-dt*3); this.wind += (Math.sin(performance.now()/9000)*.5+.5-this.wind)*dt*.2;
    Snow.update(dt); if (this.rain > .15 && !Sun.uw) Rain.splash(dt, this.rain);
    Snd.mix(Sun.uw ? 0 : this.rain, Waterfall.near(), Math.max(this.rain, this.snow)*.8+this.wind*.25);
  },
  apply() {
    const r = this.rain, s = this.snow, c = Math.max(r, s); Sun.cov = c; Sun.wet = Math.min(1, r*1.25); Sun.snow = Snow.cover;
    if (c < .01 && !this.flash) return; const g = Sun.day*.45+.03, gs = Sun.day*.78+.05;
    Sun.col = Sun.col.map(v => v*(1-.65*r-.5*s)); Sun.amb = Sun.amb.map(v => v*(1-.25*r)+this.flash*.5+s*.05);
    Sun.hor = Sun.hor.map(v => v+(g-v)*r*.75+(gs-v)*s*.7); Sun.top = Sun.top.map(v => v+(g*.8-v)*r*.8+(gs*.9-v)*s*.75); Sun.fogD = .0016+.0035*r+.0045*s;
  },
  draw(VP, cam, t, h, fov) {
    if (Sun.uw) return; const q = [.35, .7, 1][Game.q]; Rain.draw(VP, cam, t, this.rain*q, this.wind); Snow.draw(VP, cam, t, this.snow*(.5+.5*q), h, fov);
  }
};
