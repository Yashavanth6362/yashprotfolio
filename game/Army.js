// Army base: fenced compound, watchtowers, hangar, barracks, tents, helipad, jeeps, truck, tank, helicopter and soldiers
const Army = {
  list: [],
  init() {
    const mk = f => { const B = Mesh.B(); f(B); return B.done(); }, ol = [.25,.3,.17,.25], dk = [.05,.05,.06], gl = [.08,.11,.16,.3];
    People.bodies[7] = mk(B => { const c = [.28,.34,.2]; B.box(0,1.15,0,.52,.7,.3,c); B.box(0,.8,0,.5,.4,.3,[.22,.27,.16]); B.sph([0,1.72,0],.17,4,[.85,.65,.5]); B.cyl([-.34,1.45,0],[-.34,.85,0],.07,5,c,.06,false); B.cyl([.34,1.45,0],[.34,.85,0],.07,5,c,.06,false); B.sph([0,1.85,0],.22,4,[.2,.25,.15],0,.7); });
    this.jeep = mk(B => { B.box(0,.95,0,1.9,.7,3.8,ol); B.box(0,1.6,.4,1.7,.7,1.4,gl); B.box(0,2,.4,1.8,.08,1.5,ol); B.box(0,1.4,-1.4,1.7,.12,.9,ol); B.box(0,1.1,2,.7,.9,.2,dk);
      for (const sx of [-1,1]) for (const sz of [-1,1]) { B.cyl([sx*.95-.15,.45,sz*1.3],[sx*.95+.15,.45,sz*1.3],.45,10,dk); } });
    this.truck = mk(B => { B.box(0,1.4,-2.3,2.4,1.5,1.8,ol); B.box(0,2,-3,2.2,.8,.5,gl); B.box(0,1.2,1.2,2.5,.4,6,ol); B.box(0,2.2,1.2,2.4,1.6,5.6,[.38,.42,.3]);
      for (const sx of [-1,1]) for (const sz of [-3,-.3,2.6]) B.cyl([sx*1.2-.2,.6,sz],[sx*1.2+.2,.6,sz],.6,10,dk); });
    this.tank = mk(B => { B.box(0,1.2,0,3.2,1.1,6.4,ol); B.box(0,2.1,.4,2.2,.8,2.6,ol); B.cyl([0,2.1,-.8],[0,2.1,-5.4],.18,8,dk); B.box(0,2.7,.9,.6,.3,.6,dk);
      for (const sx of [-1,1]) { B.box(sx*1.75,.75,0,.9,1.1,6.8,dk); for (let i = 0; i < 5; i++) B.cyl([sx*1.75-.5,.6,-2.6+i*1.3],[sx*1.75+.5,.6,-2.6+i*1.3],.5,8,[.12,.12,.13]); } });
  },
  plan(rng) { const s = World.site(rng, { r:85, lo:6, hi:28, range:10 }); if (!s) return; Elevation.flats.push({ x:s.x, z:s.z, r:90, y:s.y });
    World.addPoi({ kind:'army', n:'Army Base', ic:'🎖', x:s.x, z:s.z, r:90, road:true, rx:s.x, rz:s.z+62, go:{ x:s.x, z:s.z+80, yaw:0 }, ft:{ x:s.x+4, z:s.z+80, yaw:Math.PI } }); },
  build(rng) { this.list = World.pois.filter(p => p.kind === 'army').map(p => { const B = Mesh.B(), cx = p.x, cz = p.z, Y = Elevation.h(cx, cz), ol = [.27,.32,.18], ol2 = [.38,.42,.3];
      const box = (dx, dz, w, h, d, c, solid) => { B.box(cx+dx, Y+h/2, cz+dz, w, h, d, c); if (solid) Building.solid(cx+dx, cz+dz, w, d, Y+h); };
      const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1-x0, z1-z0), n = Math.round(L/5); for (let i = 0; i <= n; i++) { const x = cx+x0+(x1-x0)*i/n, z = cz+z0+(z1-z0)*i/n; B.box(x, Y+1.2, z, .15, 2.4, .15, [.3,.3,.32]); if (i < n) { const hx = x1 !== x0; for (const h of [.7, 1.4, 2.1]) B.box(cx+x0+(x1-x0)*(i+.5)/n, Y+h, cz+z0+(z1-z0)*(i+.5)/n, hx ? L/n : .05, .05, hx ? .05 : L/n, [.55,.55,.58]); } } };
      fence(-55, -55, 55, -55); fence(-55, -55, -55, 55); fence(55, -55, 55, 55); fence(-55, 55, -7, 55); fence(7, 55, 55, 55); box(-7, 55, .8, 3.5, .8, [.4,.4,.42]); box(7, 55, .8, 3.5, .8, [.4,.4,.42]);
      for (const [sx, sz] of [[-58,-58],[58,-58],[-58,58],[58,58]]) { for (const [a, b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) B.cyl([cx+sx+a*1.4, Y, cz+sz+b*1.4], [cx+sx+a*1.2, Y+8, cz+sz+b*1.2], .15, 5, [.3,.3,.3], .15, false); B.box(cx+sx, Y+8.2, cz+sz, 4.4, .3, 4.4, [.3,.3,.3]); B.box(cx+sx, Y+9.4, cz+sz, 3.6, 2.2, 3.6, ol); B.box(cx+sx, Y+9.8, cz+sz, 3.7, .9, 3.7, [.1,.14,.2,2]); B.box(cx+sx, Y+10.7, cz+sz, 4.4, .3, 4.4, [.2,.24,.15]); B.sph([cx+sx, Y+10.1, cz+sz+2.2], .35, 3, [1,.95,.8,1]); Building.solid(cx+sx, cz+sz, 4.4, 4.4, Y+11); }
      box(-30, -30, 26, 9, 20, [.55,.56,.58], 1); Building.gable(B, cx-30, Y+9, cz-30, 27, 21, 3, [.35,.36,.38], [.55,.56,.58], false); box(-30, -19.9, 12, 7, .15, [.2,.22,.25]);
      box(30, -34, 30, 5, 9, ol2, 1); Building.gable(B, cx+30, Y+5, cz-34, 10, 31, 2, [.2,.25,.15], ol2, true); box(0, -12, 14, 7, 10, [.6,.6,.55], 1); Building.gable(B, cx, Y+7, cz-12, 10.6, 14.6, 2, [.3,.3,.3], [.6,.6,.55], true);
      for (const [dx, dz] of [[-32,10],[-32,26],[-14,28]]) { Building.gable(B, cx+dx, Y, cz+dz, 7, 9, 4, [.3,.35,.22], [.25,.3,.18], false); Building.solid(cx+dx, cz+dz, 7, 9, Y+4); }
      B.cyl([cx+2, Y, cz+36], [cx+2, Y+14, cz+36], .15, 5, [.8,.8,.8], .15, false); B.quad([cx+2, Y+13.8, cz+36], [cx+7, Y+13.5, cz+36], [cx+7, Y+11.8, cz+36], [cx+2, Y+12, cz+36], [.7,.1,.1], [cx, Y, cz]);
      B.cyl([cx+32, Y+.04, cz+14], [cx+32, Y+.3, cz+14], 9, 18, [.3,.3,.32]); B.box(cx+32, Y+.34, cz+14, 1, .05, 6, [.9,.8,.1]); B.box(cx+32, Y+.34, cz+14, 6, .05, 1, [.9,.8,.1]);
      for (let i = -3; i <= 3; i++) { const a = i*.3; B.box(cx+Math.sin(a)*12, Y+.4, cz+22+Math.cos(a)*3-3, 2.4, .8, .8, [.6,.5,.35]); }
      const V = (o) => Vehicle.add(Object.assign({ k:'car', yaw:Math.PI }, o));
      V({ m:this.jeep, x:cx-8, z:cz+30, mx:34, rad:2.5, cam:[9,4], eye:[-.4,1.7,.3], bump:[0,1,-2.2], name:'Army Jeep' }); V({ m:this.jeep, x:cx+10, z:cz+34, mx:34, rad:2.5, cam:[9,4], eye:[-.4,1.7,.3], bump:[0,1,-2.2], name:'Army Jeep' });
      V({ m:this.truck, x:cx-14, z:cz+46, mx:26, rad:4.2, cam:[13,5.5], eye:[-.5,2.6,-2.5], bump:[0,1.5,-4], name:'Army Truck' }); V({ m:this.tank, x:cx+20, z:cz-6, mx:13, rad:4, cam:[15,6], eye:[0,3.4,.9], bump:[0,2,-6.5], name:'Army Tank' });
      Vehicle.add({ k:'heli', m:Heli.mesh(false, [.25,.3,.18]), m2:Heli.rotor(), x:cx+32, z:cz+14, y:Y+.35, yaw:Math.PI, rad:4, cam:[16,5], name:'Army Helicopter' });
      const t = { x:cx, z:cz, w:70 }; for (let i = 0; i < 8; i++) People.add(t, rng, 7, 1.2, 70);
      return { M:B.done(), x:cx, z:cz }; }); },
  draw(cam) { for (const a of this.list) if (Math.abs(a.x-cam[0]) < 1100 && Math.abs(a.z-cam[2]) < 1100) Mesh.draw(a.M); }
};
