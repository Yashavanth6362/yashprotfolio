
// ============================================================
// EARTH EXPLORER - MAIN.JS V2
// Async world loading | Progress UI | Error handling
// Original game loop, controls, rendering and HUD preserved
// ============================================================

const cv = document.getElementById('c'),
  $ = id => document.getElementById(id),
  gl = E.init(cv),
  isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

const P = {
  x:0,y:5,z:0,
  yaw:0,pitch:0,vy:0,
  mode:'foot',
  hp:100,cash:500,
  gnd:true,under:false,
  moving:false,cur:null
};

const Game = {
  state:'globe',
  peace:false,
  q:1,
  cam:{yo:0,po:0},
  hurtT:0,
  time:.9,
  tt:0,
  loading:false,

  toast(s) {
    const e=$('toast');
    e.textContent=s;
    e.style.opacity=1;
    clearTimeout(this.tt);
    this.tt=setTimeout(()=>e.style.opacity=0,2400);
  },

  hurt() {
    if(navigator.vibrate) navigator.vibrate(40);
    this.hurtT=.35;
    Snd.tone(150,.1,.1,'sawtooth');
  },

  respawn() {
    const t=World.towns[0]||{x:0,z:0};

    if(Vehicle.cur) Vehicle.exit(P);

    Vehicle.cur=null;
    P.cur=null;
    P.mode='foot';
    P.x=t.x+4;
    P.z=t.z+8;
    P.y=Elevation.h(P.x,P.z)+1.7;
    P.hp=100;
    P.under=false;

    if(!World.towns.length) {
      P.mode='swim';
      P.x=0;
      P.z=0;
      P.y=.5;
    }
  },

  // ----------------------------------------------------------
  // LOADING SCREEN
  // ----------------------------------------------------------

  loadProgress(percent,message) {
    const el=$('load');
    if(!el) return;

    const p=Math.max(0,Math.min(100,percent));

    el.style.display='flex';
    el.style.alignItems='center';
    el.style.justifyContent='center';
    el.style.color='white';
    el.style.background='#080d16';
    el.style.fontFamily='Arial,sans-serif';

    el.innerHTML=`
      <div style="width:min(82vw,360px);text-align:center">
        <div style="
          font-size:24px;
          font-weight:800;
          letter-spacing:2px;
          margin-bottom:12px">
          🌍 EARTH EXPLORER
        </div>

        <div style="
          font-size:14px;
          color:#cbd5e1;
          margin-bottom:18px">
          ${message}
        </div>

        <div style="
          height:10px;
          background:#273244;
          border-radius:20px;
          overflow:hidden">
          <div style="
            width:${p}%;
            height:100%;
            background:linear-gradient(90deg,#1687ff,#42d9a0);
            border-radius:20px;
            transition:width .2s">
          </div>
        </div>

        <div style="
          font-size:14px;
          margin-top:10px;
          color:#fff">
          ${Math.round(p)}%
        </div>

        <div style="
          font-size:11px;
          color:#8b9bb0;
          margin-top:12px">
          Building your open world
        </div>
      </div>
    `;
  },

  // ----------------------------------------------------------
  // ENTER WORLD - ASYNC
  // ----------------------------------------------------------

  async enterWorld(lat,lon,s) {
    if(this.loading) return;

    this.loading=true;
    this.state='load';

    $('globeUI').style.display='none';
    $('load').style.display='flex';

    $('load').onclick=null;

    this.loadProgress(0,'Preparing your world…');

    // Give browser time to display loading screen.
    await new Promise(resolve=>setTimeout(resolve,100));

    try {
      await World.enter(lat,lon,s);

      if(!World.ready) {
        throw new Error('World did not finish generating');
      }

      $('load').style.display='none';
      $('load').onclick=null;

      $('fade').style.opacity=0;

      this.state='play';

      $('hud').style.display='block';

      if(!isTouch) {
        $('help').style.display='block';
      }

      $('mini').style.display='block';

      Controls.show(true);
      Snd.init();

      if(isTouch&&innerHeight>innerWidth) {
        setTimeout(
          ()=>Game.toast('Tip: rotate your phone for a wider view'),
          3500
        );
      }

      if(this.peace) {
        Snd.music(true);
      }

    } catch(e) {
      console.error('World generation error:',e);

      this.state='error';

      $('load').style.display='flex';

      $('load').innerHTML=`
        <div style="
          width:min(85vw,380px);
          padding:24px;
          text-align:center;
          color:white;
          font-family:Arial,sans-serif">

          <div style="font-size:25px;margin-bottom:14px">
            ⚠ World loading failed
          </div>

          <div style="
            color:#ffaaaa;
            font-size:13px;
            overflow-wrap:anywhere;
            margin-bottom:22px">
            ${String(e.message||e)}
          </div>

          <button id="retryWorld" style="
            padding:13px 25px;
            border:0;
            border-radius:12px;
            background:#1678ee;
            color:white;
            font-size:16px">
            Return to globe
          </button>
        </div>
      `;

      $('retryWorld').onclick=()=>{
        $('load').style.display='none';
        $('load').onclick=null;
        $('globeUI').style.display='block';
        this.state='globe';
      };

    } finally {
      this.loading=false;
    }
  },

  // ----------------------------------------------------------
  // OTHER GAME FUNCTIONS
  // ----------------------------------------------------------

  lookT:0,
  sv:0,
  ema:.016
};

