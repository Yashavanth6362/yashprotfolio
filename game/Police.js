// Police: wanted level, patrol cars + helicopter chase, arrest and gunfire (disabled in Peace mode)
const Police = {
  wanted: 0, heat: 0, calm: 0, beep: 0, arrest: 0, out: 0, alt: false,
  crime(n) { if (Game.peace) return; this.heat += n; this.calm = 0; if (this.heat >= 1) { this.heat = 0; if (this.wanted < 3) { this.wanted++; Game.toast('Wanted level ' + this.wanted + '!'); } } },
  clear() { this.wanted = 0; this.heat = 0; this.arrest = 0; this.out = 0; Vehicle.list = Vehicle.list.filter(v => !v.pol || v === Vehicle.cur); },
  spawn(P) { for (let k = 0; k < 8; k++) { const a = Math.random()*6.28, d = 100+Math.random()*60, x = P.x+Math.cos(a)*d, z = P.z+Math.sin(a)*d; if (Elevation.h(x, z) < 2 || Building.hit(x, z, 3)) continue;
    Vehicle.add({ k:'car', type:'police', pol:true, m:Vehicle.mesh('police', 'black'), x, z, yaw:Math.random()*6.28, mx:44, ai:true, name:'Police Cruiser' }); return; } },
  spawnHeli(P) { Vehicle.add({ k:'heli', pol:true, m:Heli.mesh(true), m2:Heli.rotor(), x:P.x+120, z:P.z, y:Elevation.h(P.x, P.z)+60, ai:true, rad:4, name:'Police Helicopter' }); },
  update(dt, P) {
    if (Game.peace) { if (this.wanted || Vehicle.list.some(v => v.pol)) this.clear(); return; }
    this.calm += dt; if (this.wanted && this.calm > 25) { this.wanted--; this.calm = 0; if (!this.wanted) Game.toast('Wanted level cleared'); }
    const pol = Vehicle.list.filter(v => v.pol);
    if (!this.wanted) { if (pol.length) { this.out += dt; if (this.out > 8) this.clear(); } return; } this.out = 0;
    this.beep -= dt; if (this.beep < 0) { this.beep = .55; this.alt = !this.alt; Snd.tone(this.alt ? 780 : 620, .3, .025, 'square'); }
    if (pol.filter(v => v.k === 'car').length < this.wanted*2 && Math.random() < dt*.8) this.spawn(P);
    if (this.wanted >= 3 && !pol.some(v => v.k === 'heli')) this.spawnHeli(P);
    let near = false;
    for (const v of pol) { const d = Math.hypot(v.x-P.x, v.z-P.z); v.cd = (v.cd || 0)-dt;
      if (d < 55 && v.cd <= 0) { v.cd = 1+Math.random(); if (Math.random() < .4) { P.hp -= v.k === 'heli' ? 4 : 6; Game.hurt(); } Snd.shot(0, .2); }
      if (v.k === 'car' && d < 7 && !P.cur && P.mode === 'foot') near = true; }
    if (near) { this.arrest += dt; if (this.arrest > 3) { P.cash = Math.max(0, P.cash-300); Game.toast('BUSTED! -$300'); this.clear(); Game.respawn(); } } else this.arrest = Math.max(0, this.arrest-dt);
  },
  ai(v, dt, P) {
    const dx = P.x-v.x, dz = P.z-v.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz);
    if (v.k === 'heli') { v.yaw += E.clamp(E.angd(want-v.yaw), -1.2*dt, 1.2*dt); v.sp += ((d > 30 ? 34 : 0)-v.sp)*dt; v.x -= Math.sin(v.yaw)*v.sp*dt; v.z -= Math.cos(v.yaw)*v.sp*dt;
      v.y += (Math.max(Elevation.h(v.x, v.z)+30, P.y+35)-v.y)*dt*.8; v.pit = -v.sp*.01; v.rot += dt*30; return; }
    v.yaw += E.clamp(E.angd(want-v.yaw), -2*dt, 2*dt); v.sp += ((d > 10 ? 27 : 0)-v.sp)*dt*1.2;
    const nx = v.x-Math.sin(v.yaw)*v.sp*dt, nz = v.z-Math.cos(v.yaw)*v.sp*dt;
    if (Elevation.h(nx, nz) < -.6 || Building.hit(nx, nz, 1.6)) { v.sp *= -.2; v.yaw += dt*2; } else { v.x = nx; v.z = nz; } Vehicle.align(v, dt);
  }
};
