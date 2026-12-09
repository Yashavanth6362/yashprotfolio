// Animated sea (also used by Lake.js): wave normals, fresnel sky reflection, sun glint, fog
const Sea = {
  init() {
    this.P = E.prog('attribute vec2 p;uniform mat4 vp;uniform vec2 uC;uniform float uS,uY;varying vec3 w;void main(){w=vec3(p.x*uS+uC.x,uY,p.y*uS+uC.y);gl_Position=vp*vec4(w,1.);}',
`precision highp float;varying vec3 w;uniform vec3 uCam,uL,uSun,uAmb,uFog,uTop,uHor;uniform vec2 uC;uniform float uFogD,uT,uR,uWet;
vec2 W(vec2 p,vec2 k,float a,float s){return a*k*cos(dot(k,p)+uT*s);}
void main(){if(uR>0.&&length(w.xz-uC)>uR)discard;
vec2 p=w.xz,d=W(p,vec2(.31,.12),.5,1.2)+W(p,vec2(-.2,.45),.35,1.6)+W(p,vec2(.9,-.7),.2,2.3)+W(p,vec2(-1.7,1.3),.12,3.1);d+=(vec2(sin(p.x*6.+uT*8.),cos(p.y*6.-uT*7.))+vec2(sin(p.y*9.-uT*6.),sin(p.x*8.+uT*9.)))*.04*uWet;
vec3 n=normalize(vec3(-d.x,1.,-d.y)),v=normalize(uCam-w);float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);
vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 sky=mix(uHor,uTop,pow(r.y,.45));
vec3 deep=vec3(.02,.17,.25)*(uAmb*2.+uSun*.25*max(uL.y,0.));
vec3 c=mix(deep,sky,f)+uSun*pow(max(dot(r,uL),0.),500.)*3.;c+=vec3(.9,.95,1.)*smoothstep(.5,.8,length(d))*.3*(uAmb+uSun*.3);
float a=mix(.72,1.,f),fg=1.-exp(-length(w-uCam)*uFogD);vec3 fc=uFog+uSun*pow(max(dot(normalize(w-uCam),uL),0.),6.)*.2*fg;c=mix(c,smoothstep(0.,1.,c),.2);gl_FragColor=vec4(mix(c,fc,fg),mix(a,1.,fg));}`);
    this.B = E.buf(new Float32Array([-1,-1,1,-1,-1,1,1,-1,1,1,-1,1]));
  },
  at(VP, cam, t, cx, cz, y, s, r) {
    const g = E.gl, P = this.P; g.useProgram(P.p); E.reset(); E.bind(this.B); E.attr(P, 'p', 2, 2, 0);
    g.uniformMatrix4fv(P.u('vp'), false, VP); Sun.apply(P, cam); g.uniform3fv(P.u('uTop'), Sun.top); g.uniform3fv(P.u('uHor'), Sun.hor);
    g.uniform1f(P.u('uT'), t); g.uniform2f(P.u('uC'), cx, cz); g.uniform1f(P.u('uY'), y); g.uniform1f(P.u('uS'), s); g.uniform1f(P.u('uR'), r);
    g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.drawArrays(g.TRIANGLES, 0, 6); g.disable(g.BLEND);
  },
  draw(VP, cam, t) { this.at(VP, cam, t, cam[0], cam[2], 0, 6000, 0); }
};