Mesh.init();
Land.init();
Sea.init();
Sun.init();
Gun.init();
People.init();
Loot.init();
Fish.init();
Shark.init();
Globe.init(cv);
Missions.init();
Particles.init();
Animals.init();
Birds.init();
Weather.init();
Waterfall.init();
Farmer.init();
Army.init();
Airport.init();
Drive.init();
TravelMap.init();
Minimap.init();
Controls.init();
Controls.show(false);
Globe.info();
Save.load();

document.addEventListener(
  'contextmenu',
  e=>e.preventDefault()
);

try {
  if(navigator.wakeLock) {
    navigator.wakeLock.request('screen').catch(()=>{});
  }
} catch(e) {}

const keys={},pr={};
let md=false;

addEventListener('keydown',e=>{
  if(!e.repeat) pr[e.code]=1;
  keys[e.code]=true;

  if(['Space','ArrowUp','ArrowDown'].includes(e.code)) {
    e.preventDefault();
  }
});

addEventListener('keyup',e=>{
  keys[e.code]=false;
});

cv.addEventListener('mousedown',()=>{
  if(document.pointerLockElement) md=true;
});

addEventListener('mouseup',()=>{
  md=false;
});

cv.addEventListener('mousemove',e=>{
  if(document.pointerLockElement) {
    look(e.movementX,e.movementY,.0022);
  }
});

cv.addEventListener('click',()=>{
  if(
    Game.state==='play'&&
    !isTouch&&
    !document.pointerLockElement
  ) {
    cv.requestPointerLock();
  }
});

addEventListener(
  'pointerdown',
  ()=>Snd.init(),
  {once:true}
);

$('genter').onclick=()=>Globe.enter();

// ------------------------------------------------------------
// CAMERA LOOK
// ------------------------------------------------------------

function look(dx,dy,s) {
  Game.lookT=performance.now();

  if(P.cur) {
    Game.cam.yo-=dx*s;
    Game.cam.po=E.clamp(
      Game.cam.po-dy*s,
      -.6,.9
    );
  } else {
    P.yaw-=dx*s;
    P.pitch=E.clamp(
      P.pitch-dy*s,
      -1.45,1.45
    );
  }
}

// ------------------------------------------------------------
// INPUT
// ------------------------------------------------------------

