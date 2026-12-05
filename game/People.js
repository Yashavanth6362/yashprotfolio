// Pedestrians: wander towns, run in panic when shots are fired, fall when hit
const People = {
  list: [], bodies: [], leg: null,
  init() {
    const cols = [[.8,.2,.2],[.2,.4,.8],[.9,.8,.2],[.2,.6,.3],[.7,.7,.75],[.6,.3,.7]], skin = [[.9,.7,.55],[.7,.5,.35],[.45,.3,.2],[.95,.8,.7]];
    this.bodies = cols.map((c, i) => { const B = Mesh.B(); B.box(0,1.15,0,.5,.7,.28,c); B.sph([0,1.72,0],.17,4,skin[i%4]); B.cyl([-.33,1.45,0],[-.33,.85,0],.07,5,c,.06,false); B.cyl([.33,1.45,0],[.33,.85,0],.07,5,c,.06,false); B.sph([0,1.9,0],.18,3,[.15,.1,.08],0,.45); return B.done(); });
    const L = Mesh.B(); L.cyl([0,0,0], [0,-.8,0], .11, 5, [.15,.17,.25], .09, false); this.leg = L.done();
  },
  add(t, rng, c, crime = .7, w = 140) { const x = t.x+(rng()-.5)*w, z = t.z+(rng()-.5)*w, yaw = rng()*6.28; if (c === undefined) c = Math.floor(rng()*6);
    const n = { T: 0, t, x, z, y: 0, yaw, c, hp: 40, st: 'walk', fl: 0, wt: rng()*5, ph: rng()*6, tx: t.x, tz: t.z, ax: 0, az: 0, hb: [0,1.1,0,.6], dt: 0, crime,
      hit(d) { this.hp -= d; People.alert(this.x, this.z, 160); Police.crime(this.crime); if (this.hp <= 0) { this.st = 'down'; this.dt = 0; Loot.drop(this.x, this.y, this.z, 50+Math.floor(Math.random()*250)); } } };
    Building.push(n, .5); n.y = Elevation.h(n.x, n.z); this.list.push(n); return n; },
  spawn(towns, rng) { this.list = []; for (const t of towns) for (let k = 0; k < 14; k++) this.add(t, rng); },
  alert(x, z, r) { for (const n of this.list) if (n.st === 'walk' && Math.hypot(n.x-x, n.z-z) < r) { n.fl = 8+Math.random()*5; n.ax = x; n.az = z; } },
  near(x, z, r) { return this.list.some(n => n.st === 'walk' && Math.hypot(n.x-x, n.z-z) < r); },
  calm() { for (const n of this.list) n.fl = 0; },
  update(dt) {
    for (const n of this.list) {
      if (n.st === 'down') { n.dt += dt; if (n.dt > 25) { n.st = 'walk'; n.hp = 40; n.x = n.t.x+(Math.random()-.5)*(n.t.w || 150)*.8; n.z = n.t.z+(Math.random()-.5)*(n.t.w || 150)*.8; Building.push(n, .5); } continue; }
      const flee = n.fl > 0; if (flee) n.fl -= dt; let want;
      if (flee) want = Math.atan2(-(n.x-n.ax), -(n.z-n.az));
      else { n.wt -= dt; if (n.wt <= 0 || Math.hypot(n.tx-n.x, n.tz-n.z) < 2) { n.tx = n.t.x+(Math.random()-.5)*(n.t.w || 150); n.tz = n.t.z+(Math.random()-.5)*(n.t.w || 150); n.wt = 6+Math.random()*8; } want = Math.atan2(-(n.tx-n.x), -(n.tz-n.z)); }
      n.yaw += E.clamp(E.angd(want-n.yaw), -4*dt, 4*dt); const sp = flee ? 5.5 : 1.4, nx = n.x-Math.sin(n.yaw)*sp*dt, nz = n.z-Math.cos(n.yaw)*sp*dt;
      if (Elevation.h(nx, nz) > .9) { n.x = nx; n.z = nz; } else { n.wt = 0; n.yaw += 2*dt; }
      Building.push(n, .45); n.y = Elevation.h(n.x, n.z); n.ph += sp*dt*2.4; n.sp = sp;
    }
  },
  draw(cam) {
    for (const n of this.list) { if (Math.abs(n.x-cam[0]) > 280 || Math.abs(n.z-cam[2]) > 280) continue;
      if (n.st === 'down') { Mesh.draw(this.bodies[n.c], E.model(n.x, n.y+.2, n.z, n.yaw, 1, -Math.PI/2)); continue; }
      if (Vehicle.sh) Mesh.draw(Vehicle.sh, E.model(n.x, n.y+.08, n.z, 0, .45)); Mesh.draw(this.bodies[n.c], E.model(n.x, n.y, n.z, n.yaw)); const sw = Math.sin(n.ph)*(n.sp > 3 ? .9 : .5), cy = Math.cos(n.yaw), sy = Math.sin(n.yaw);
      for (const s of [-1, 1]) Mesh.draw(this.leg, E.model(n.x+cy*.13*s, n.y+.8, n.z-sy*.13*s, n.yaw, 1, sw*s)); }
  }
};
