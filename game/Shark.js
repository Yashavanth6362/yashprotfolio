// Sharks: patrol near coasts, hunt swimmers (harmless in Peace mode), can be shot
const Shark = {
  list: [], mesh: null,
  init() { const B = Mesh.B(), g = [.42,.46,.52];
    B.sph([0,0,0], 1, 6, g, 0, .5, .55, 2.3); B.sph([0,-.25,-.2], .85, 5, [.85,.87,.9], 0, .4, .5, 1.9);
    B.quad([0,.4,-.6], [0,1.5,.7], [0,.4,.9], [0,.4,-.1], g, [0,0,0]); B.quad([0,0,2], [0,1.1,3.2], [0,0,2.8], [0,-.9,3.1], g, [0,0,0]);
    for (const s of [-1, 1]) B.quad([s*.3,-.2,-.6], [s*1.7,-.8,.5], [s*.3,-.2,.5], [s*.3,-.3,-.1], g, [0,0,0]); this.mesh = B.done(); },
  build(rng) { this.list = [];
    for (let k = 0; k < 4; k++) { const s = Boat.spot(rng, -6, -14, 150) || [(rng()-.5)*900, (rng()-.5)*900, 0];
      this.list.push({ T:1, x:s[0], y:-7, z:s[1], yaw:rng()*6.28, hp:8, cd:0, wt:0, dyaw:0, dead:false, hb:[0,0,0,1.6], hit(d) { this.hp -= d/12; if (this.hp <= 0) this.dead = true; } }); } },
  update(dt, t, P) {
    for (const s of this.list) { if (s.dead) continue; s.cd -= dt; const sw = P.mode === 'swim' && !P.cur, dx = P.x-s.x, dz = P.z-s.z, d = Math.hypot(dx, dz, P.y-s.y);
      let sp = 3, ty = E.clamp(-6, Elevation.h(s.x, s.z)+1.5, -1);
      if (sw && d < 50 && !Game.peace) { s.yaw += E.clamp(E.angd(Math.atan2(-dx, -dz)-s.yaw), -1.8*dt, 1.8*dt); sp = 7.5; ty = E.clamp(P.y-.3, Elevation.h(s.x, s.z)+1, -.8);
        if (d < 3.4 && s.cd <= 0) { s.cd = 1.6; P.hp -= 9; Game.hurt(); } }
      else { s.wt -= dt; if (s.wt <= 0) { s.wt = 4+Math.random()*5; s.dyaw = (Math.random()-.5)*1.4; } s.yaw += s.dyaw*dt; }
      const nx = s.x-Math.sin(s.yaw)*sp*dt, nz = s.z-Math.cos(s.yaw)*sp*dt; if (Elevation.h(nx, nz) > -3 || Math.abs(nx) > 780*Elevation.K || Math.abs(nz) > 780*Elevation.K) s.yaw += Math.PI*dt*2; else { s.x = nx; s.z = nz; }
      s.y += (ty-s.y)*dt; }
  },
  draw(cam, t) { for (const s of this.list) { if (s.dead || Math.abs(s.x-cam[0]) > 300 || Math.abs(s.z-cam[2]) > 300) continue; Mesh.draw(this.mesh, E.model(s.x, s.y, s.z, s.yaw, 1, 0, Math.sin(t*2+s.x)*.05)); } }
};