function readInput() {
  const C=Controls,k=keys;

  const jump=!!(k.Space||C.jump);
  const dive=!!(
    k.KeyC||k.ControlLeft||C.dive
  );

  return {
    f:E.clamp(
      (k.KeyW||k.ArrowUp?1:0)-
      (k.KeyS||k.ArrowDown?1:0)+C.move[1],
      -1,1
    ),

    r:E.clamp(
      (k.KeyD||k.ArrowRight?1:0)-
      (k.KeyA||k.ArrowLeft?1:0)+C.move[0],
      -1,1
    ),

    run:!!(k.ShiftLeft||C.run),
    jump,
    dive,
    fire:!!(md||k.KeyF||C.fire),
    up:(jump?1:0)-(dive?1:0)
  };
}

// ------------------------------------------------------------
// PLAYER FOOT MOVEMENT
// ------------------------------------------------------------

function foot(dt,i) {
  const sp=(i.run?9:4.6)*dt;
  const s=Math.sin(P.yaw);
  const c=Math.cos(P.yaw);

  P.moving=!!(i.f||i.r);

  P.x+=(-s*i.f+c*i.r)*sp;
  P.z+=(-c*i.f-s*i.r)*sp;

  const lim=Elevation.SIZE/2-6;

  P.x=E.clamp(P.x,-lim,lim);
  P.z=E.clamp(P.z,-lim,lim);

  Building.push(P,.5);

  const gh=Elevation.h(P.x,P.z);
  const wl=Swim.wl(P.x,P.z);

  if(gh<wl-.9) {
    P.mode='swim';
    P.under=false;
    P.y=wl+.55;
    return;
  }

  const gy=gh+1.7;

  if(i.jump&&P.gnd) {
    P.vy=7.5;
    P.gnd=false;
  }

  P.vy-=22*dt;
  P.y+=P.vy*dt;

  if(P.y<=gy) {
    P.y=gy;
    P.vy=0;
    P.gnd=true;
  }
}

// ------------------------------------------------------------
// SUN GLARE
// ------------------------------------------------------------

function glare(VP,eye) {
  const L=Sun.L;

  const X=eye[0]+L[0]*1000;
  const Y=eye[1]+L[1]*1000;
  const Z=eye[2]+L[2]*1000;

  const g=$('glare');

  const cw=
    VP[3]*X+
    VP[7]*Y+
    VP[11]*Z+
    VP[15];

  if(
    cw<=0||
    Sun.uw||
    Sun.day<.1||
    L[1]<0
  ) {
    g.style.opacity=0;
    return;
  }

  const nx=(
    VP[0]*X+
    VP[4]*Y+
    VP[8]*Z+
    VP[12]
  )/cw;

  const ny=(
    VP[1]*X+
    VP[5]*Y+
    VP[9]*Z+
    VP[13]
  )/cw;

  g.style.left=(nx*.5+.5)*100+'%';
  g.style.top=(.5-ny*.5)*100+'%';

  g.style.opacity=
    Math.max(0,1-Math.hypot(nx,ny)*.6)*
    .7*
    (1-Math.max(Weather.rain,Weather.snow*.7));
}

// ------------------------------------------------------------
// CAMERA TURN
// ------------------------------------------------------------

function turn(yw,pt) {
  if(P.cur) {
    Game.cam.yo+=yw;
    Game.cam.po=E.clamp(
      Game.cam.po+pt,
      -.6,.9
    );
  } else {
    P.yaw+=yw;
    P.pitch=E.clamp(
      P.pitch+pt,
      -1.45,1.45
    );
  }
}

// ------------------------------------------------------------
// PEACE MODE
// ------------------------------------------------------------

function setPeace(on) {
  Game.peace=on;

  Police.clear();
  People.calm();
  Snd.music(on);

  $('peace').style.display=on?'block':'none';

  Game.toast(
    on
      ?'☮ Peace mode: calm music, no weapons, no police'
      :'Peace mode off'
  );
}

// ------------------------------------------------------------
// RETURN TO GLOBE
// ------------------------------------------------------------

