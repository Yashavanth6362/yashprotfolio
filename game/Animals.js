// Wildlife: deer graze in the countryside and bolt at gunshots
const Animals = {
  list: [],
  init() { const B = Mesh.B(), c = [.5,.33,.2], l = [.35,.23,.14];
    B.box(0,1,0,.5,.55,1.2,c); B.cyl([0,1.15,-.5], [0,1.7,-.85], .12, 5, c, .09, false); B.sph([0,1.8,-.95], .2, 3, c, 0, .9, .8, 1.3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl([sx*.17,.75,sz*.45], [sx*.17,0,sz*.45], .06, 4, l, .04, false);
    for (const s of [-1, 1]) B.cyl([s*.08,1.95,-.95], [s*.22,2.3,-.9], .02, 3, l, .01, false); B.box(0,1.05,.65,.1,.14,.08,[.9,.9,.85]); this.mesh = B.done(); },
  spawn(rng) { this.list = [];
    for (let k = 0; k < 600 && this.list.length < 16 && Elevation.isLand(); k++) { const x = (rng()-.5)*Elevation.SIZE*.8, z = (rng()-.5)*Elevation.SIZE*.8, y = Elevation.h(x, z);
      if (y < 4 || y > 40 || Building.hit(x, z, 40) || World.inPoi(x, z, 30)) continue;
      this.list.push({ T:3, x, y, z, hx:x, hz:z, yaw:rng()*6.28, hp:50, st:'walk', fl:0, wt:rng()*4, tx:x, tz:z, ax:0, az:0, hb:[0,1,0,.8], dt:0,
        hit(d) { this.hp -= d; this.fl = 10; if (this.hp <= 0) { this.st = 'down'; this.dt = 0; Loot.drop(this.x, this.y, this.z, 100); } } }); } },
  alert(x, z, r) { for (const a of this.list) if (a.st === 'walk' && Math.hypot(a.x-x, a.z-z) < r) { a.fl = 8; a.ax = x; a.az = z; } },
  update(dt) {
    for (const a of this.list) { if (a.st === 'down') { a.dt += dt; if (a.dt > 30) { a.st = 'walk'; a.hp = 50; } continue; }
      const flee = a.fl > 0; if (flee) a.fl -= dt; let want;
      if (flee) want = Math.atan2(-(a.x-a.ax), -(a.z-a.az));
      else { a.wt -= dt; if (a.wt <= 0 || Math.hypot(a.tx-a.x, a.tz-a.z) < 2) { a.tx = a.hx+(Math.random()-.5)*60; a.tz = a.hz+(Math.random()-.5)*60; a.wt = 4+Math.random()*8; } want = Math.atan2(-(a.tx-a.x), -(a.tz-a.z)); }
      a.yaw += E.clamp(E.angd(want-a.yaw), -3*dt, 3*dt); const sp = flee ? 9 : (a.wt > 3 ? 1.1 : 0), nx = a.x-Math.sin(a.yaw)*sp*dt, nz = a.z-Math.cos(a.yaw)*sp*dt;
      if (Elevation.h(nx, nz) > 2.5 && !Building.hit(nx, nz, 3)) { a.x = nx; a.z = nz; } else a.wt = 0; a.y = Elevation.h(a.x, a.z); }
  },
  draw(cam) { for (const a of this.list) { if (Math.abs(a.x-cam[0]) > 300 || Math.abs(a.z-cam[2]) > 300) continue; if (Vehicle.sh && a.st !== 'down') Mesh.draw(Vehicle.sh, E.model(a.x, a.y+.08, a.z, a.yaw, .9));
    Mesh.draw(a.m || this.mesh, a.st === 'down' ? E.model(a.x, a.y+.3, a.z, a.yaw, 1, 0, 1.5) : E.model(a.x, a.y, a.z, a.yaw, 1, 0, 0)); } }
};
