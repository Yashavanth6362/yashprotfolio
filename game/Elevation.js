// Procedural height field: fBm + ridged mountains + island mask + flattened towns + carved lakes
const Elevation = (() => {
  const SIZE = 2400; let seed = [0, 0], land = 1; const flats = [], lakes = [], falls = [];
  const hash = (x, y) => { const h = Math.sin(x*127.1 + y*311.7)*43758.5453; return h - Math.floor(h); };
  function noise(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x-ix, fy = y-iy, u = fx*fx*(3-2*fx), v = fy*fy*(3-2*fy);
    const a = hash(ix,iy), b = hash(ix+1,iy), c = hash(ix,iy+1), d = hash(ix+1,iy+1); return a + (b-a)*u + (c-a)*v + (a-b-c+d)*u*v; }
  function fbm(x, y, o) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a*noise(x,y); x = x*2.03+17.1; y = y*2.03+9.3; a *= .5; } return s; }
  const sm = t => { t = Math.max(0, Math.min(1, t)); return t*t*(3-2*t); };
  function h(x, z) {
    const d = Math.hypot(x, z)/(SIZE*.5), mask = Math.max(0, 1 - Math.pow(d, 2.2))*land, X = x+seed[0], Z = z+seed[1];
    const base = fbm(X*.0035, Z*.0035, 5), rg = 1 - Math.abs(fbm(X*.006+50, Z*.006, 4)*2 - 1);
    let e = mask*(base*55 + rg*rg*60) - 14 + mask*4 + (1-mask)*(fbm(X*.01, Z*.01, 3) - .5)*5;
    for (const f of flats) { const dd = Math.hypot(x-f.x, z-f.z); if (dd < f.r) e = f.y + (e-f.y)*sm((dd - f.r*.55)/(f.r*.45)); }
    for (const l of lakes) { const dd = Math.hypot(x-l.x, z-l.z); if (dd < l.r*2) { e = l.L+1.2 + (e-l.L-1.2)*sm((dd - l.r*1.2)/(l.r*.8)); const R = l.r*1.15; if (dd < R) e = Math.min(e, l.L-4 + 5.2*Math.pow(dd/R, 2.5)); } }
    for (const f of falls) { const dx = x-f.x, dz = z-f.z, d = Math.hypot(dx, dz); if (d >= f.R) continue; const w = 1-sm((d-f.R*.55)/(f.R*.45)), u = dx*f.dx+dz*f.dz, v = -dx*f.dz+dz*f.dx;
      const ch = (1-sm((u+6)/6))*sm((u+f.len)/20), tg = f.T+(f.B-f.T)*sm((u+3)/6)-2*ch*(1-sm((Math.abs(v)-f.w*.4)/(f.w*.6))); e += (tg-e)*w;
      const pd = Math.hypot(u-f.pd, v); if (pd < f.pr*1.5) e = Math.min(e, f.B-3.5+3.9*Math.pow(Math.min(1, pd/f.pr), 2.5)); }
    return e;
  }
  const slope = (x, z) => Math.abs(h(x+2,z)-h(x-2,z)) + Math.abs(h(x,z+2)-h(x,z-2));
  return { h, slope, SIZE, K: SIZE/1600, get Q() { return typeof isTouch !== 'undefined' && isTouch ? .55 : 1; }, flats, lakes, falls, noise, fbm, hash, set(s, l) { seed = s; land = l; flats.length = 0; lakes.length = 0; falls.length = 0; }, isLand: () => land > 0 };
})();
