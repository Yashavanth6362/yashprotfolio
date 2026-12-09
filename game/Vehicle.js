// Vehicle registry: luxury cars, driving physics, traffic AI, enter / exit
const Vehicle = {
  list: [], cur: null, cache: {},
  TYPES: {
    hyper: { w:1.95, l:4.5, bh:.5, ch:.42, cz:.45, cl:1.7, wr:.36, sp:1, mx:62, nm:'Hyper GT' },
    gt: { w:1.9, l:4.7, bh:.6, ch:.5, cz:.5, cl:2.1, wr:.38, mx:52, nm:'Luxury Coupe' },
    limo: { w:2, l:7, bh:.8, ch:.6, cz:.3, cl:4, wr:.4, mx:38, nm:'Stretch Limo' },
    suv: { w:2.1, l:4.9, bh:.95, ch:.8, cz:.4, cl:2.8, wr:.5, mx:42, nm:'Luxury SUV' },
    sedan: { w:1.9, l:4.6, bh:.7, ch:.6, cz:.4, cl:2.4, wr:.38, mx:36, nm:'Sedan' },
    police: { w:1.9, l:4.6, bh:.7, ch:.6, cz:.4, cl:2.4, wr:.38, mx:44, nm:'Police Cruiser', pol:1 }
  },
  COL: { gold:[.85,.65,.12], ruby:[.65,.04,.08], black:[.03,.03,.04], pearl:[.9,.9,.92], blue:[.05,.22,.75], silver:[.6,.62,.66], green:[0,.33,.2], orange:[.9,.35,.05] },
  mesh(type, cn) {
    const key = type+cn; if (this.cache[key]) return this.cache[key];
    const T = this.TYPES[type], c = this.COL[cn] || [.9,.9,.9], col = [...(T.pol ? [.95,.95,.97] : c), .25], glass = [.08,.11,.16,.3], B = Mesh.B(), hw = T.w/2, hl = T.l/2, yb = T.wr+T.bh/2-.1, yt = T.wr+T.bh-.1;
    B.box(0, yb, 0, T.w, T.bh, T.l, col); B.box(0, yt+T.ch/2, T.cz, T.w*.86, T.ch, T.cl, glass); B.box(0, yt+T.ch+.04, T.cz, T.w*.8, .08, T.cl*.92, col);
    if (T.pol) { B.box(-.35, yt+T.ch+.16, T.cz, .5, .14, .3, [1,.1,.1,1]); B.box(.35, yt+T.ch+.16, T.cz, .5, .14, .3, [.1,.25,1,1]); B.box(0, yb, 0, T.w*1.01, T.bh*.35, T.l*.6, [.05,.05,.07]); }
    if (T.sp) { B.box(0, yt+.45, hl-.25, T.w*.9, .06, .5, col); for (const s of [-1, 1]) B.box(s*.7, yt+.22, hl-.25, .08, .4, .3, col); }
    for (const s of [-1, 1]) { B.box(s*hw*.68, yb+.05, -hl, .45, .16, .05, [1,.95,.7,1]); B.box(s*hw*.68, yb+.05, hl, .45, .14, .05, [1,.1,.1,1]); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx*hw, z = sz*hl*.62; B.cyl([x-.14, T.wr, z], [x+.14, T.wr, z], T.wr, 12, [.04,.04,.05]); B.cyl([x+sx*.12, T.wr, z], [x+sx*.17, T.wr, z], T.wr*.62, 10, [.8,.82,.86,.25]); }
    B.box(0, T.wr+.05, 0, T.w*1.004, .1, T.l*.78, [.03,.03,.04]); B.box(0, yb-.02, -hl, T.w*.5, .16, .04, [.02,.02,.03]); for (const s of [-1, 1]) B.box(s*(hw+.1), yt+.12, T.cz-T.cl*.32, .2, .12, .1, col);
    return this.cache[key] = B.done();
  },
  add(o) { const v = Object.assign({ x:0, y:0, z:0, yaw:0, pit:0, rol:0, sp:0, vy:0, ai:false, orig:false, rad:3, rot:0, cam:[9,4] }, o); v.hp = 100; v.T = 4; v.hb = [0, 1.2, 0, Math.max(2.2, v.rad*.75)]; v.hit = function (d) { Vehicle.damage(this, d); };
    if (o.y === undefined) v.y = Elevation.h(v.x, v.z); this.list.push(v); return v; },
  car(v, dt, i) {
    v.sp += (i.f > 0 ? i.f*20 : i.f*26)*dt*(i.run ? 1.7 : 1); if (!i.f) v.sp *= Math.pow(.45, dt);
    const mx = v.mx*(i.run ? 1.35 : 1); v.sp = E.clamp(v.sp, -mx*.35, mx); v.yaw -= i.r*dt*1.8*E.clamp(v.sp/7, -1, 1);
    const nx = v.x-Math.sin(v.yaw)*v.sp*dt, nz = v.z-Math.cos(v.yaw)*v.sp*dt, lim = Elevation.SIZE/2-8;
    if (Elevation.h(nx, nz) < -.6 || Building.hit(nx, nz, 1.6) || Math.abs(nx) > lim || Math.abs(nz) > lim) { if (Math.abs(v.sp) > 10) { this.damage(v, Math.abs(v.sp)*2.2); Snd.tone(90, .25, .2, 'sawtooth'); } v.sp *= -.3; } else { v.x = nx; v.z = nz; }
    this.align(v, dt); if (v.bike) v.rol = E.clamp(-i.r, -1, 1)*.45*E.clamp(Math.abs(v.sp)/12, 0, 1);
  },
  align(v, dt) {
    const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), fx = -sy*2, fz = -cy*2, H = Elevation.h, g = H(v.x, v.z), k = Math.min(1, dt*10);
    v.y += (g-v.y)*k; v.pit += (Math.atan2(H(v.x+fx, v.z+fz)-H(v.x-fx, v.z-fz), 4)-v.pit)*k; v.rol += (Math.atan2(H(v.x+cy, v.z-sy)-H(v.x-cy, v.z+sy), 2)-v.rol)*k;
  },
  follow(v, dt, spd) {
    const pts = v.path, tp = pts[v.pi], dx = tp[0]-v.x, dz = tp[1]-v.z;
    if (Math.hypot(dx, dz) < 7) { v.pi += v.dir; if (v.pi < 0 || v.pi >= pts.length) { v.dir = -v.dir; v.pi += v.dir*2; } return; }
    v.yaw += E.clamp(E.angd(Math.atan2(-dx, -dz)-v.yaw), -1.8*dt, 1.8*dt); v.sp += (spd-v.sp)*dt;
    v.x -= Math.sin(v.yaw)*v.sp*dt; v.z -= Math.cos(v.yaw)*v.sp*dt; this.align(v, dt);
  },
  damage(v, d) { if (Game.peace || v.burnt || v.k === 'ship') return; if (v.pol) Police.crime(.5); v.hp -= d/6; if (v.hp <= 0) this.explode(v); },
  explode(v) {
    v.burnt = true; v.burn = 20; v.sp = 0; v.ai = false; v.m2 = null; if (!this.bm) { const B = Mesh.B(); B.box(0,.8,0,2,1,4.4,[.04,.04,.04]); this.bm = B.done(); } v.m = this.bm;
    Particles.boom(v.x, v.y+1, v.z); if (v.k === 'heli' || v.k === 'plane') v.y = Elevation.h(v.x, v.z)+.3;
    for (const n of People.list) if (n.st === 'walk' && Math.hypot(n.x-v.x, n.z-v.z) < 14) n.hit(80);
    if (v === this.cur) { this.cur = null; P.cur = null; P.x += 3; P.hp -= 35; Game.hurt(); Snd.engine(false);
      if (v.k === 'boat') { P.mode = 'swim'; P.under = false; P.y = Swim.wl(P.x, P.z)+.5; } else { P.mode = 'foot'; P.y = Elevation.h(P.x, P.z)+1.7; } }
    else { const d = Math.hypot(P.x-v.x, P.z-v.z); if (d < 12) { P.hp -= 40*(1-d/12); Game.hurt(); } }
  },
  nearest(P, r) { let b = null, bd = r; for (const v of this.list) { if (v === this.cur || v.burnt) continue; const d = Math.hypot(v.x-P.x, v.z-P.z)-v.rad; if (d < bd && (v.k !== 'heli' || Math.abs(v.y-(P.y-1.7)) < 6)) { bd = d; b = v; } } return b; },
  enter(P) { const v = this.nearest(P, 4); if (!v) return false; this.cur = v; v.ai = false; P.cur = v; P.mode = v.k; Game.cam.yo = 0; Game.cam.po = 0; Game.toast(v.k === 'plane' ? '✈ ' + v.name + ' — W/S throttle · Space climb · C descend · A/D bank · V change view' : 'Driving: ' + v.name + ' — V changes the view'); return true; },
  exit(P) {
    const v = this.cur; if (!v) return; if ((v.k === 'heli' || v.k === 'plane') && v.y-Elevation.h(v.x, v.z) > 3) { Game.toast('Land first!'); return; } if (v.k === 'plane' && Math.abs(v.sp) > 9) { Game.toast('Stop the plane first (brake: C)'); return; }
    const o = v.rad+1.6; P.x = v.x+Math.cos(v.yaw)*o; P.z = v.z-Math.sin(v.yaw)*o;
    if (v.k === 'boat' || v.k === 'ship') { P.mode = 'swim'; P.under = false; P.y = Swim.wl(P.x, P.z)+.5; } else { P.mode = 'foot'; P.y = Elevation.h(P.x, P.z)+1.7; }
    v.sp = 0; v.ai = v.k === 'ship' && v.orig && Math.hypot(v.x, v.z) >= 640*Elevation.K; this.cur = null; P.cur = null; Snd.engine(false);
  },
  step(v, dt, i, t) { if (v.k === 'car') this.car(v, dt, i); else if (v.k === 'boat' || v.k === 'ship') Boat.step(v, dt, i, t); else if (v.k === 'plane') Plane.step(v, dt, i); else Heli.step(v, dt, i); },
  update(dt, t, i, P) {
    for (const v of this.list) {
      if (v.burnt) { v.burn -= dt; continue; }
      if (v === this.cur) this.step(v, dt, i, t);
      else if (v.ai) { if (v.pol) Police.ai(v, dt, P, t); else if (v.k === 'ship') Ship.ai(v, dt, t); else if (v.k === 'car' && v.path) this.follow(v, dt, v.cruise); }
      else if (v.k === 'boat' || v.k === 'ship') Boat.float(v, dt, t);
      else if (v.k === 'heli') v.rot += dt*(v.pol ? 30 : 0);
    }
  },
  draw(cam) { if (!this.sh) { const B = Mesh.B(); B.cyl([0,.03,0], [0,.06,0], 1, 14, [.02,.03,.02]); this.sh = B.done(); }
    for (const v of this.list) { const R = v.big ? 1100 : 500; if (Math.abs(v.x-cam[0]) > R || Math.abs(v.z-cam[2]) > R) continue;
    if (v.k === 'car' || v.k === 'heli' || v.k === 'plane') Mesh.draw(this.sh, E.model(v.x, Elevation.h(v.x, v.z)+.1, v.z, v.yaw, v.k === 'car' ? v.rad*.62 : v.k === 'plane' ? 7 : 3));
    if (v === this.cur && Drive.inside()) continue; Mesh.draw(v.m, E.model(v.x, v.y, v.z, v.yaw, 1, v.pit, v.rol)); if (v.m2 && v.k !== 'plane') Mesh.draw(v.m2, E.model(v.x, v.y+2.55, v.z, v.yaw+v.rot)); } },
  spawn(towns, rng) {
    this.list = []; this.cur = null; const types = ['hyper','gt','limo','suv','sedan','hyper','gt'], cols = Object.keys(this.COL);
    towns.forEach(t => { for (let k = 0; k < 6; k++) { const ty = types[Math.floor(rng()*types.length)], cn = cols[Math.floor(rng()*cols.length)], T = this.TYPES[ty];
      this.add({ k:'car', type:ty, m:this.mesh(ty, cn), x:t.x+(k%2 ? -7 : 7), z:t.z-45+k*16, yaw:k%2 ? Math.PI : 0, mx:T.mx, name:cn[0].toUpperCase()+cn.slice(1)+' '+T.nm }); } });
    Road.paths.forEach(p => { if (p.length < 20) return; for (let k = 0; k < 2; k++) { const ty = types[Math.floor(rng()*types.length)], cn = cols[Math.floor(rng()*cols.length)], T = this.TYPES[ty], pi = Math.floor(rng()*p.length);
      this.add({ k:'car', type:ty, m:this.mesh(ty, cn), x:p[pi][0], z:p[pi][1], path:p, pi, dir:rng() < .5 ? 1 : -1, ai:true, orig:true, cruise:9+rng()*8, mx:T.mx, name:cn[0].toUpperCase()+cn.slice(1)+' '+T.nm }); } });
  }
};
