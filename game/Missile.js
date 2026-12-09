// Vehicle weapons (machine gun + missiles, disabled in Peace / Drive mode) and the night torch / headlights / helicopter searchlight
const Missile = {
  list: [], ammo: 12, cd: 0, mg: 0, rl: 0,
  init() { const B = Mesh.B(); B.cyl([0,0,0], [0,0,-1.6], .14, 6, [.8,.8,.82], .14); B.cyl([0,0,-1.6], [0,0,-2.1], .14, 6, [.8,.1,.1], 0); B.box(0,0,0,.6,.04,.4,[.3,.3,.32]); B.box(0,0,0,.04,.6,.4,[.3,.3,.32]); B.sph([0,0,.2], .2, 3, [1,.7,.2,1]); this.m = B.done(); },
  aim(v) { const cp = Math.cos(v.pit || 0), air = v.k === 'heli' || v.k === 'plane', f = [-Math.sin(v.yaw)*cp, (air ? Math.sin(v.pit || 0)-(v.k === 'heli' ? .15 : 0) : .02), -Math.cos(v.yaw)*cp], l = Math.hypot(...f), d = f.map(x => x/l);
    return { o:[v.x+d[0]*(v.rad+.8), v.y+(air ? 1.3 : 1.6), v.z+d[2]*(v.rad+.8)], d }; },
  hitAll(o, d, tb, dmg) { let best = null, bt = tb;
    for (const L of [People.list, Shark.list, Fish.list, Animals.list, Vehicle.list]) for (const e of L) { if (e.dead || e.st === 'down' || e.burnt || e === Vehicle.cur) continue;
      const oc = [e.x+e.hb[0]-o[0], e.y+e.hb[1]-o[1], e.z+e.hb[2]-o[2]], tca = oc[0]*d[0]+oc[1]*d[1]+oc[2]*d[2]; if (tca < 0 || tca > bt) continue;
      const d2 = oc[0]*oc[0]+oc[1]*oc[1]+oc[2]*oc[2]-tca*tca, r = e.hb[3]; if (d2 > r*r) continue; const t = tca-Math.sqrt(r*r-d2); if (t < bt) { bt = t; best = e; } }
    if (best) best.hit(dmg); return bt; },
  gun() { const v = P.cur, a = this.aim(v), o = a.o, d = a.d.map(x => x+(Math.random()-.5)*.02); let tb = 300;
    for (let t = 1; t < 300; t += 2) { const x = o[0]+d[0]*t, y = o[1]+d[1]*t, z = o[2]+d[2]*t; if (y < Elevation.h(x, z) || Building.hitY(x, y, z)) { tb = t; break; } }
    const bt = this.hitAll(o, d, tb, 14); if (bt === tb && tb < 300) Particles.emit('spark', o[0]+d[0]*tb, o[1]+d[1]*tb, o[2]+d[2]*tb, (Math.random()-.5)*4, Math.random()*4, (Math.random()-.5)*4, .4, .08, 9);
    Gun.bul.push({ p:[o[0]+d[0]*1.2, o[1]+d[1]*1.2, o[2]+d[2]*1.2], d, l:bt, t:0, y:Math.atan2(-d[0], -d[2]), pt:Math.asin(d[1]) }); Snd.shot(1, .35); People.alert(o[0], o[2], 120); if (People.near(o[0], o[2], 70)) Police.crime(.15); },
  fire() { const v = P.cur, a = this.aim(v); this.list.push({ x:a.o[0], y:a.o[1], z:a.o[2], d:a.d, t:0, yaw:Math.atan2(-a.d[0], -a.d[2]), pt:Math.asin(a.d[1]) }); Snd.shot(2, .6); },
  boom(x, y, z) { Particles.boom(x, y, z); for (const n of People.list) if (n.st === 'walk' && Math.hypot(n.x-x, n.z-z) < 13) n.hit(100); for (const a of Animals.list) if (a.st === 'walk' && Math.hypot(a.x-x, a.z-z) < 13) a.hit(100);
    for (const v of Vehicle.list) { if (v.burnt) continue; const d = Math.hypot(v.x-x, v.y-y, v.z-z); if (d < 16 && v !== Vehicle.cur) Vehicle.damage(v, 420*(1-d/16)+60); } if (People.near(x, z, 60)) Police.crime(.6); },
  update(dt, i, edge) { this.cd -= dt; this.mg -= dt; this.rl += dt; if (this.rl > 4 && this.ammo < 12) { this.ammo++; this.rl = 0; }
    for (let k = this.list.length-1; k >= 0; k--) { const m = this.list[k]; m.t += dt; const s = 150*dt; m.x += m.d[0]*s; m.y += m.d[1]*s; m.z += m.d[2]*s; Particles.emit('fire', m.x-m.d[0]*2, m.y-m.d[1]*2, m.z-m.d[2]*2, 0, 0, 0, .25, .3, 0);
      let hit = m.t > 6 || m.y < Elevation.h(m.x, m.z) || Building.hitY(m.x, m.y, m.z);
      if (!hit) for (const L of [People.list, Animals.list, Vehicle.list]) { for (const e of L) { if (e.st === 'down' || e.burnt || e === Vehicle.cur) continue; if (Math.hypot(e.x-m.x, e.y+e.hb[1]-m.y, e.z-m.z) < e.hb[3]+1.5) { hit = true; break; } } if (hit) break; }
      if (hit) { this.boom(m.x, m.y, m.z); this.list.splice(k, 1); } }
    const v = P.cur; if (!v || Game.peace || v.k === 'ship') return;
    if (i.fire && this.mg <= 0) { this.mg = .07; this.gun(); } if (edge.missile && this.ammo > 0 && this.cd <= 0) { this.ammo--; this.cd = .6; this.fire(); } },
  draw() { for (const m of this.list) Mesh.draw(this.m, E.model(m.x, m.y, m.z, m.yaw, 1, m.pt)); },
  light(eye) { let pos, dir, k = .0008, c = .72, v = P.cur;
    if (v && v.k !== 'ship') { const cp = Math.cos(v.pit || 0), air = v.k === 'heli' || v.k === 'plane', f = [-Math.sin(v.yaw)*cp, Math.sin(v.pit || 0)-(v.k === 'heli' ? .7 : v.k === 'plane' ? .25 : .1), -Math.cos(v.yaw)*cp], l = Math.hypot(...f);
      dir = f.map(x => x/l); pos = [v.x+dir[0]*2.5, v.y+1, v.z+dir[2]*2.5]; if (air) { k = .00018; c = .8; } }
    else { pos = eye; dir = E.cam.f; k = .0018; c = .86; }
    Sun.spot = { on:Game.torch !== false && !(P.mode === 'swim' && P.under && !v), pos, dir, k, c }; }
};
