// Birds: flocks circling high above the land and sea, flapping wings
const Birds = {
  list: [],
  init() { const g = [.15,.15,.18]; let B = Mesh.B(); B.sph([0,0,0], .18, 3, g, 0, .7, .7, 1.6); this.body = B.done();
    B = Mesh.B(); B.quad([0,0,-.1], [1.1,0,-.2], [1.1,0,.25], [0,0,.2], g, [0,-1,0]); this.wr = B.done();
    B = Mesh.B(); B.quad([0,0,-.1], [-1.1,0,-.2], [-1.1,0,.25], [0,0,.2], g, [0,-1,0]); this.wl = B.done(); },
  build(rng) { this.list = [];
    for (let f = 0; f < 10; f++) { const cx = (rng()-.5)*900*Elevation.K, cz = (rng()-.5)*900*Elevation.K, r = 40+rng()*80, y = 50+rng()*80;
      for (let k = 0; k < 5; k++) this.list.push({ cx, cz, r, y, a:rng()*6.28, sp:.15+rng()*.1, off:rng()*6, dy:(rng()-.5)*10, ph:rng()*6 }); } },
  update(dt) { for (const b of this.list) b.a += b.sp*dt; },
  draw(cam, t) {
    for (const b of this.list) { const x = b.cx+Math.cos(b.a)*b.r, z = b.cz+Math.sin(b.a)*b.r; if (Math.abs(x-cam[0]) > 450 || Math.abs(z-cam[2]) > 450) continue;
      const y = b.y+b.dy+Math.sin(t+b.off)*3, yaw = Math.atan2(Math.sin(b.a), -Math.cos(b.a)), f = Math.sin(t*9+b.ph)*.6;
      Mesh.draw(this.body, E.model(x, y, z, yaw)); Mesh.draw(this.wr, E.model(x, y, z, yaw, 1, 0, f)); Mesh.draw(this.wl, E.model(x, y, z, yaw, 1, 0, -f)); }
  }
};
