// Farms: farmhouse, barn, silos, windmill, crop fields, fences, hay bales, scarecrow, tractor, cows and farmers
const Farmer = {
  sites: [], list: [],
  init() {
    const mk = f => { const B = Mesh.B(); f(B); return B.done(); }, skin = [.9,.7,.55];
    People.bodies[6] = mk(B => { B.box(0,1.15,0,.5,.7,.28,[.75,.2,.15]); B.box(0,.8,0,.52,.45,.3,[.2,.3,.6]); B.sph([0,1.72,0],.17,4,skin); B.cyl([-.33,1.45,0],[-.33,.85,0],.07,5,[.75,.2,.15],.06,false); B.cyl([.33,1.45,0],[.33,.85,0],.07,5,[.75,.2,.15],.06,false); B.cyl([0,1.87,0],[0,1.9,0],.34,8,[.9,.78,.35]); B.cyl([0,1.9,0],[0,2.05,0],.17,8,[.9,.78,.35]); });
    this.cow = mk(B => { const w = [.92,.92,.9], k = [.12,.12,.12]; B.box(0,1.2,0,.9,.85,1.8,w); B.box(.46,1.3,.2,.04,.4,.6,k); B.box(-.3,1.45,-.4,.35,.04,.5,k); B.box(0,1.45,.3,.5,.05,.5,k); B.box(0,1.5,-1.1,.5,.5,.6,w); B.box(0,1.35,-1.42,.36,.25,.2,[.9,.7,.7]);
      for (const sx of [-1,1]) { B.cyl([sx*.3,.9,-.7],[sx*.3,0,-.7],.08,5,w,.07,false); B.cyl([sx*.3,.9,.7],[sx*.3,0,.7],.08,5,w,.07,false); B.box(sx*.25,1.8,-1.1,.08,.08,.2,[.9,.88,.75]); } });
    this.blade = mk(B => { const w = [.95,.95,.92]; B.box(0,0,0,.7,9,.12,w); B.box(0,0,0,9,.7,.12,w); B.sph([0,0,0],.5,3,[.4,.1,.1]); });
    this.tractor = mk(B => { const g = [.1,.5,.18,.25], dk = [.05,.05,.06];
      B.box(0,1.1,-.8,1.5,.9,1.9,g); B.box(0,1.9,.9,1.5,.12,1.5,g); for (const sx of [-1,1]) { B.box(sx*.7,2.7,.2,.1,1.7,.1,dk); B.box(sx*.7,2.7,1.6,.1,1.7,.1,dk); } B.box(0,1.3,.9,1.3,.9,.2,g); B.box(0,.9,.9,1.5,.5,1.5,[.1,.45,.16]);
      B.cyl([.5,1.9,-1.4],[.5,3.2,-1.4],.08,5,dk); for (const sx of [-1,1]) { B.cyl([sx*.95,.85,.9],[sx*.95+sx*.45,.85,.9],.85,12,dk); B.cyl([sx*1.05,.85,.9],[sx*1.1+sx*.3,.85,.9],.5,8,[.9,.75,.15]); B.cyl([sx*.9,.5,-1.5],[sx*.9+sx*.3,.5,-1.5],.5,10,dk); } B.box(0,1.45,.5,.6,.1,.6,[.15,.15,.18]); });
  },
  plan(rng) { for (let k = 0; k < 3; k++) { const s = World.site(rng, { r:75, lo:5, hi:24, range:8 }); if (!s) break; Elevation.flats.push({ x:s.x, z:s.z, r:80, y:s.y });
      const p = World.addPoi({ kind:'farm', n:'Farm '+(k+1), ic:'🌾', x:s.x, z:s.z, r:80, road:true, rx:s.x, rz:s.z+50, go:{ x:s.x+8, z:s.z+22, yaw:0 }, ft:{ x:s.x+4, z:s.z+26, yaw:Math.PI } }); this.sites.push(p); } },
  build(rng) {
    this.list = World.pois.filter(p => p.kind === 'farm').map(p => { const B = Mesh.B(), cx = p.x, cz = p.z, H = (dx, dz) => Elevation.h(cx+dx, cz+dz), wd = [.4,.3,.2], win = [.1,.14,.2,2];
      const box = (dx, dz, w, h, d, c, solid) => { const y = H(dx, dz); B.box(cx+dx, y+h/2, cz+dz, w, h, d, c); if (solid) Building.solid(cx+dx, cz+dz, w, d, y+h); return y; };
      let y = box(-20, -16, 12, 6, 9, [.9,.88,.82], 1); Building.gable(B, cx-20, y+6, cz-16, 9.6, 13, 3, [.35,.15,.12], [.9,.88,.82], true); box(-25, -17, 1.2, 9.5, 1.2, [.5,.3,.25]); box(-20, -11.4, 1.4, 2.4, .12, [.35,.2,.12]);
      for (const k of [-4, 0, 4]) B.quad([cx-20+k-.8, y+2.5, cz-11.4], [cx-20+k+.8, y+2.5, cz-11.4], [cx-20+k+.8, y+4.2, cz-11.4], [cx-20+k-.8, y+4.2, cz-11.4], win, [cx-20, y+3, cz-16]);
      y = box(18, -20, 14, 8, 20, [.62,.1,.08], 1); Building.gable(B, cx+18, y+8, cz-20, 15, 21, 5, [.28,.12,.1], [.62,.1,.08], false); box(18, -9.9, 5, 5, .1, [.95,.93,.9]); box(18, -9.8, 4, 4.2, .05, [.25,.1,.08]);
      for (const sz of [-8, 5]) { y = box(36, sz, 5.2, 12, 5.2, [.75,.76,.78], 1); B.sph([cx+36, y+12, cz+sz], 2.6, 4, [.6,.62,.66], 0, .6); }
      y = H(-40, -30); B.cyl([cx-40, y, cz-30], [cx-40, y+12, cz-30], 1.3, 8, [.85,.82,.75], .8); B.sph([cx-40, y+12, cz-30], 1.1, 4, [.4,.1,.1]); p.wm = [cx-40, y+12.4, cz-28.4];
      const post = (x, z) => { const yy = Elevation.h(x, z); B.box(x, yy+.55, z, .14, 1.1, .14, wd); };
      const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1-x0, z1-z0), n = Math.max(1, Math.round(L/5)); for (let i = 0; i <= n; i++) { const x = x0+(x1-x0)*i/n, z = z0+(z1-z0)*i/n; post(x, z); if (i < n) for (const h of [.4, .85]) { const x2 = x0+(x1-x0)*(i+.5)/n, z2 = z0+(z1-z0)*(i+.5)/n; B.box(x2, Elevation.h(x2, z2)+h, z2, Math.abs(x1-x0) > 0 ? L/n : .08, .08, Math.abs(x1-x0) > 0 ? .08 : L/n, wd); } } };
      const plot = (dx, dz, w, d, kind) => { const x0 = cx+dx-w/2, z0 = cz+dz-d/2, x1 = x0+w, z1 = z0+d, e = (x, z) => Elevation.h(x, z)+.08;
        B.quad([x0, e(x0, z0), z0], [x1, e(x1, z0), z0], [x1, e(x1, z1), z1], [x0, e(x0, z1), z1], [.3,.2,.12], [cx+dx, e(x0, z0)-1, cz+dz]);
        const cc = [[.85,.7,.2,3], [.3,.5,.12,3], [.35,.62,.2,3]][kind], hh = [.7, 1.8, .45][kind];
        for (let r = 0; r < Math.floor(w/2.6); r++) for (let s = 0; s < Math.floor(d/6); s++) { const x = x0+1.5+r*2.6, z = z0+3+s*6, yy = Elevation.h(x, z); B.box(x, yy+hh/2, z, 1.3, hh, 5, cc); }
        fence(x0-.5, z0-.5, x1+.5, z0-.5); fence(x0-.5, z1+.5, x1+.5, z1+.5); fence(x0-.5, z0-.5, x0-.5, z1+.5); fence(x1+.5, z0-.5, x1+.5, z1+.5); };
      plot(-38, 28, 30, 24, 0); plot(-2, 30, 30, 24, 1); plot(34, 28, 30, 24, 2);
      for (const [dx, dz] of [[8,-4],[11,-4],[9.5,-2],[26,8],[29,10],[-6,-34],[-3,-33]]) { const yy = H(dx, dz); B.cyl([cx+dx-.7, yy+.9, cz+dz], [cx+dx+.7, yy+.9, cz+dz], .9, 8, [.85,.7,.25]); }
      y = H(-2, 28); B.box(cx-2, y+1.1, cz+28, .1, 2.2, .1, wd); B.box(cx-2, y+1.6, cz+28, 1.8, .1, .1, wd); B.box(cx-2, y+1.5, cz+28, .6, .7, .25, [.7,.25,.2]); B.sph([cx-2, y+2.2, cz+28], .25, 3, [.85,.75,.4]); B.cyl([cx-2, y+2.4, cz+28], [cx-2, y+2.9, cz+28], .4, 8, [.5,.35,.15], 0);
      fence(cx-30, cz-62, cx+30, cz-62); fence(cx-30, cz-38, cx+30, cz-38); fence(cx-30, cz-62, cx-30, cz-38); fence(cx+30, cz-62, cx+30, cz-38);
      const tx = cx+4, tz = cz-6, T = Vehicle.add({ k:'car', m:this.tractor, x:tx, z:tz, yaw:Math.PI/2, mx:15, rad:2.6, cam:[9,4.5], eye:[0,2.5,.4], bump:[0,1.3,-2.6], name:'Farm Tractor' });
      Vehicle.add({ k:'car', type:'suv', m:Vehicle.mesh('suv', 'green'), x:cx-8, z:cz-2, yaw:0, mx:36, name:'Farm Truck' });
      for (let i = 0; i < 4; i++) { const x = cx+(rng()-.5)*50, z = cz-50+(rng()-.5)*16, yy = Elevation.h(x, z);
        Animals.list.push({ T:3, x, y:yy, z, hx:cx, hz:cz-50, yaw:rng()*6.28, hp:60, st:'walk', fl:0, wt:rng()*4, tx:x, tz:z, ax:0, az:0, hb:[0,1,0,.95], dt:0, m:this.cow, hit(d) { this.hp -= d; this.fl = 10; if (this.hp <= 0) { this.st = 'down'; this.dt = 0; Loot.drop(this.x, this.y, this.z, 150); } } }); }
      const t = { x:cx, z:cz, w:80 }; for (let i = 0; i < 3; i++) People.add(t, rng, 6, .4, 70);
      return { M:B.done(), x:cx, z:cz, wm:p.wm }; }); },
  draw(cam, t) { for (const f of this.list) { if (Math.abs(f.x-cam[0]) > 1100 || Math.abs(f.z-cam[2]) > 1100) continue; Mesh.draw(f.M); Mesh.draw(this.blade, E.model(f.wm[0], f.wm[1], f.wm[2], 0, 1, 0, t*(.7+Weather.wind*1.5))); } }
};