function backToGlobe() {
  Game.state='globe';

  Snd.engine(false);
  Snd.music(false);
  Snd.mix(0,0,0);

  Drive.reset();

  $('dash').innerHTML='';

  $('hud').style.display=
  $('help').style.display=
  $('cross').style.display=
  $('mini').style.display='none';

  $('globeUI').style.display='block';

  Controls.show(false);

  Globe.dist=3.4;
  Globe.pick=null;
  Globe.info();
  Globe.idle=0;

  if(document.pointerLockElement) {
    document.exitPointerLock();
  }

  $('fade').style.opacity=0;

  TravelMap.el.style.display='none';

  if(Game.peace) {
    Game.peace=false;
    $('peace').style.display='none';
  }
}

// ------------------------------------------------------------
// MAIN GAME UPDATE
// ------------------------------------------------------------

let hudT=0;
let last=performance.now();

function play(dt,t,asp,edge) {
  if(edge.globe) {
    backToGlobe();
    return;
  }

  if(edge.view) Drive.cycle();
  if(edge.wx) Weather.cycle();
  if(edge.drive) Drive.toggle();

  if(edge.map) {
    TravelMap.open();
    return;
  }

  if(edge.peace) {
    if(Drive.on) Drive.toggle();
    else setPeace(!Game.peace);
  }

  if(edge.qual) {
    Game.q=(Game.q+1)%3;

    Game.toast([
      'Graphics: Low',
      'Graphics: Medium',
      'Graphics: High'
    ][Game.q]);

    cv.style.filter=
      Game.q===2
        ?'contrast(1.06) saturate(1.15)'
        :'';
  }

  if(edge.gyro) Gyro.toggle();

  if(Gyro.on) {
    turn(Gyro.yaw,Gyro.pitch);
    Gyro.yaw=Gyro.pitch=0;
  }

  if(edge.sens) {
    Controls.sens=
      Controls.sens<.8?1:
      Controls.sens<1.3?1.6:.6;

    Game.toast(
      'Look sensitivity: '+
      (
        Controls.sens<.8?'Low':
        Controls.sens<1.3?'Medium':'High'
      )
    );
  }

  look(
    Controls.dx,
    Controls.dy,
    .005*Controls.sens
  );

  Controls.dx=Controls.dy=0;

  const i=readInput();

  if(edge.time) {
    Game.ts=[
      1,10,60
    ][(
      [1,10,60].indexOf(Game.ts||1)+1
    )%3];

    Game.toast('Time speed x'+Game.ts);
  }

  if(edge.photo) Game.shot=true;

  if(edge.horn&&P.cur&&P.cur.k==='car') {
    Snd.tone(330,.35,.12,'square');
  }

  Game.time+=dt*.01*(Game.ts||1);

  Sun.update(Game.time);
  Mesh.t=t;

  Weather.update(dt);
  Weather.apply();

  if(edge.enter) {
    if(P.cur) Vehicle.exit(P);
    else Vehicle.enter(P);
  }

  if(!P.cur) {
    if(P.mode==='swim') {
      Swim.update(P,dt,i,t);
    } else {
      foot(dt,i);
    }
  }

  Vehicle.update(dt,t,i,P);

  if(P.cur) {
    P.x=P.cur.x;
    P.z=P.cur.z;
    P.y=P.cur.y+1.7;

    Snd.engine(true,P.cur.sp,P.cur.k);
  } else {
    Snd.engine(false);
  }

  People.update(dt);
  Animals.update(dt);
  Birds.update(dt);
  Particles.update(dt);
  Fish.update(dt,t);
  Shark.update(dt,t,P);
  Police.update(dt,P);
  Loot.update(P);
  Missions.update(dt);
  Drive.update(dt);

  for(
    let k=Land.beacons.length-1;
    k>=0;
    k--
  ) {
    const b=Land.beacons[k];

    if(
      Math.hypot(
        b[0]-P.x,
        b[1]+2.5-P.y,
        b[2]-P.z
      )<5
    ) {
      Land.beacons.splice(k,1);
      P.cash+=2000;
      Missions.found++;

      Game.toast('Golden treasure! +$2000');

      Snd.tone(1040,.3,.12,'triangle');
    }
  }

  if(P.hp<=0) {
    P.cash=Math.max(0,P.cash-200);

    Game.toast('WASTED  -$200');

    Police.clear();
    Game.respawn();

  } else if(Game.peace&&P.hp<100) {
    P.hp=Math.min(100,P.hp+dt*4);
  }

  Game.hurtT=Math.max(0,Game.hurtT-dt);
  $('hurt').style.opacity=Game.hurtT*1.6;

  let eye,V0,ci=null;

  if(P.cur) {
    const c=Drive.camera(dt);
    eye=c.eye;
    V0=c.V0;
  } else {
    eye=[P.x,P.y,P.z];

    V0=E.view(
      eye,
      P.yaw,
      P.pitch
    );

    ci={
      p:eye,
      yaw:P.yaw,
      pitch:P.pitch,
      f:E.cam.f,
      r:E.cam.r,
      u:E.cam.u
    };
  }

  Gun.update(dt,i,edge,ci);

  Sun.uw=
    P.mode==='swim'&&
    P.under&&
    !P.cur;

  const fov=asp<1?1.5:1.1;

  const VP=E.mul(
    E.persp(fov,asp,.3,8000),
    V0
  );

  gl.clearColor(
    ...(Sun.uw?Sun.uwc:[0,0,0]),
    1
  );

  gl.clear(
    gl.COLOR_BUFFER_BIT|
    gl.DEPTH_BUFFER_BIT
  );

  if(!Sun.uw) {
    Sun.drawSky(asp,Math.tan(fov/2),t);
  }

  Land.draw(VP,eye,t);

  Mesh.begin(VP,eye);

  Road.draw();
  Building.draw();
  Forest.draw();
  Grass.draw();

  Farmer.draw(eye,t);
  Army.draw(eye);
  Airport.draw(eye);

  Drive.draw(t);
  Loot.draw(t);
  People.draw(eye);
  Animals.draw(eye);
  Birds.draw(eye,t);
  Vehicle.draw(eye);
  Particles.draw(t);
  Fish.draw(eye,t);
  Shark.draw(eye,t);

  Gun.tracers();
  Drive.interior(t,i);

  Sea.draw(VP,eye,t);
  Lake.draw(VP,eye,t);

  Waterfall.draw(
    VP,eye,t,cv.height,fov
  );

  Weather.draw(
    VP,eye,t,cv.height,fov
  );

  if(ci) {
    Mesh.begin(VP,eye);
    Gun.view(ci,t);
  }

  glare(VP,eye);

  if(Game.shot) {
    Game.shot=false;

    cv.toBlob(b=>{
      if(!b) return;

      const a=document.createElement('a');
      a.href=URL.createObjectURL(b);
      a.download='earth-explorer.png';
      a.click();

      setTimeout(
        ()=>URL.revokeObjectURL(a.href),
        1000
      );
    });

    Game.toast('📷 Photo saved');
  }

  hudT-=dt;

  if(hudT<=0) {
    hudT=.12;

    hud();
    Minimap.draw();

    Game.sv=(Game.sv||0)+1;

    if(Game.sv%40===0) Save.save();
  }
}

