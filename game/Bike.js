// Motorbikes + bicycles: leaning two-wheelers (drive like cars: W/S, A/D, Shift boost)
const Bike = {
  T: { sport:{ n:'Sport Bike', c:[.8,.05,.08], mx:62, r:.4 }, cruiser:{ n:'Cruiser Bike', c:[.05,.05,.07], mx:46, r:.42 }, dirt:{ n:'Dirt Bike', c:[.95,.4,.05], mx:40, r:.4 }, mtb:{ n:'Mountain Bike', c:[.1,.3,.8], mx:14, r:.34 } },
  cache: {},
  mesh(k) { if (this.cache[k]) return this.cache[k]; const T = this.T[k], B = Mesh.B(), c = [...T.c, .25], dk = [.05,.05,.06], ch = [.8,.82,.86,.25], r = T.r, mtb = k === 'mtb';
    for (const z of [-.8, .8]) { B.cyl([-.07, r, z], [.07, r, z], r, 14, dk); B.cyl([-.08, r, z], [.08, r, z], r*.6, 10, ch); }
    B.cyl([0, r, -.8], [0, r+.8, -.55], .045, 4, ch); B.cyl([0, r+.55, -.6], [0, r+.5, .2], .06, 5, c); B.cyl([0, r+.5, .2], [0, r, .8], .05, 4, c); B.box(0, r+.95, -.55, .7, .05, .05, dk);
    if (!mtb) { B.box(0, r+.7, -.1, .4, .35, .8, c); B.box(0, r+.98, .35, .3, .1, .8, [.1,.1,.12]); B.box(0, r+.5, 0, .3, .3, .7, ch); B.box(0, r+.75, -.78, .35, .3, .12, [1,.95,.7,1]); B.box(0, r+.9, .85, .3, .1, .08, [1,.1,.1,1]); B.cyl([.2, r+.1, .5], [.2, r+.15, 1.3], .06, 5, ch); }
    else { B.box(0, r+1, .35, .22, .06, .3, dk); B.box(0, r+.5, 0, .1, .1, .1, ch); }
    B.box(0, r+1.2, .25, .4, .6, .25, [.15,.2,.35]); B.sph([0, r+1.75, .1], .2, 4, [.9,.9,.92,.25]); B.cyl([-.18, r+1.25, .2], [-.12, r+1, -.5], .06, 4, [.15,.2,.35], .05, false); B.cyl([.18, r+1.25, .2], [.12, r+1, -.5], .06, 4, [.15,.2,.35], .05, false);
    return this.cache[k] = B.done(); },
  spawn(towns, rng) { const ks = Object.keys(this.T); towns.forEach(t => { for (let k = 0; k < 4; k++) { const T = this.T[ks[k%4]], x = t.x+6+k*3, z = t.z+16+(k%2)*2;
      Vehicle.add({ k:'car', bike:1, m:this.mesh(ks[k%4]), x, z, yaw:Math.PI/2*(k%2 ? 1 : -1), mx:T.mx, rad:1.4, cam:[6.5,2.8], eye:[0,T.r+1.75,-.1], bump:[0,1,-1.3], name:T.n }); } }); }
};
