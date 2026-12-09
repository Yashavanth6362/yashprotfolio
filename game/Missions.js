// Achievements with cash rewards (saved between visits)
const Missions = {
  list: [{ id:'speed', t:'Speed demon: hit 150 km/h', r:500 }, { id:'sky', t:'Sky high: fly above 150 m', r:500 }, { id:'deep', t:'Deep diver: dive 8 m down', r:300 },
    { id:'town', t:'Tourist: visit every town', r:600 }, { id:'captain', t:'Sea captain: sail a ship', r:400 }, { id:'treasure', t:'Treasure hunter: find all 10 beams', r:3000 },
    { id:'pilot', t:'Pilot: fly a jet 30 m above the ground', r:600 }, { id:'fall', t:'Explorer: visit a waterfall', r:400 }, { id:'farm', t:'Farm visit: stop by a farm', r:300 }, { id:'army', t:'Visitor: reach the army base', r:300 }, { id:'driver', t:'Chauffeur: finish 3 drive missions', r:800 }],
  done: {}, vis: {}, found: 0, tm: 0,
  init() { try { this.done = JSON.parse(localStorage.getItem('earthMissions') || '{}'); } catch (e) {} },
  count() { return this.list.filter(m => this.done[m.id]).length; },
  unlock(id) { if (this.done[id]) return; const m = this.list.find(x => x.id === id); this.done[id] = 1; P.cash += m.r; Game.toast('🏆 ' + m.t + '  +$' + m.r); Snd.tone(1175, .4, .12, 'triangle');
    try { localStorage.setItem('earthMissions', JSON.stringify(this.done)); } catch (e) {} },
  update(dt) {
    this.tm += dt; if (this.tm < .5) return; this.tm = 0; const c = P.cur;
    if (c && c.k === 'car' && Math.abs(c.sp)*3.6 >= 150) this.unlock('speed'); if (c && c.k === 'heli' && c.y > 150) this.unlock('sky');
    if (P.mode === 'swim' && P.under && !c && Swim.wl(P.x, P.z)-P.y > 8) this.unlock('deep'); if (c && c.k === 'ship') this.unlock('captain');
    World.towns.forEach((t, i) => { if (Math.hypot(P.x-t.x, P.z-t.z) < 45) this.vis[i] = 1; }); if (World.towns.length && World.towns.every((t, i) => this.vis[i])) this.unlock('town');
    if (this.found >= 10) this.unlock('treasure');
    if (c && c.k === 'plane' && c.y-Elevation.h(c.x, c.z) > 30) this.unlock('pilot'); if (Drive.done >= 3) this.unlock('driver');
    for (const p of World.pois) if (Math.hypot(P.x-p.x, P.z-p.z) < (p.kind === 'fall' ? 45 : 70) && { fall:1, farm:1, army:1 }[p.kind]) this.unlock(p.kind);
  }
};
