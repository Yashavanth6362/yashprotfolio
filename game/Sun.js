
// Sun/moon, day-night cycle, sky dome shader, shared lighting uniforms

const Sun = {
  L: [0, 1, 0],
  col: [1, 1, 1],
  amb: [.2, .2, .3],
  top: [0, 0, 1],
  hor: [.6, .8, .9],
  night: 0,
  fogD: .0016,
  uw: false,
  uwc: [.03, .2, .3],
  day: 1,

  init(g) {
    this.P = E.prog(
      'attribute vec2 p;varying vec2 vP;void main(){vP=p;gl_Position=vec4(p,0.,1.);}',
      `precision highp float;
      varying vec2 vP;
      uniform vec3 uF,uR,uU,uL,uTop,uHor,uSun;
      uniform float uTan,uAsp,uNight,uT,uCov;

      float h2(vec2 p) {
        return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
      }

      float vn(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(
          mix(h2(i),h2(i+vec2(1,0)),f.x),
          mix(h2(i+vec2(0,1)),h2(i+1.),f.x),
          f.y
        );
      }

      float fb(vec2 p) {
        return vn(p)*.5+
               vn(p*2.1)*.25+
               vn(p*4.3)*.125+
               vn(p*8.7)*.0625;
      }

      void main() {
        vec3 rd=normalize(
          uF+vP.x*uAsp*uTan*uR+vP.y*uTan*uU
        );

        float y=max(rd.y,0.);
        vec3 c=mix(uHor,uTop,pow(y,.45));

        c=mix(c,uHor*1.05,exp(-y*7.)*.45);

        float s=max(dot(rd,uL),0.);

        c+=uSun*(
          pow(s,900.)*4.+
          pow(s,10.)*.2+
          pow(s,3.)*.05
        );

        c+=vec3(.85,.9,1.)*
          smoothstep(.9992,.9996,s)*
          smoothstep(.5,.9,uNight);

        vec3 q=floor(rd*230.);

        c+=step(
          .9986,
          fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5)
        )*uNight*
          smoothstep(.0,.2,rd.y)*
          (.7+.3*sin(uT*4.+q.x*7.));

        if(rd.y>.01) {
          vec2 cp=rd.xz/(rd.y+.12)*1.5+
                  vec2(uT*.012,0.);

          float d1=fb(cp);
          float cl=smoothstep(.5-.3*uCov,.85-.28*uCov,d1);
          float li=fb(cp+uL.xz*.07);
          float sh=clamp((d1-li)*3.+.55,0.,1.);

          vec3 cc=mix(
            vec3(.5,.54,.64),
            vec3(1.,.99,.96),
            sh
          )*(1.-.7*uNight)*(1.-.35*uCov)+uSun*.12*sh;

          cc=mix(
            cc,
            vec3(.04,.045,.07)+uSun*.1,
            uNight*.6
          );

          c=mix(
            c,
            cc,
            cl*smoothstep(.01,.12,rd.y)*.93
          );

          float ci=fb(
            vec2(
              rd.x/(rd.y+.3)*.6+uT*.004,
              rd.z/(rd.y+.3)*3.
            )
          );

          c+=vec3(.9,.92,1.)*
            smoothstep(.5,.8,ci)*
            .14*(1.-uNight)*
            smoothstep(.05,.3,rd.y)*
            (1.-uCov);
        }

        c=mix(c,uHor,smoothstep(.0,-.04,rd.y));

        gl_FragColor=vec4(c,1.);
      }`
    );

    this.B = E.buf(
      new Float32Array([
        -1,-1, 1,-1, -1,1,
         1,-1, 1,1, -1,1
      ])
    );
  },

  update(t) {
    const a = t;
    const sy = Math.sin(a);

    const day = Math.min(
      1,
      Math.max(0, sy * 3 + .35)
    );

    const dusk = Math.max(
      0,
      1 - Math.abs(sy) * 4
    );

    const dir = [
      Math.cos(a) * .85,
      sy,
      .5
    ];

    const l = Math.hypot(...dir);

    const mix = (p, q, k) =>
      p.map((v, i) => v + (q[i] - v) * k);

    const d = dir.map(v => v / l);

    this.night = 1 - day;
    this.day = day;

    this.uwc = [.03,.22,.32].map(
      v => v * (.2 + .8 * day)
    );

    this.top = mix(
      [.01,.015,.04],
      [.12,.32,.7],
      day
    );

    this.hor = mix(
      mix(
        [.03,.04,.09],
        [.62,.78,.92],
        day
      ),
      [1,.55,.3],
      dusk * .6
    );

    const k = Math.min(
      1,
      Math.max(0, sy * 5)
    );

    // Sun brightness
    this.sun = mix(
      [1,.55,.3],
      [1,.95,.85],
      Math.min(1, Math.max(0, sy * 2))
    ).map(v => v * 2.4 * k);

    // Moon brightness
    const moon = Math.min(
      1,
      Math.max(0, -sy * 3)
    );

    // Direction of sunlight and moonlight
    this.L = sy > -.02
      ? d
      : d.map(v => -v);

    // Day and night light colour
    this.col = sy > -.02
      ? this.sun
      : [.22 * moon, .25 * moon, .38 * moon];

    // Ambient world lighting
    this.amb = mix(
      [.13,.15,.22],
      [.2,.27,.4],
      day
    );
  },

  apply(P, cam) {
    const g = E.gl;

    g.uniform3fv(P.u('uL'), this.L);
    g.uniform3fv(P.u('uSun'), this.col);
    g.uniform3fv(P.u('uAmb'), this.amb);

    g.uniform3fv(
      P.u('uFog'),
      this.uw ? this.uwc : this.hor
    );

    g.uniform1f(
      P.u('uFogD'),
      this.uw ? .05 : this.fogD
    );

    g.uniform1f(P.u('uNF'), this.night);
    g.uniform3fv(P.u('uCam'), cam);
    g.uniform1f(P.u('uWet'), this.wet || 0);
    g.uniform1f(P.u('uSnow'), this.snow || 0);
  },

  drawSky(asp, tan, t) {
    const g = E.gl;
    const P = this.P;
    const c = E.cam;

    g.disable(g.DEPTH_TEST);
    g.useProgram(P.p);

    E.reset();
    E.bind(this.B);
    E.attr(P, 'p', 2, 2, 0);

    g.uniform3fv(P.u('uF'), c.f);
    g.uniform3fv(P.u('uR'), c.r);
    g.uniform3fv(P.u('uU'), c.u);

    g.uniform3fv(P.u('uL'), this.L);
    g.uniform3fv(P.u('uTop'), this.top);
    g.uniform3fv(P.u('uHor'), this.hor);
    g.uniform3fv(P.u('uSun'), this.col);

    g.uniform1f(P.u('uTan'), tan);
    g.uniform1f(P.u('uAsp'), asp);
    g.uniform1f(P.u('uNight'), this.night);
    g.uniform1f(P.u('uT'), t);
    g.uniform1f(P.u('uCov'), this.cov || 0);

    g.drawArrays(g.TRIANGLES, 0, 6);

    g.enable(g.DEPTH_TEST);
  }
};
