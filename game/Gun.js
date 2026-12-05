// Weapons: pistol / SMG / rifle. Hitscan, tracers, recoil, first-person view model, crime + panic reactions
const Gun = {
  W: [{ n:'Pistol', dmg:25, rate:.28, auto:false, spr:.012, ammo:60, max:60 }, { n:'SMG', dmg:14, rate:.08, auto:true, spr:.04, ammo:150, max:150 }, { n:'Rifle', dmg:60, rate:.6, auto:false, spr:.003, ammo:30, max:30 }],
  i: 0, cd: 0, fl: 0, rec: 0, held: false, bul: [],
  init() { const mk = f => { const B = Mesh.B(); f(B); return B.done(); }, dk = [.1,.1,.12], mt = [.35,.36,.4];
    this.m = [mk(B => { B.box(0,0,-.2,.07,.1,.35,mt); B.box(0,-.12,0,.06,.2,.1,dk); }),
      mk(B => { B.box(0,0,-.25,.08,.12,.55,mt); B.box(0,-.16,-.1,.06,.22,.1,dk); B.box(0,-.14,-.3,.05,.2,.08,dk); B.box(0,.05,-.55,.03,.05,.2,dk); }),
      mk(B => { B.box(0,0,-.35,.08,.12,.9,dk); B.box(0,-.1,.05,.07,.16,.25,[.3,.2,.12]); B.box(0,.1,-.2,.05,.06,.3,mt); B.box(0,0,-.85,.04,.04,.25,mt); })];
    this.muz = mk(B => B.sph([0,0,0], .12, 3, [1,.85,.3,1])); this.tr = mk(B => B.box(0,0,-1.5,.025,.025,3,[1,.9,.5,1])); },
  update(dt, i, edge, c) {
    this.cd -= dt; this.fl -= dt; this.rec = Math.max(0, this.rec-dt*6); if (edge.sw) this.i = (this.i+1)%3;
    for (let k = this.bul.length-1; k >= 0; k--) { const b = this.bul[k]; b.t += dt; if (b.t*260 > b.l) this.bul.splice(k, 1); }
    if (Game.peace || P.cur || (P.mode === 'swim' && P.under)) { this.held = false; return; }
    const w = this.W[this.i]; if (i.fire && this.cd <= 0 && (w.auto || !this.held)) this.fire(c); this.held = i.fire;
  },
  fire(c) {
    const w = this.W[this.i]; if (w.ammo <= 0) { Snd.tone(200, .05, .1, 'square'); this.cd = .3; return; } w.ammo--; this.cd = w.rate; this.rec = 1; this.fl = .05; Snd.shot(this.i); if (navigator.vibrate) navigator.vibrate(8);
    let d = [c.f[0]+(Math.random()-.5)*w.spr*2, c.f[1]+(Math.random()-.5)*w.spr*2, c.f[2]+(Math.random()-.5)*w.spr*2]; const l = Math.hypot(...d); d = d.map(v => v/l); const o = c.p; let tb = 200;
    for (let t = 1; t < 200; t += 1.5) { const x = o[0]+d[0]*t, y = o[1]+d[1]*t, z = o[2]+d[2]*t; if (y < Elevation.h(x, z) || Building.hitY(x, y, z)) { tb = t; break; } }
    let best = null, bt = tb;
    for (const L of [People.list, Shark.list, Fish.list, Animals.list, Vehicle.list]) for (const e of L) { if (e.dead || e.st === 'down' || e.burnt || e === Vehicle.cur) continue;
      const oc = [e.x+e.hb[0]-o[0], e.y+e.hb[1]-o[1], e.z+e.hb[2]-o[2]], tca = oc[0]*d[0]+oc[1]*d[1]+oc[2]*d[2]; if (tca < 0 || tca > bt) continue;
      const d2 = oc[0]*oc[0]+oc[1]*oc[1]+oc[2]*oc[2]-tca*tca, r = e.hb[3]; if (d2 > r*r) continue; const t = tca-Math.sqrt(r*r-d2); if (t < bt) { bt = t; best = e; } }
    if (best) best.hit(w.dmg); else if (tb < 200) for (let k = 0; k < 4; k++) Particles.emit('spark', o[0]+d[0]*tb, o[1]+d[1]*tb, o[2]+d[2]*tb, (Math.random()-.5)*4, Math.random()*4, (Math.random()-.5)*4, .4, .07, 9);
    People.alert(o[0], o[2], 160); Animals.alert(o[0], o[2], 140); if (People.near(o[0], o[2], 70)) Police.crime(.34);
    this.bul.push({ p:[o[0]+d[0]*1.2, o[1]+d[1]*1.2-.1, o[2]+d[2]*1.2], d, l:bt, t:0, y:Math.atan2(-d[0], -d[2]), pt:Math.asin(d[1]) });
  },
  tracers() { for (const b of this.bul) { const s = b.t*260; Mesh.draw(this.tr, E.model(b.p[0]+b.d[0]*s, b.p[1]+b.d[1]*s, b.p[2]+b.d[2]*s, b.y, 1, b.pt)); } },
  view(c, t) {
    if (Game.peace || P.cur || (P.mode === 'swim' && P.under)) return; const g = E.gl; g.clear(g.DEPTH_BUFFER_BIT);
    const k = this.rec*.08, bob = P.moving ? Math.sin(t*8)*.012 : 0, a = .6-k, B = [0, 1, 2].map(j => c.p[j]+c.r[j]*.24-c.u[j]*(.22+bob)+c.f[j]*a);
    Mesh.draw(this.m[this.i], E.model(B[0], B[1], B[2], c.yaw, 1, c.pitch+this.rec*.05));
    if (this.fl > 0) { const z = -[-.4, -.65, -.97][this.i]; Mesh.draw(this.muz, E.model(B[0]+c.f[0]*z, B[1]+c.f[1]*z, B[2]+c.f[2]*z)); }
  }
};
