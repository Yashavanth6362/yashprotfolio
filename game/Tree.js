// Realistic procedural trees: tapered trunks, branches, jittered leaf clusters, layered pines, palms, cacti
const Tree = {
  pine(B, x, y, z, s, R, snow) {
    B.cyl([x, y-.3, z], [x, y+9*s, z], .55*s, 6, [.28,.2,.13], .1*s, false);
    for (let i = 0; i < 6; i++) { const k = R()*.06, g = snow ? [.8+k,.86+k,.9+k,3] : [.06+k, .2+k*2, .09+k*.5,3];
      B.cyl([x, y+(1.8+i*1.7)*s, z], [x, y+(5.2+i*1.7)*s, z], (3.4-i*.5)*s, 8, g, 0, i === 0); }
  },
  oak(B, x, y, z, s, R) {
    const bark = [.3,.22,.15], g = [.12+R()*.1, .3+R()*.15, .08, 3];
    B.cyl([x, y-.3, z], [x, y+4.2*s, z], .65*s, 7, bark, .38*s, false);
    for (let k = 0; k < 5; k++) { const a = k/5*6.28+R(), ex = x+Math.cos(a)*2.2*s, ez = z+Math.sin(a)*2.2*s, ey = y+(5+R()*1.5)*s;
      B.cyl([x, y+3.4*s, z], [ex, ey-.4*s, ez], .2*s, 5, bark, .1*s, false);
      B.sph([ex, ey, ez], (2+R())*s, 4, k%2 ? [g[0]+.04, g[1]+.05, g[2], 3] : g, .3, .8); }
    B.sph([x, y+7.2*s, z], 2.6*s, 4, [g[0], g[1]+.04, g[2], 3], .3, .8);
  },
  palm(B, x, y, z, s, R) {
    let px = x, py = y, pz = z; const a = R()*6.28, H = 9*s;
    for (let i = 0; i < 5; i++) { const t = (i+1)/5, nx = x+Math.cos(a)*1.2*s*t*t*2, nz = z+Math.sin(a)*1.2*s*t*t*2, ny = y+H*t;
      B.cyl([px, py, pz], [nx, ny, nz], .38*s*(1-t*.5), 6, [.45,.35,.22], .38*s*(1-(t+.2)*.5), false); px = nx; py = ny; pz = nz; }
    for (let k = 0; k < 9; k++) { const b = k/9*6.28+R()*.3, L = 4*s, d = [Math.cos(b), Math.sin(b)], g = [.08+R()*.08, .4+R()*.15, .1, 3];
      const p1 = [px+d[0]*L*.5, py+L*.35, pz+d[1]*L*.5], p2 = [px+d[0]*L, py-.3*s, pz+d[1]*L], w = [-d[1]*.5*s, d[0]*.5*s];
      B.quad([px, py, pz], [p1[0]+w[0], p1[1], p1[2]+w[1]], p2, [p1[0]-w[0], p1[1], p1[2]-w[1]], g, [px, py-3*s, pz]); }
    B.sph([px, py, pz], .5*s, 3, [.3,.25,.1]);
  },
  cactus(B, x, y, z, s, R) {
    const g = [.2+R()*.05, .45, .2]; B.cyl([x, y-.2, z], [x, y+4*s, z], .4*s, 7, g, .32*s);
    for (const sd of [-1, 1]) if (R() > .3) { const yy = y+(1.5+R()*1.2)*s; B.cyl([x, yy, z], [x+sd*1.1*s, yy, z], .22*s, 6, g, .2*s, false); B.cyl([x+sd*1.1*s, yy, z], [x+sd*1.1*s, yy+1.6*s, z], .22*s, 6, g, .16*s); }
  },
  rock(B, x, y, z, s, R) { const k = .35+R()*.2; B.sph([x, y+.3*s, z], 1.1*s, 3, [k, k*.97, k*.92], .35, .6); }
};
