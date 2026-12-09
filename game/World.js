// World generator: builds a whole place from planet coordinates (towns, lakes, airports, army base, farms, waterfalls, roads, forests, vehicles, people, sea life)
const World = {
  towns: [], pois: [], id: 0,
  addPoi(p) { p.circles = p.circles || [{ x:p.x, z:p.z, r:p.r || 40 }]; this.pois.push(p); return p; },
  inPoi(x, z, pad = 0) { for (const p of this.pois) for (const c of p.circles) if (Math.hypot(x-c.x, z-c.z) < c.r+pad) return true; return false; },
  free(x, z, r) { for (const t of this.towns) if (Math.hypot(x-t.x, z-t.z) < t.r+r+60) return false; for (const l of Elevation.lakes) if (Math.hypot(x-l.x, z-l.z) < l.r*1.5+r+20) return false;
    for (const f of Elevation.falls) if (Math.hypot(x-f.x, z-f.z) < f.R+r) return false; return !this.inPoi(x, z, r+20); },
  site(rng, o) { const S = Elevation.SIZE;
    for (let k = 0; k < (o.tries || 2500); k++) { const x = (rng()-.5)*S*.7, z = (rng()-.5)*S*.7, e = Elevation.h(x, z); if (e < o.lo || e > o.hi || !this.free(x, z, o.r)) continue;
      let mn = e, mx = e, ok = true; for (let j = 0; j < 8; j++) { const a = j*.785, hh = Elevation.h(x+Math.cos(a)*o.r, z+Math.sin(a)*o.r); if (hh < 3) { ok = false; break; } mn = Math.min(mn, hh); mx = Math.max(mx, hh); }
      if (ok && mx-mn <= o.range) return { x, z, y:e }; }
    return null; },
  dest() { const L = this.towns.map((t, i) => ({ n:'Town '+(i+1), ic:'🏘', kind:'town', x:t.x, z:t.z, go:{ x:t.x, z:t.z+12, yaw:0 }, ft:{ x:t.x+3, z:t.z+8, yaw:0 } })); return L.concat(this.pois); },
  enter(lat, lon, s) {
    const rng = E.rnd(Math.floor((lat+3)*10000+(lon+7)*9000)), land = s.land, biome = s.b, S = Elevation.SIZE; this.id++; this.pois = [];
    Elevation.set([rng()*4000, rng()*4000], land ? 1 : 0); Land.biome = biome; this.towns = []; let tries = 0;
    while (land && this.towns.length < 6 && tries++ < 4000) { const x = (rng()-.5)*S*.62, z = (rng()-.5)*S*.62, e = Elevation.h(x, z), rel = tries > 2000;
      if (e < (rel ? 4 : 6) || e > 34 || Elevation.slope(x, z) > (rel ? 5 : 3) || this.towns.some(t => Math.hypot(x-t.x, z-t.z) < 300)) continue;
      this.towns.push({ x, z, y:e, r:100 }); Elevation.flats.push({ x, z, r:100, y:e }); }
    tries = 0; const nl = biome === 1 ? 1 : 3;
    while (land && Elevation.lakes.length < nl && tries++ < 3000) { const x = (rng()-.5)*S*.55, z = (rng()-.5)*S*.55, e = Elevation.h(x, z);
      if (e < 8 || e > 40 || this.towns.some(t => Math.hypot(x-t.x, z-t.z) < 250) || Elevation.lakes.some(l => Math.hypot(x-l.x, z-l.z) < 200)) continue;
      Elevation.lakes.push({ x, z, r:35+rng()*35, L:e-.5 }); }
    if (land) { Airport.plan(rng); Army.plan(rng); Farmer.plan(rng); Waterfall.plan(rng); }
    const T = this.towns; Land.build(rng); Road.build(T, rng); Building.build(T, rng); Forest.build(rng, T, biome); Grass.build(rng, T, biome); Particles.list = [];
    Vehicle.spawn(T, rng); Heli.spawn(T); Boat.spawn(rng); Ship.spawn(rng); People.spawn(T, rng); Fish.build(rng); Shark.build(rng); Loot.build(rng, T); Animals.spawn(rng); Birds.build(rng);
    Farmer.build(rng); Army.build(rng); Airport.build(rng); Waterfall.build(); Bike.spawn(T, rng); News.reset(); Home.build(T, rng); News.build(T);
    Missions.vis = {}; Missions.found = 0; Minimap.build(); Weather.reset(); Drive.reset(); Police.clear();
    P.cur = null; P.under = false; P.hp = 100; P.vy = 0; P.yaw = 0; P.pitch = 0; Game.cam.yo = Game.cam.po = 0;
    if (T.length) { const t = T[0]; P.mode = 'foot'; P.x = t.x+3; P.z = t.z+8; P.y = Elevation.h(P.x, P.z)+1.7; }
    else { const v = Vehicle.list.find(v => v.k === 'boat'); Vehicle.cur = v; v.ai = false; P.cur = v; P.mode = 'boat'; P.x = v.x; P.z = v.z; P.y = 1; }
    const k = k => this.pois.filter(p => p.kind === k).length;
    Game.toast(land ? `Welcome! ${Globe.names[biome]} land · ${T.length} towns · ${k('airport')} airport · ${k('farm')} farms · ${k('fall')} waterfalls · press N for the map` : 'Open ocean — sail, dive, explore!');
  }
};
