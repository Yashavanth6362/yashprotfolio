// Land rendering: biome-aware terrain shader + golden treasure beams
const Land = {
  beacons: [], biome: 0,
  init() {
    const U = 'uniform mat4 vp,uM;uniform vec3 uCam,uL,uSun,uAmb,uFog;uniform float uFogD,uNF;';
    this.T = E.prog('attribute vec3 p,n;uniform mat4 vp;varying vec3 w,N;void main(){w=p;N=n;gl_Position=vp*vec4(p,1.);}',
`precision highp float;varying vec3 w,N;${U}uniform float uBiome,uWet,uSnow;uniform vec3 uTop,uHor;uniform vec3 uSP,uSD;uniform float uSI,uSK,uSC;
float spot(vec3 w,vec3 n){vec3 d=w-uSP;float L=length(d);vec3 dn=d/L;return smoothstep(uSC,uSC+.1,dot(dn,uSD))*uSI/(1.+L*L*uSK)*(.35+.65*max(dot(n,-dn),0.));}

float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
void main(){vec3 n=normalize(N);float sl=1.-n.y,d=vn(w.xz*.8)*.5+vn(w.xz*.12)*.5,dd=vn(w.xz*.02);
vec3 sand=vec3(.78,.7,.5)*(.85+.2*d)*mix(.72,1.,smoothstep(0.,1.6,w.y)),gr=mix(vec3(.14,.34,.09),vec3(.32,.46,.14),d),rock=mix(vec3(.36,.34,.32),vec3(.56,.51,.46),d)*(.93+.1*sin(w.y*.8+vn(w.xz*.1)*4.));
float sn=0.;gr=mix(gr,gr*vec3(1.2,1.05,.75),dd*.8);
if(uBiome>.5&&uBiome<1.5)gr=mix(vec3(.74,.6,.36),vec3(.86,.72,.46),d);
else if(uBiome>1.5&&uBiome<2.5){gr=mix(vec3(.62,.68,.62),vec3(.92,.94,.97),d);sn=-35.;}
else if(uBiome>2.5)gr=mix(vec3(.05,.34,.08),vec3(.2,.52,.12),d);
vec3 c=mix(sand,gr,smoothstep(2.,6.,w.y+d*2.));
c=mix(c,rock,max(smoothstep(.2,.4,sl+d*.1),smoothstep(38.,50.,w.y)));
c=mix(c,vec3(.95,.96,1.),smoothstep(50.+sn,60.+sn,w.y+d*4.)*smoothstep(.5,.25,sl));
c=mix(c,vec3(.05,.22,.3),clamp(-w.y/9.,0.,1.)*.8);
c*=1.-.4*uWet;c=mix(c,vec3(.94,.96,1.)*(.85+.15*d),uSnow*smoothstep(.55,.88,n.y)*smoothstep(1.,3.,w.y));
n=normalize(n+vec3(vn(w.xz*2.1)-.5,0.,vn(w.xz*2.1+9.)-.5)*.3);c*=.82+.3*vn(w.xz*.35);vec3 v=normalize(uCam-w);
vec3 col=c*(uAmb*(.7+.5*n.y)*(1.-sl*.5)+uSun*max(dot(n,uL),0.));col+=uSun*pow(max(dot(reflect(-uL,n),v),0.),24.)*(.04+.35*uWet)*step(.0,w.y)+mix(uHor,uTop,.5)*pow(1.-max(dot(n,v),0.),4.)*.25*uWet;
col+=c*vec3(1.,.93,.75)*spot(w,n)*2.6;float f=1.-exp(-length(w-uCam)*uFogD);vec3 fc=uFog+uSun*pow(max(dot(-v,uL),0.),6.)*.2*f;col=mix(col,fc,f);col=mix(col,smoothstep(0.,1.,col),.25);gl_FragColor=vec4(col,1.);}`);
    const B = Mesh.B(); B.sph([0,0,0], .9, 6, [1,.8,.2,1]); this.orb = B.done();
    const C = Mesh.B(); C.cyl([0,0,0], [0,90,0], .3, 6, [1,.8,.2,1], .3, false); this.beam = C.done();
  },
  build(rng) {
    const g = E.gl, t = Terrain.build(); if (this.VB) { g.deleteBuffer(this.VB); g.deleteBuffer(this.IB); }
    this.VB = E.buf(t.V); this.IB = E.buf(t.I, true); this.nI = t.I.length; this.beacons = [];
    for (let k = 0; k < 4000 && Elevation.isLand() && this.beacons.length < 10; k++) {
      const S = Elevation.SIZE, x = (rng()-.5)*S*.8, z = (rng()-.5)*S*.8, y = Elevation.h(x, z); if (y > 5 && y < 42) this.beacons.push([x, y, z]); }
  },
  draw(VP, cam, t) {
    const g = E.gl, P = this.T; g.useProgram(P.p); E.reset(); E.bind(this.VB); E.bind(this.IB, true);
    E.attr(P, 'p', 3, 6, 0); E.attr(P, 'n', 3, 6, 3); g.uniformMatrix4fv(P.u('vp'), false, VP); Sun.apply(P, cam); g.uniform3fv(P.u('uTop'), Sun.top); g.uniform3fv(P.u('uHor'), Sun.hor); g.uniform1f(P.u('uBiome'), this.biome);
    g.drawElements(g.TRIANGLES, this.nI, g.UNSIGNED_INT, 0);
    Mesh.begin(VP, cam);
    for (const b of this.beacons) { Mesh.draw(this.orb, E.model(b[0], b[1]+2.5+Math.sin(t*2)*.5, b[2], t)); Mesh.draw(this.beam, E.model(b[0], b[1], b[2])); }
  }
};
