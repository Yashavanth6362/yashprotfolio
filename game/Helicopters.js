// Helicopters: civilian + police, arcade flight model, spinning rotor
const Heli = {
  cache: {},
  mesh(pol, col) {
    const key = pol ? 'p' : col.join(); if (this.cache[key]) return this.cache[key]; const B = Mesh.B(), c = pol ? [.1,.12,.2] : col, dk = [.08,.08,.1];
    B.sph([0,1.3,0], 1, 5, c, 0, .85, 1, 1.8); B.sph([0,1.45,-1.2], .75, 4, [.1,.16,.26], 0, .7, .9, .9); B.cyl([0,1.4,1.4], [0,1.7,5.8], .28, 6, c, .1, false); B.box(0, 2.3, 5.7, .08, 1.1, .9, c);
    for (const s of [-1, 1]) { B.cyl([s*.9, .15, -1.4], [s*.9, .15, 1.4], .06, 5, dk); B.cyl([s*.9, .15, -.6], [s*.7, .9, -.6], .05, 4, dk); B.cyl([s*.9, .15, .7], [s*.7, .9, .7], .05, 4, dk); }
    B.cyl([0,2.1,0], [0,2.5,0], .15, 5, dk); if (pol) { B.sph([0,.7,-1.6], .22, 3, [1,.1,.1,1]); B.sph([0,2.4,1], .2, 3, [.1,.3,1,1]); }
    return this.cache[key] = B.done();
  },
  rotor() { if (this.rm) return this.rm; const B = Mesh.B(), d = [.08,.08,.1]; B.box(0,0,0,9.5,.05,.32,d); B.box(0,0,0,.32,.05,9.5,d); return this.rm = B.done(); },
  spawn(towns) { towns.forEach((t, i) => { const p = Building.pads[i]; if (!p) return; const cols = [[.85,.65,.12],[.9,.9,.92],[.05,.22,.75],[.65,.04,.08]];
    Vehicle.add({ k:'heli', m:this.mesh(false, cols[i%4]), m2:this.rotor(), x:p[0], z:p[1], y:Elevation.h(p[0], p[1])+.35, yaw:Math.PI, rad:4, cam:[16,5], name:'Luxury Helicopter' }); Vehicle.add({ k:'heli', m:this.mesh(false, cols[(i+2)%cols.length]), m2:this.rotor(), x:p[0]+16, z:p[1], y:Elevation.h(p[0]+16, p[1])+.35, yaw:Math.PI, rad:4, cam:[16,5], name:'Sport Helicopter' }); }); },
  step(v, dt, i) {
    const gy = Elevation.h(v.x, v.z)+.35, lim = Elevation.SIZE/2-5; v.yaw -= i.r*dt*1.5; v.vy += (i.up*12-v.vy)*dt*1.5; v.y += v.vy*dt;
    if (v.y <= gy) { v.y = gy; if (v.vy < 0) v.vy = 0; } if (v.y > 500) { v.y = 500; v.vy = 0; }
    const air = v.y > gy+.5; v.sp += ((air ? i.f*(i.run ? 60 : 32) : 0)-v.sp)*dt*1.3;
    const nx = v.x-Math.sin(v.yaw)*v.sp*dt, nz = v.z-Math.cos(v.yaw)*v.sp*dt;
    if (Building.hitY(nx, v.y, nz) || Math.abs(nx) > lim || Math.abs(nz) > lim) v.sp *= -.3; else { v.x = nx; v.z = nz; }
    v.pit += (-v.sp*.011-v.pit)*dt*3; v.rol += (-i.r*.3*(air ? 1 : 0)-v.rol)*dt*3; v.rot += dt*(air || i.up > 0 ? 30 : 12);
  }
};
