// Ships: cargo freighter (AI circling) + luxury yacht. Both can be boarded and sailed.
const Ship = {
  cargo() {
    const B = Mesh.B(), hull = [.5,.08,.08], cc = [[.8,.2,.15],[.15,.4,.7],[.9,.7,.1],[.2,.55,.3]];
    B.box(0,3,0,12,6,60,hull); B.cyl([0,3,-30], [0,3,-42], 6, 8, hull, .1); B.box(0,6.1,0,12,.3,60,[.3,.3,.32]);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) for (let h = 0; h < 2; h++) B.box(-2.8+r*5.6, 7.5+h*2.6, -20+k*6, 4.8, 2.5, 5.6, cc[(k+r+h)%4]);
    B.box(0,12,24,10,10,8,[.92,.92,.94]); B.box(0,17.5,24,9,2,6,[.1,.15,.22]); B.cyl([0,17,28], [0,24,28], 1.5, 8, [.7,.1,.1]);
    return B.done();
  },
  yacht() {
    const B = Mesh.B(), w = [.97,.97,.98];
    B.box(0,1.3,0,7,2.6,26,w); B.cyl([0,1.3,-13], [0,1.3,-19], 3.5, 8, w, .1); B.box(0,2.7,0,7.2,.25,26,[.2,.15,.1]);
    B.box(0,4.2,2,5.8,2.8,12,w); B.box(0,4.4,0,6,1.1,11,[.1,.15,.22]); B.box(0,6.5,3,5,2.2,7,w); B.box(0,6.7,2.5,5.2,.9,6,[.1,.15,.22]); B.box(0,8,4,4.6,.3,6,[.3,.3,.35]);
    B.cyl([0,8.2,5], [0,12,5], .12, 5, [.8,.8,.8]);
    return B.done();
  },
  spawn(rng) {
    for (let k = 0; k < 2; k++) { const th = rng()*6.28, R = (660+rng()*70)*Elevation.K;
      Vehicle.add({ k:'ship', big:true, m:this.cargo(), x:Math.cos(th)*R, z:Math.sin(th)*R, y:-.3, rad:20, mx:15, acc:4, turn:.4, cam:[60,22], ai:true, orig:true, dir:k ? 1 : -1, name:'Cargo Ship' }); }
    const s = Boat.spot(rng, -8, -14, 150) || [(rng()-.5)*400, (rng()-.5)*400, 0];
    Vehicle.add({ k:'ship', big:true, m:this.yacht(), x:s[0], z:s[1], y:-.3, yaw:Math.PI/2-s[2], rad:9, mx:24, acc:6, turn:.6, cam:[30,10], name:'Luxury Super Yacht' });
  },
  ai(v, dt, t) {
    const r = Math.hypot(v.x, v.z), th = Math.atan2(v.z, v.x)+v.dir*dt*v.mx*.5/Math.max(r, 1), R = Math.max(r, 650*Elevation.K);
    v.x = Math.cos(th)*R; v.z = Math.sin(th)*R; v.yaw = Math.atan2(Math.sin(th)*v.dir, -Math.cos(th)*v.dir); Boat.float(v, dt, t);
  }
};
