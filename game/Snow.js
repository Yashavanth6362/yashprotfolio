// Snow: soft drifting flakes (GPU point sprites) + a slowly growing / melting snow cover on the ground and roofs
const Snow = {
  N: 3600, cover: 0,
  init() {
    const r = E.rnd(23), V = new Float32Array(this.N*4); for (let i = 0; i < V.length; i++) V[i] = r(); this.VB = E.buf(V);
    this.P = E.prog(`attribute vec4 s;uniform mat4 vp;uniform vec3 uCam;uniform float uT,uPS;varying float a;
void main(){const float BX=40.,BY=30.;float spd=1.4+s.w*1.8;vec2 g=fract(s.xz-uCam.xz/BX+.5)-.5;float y=fract(s.y-uT*spd/BY-uCam.y/BY);
vec3 p=vec3(uCam.x+g.x*BX,uCam.y-10.+y*BY,uCam.z+g.y*BX);p.x+=sin(uT*.7+s.w*40.+p.y*.3)*1.2+uT*.0;p.z+=cos(uT*.6+s.w*30.+p.y*.25)*1.2;
vec4 c=vp*vec4(p,1.);gl_Position=c;float d=max(c.w,.1);gl_PointSize=clamp(uPS*(.03+s.w*.035)/d,1.5,26.);a=1.-smoothstep(18.,40.,d);}`,
`precision highp float;varying float a;uniform vec3 uCol;void main(){float d=length(gl_PointCoord-.5);float al=smoothstep(.5,.12,d);gl_FragColor=vec4(uCol,al*a*.9);}`);
  },
  update(dt) { const b = Land.biome === 2; this.cover = E.clamp(this.cover+(Weather.snow > .3 ? dt*.012*Weather.snow : -dt*.008), b ? .3 : 0, 1); },
  draw(VP, cam, t, amt, h, fov) {
    if (amt < .02) return; const g = E.gl, P = this.P, n = Math.min(this.N, Math.ceil(this.N*amt)), L = .45+.55*Sun.day;
    g.useProgram(P.p); E.reset(); E.bind(this.VB); E.attr(P, 's', 4, 4, 0); g.uniformMatrix4fv(P.u('vp'), false, VP); g.uniform3fv(P.u('uCam'), cam); g.uniform1f(P.u('uT'), t);
    g.uniform1f(P.u('uPS'), h/(2*Math.tan(fov/2))); g.uniform3f(P.u('uCol'), .95*L, .97*L, 1*L);
    g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.drawArrays(g.POINTS, 0, n); g.depthMask(true); g.disable(g.BLEND);
  }
};
