// Rain: 3-D falling streaks in a box around the camera (all animated on the GPU) + ground splashes
const Rain = {
  N: 4200,
  init() {
    const N = this.N, V = new Float32Array(N*20), I = new Uint16Array(N*6), r = E.rnd(11);
    for (let i = 0; i < N; i++) { const a = r(), b = r(), c = r(); for (let k = 0; k < 4; k++) V.set([a, b, c, k&1 ? 1 : -1, k&2 ? 1 : 0], (i*4+k)*5); I.set([i*4, i*4+1, i*4+2, i*4+1, i*4+3, i*4+2], i*6); }
    this.VB = E.buf(V); this.IB = E.buf(I, true);
    this.P = E.prog(`attribute vec3 s;attribute vec2 k;uniform mat4 vp;uniform vec3 uCam;uniform vec2 uWind;uniform float uT;varying float a;
void main(){const float BX=46.,BY=34.;float spd=21.+fract(s.x*7.3+s.z*3.1)*9.;vec3 vel=vec3(uWind.x,-spd,uWind.y);
vec2 g=fract(s.xz-uCam.xz/BX+.5)-.5;float y=fract(s.y-uT*spd/BY-uCam.y/BY);vec3 p=vec3(uCam.x+g.x*BX,uCam.y-14.+y*BY,uCam.z+g.y*BX);
vec3 dir=normalize(vel),base=mix(p,p-dir*(.7+fract(s.z*5.1)*.6),k.y),d=base-uCam;float L=length(d);
vec3 side=normalize(cross(dir,d))*(.012+L*.0012)*k.x;a=(1.-smoothstep(16.,46.,L))*smoothstep(.5,2.,L)*(.62-.4*k.y);gl_Position=vp*vec4(base+side,1.);}`,
`precision highp float;varying float a;uniform vec3 uCol;void main(){gl_FragColor=vec4(uCol,a);}`);
  },
  draw(VP, cam, t, amt, wind) {
    if (amt < .02) return; const g = E.gl, P = this.P, n = Math.min(this.N, Math.ceil(this.N*amt)), L = .3+.7*Sun.day;
    g.useProgram(P.p); E.reset(); E.bind(this.VB); E.bind(this.IB, true); E.attr(P, 's', 3, 5, 0); E.attr(P, 'k', 2, 5, 3);
    g.uniformMatrix4fv(P.u('vp'), false, VP); g.uniform3fv(P.u('uCam'), cam); g.uniform1f(P.u('uT'), t); g.uniform2f(P.u('uWind'), 2+wind*6, 1+wind*2); g.uniform3f(P.u('uCol'), .74*L, .82*L, .94*L);
    g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.drawElements(g.TRIANGLES, n*6, g.UNSIGNED_SHORT, 0); g.depthMask(true); g.disable(g.BLEND);
  },
  splash(dt, a) { let c = a*dt*26; while (c > 0) { if (Math.random() < Math.min(1, c)) { const an = Math.random()*6.28, d = 2+Math.random()*13, x = P.x+Math.cos(an)*d, z = P.z+Math.sin(an)*d;
      Particles.emit('foam', x, Math.max(Elevation.h(x, z), Swim.wl(x, z))+.05, z, 0, .9, 0, .2, .09, 0); } c--; } }
};