// ------------------------------------------------------------
// HUD
// ------------------------------------------------------------

function hud() {
  const w=Gun.W[Gun.i];

  const v=!P.cur&&Vehicle.nearest(P,4);

  let bc='';

  if(Land.beacons.length) {
    let best=1e9,bb;

    for(const b of Land.beacons) {
      const d=Math.hypot(
        b[0]-P.x,
        b[2]-P.z
      );

      if(d<best) {
        best=d;
        bb=b;
      }
    }

    const a=Math.atan2(
      (bb[0]-P.x)*Math.cos(P.yaw)-
      (bb[2]-P.z)*Math.sin(P.yaw),

      -(bb[0]-P.x)*Math.sin(P.yaw)-
      (bb[2]-P.z)*Math.cos(P.yaw)
    );

    const k=(
      (Math.round(a/(Math.PI/4))%8)+8
    )%8;

    bc=
      `✨ ${['↑','↗','→','↘','↓','↙','←','↖'][k]} ${Math.round(best)} m`;
  }

  const mode=P.cur
    ?`${P.cur.name} · ${Math.round(Math.abs(P.cur.sp)*3.6)} km/h${P.cur.k==='heli'||P.cur.k==='plane'?' · '+Math.round(P.cur.y-Elevation.h(P.cur.x,P.cur.z))+' m alt':''}`
    :P.mode==='swim'
      ?(P.under?'🤿 Diving':'🏊 Swimming')
      :(Game.peace?'🚶 Exploring':`🔫 ${w.n} ${w.ammo}`);

  $('hud').innerHTML=
    `❤ ${Math.max(0,Math.round(P.hp))} &nbsp; 💵 $${P.cash}<br>`+
    `${'★'.repeat(Police.wanted)}${'☆'.repeat(3-Police.wanted)} &nbsp; 🏆 ${Missions.count()}/${Missions.list.length}<br>`+
    `${mode}<br>${bc}`;

  $('dash').innerHTML=P.cur?Drive.hud():'';

  $('prompt').textContent=
    P.cur
      ?(isTouch?'ENTER: get out':'E: get out')
      :v
        ?(isTouch?'ENTER: get in ':'E: get in ')+v.name
        :'';

  $('cross').style.display=
    !P.cur&&
    !Game.peace&&
    !(P.mode==='swim'&&P.under)
      ?'block':'none';
}

