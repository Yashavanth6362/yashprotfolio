// Towns: buildings with night-lit windows, helipads, collision boxes
const Building = {
  boxes: [], M: null, pads: [],
  build(towns, rng) {
    this.boxes = []; this.pads = []; const B = Mesh.B(), pal = [[.75,.7,.62],[.6,.62,.68],[.8,.55,.45],[.5,.58,.52],[.85,.82,.75],[.45,.5,.6]], win = [.1,.14,.2,2];
    for (const t of towns) {
      for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) {
        if (!gx || !gz) continue; const cx = t.x+gx*26, cz = t.z+gz*26, dist = Math.hypot(gx, gz)*26; if (dist > 90) continue;
        const w = 12+rng()*5, d = 12+rng()*5, fl = 1 + Math.floor(rng()*(1+5*(1-dist/90))), H = fl*3.4, y0 = Elevation.h(cx, cz), col = pal[Math.floor(rng()*pal.length)], c = [cx, y0+H/2, cz];
        B.box(cx, y0+H/2, cz, w, H, d, col); B.box(cx, y0+H+.2, cz, w+.6, .4, d+.6, [.25,.25,.28]);
        this.boxes.push({ x: cx, z: cz, hw: w/2, hd: d/2, top: y0+H+.4 });
        for (let f = 0; f < fl; f++) { const ya = y0+f*3.4+1, yb = ya+1.5;
          for (let k = 0; k < Math.floor(w/3.2); k++) { const x = cx-w/2+1.6+k*3.2; for (const s of [-1, 1]) { const zf = cz+s*(d/2+.05); B.quad([x-.8, ya, zf], [x+.8, ya, zf], [x+.8, yb, zf], [x-.8, yb, zf], win, c); } }
          for (let k = 0; k < Math.floor(d/3.2); k++) { const z = cz-d/2+1.6+k*3.2; for (const s of [-1, 1]) { const xf = cx+s*(w/2+.05); B.quad([xf, ya, z-.8], [xf, ya, z+.8], [xf, yb, z+.8], [xf, yb, z-.8], win, c); } } }
      }
      for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) for (const [lx, lz] of [[t.x+s*9, t.z+k*17], [t.x+k*17, t.z+s*9]]) { const ly = Elevation.h(lx, lz); B.cyl([lx, ly, lz], [lx, ly+5, lz], .1, 4, [.2,.2,.22], .07, false); B.sph([lx, ly+5.2, lz], .3, 3, [1,.9,.6,2]); }
      const px = t.x, pz = t.z+90, py = Elevation.h(px, pz); this.pads.push([px, pz]);
      B.cyl([px, py+.05, pz], [px, py+.25, pz], 10, 18, [.32,.32,.35]); B.cyl([px, py+.26, pz], [px, py+.3, pz], 7, 18, [.9,.8,.1]); B.cyl([px, py+.31, pz], [px, py+.35, pz], 6, 18, [.32,.32,.35]);
    }
    this.M = B.done();
  },
  solid(x, z, w, d, top) { this.boxes.push({ x, z, hw:w/2, hd:d/2, top }); },
  gable(B, x, y, z, w, d, h, col, gcol, alongX) { const p = (u, yy, v) => alongX ? [x+v, yy, z+u] : [x+u, yy, z+v], a = w/2, b = d/2, c = p(0, y+h*.3, 0);
    B.quad(p(-a, y, -b), p(-a, y, b), p(0, y+h, b), p(0, y+h, -b), col, c); B.quad(p(a, y, -b), p(a, y, b), p(0, y+h, b), p(0, y+h, -b), col, c);
    B.T(p(-a, y, -b), p(a, y, -b), p(0, y+h, -b), gcol, c); B.T(p(-a, y, b), p(a, y, b), p(0, y+h, b), gcol, c); },
  push(p, r) { let hit = false; for (const b of this.boxes) { const dx = p.x-b.x, dz = p.z-b.z, ox = b.hw+r-Math.abs(dx), oz = b.hd+r-Math.abs(dz);
    if (ox > 0 && oz > 0) { hit = true; if (ox < oz) p.x += Math.sign(dx || 1)*ox; else p.z += Math.sign(dz || 1)*oz; } } return hit; },
  hit(x, z, r) { for (const b of this.boxes) if (Math.abs(x-b.x) < b.hw+r && Math.abs(z-b.z) < b.hd+r) return true; return false; },
  hitY(x, y, z) { for (const b of this.boxes) if (Math.abs(x-b.x) < b.hw && Math.abs(z-b.z) < b.hd && y < b.top) return true; return false; },
  draw() { Mesh.draw(this.M); }
};
