// Roads: town streets + winding inter-town highways, ribbons draped on terrain; paths used by traffic AI
const Road = {
  paths: [], all: [], M: null,
  near(x, z, r) { for (const p of this.all) if (Math.abs(p[0]-x) < r && Math.abs(p[1]-z) < r) return true; return false; },
  build(towns, rng) {
    this.paths = []; this.all = []; const B = Mesh.B(), asp = [.13,.13,.15];
    const ribbon = (pts, w) => { for (let i = 0; i < pts.length-1; i++) { const a = pts[i], b = pts[i+1], dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz) || 1, ux = -dz/l, uz = dx/l;
      const ya = Elevation.h(a[0], a[1]) + .15, yb = Elevation.h(b[0], b[1]) + .15;
      B.quad([a[0]+ux*w, ya, a[1]+uz*w], [a[0]-ux*w, ya, a[1]-uz*w], [b[0]-ux*w, yb, b[1]-uz*w], [b[0]+ux*w, yb, b[1]+uz*w], asp, [a[0], ya-1, a[1]]);
      if (i%2 === 0) { const m0 = [a[0]+dx*.2, ya+.04, a[1]+dz*.2], m1 = [a[0]+dx*.8, yb+.04, a[1]+dz*.8];
        B.quad([m0[0]+ux*.12, m0[1], m0[2]+uz*.12], [m0[0]-ux*.12, m0[1], m0[2]-uz*.12], [m1[0]-ux*.12, m1[1], m1[2]-uz*.12], [m1[0]+ux*.12, m1[1], m1[2]+uz*.12], [.9,.9,.8], [a[0], ya-1, a[1]]); } } };
    for (const t of towns) {
      const xs = [], zs = []; for (let k = -16; k <= 16; k++) { xs.push([t.x+k*5, t.z]); zs.push([t.x, t.z+k*5]); }
      ribbon(xs, 5); ribbon(zs, 5); this.paths.push(xs, zs); this.all.push(...xs, ...zs);
    }
    const done = new Set();
    towns.forEach((a, i) => { const ord = towns.map((b, j) => [j, Math.hypot(a.x-b.x, a.z-b.z)]).filter(o => o[0] !== i).sort((p, q) => p[1]-q[1]).slice(0, 2);
      for (const [j] of ord) { const key = Math.min(i, j)+'-'+Math.max(i, j); if (done.has(key)) continue; done.add(key); const b = towns[j];
        const L = Math.hypot(b.x-a.x, b.z-a.z), n = Math.ceil(L/6), amp = 20 + rng()*25, ph = rng()*6, pts = []; let ok = true;
        for (let k = 0; k <= n; k++) { const t = k/n, px = a.x + (b.x-a.x)*t - (b.z-a.z)/L*Math.sin(t*Math.PI*2+ph)*amp*Math.sin(t*Math.PI), pz = a.z + (b.z-a.z)*t + (b.x-a.x)/L*Math.sin(t*Math.PI*2+ph)*amp*Math.sin(t*Math.PI);
          if (Elevation.h(px, pz) < 1.2) { ok = false; break; } pts.push([px, pz]); }
        if (ok) { ribbon(pts, 4); this.paths.push(pts); this.all.push(...pts); } } });
    const link = (a, b) => { const L = Math.hypot(b.x-a.x, b.z-a.z); if (L < 30) return; const n = Math.ceil(L/6), amp = 15+rng()*20, ph = rng()*6, pts = []; let ok = true;
      for (let k = 0; k <= n; k++) { const t = k/n, px = a.x + (b.x-a.x)*t - (b.z-a.z)/L*Math.sin(t*Math.PI*2+ph)*amp*Math.sin(t*Math.PI), pz = a.z + (b.z-a.z)*t + (b.x-a.x)/L*Math.sin(t*Math.PI*2+ph)*amp*Math.sin(t*Math.PI);
        if (Elevation.h(px, pz) < 1.2) { ok = false; break; } pts.push([px, pz]); } if (ok) { ribbon(pts, 4); this.paths.push(pts); this.all.push(...pts); } };
    for (const p of World.pois) { if (!p.road || !towns.length) continue; const a = { x:p.rx !== undefined ? p.rx : p.x, z:p.rz !== undefined ? p.rz : p.z };
      link(a, towns.reduce((m, t) => Math.hypot(t.x-a.x, t.z-a.z) < Math.hypot(m.x-a.x, m.z-a.z) ? t : m)); }
    this.M = B.done();
  },
  draw() { Mesh.draw(this.M); }
};
