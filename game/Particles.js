// Particles: boat wakes, helicopter downwash, swim splashes, bullet sparks, explosion fire (vehicle smoke removed)
const Particles = {
  list: [], m: {},
  init() { const mk = c => { const B = Mesh.B(); B.sph([0,0,0], 1, 3, c, 0); return B.done(); };
    this.m = { dust: mk([.62,.52,.38]), foam: mk([.95,.97,1]), spark: mk([1,.8,.3,1]), fire: mk([1,.45,.1,1]) }; },
  boom(x, y, z) { const r = () => Math.random()-.5; for (let k = 0; k < 24; k++) { const sp = k%3 === 0; this.emit(sp ? 'spark' : 'fire', x+r(), y+r(), z+r(), r()*14, 3+Math.random()*8, r()*14, sp ? .9 : .8, sp ? .3 : .7, 9); } Snd.shot(2, 1); },
  emit(k, x, y, z, vx, vy, vz, life, s, g = 0) { if (this.list.length > 350) this.list.shift(); this.list.push({ k, x, y, z, vx, vy, vz, l:life, L:life, s, g }); },
  update(dt) {
    for (let i = this.list.length-1; i >= 0; i--) { const p = this.list[i]; p.l -= dt; if (p.l <= 0) { this.list.splice(i, 1); continue; } p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt; p.vy -= p.g*dt; }
    const r = () => Math.random()-.5;
    for (const v of Vehicle.list) { if (Math.abs(v.x-P.x) > 160 || Math.abs(v.z-P.z) > 160) continue; const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);
      if ((v.k === 'boat' || v.k === 'ship') && Math.abs(v.sp) > 4 && Math.random() < dt*24) { const k = v.k === 'ship' ? 6 : 1; this.emit('foam', v.x+sy*2.5*k+r()*k, .1, v.z+cy*2.5*k+r()*k, r()*1.2, .3, r()*1.2, 1.6, .5*k); }
      else if (v.k === 'heli' && v.y-Elevation.h(v.x, v.z) < 14 && v.y-Elevation.h(v.x, v.z) > .8 && Math.random() < dt*30) this.emit('dust', v.x+r()*10, Elevation.h(v.x, v.z)+.3, v.z+r()*10, r()*7, .8, r()*7, 1.1, .5);
      if (v.burnt && v.burn > 0 && Math.random() < dt*8) this.emit('fire', v.x+r()*1.6, v.y+.9, v.z+r()*1.6, r(), 2.5, r(), .5, .5, 0); }
    if (P.mode === 'swim' && !P.under && !P.cur && P.moving && Math.random() < dt*12) this.emit('foam', P.x+r()*.8, Swim.wl(P.x, P.z)+.05, P.z+r()*.8, r(), .4, r(), 1, .18);
  },
  draw(t) { for (const p of this.list) { const u = p.l/p.L, s = p.s*(p.k === 'spark' ? u : (1+(1-u)*1.2)*Math.min(1, u*3)); Mesh.draw(this.m[p.k], E.model(p.x, p.y, p.z, 0, s)); } }
};
