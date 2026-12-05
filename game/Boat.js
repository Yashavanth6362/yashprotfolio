// Speedboats + shared water-vehicle physics (also used by Ship.js)
const Boat = {
  mesh(col) {
    const B = Mesh.B(), w = [.95,.95,.97];
    B.box(0,.45,.6,2.2,.9,4,w); B.cyl([0,.45,-1.4], [0,.45,-3.6], 1.1, 8, w, .05); B.box(0,.92,.6,2.22,.12,4.02,col);
    B.box(0,1.3,.9,1.6,.8,1.6,[.12,.16,.22]); B.box(0,1.75,.9,1.7,.1,1.8,w); B.box(0,.9,2.7,.5,.9,.4,[.1,.1,.12]);
    B.box(0,1.1,-.5,1.5,.4,.7,[.2,.2,.24]); B.box(0,1.45,-.9,1.7,.5,.06,[.15,.25,.35]);
    return B.done();
  },
  spot(rng, d0, d1, ld) {
    for (let k = 0; k < 4000; k++) { const a = rng()*6.283, r = (200+rng()*580)*Elevation.K, x = Math.cos(a)*r, z = Math.sin(a)*r, h = Elevation.h(x, z); if (h > d0 || h < d1) continue;
      for (let j = 0; j < 8; j++) { const b = j*.785; if (Elevation.h(x+Math.cos(b)*ld, z+Math.sin(b)*ld) > 1) return [x, z, b]; } }
    return null;
  },
  spawn(rng) {
    const cols = [[.1,.3,.8],[.7,.05,.1],[.85,.65,.12],[.05,.35,.25]];
    for (let k = 0; k < 5; k++) { let s = this.spot(rng, -2.5, -6, 50); if (!s) { if (Elevation.isLand()) continue; s = [(rng()-.5)*500, (rng()-.5)*500, 0]; }
      Vehicle.add({ k:'boat', m:this.mesh(cols[k%4]), x:s[0], z:s[1], y:0, yaw:Math.PI/2-s[2], rad:3, mx:30, acc:13, turn:1.4, cam:[11,4.5], name:'Luxury Speedboat' }); }
  },
  float(v, dt, t) { v.y = (v.k === 'ship' ? -.3 : 0)+Math.sin(t*1.6+v.x*.1)*.12; v.pit = -v.sp*.004+Math.sin(t*1.3+v.z*.1)*.02; v.rol = Math.sin(t*1.1+v.x*.12)*.03; },
  step(v, dt, i, t) {
    v.sp += i.f*v.acc*dt*(i.run ? 1.5 : 1); if (!i.f) v.sp *= Math.pow(.6, dt); const mx = v.mx*(i.run ? 1.3 : 1); v.sp = E.clamp(v.sp, -mx*.3, mx);
    v.yaw -= i.r*dt*v.turn*E.clamp(v.sp/6, -1, 1); const nx = v.x-Math.sin(v.yaw)*v.sp*dt, nz = v.z-Math.cos(v.yaw)*v.sp*dt, lim = Elevation.SIZE/2-10;
    if (Elevation.h(nx, nz) > (v.k === 'ship' ? -5 : -1.4) || Math.abs(nx) > lim || Math.abs(nz) > lim) v.sp *= -.25; else { v.x = nx; v.z = nz; }
    this.float(v, dt, t);
  }
};
