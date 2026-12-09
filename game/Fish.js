// Fish: schools in the sea and lakes
const Fish = {
  list: [], meshes: [],
  init() { this.meshes = [[1,.55,.1],[.2,.5,.9],[.75,.78,.82],[.9,.85,.2]].map(c => { const B = Mesh.B(); B.sph([0,0,0], .3, 3, c, 0, .6, .45, 1.4); B.quad([0,0,.4], [0,.22,.7], [0,0,.58], [0,-.22,.7], c, [0,0,0]); return B.done(); }); },
  build(rng) {
    this.list = [];
    const add = (x, z, R, wl, n) => { for (let k = 0; k < n; k++) { const a = rng()*6.28, r = rng()*R, fx = x+Math.cos(a)*r, fz = z+Math.sin(a)*r, gh = Elevation.h(fx, fz); if (gh > wl-2) continue;
      this.list.push({ T:2, x:fx, y:E.clamp(wl-1-rng()*6, gh+.5, wl-1), z:fz, hx:x, hz:z, R, wl, yaw:rng()*6.28, sp:1.5+rng()*1.5, k:Math.floor(rng()*4), ph:rng()*6, hb:[0,0,0,.5], dead:false, hit() { this.dead = true; } }); } };
    for (const l of Elevation.lakes) add(l.x, l.z, l.r*.7, l.L, 14);
    for (let s = 0; s < 12; s++) { let x, z, n = 0; do { const a = rng()*6.28, r = (200+rng()*560)*Elevation.K; x = Math.cos(a)*r; z = Math.sin(a)*r; } while (Elevation.h(x, z) > -5 && n++ < 300); add(x, z, 40, 0, 8); }
  },
  update(dt, t) {
    for (const f of this.list) { if (f.dead) continue; const dx = f.hx-f.x, dz = f.hz-f.z, d = Math.hypot(dx, dz); let want = f.yaw;
      if (d > f.R) want = Math.atan2(-dx, -dz); else if (Math.random() < dt*.5) want = f.yaw+(Math.random()-.5)*2;
      f.yaw += E.clamp(E.angd(want-f.yaw), -2*dt, 2*dt); const nx = f.x-Math.sin(f.yaw)*f.sp*dt, nz = f.z-Math.cos(f.yaw)*f.sp*dt, gh = Elevation.h(nx, nz);
      if (gh > f.wl-1.6) f.yaw += E.clamp(E.angd(Math.atan2(-dx, -dz)-f.yaw), -3*dt, 3*dt); else { f.x = nx; f.z = nz; }
      f.y = E.clamp(f.y+Math.sin(t*.7+f.ph)*dt*.4, gh+.4, f.wl-.8); }
  },
  draw(cam, t) { for (const f of this.list) { if (f.dead || Math.abs(f.x-cam[0]) > 200 || Math.abs(f.z-cam[2]) > 200) continue; Mesh.draw(this.meshes[f.k], E.model(f.x, f.y, f.z, f.yaw, 1, 0, Math.sin(t*9+f.ph)*.12)); } }
};
