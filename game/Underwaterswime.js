// Swimming + diving: surface swim, free 3-D movement underwater, lake/sea water levels
const Swim = {
  wl(x, z) { for (const l of Elevation.lakes) if (Math.hypot(x-l.x, z-l.z) < l.r*.98) return l.L;
    for (const f of Elevation.falls) if (Math.hypot(x-(f.x+f.dx*f.pd), z-(f.z+f.dz*f.pd)) < f.pr*.95) return f.B-.3; return 0; },
  update(P, dt, i, t) {
    const wl = this.wl(P.x, P.z), gh = Elevation.h(P.x, P.z);
    if (gh > wl-.6) { P.mode = 'foot'; P.under = false; P.y = gh+1.7; P.vy = 0; return; }
    const cp = Math.cos(P.pitch), sp = (i.run ? 6.5 : 3.4)*(P.under ? 1 : .8), s = Math.sin(P.yaw), c = Math.cos(P.yaw), lim = Elevation.SIZE/2-6; P.moving = i.f || i.r;
    if (P.under) { P.x += (-s*cp*i.f + c*i.r)*sp*dt; P.z += (-c*cp*i.f - s*i.r)*sp*dt; P.y += (Math.sin(P.pitch)*i.f*sp + i.up*3)*dt; P.y = Math.max(P.y, gh+.6);
      if (P.y >= wl-.2) { P.under = false; P.y = wl+.55; } }
    else { P.x += (-s*i.f + c*i.r)*sp*dt; P.z += (-c*i.f - s*i.r)*sp*dt; P.y = wl+.55+Math.sin(t*2)*.05; if (i.dive) { P.under = true; P.y = wl-.6; } }
    P.x = E.clamp(P.x, -lim, lim); P.z = E.clamp(P.z, -lim, lim);
  }
};