// ------------------------------------------------------------
// MAIN FRAME LOOP
// ------------------------------------------------------------

function frame(now) {
  requestAnimationFrame(frame);

  const dt=Math.min((now-last)/1000,.05);
  last=now;

  const t=now/1000;

  const dpr=
    [.75,1,1.5][Game.q]*
    Math.min(window.devicePixelRatio||1,2);

  const w=Math.max(
    1,
    Math.round(innerWidth*dpr)
  );

  const h=Math.max(
    1,
    Math.round(innerHeight*dpr)
  );

  if(cv.width!==w||cv.height!==h) {
    cv.width=w;
    cv.height=h;
  }

  gl.viewport(0,0,w,h);

  const C=Controls;

  const edge={
    enter:pr.KeyE||C.enter,
    sw:pr.KeyQ||C.sw,
    peace:pr.KeyP||C.peace,
    globe:pr.KeyM||C.globe,
    qual:pr.KeyH||C.qual,
    gyro:pr.KeyG||C.gyro,
    photo:pr.KeyO||C.photo,
    sens:C.sensBtn,
    time:pr.KeyT,
    horn:pr.KeyB,
    view:pr.KeyV||C.view,
    wx:pr.KeyX||C.wx,
    map:pr.KeyN||C.map,
    drive:pr.KeyJ||C.drive
  };

  C.enter=C.sw=C.globe=C.peace=
  C.qual=C.gyro=C.photo=C.sensBtn=
  C.view=C.wx=C.map=C.drive=false;

  Game.ema=
    (Game.ema||.016)*.97+dt*.03;

  if(
    Game.state==='play'&&
    Game.ema>.045&&
    Game.q>0&&
    (Game.slow=(Game.slow||0)+dt)>4
  ) {
    Game.q--;
    Game.slow=0;
    Game.ema=.02;

    Game.toast('Graphics lowered for speed');

  } else if(Game.ema<=.045) {
    Game.slow=0;
  }

  for(const k in pr) delete pr[k];

  if(Game.state==='globe') {
    Globe.update(dt);
    Globe.draw(t,w/h);

  } else if(Game.state==='play') {
    play(dt,t,w/h,edge);
  }
}

requestAnimationFrame(frame);

// ------------------------------------------------------------
// OFFLINE ASSET CACHE REGISTRATION
// sw.js will be added in the next installation step.
// ------------------------------------------------------------

// ============================================================
// END MAIN.JS
// ============================================================
