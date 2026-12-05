// Loot: supply crates (cash / health / ammo) and cash dropped by downed pedestrians
const Loot = {
  items: [],
  init() { let B = Mesh.B(); B.box(0,.4,0,.9,.8,.9,[.5,.33,.15]); B.box(0,.82,0,.7,.06,.7,[1,.8,.2,1]); this.crate = B.done();
    B = Mesh.B(); B.box(0,.1,0,.45,.06,.25,[.2,.8,.3,1]); this.bill = B.done(); },
  build(rng, towns) { this.items = [];
    for (let k = 0; k < 24 && Elevation.isLand(); k++) { const t = towns[k%towns.length] || {x:0,z:0}, a = rng()*6.28, r = 20+rng()*(k < 12 ? 70 : 350), x = t.x+Math.cos(a)*r, z = t.z+Math.sin(a)*r, y = Elevation.h(x, z);
      if (y > 2 && !Building.hit(x, z, 2)) this.items.push({ x, y, z, k: 'crate' }); } },
  drop(x, y, z, amt) { this.items.push({ x, y, z, k: 'cash', amt }); },
  update(P) { for (let i = this.items.length-1; i >= 0; i--) { const it = this.items[i];
    if (Math.hypot(it.x-P.x, it.z-P.z) < 2.4 && Math.abs(it.y-(P.y-1.7)) < 3) { this.items.splice(i, 1);
      if (it.k === 'cash') { P.cash += it.amt; Game.toast('+$' + it.amt); }
      else { const r = Math.random(); if (r < .45) { const a = 300+Math.floor(Math.random()*1200); P.cash += a; Game.toast('Crate: +$' + a); }
        else if (r < .75) { P.hp = Math.min(100, P.hp+40); Game.toast('Crate: +40 health'); } else { for (const w of Gun.W) w.ammo += Math.floor(w.max/2); Game.toast('Crate: ammo!'); } }
      Snd.tone(880, .12, .1, 'triangle'); } } },
  draw(t) { for (const it of this.items) Mesh.draw(it.k === 'crate' ? this.crate : this.bill, E.model(it.x, it.y + (it.k === 'cash' ? .3+Math.sin(t*3)*.1 : 0), it.z, t*(it.k === 'cash' ? 2 : 0))); }
};
