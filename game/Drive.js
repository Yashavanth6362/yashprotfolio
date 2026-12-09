// Drive experience: 4 camera views (chase / cockpit / bumper / far), vehicle interiors + dashboard, and a no-weapons drive mode with delivery missions
const Drive = {
  view: 0, on: false, m: null, last: null, done: 0, steer: 0, orb: 0, wasPeace: false, VN: ['Chase', 'Cockpit', 'Bumper', 'Far'],
  init() { const mk = f => { const B = Mesh.B(); f(B); return B.done(); }; this.beam = mk(B => B.cyl([0,0,0], [0,160,0], 1.1, 8, [.3,.9,1,1], 1.1, false));
    this.ring = mk(B => { for (let k = 0; k < 24; k++) { const a = k/24*6.283; B.box(Math.cos(a)*14, 1, Math.sin(a)*14, 2.4, .6, .8, [.3,.9,1,1]); } });
    this.wheel = mk(B => { const c = [.06,.06,.07]; for (let k = 0; k < 16; k++) { const a = k/16*6.283, b = (k+1)/16*6.283; B.cyl([Math.cos(a)*.17, Math.sin(a)*.17, 0], [Math.cos(b)*.17, Math.sin(b)*.17, 0], .018, 4, c, .018, false); } B.cyl([0,0,0], [0,0,.04], .04, 6, c); B.box(0,0,0,.34,.025,.025,c); B.box(0,-.08,0,.025,.16,.025,c); });
    this.yoke = mk(B => { const c = [.08,.08,.1]; B.box(0,0,0,.5,.04,.04,c); B.box(-.25,.08,0,.04,.2,.04,c); B.box(.25,.08,0,.04,.2,.04,c); B.cyl([0,0,0], [0,-.35,.3], .03, 5, c); }); },
  reset() { this.on = false; this.m = null; this.view = 0; this.done = 0; this.last = null; },
  inside() { return !!P.cur && this.view === 1; },
  cycle() { if (!P.cur) { Game.toast('Get into a vehicle first (E)'); return; } this.view = (this.view+1)%4; Game.toast('View: ' + this.VN[this.view]); },
  eye(v) { if (v.eye) return v.eye; const T = Vehicle.TYPES[v.type]; return v.eye = T ? [-.4, T.wr+T.bh+T.ch*.35, T.cz-T.cl*.15] : [0, 1.8, -v.rad*.2]; },
  bump(v) { if (v.bump) return v.bump; const T = Vehicle.TYPES[v.type]; return v.bump = [0, v.k === 'car' ? .8 : 1.4, -(T ? T.l/2+.15 : v.rad)]; },
  camera(dt) { const v = P.cur, C = Game.cam, V = this.view, idle = performance.now()-(Game.lookT || 0) > 1400;
    if ((V === 1 || V === 2) && idle) { const k = Math.max(0, 1-dt*2.5); C.yo *= k; C.po *= k; } if (V === 3 && idle) this.orb += dt*.18; else if (V !== 3) this.orb = 0;
    if (V === 0 || V === 3) { const cf = v.cam, k = V === 3 ? 2.1 : 1, yaw = v.yaw+C.yo+this.orb, D = cf[0]*k, eye = [v.x+Math.sin(yaw)*D, v.y+cf[1]*k+C.po*D*.8, v.z+Math.cos(yaw)*D]; eye[1] = Math.max(eye[1], Elevation.h(eye[0], eye[2])+1);
      return { eye, V0: E.look(eye, [v.x, v.y+(v.k === 'car' ? 1.2 : 2), v.z]) }; }
    const l = V === 1 ? this.eye(v) : this.bump(v), Mv = E.model(v.x, v.y, v.z, v.yaw, 1, v.pit, v.rol), eye = [0, 1, 2].map(j => Mv[j]*l[0]+Mv[4+j]*l[1]+Mv[8+j]*l[2]+Mv[12+j]);
    const rf = v.k === 'plane' || v.k === 'heli' ? 1 : .45, R = E.model(0, 0, 0, v.yaw+C.yo, 1, v.pit*.85+E.clamp(C.po, -.6, .6), v.rol*rf);
    return { eye, V0: E.vm(eye, [-R[8], -R[9], -R[10]], [R[0], R[1], R[2]], [R[4], R[5], R[6]]) }; },
  mk(v) { if (v.bike) { const B = Mesh.B(), e = this.eye(v); B.box(0, e[1]-.5, e[2]-.7, .9, .06, .06, [.05,.05,.06]); B.box(0, e[1]-.85, e[2]-.2, .35, .35, .8, [.7,.1,.1,.25]); return B.done(); } const B = Mesh.B(), e = this.eye(v), T = Vehicle.TYPES[v.type], hw = T ? T.w/2 : v.k === 'car' ? 1 : 1.1, dk = [.05,.05,.06], tr = [.1,.1,.12], body = [.25,.27,.3,.25], sd = [.16,.11,.08], k = v.k;
    const ex = e[0], ey = e[1], ez = e[2], dz = ez-.95;
    if (k === 'plane' || k === 'heli') { B.box(0, ey-.45, ez-.7, 2.6, .5, .9, dk); B.box(0, ey-.18, ez-.55, 1.6, .02, .5, [.1,.14,.2,.3]); for (const s of [-1, 1]) B.box(s*1.35, ey+.05, ez-.2, .08, 1.3, .1, dk); B.box(0, ey+.85, ez-.4, 2.8, .08, .1, dk);
      for (let i = 0; i < 6; i++) B.box(-.7+i*.28, ey-.17, ez-.55, .1, .03, .1, [[.2,.9,.4,1],[1,.7,.1,1]][i%2]); if (k === 'plane') for (const s of [-1, 1]) B.box(s*3.3, ey-1.1, ez+2.2, 5, .12, 2.6, [.9,.9,.92,.25]); else B.box(0, ey-.9, ez, .8, .5, 1.4, tr); }
    else { B.box(0, ey-.38, dz, hw*1.9, .26, .5, dk); B.box(0, ey-.22, dz-.2, hw*1.2, .06, .2, [.08,.09,.11,.3]); B.box(0, ey-.62, ez, hw*1.95, .3, 2.4, tr);
      for (const s of [-1, 1]) { B.box(s*hw*.45, ey-.42, ez+.35, .5, .12, .55, sd); B.box(s*hw*.45, ey-.12, ez+.62, .5, .6, .12, sd); B.box(s*(hw-.05), ey+.1, dz-.1, .1, .8, .1, body); B.box(s*(hw-.05), ey+.1, ez+1, .1, .8, .1, body); B.box(s*(hw-.05), ey-.2, ez+.2, .1, .5, 2.2, body); }
      B.box(0, ey+.46, ez, hw*2, .08, 2.4, body); B.box(0, ey-.3, dz-1.1, hw*1.9, .1, 1.8, body); for (let i = 0; i < 5; i++) B.box(-.35+i*.16, ey-.2, dz-.05, .06, .03, .06, [[.2,.9,.4,1],[1,.4,.1,1]][i%2]); }
    return B.done(); },
  interior(t, i) { const v = P.cur; if (!v || this.view !== 1) return; if (!v.int) v.int = this.mk(v); const Mv = E.model(v.x, v.y, v.z, v.yaw, 1, v.pit, v.rol), e = this.eye(v); Mesh.draw(v.int, Mv);
    this.steer += (-(i.r || 0)*.9-this.steer)*.2; if (v.k === 'plane' || v.k === 'heli') Mesh.draw(this.yoke, E.mul(Mv, E.model(e[0], e[1]-.55, e[2]-.45, 0, 1, 0, this.steer*.5)));
    else if (!v.bike) Mesh.draw(this.wheel, E.mul(Mv, E.model(e[0], e[1]-.3, e[2]-.6, 0, 1, -.5, this.steer))); },
  // ----- no-weapons drive mode with delivery missions -----
  toggle() { if (this.on) { this.on = false; this.m = null; if (!this.wasPeace) setPeace(false); Game.toast('Drive mode off'); return; }
    if (!World.towns.length) { Game.toast('Drive mode needs land'); return; } this.wasPeace = Game.peace; if (!Game.peace) setPeace(true);
    let v = P.cur; if (!v || v.k === 'boat' || v.k === 'ship') { if (P.cur) Vehicle.exit(P); v = null; let bd = 250; for (const c of Vehicle.list) if (c.k === 'car' && !c.burnt && !c.pol) { const d = Math.hypot(c.x-P.x, c.z-P.z); if (d < bd) { bd = d; v = c; } }
      if (!v) { const x = P.x-Math.sin(P.yaw)*6, z = P.z-Math.cos(P.yaw)*6; v = Vehicle.add({ k:'car', type:'gt', m:Vehicle.mesh('gt', 'pearl'), x, z, yaw:P.yaw, mx:52, name:'Pearl Luxury Coupe' }); }
      P.mode = 'foot'; P.x = v.x; P.z = v.z; P.y = v.y+1.7; Vehicle.enter(P); }
    this.on = true; this.view = 1; this.next(); Game.toast('🚗 Drive mode — no weapons. Follow the blue beam. V changes view'); },
  next() { const L = []; World.towns.forEach((t, i) => L.push({ x:t.x, z:t.z, n:'Town '+(i+1), k:'town' })); for (const p of World.pois) L.push({ x:p.mx !== undefined ? p.mx : p.x, z:p.mz !== undefined ? p.mz : p.z, n:p.n, k:p.kind });
    const v = P.cur, c = L.filter(o => { const d = Math.hypot(o.x-v.x, o.z-v.z); return d > 250 && d < 1700 && o.n !== this.last; }), o = c.length ? c[Math.floor(Math.random()*c.length)] : L[Math.floor(Math.random()*L.length)], d = Math.hypot(o.x-v.x, o.z-v.z);
    this.last = o.n; const txt = { town:'Taxi fare to ', farm:'Deliver fresh produce to ', airport:'Airport transfer: ', army:'Supply run to ', fall:'Scenic drive to ' }[o.k] || 'Drive to ';
    this.m = { x:o.x, z:o.z, t:txt+o.n, r:Math.round(150+d*.4), tl:40+d/14 }; },
  update(dt) { const m = this.m; if (!this.on || !m || !P.cur) return; m.tl = Math.max(0, m.tl-dt); if (Math.hypot(P.cur.x-m.x, P.cur.z-m.z) < 16) { const b = m.tl > 0 ? Math.round(m.r*.5) : 0; P.cash += m.r+b; this.done++; Game.toast('✅ ' + m.t + '  +$' + (m.r+b) + (b ? ' (speed bonus)' : '')); Snd.tone(1175, .4, .12, 'triangle'); this.next(); } },
  draw(t) { const m = this.m; if (!this.on || !m) return; const y = Elevation.h(m.x, m.z); Mesh.draw(this.beam, E.model(m.x, y, m.z)); Mesh.draw(this.ring, E.model(m.x, y+.2+Math.sin(t*2)*.2, m.z, t*.5)); },
  hud() { const v = P.cur; if (!v) return ''; const kmh = Math.round(Math.abs(v.sp)*3.6), hd = Math.round(((-v.yaw*57.2958)%360+360)%360), m = this.m;
    let s = `<b style="font-size:34px">${kmh}</b> km/h`; if (v.k === 'plane') s += ` · THR ${Math.round((v.thr || 0)*100)}% · ALT ${Math.round(v.y-Elevation.h(v.x, v.z))} m`; else if (v.k === 'heli') s += ` · ALT ${Math.round(v.y-Elevation.h(v.x, v.z))} m`; s += ` · HDG ${hd}° · ${this.VN[this.view]}`;
    if (this.on && m) { const dx = m.x-v.x, dz = m.z-v.z, a = Math.atan2(dx*Math.cos(v.yaw)-dz*Math.sin(v.yaw), -dx*Math.sin(v.yaw)-dz*Math.cos(v.yaw)), ar = ['↑','↗','→','↘','↓','↙','←','↖'][((Math.round(a/(Math.PI/4))%8)+8)%8]; s += `<br>${ar} ${m.t} · ${Math.round(Math.hypot(dx, dz))} m · ⏱ ${Math.ceil(m.tl)}s · $${m.r}`; }
    return s; }
};
