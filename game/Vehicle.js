
// ============================================================
// EARTH EXPLORER - ALL-IN-ONE VEHICLE SYSTEM
// Ground vehicles | physics | AI traffic | taxi | wheel damage
// Garage | repair | fuel | emergency vehicles | map destination
// Compatible with the existing Mesh / E / Road / World APIs.
// Aircraft, boats and ships continue using their existing modules.
// ============================================================

const Vehicle = {
  list: [],
  cur: null,
  cache: {},
  wheelCache: {},
  _grid: new Map(),
  _gridCell: 24,
  _graph: null,
  _gunPatched: false,
  _mapHooked: false,
  _uiBuilt: false,
  _lastWorld: -1,

  TYPES: {
    hyper:       {w:1.95,l:4.5,bh:.50,ch:.42,cz:.45,cl:1.7,wr:.36,mx:62,acc:22,turn:1.9,cam:[9,4],nm:'Hyper GT',style:'sport',axles:2},
    gt:          {w:1.90,l:4.7,bh:.60,ch:.50,cz:.50,cl:2.1,wr:.38,mx:52,acc:19,turn:1.8,cam:[10,4],nm:'Luxury Coupe',style:'sport',axles:2},
    limo:        {w:2.00,l:7.0,bh:.80,ch:.60,cz:.30,cl:4.0,wr:.40,mx:36,acc:11,turn:1.1,cam:[13,5],nm:'Stretch Limousine',style:'limo',axles:2},
    suv:         {w:2.10,l:4.9,bh:.95,ch:.80,cz:.40,cl:2.8,wr:.50,mx:42,acc:16,turn:1.5,cam:[11,4.5],nm:'Luxury SUV',style:'suv',axles:2},
    sedan:       {w:1.90,l:4.6,bh:.70,ch:.60,cz:.40,cl:2.4,wr:.38,mx:38,acc:16,turn:1.7,cam:[10,4],nm:'Sedan',style:'sedan',axles:2},
    police:      {w:1.90,l:4.6,bh:.70,ch:.60,cz:.40,cl:2.4,wr:.38,mx:46,acc:20,turn:1.9,cam:[10,4],nm:'Police Cruiser',style:'sedan',axles:2,pol:1},
    taxi:        {w:1.90,l:4.6,bh:.70,ch:.60,cz:.40,cl:2.4,wr:.38,mx:36,acc:16,turn:1.7,cam:[10,4],nm:'City Taxi',style:'sedan',axles:2,taxi:1},
    ambulance:   {w:2.20,l:5.5,bh:1.00,ch:1.00,cz:.25,cl:3.1,wr:.44,mx:38,acc:15,turn:1.4,cam:[12,4.5],nm:'Ambulance',style:'van',axles:2,emergency:1},
    firetruck:   {w:2.55,l:8.0,bh:1.15,ch:1.35,cz:.10,cl:4.9,wr:.52,mx:30,acc:10,turn:1.0,cam:[15,6],nm:'Fire Engine',style:'truck',axles:3,emergency:1},
    bus:         {w:2.55,l:10.5,bh:1.25,ch:1.35,cz:.25,cl:7.4,wr:.52,mx:27,acc:8,turn:.85,cam:[17,6],nm:'City Bus',style:'bus',axles:2},
    minibus:     {w:2.20,l:6.4,bh:1.05,ch:1.10,cz:.20,cl:4.3,wr:.45,mx:32,acc:12,turn:1.2,cam:[13,5],nm:'Mini Bus',style:'van',axles:2},
    van:         {w:2.10,l:5.6,bh:1.00,ch:1.05,cz:.20,cl:3.2,wr:.43,mx:34,acc:13,turn:1.3,cam:[12,4.5],nm:'Delivery Van',style:'van',axles:2},
    pickup:      {w:2.05,l:5.2,bh:.72,ch:.65,cz:.30,cl:2.2,wr:.48,mx:40,acc:16,turn:1.5,cam:[11,4.5],nm:'Pickup Truck',style:'pickup',axles:2},
    truck:       {w:2.55,l:7.8,bh:1.05,ch:1.15,cz:.15,cl:4.4,wr:.55,mx:27,acc:8,turn:.9,cam:[16,6],nm:'Heavy Cargo Truck',style:'truck',axles:3},
    trailer:     {w:2.55,l:12.0,bh:1.30,ch:1.30,cz:-.25,cl:7.0,wr:.58,mx:23,acc:6,turn:.65,cam:[20,7],nm:'Semi Trailer Truck',style:'trailer',axles:3},
    military:    {w:2.55,l:6.2,bh:1.10,ch:.90,cz:.20,cl:3.1,wr:.58,mx:34,acc:13,turn:1.2,cam:[14,5],nm:'Military Transport',style:'military',axles:2},
    apc:         {w:2.75,l:6.8,bh:1.35,ch:.75,cz:.10,cl:2.9,wr:.62,mx:29,acc:10,turn:1.0,cam:[15,6],nm:'Armoured Carrier',style:'military',axles:3},
    tractor:     {w:2.30,l:4.8,bh:1.15,ch:.85,cz:.25,cl:1.9,wr:.62,mx:18,acc:7,turn:.9,cam:[13,5],nm:'Farm Tractor',style:'tractor',axles:2},
    motorcycle:  {w:1.05,l:2.35,bh:.55,ch:.48,cz:.05,cl:.75,wr:.34,mx:40,acc:24,turn:2.5,cam:[7,3],nm:'Sport Motorcycle',style:'bike',axles:2,bike:1},
    scooter:     {w:.85,l:1.9,bh:.55,ch:.45,cz:.05,cl:.62,wr:.27,mx:24,acc:13,turn:2.2,cam:[6,2.8],nm:'City Scooter',style:'bike',axles:2,bike:1},
    rally:       {w:1.90,l:4.2,bh:.55,ch:.52,cz:.38,cl:1.9,wr:.48,mx:48,acc:21,turn:2.0,cam:[10,4],nm:'Rally 4x4',style:'sport',axles:2},
    electric:    {w:1.90,l:4.5,bh:.62,ch:.58,cz:.38,cl:2.25,wr:.37,mx:48,acc:23,turn:1.8,cam:[10,4],nm:'Electric Sedan',style:'sedan',axles:2,electric:1},
    convertible: {w:1.90,l:4.4,bh:.55,ch:.34,cz:.42,cl:1.8,wr:.37,mx:48,acc:18,turn:1.8,cam:[9,4],nm:'Convertible',style:'sport',axles:2},
    garbage:     {w:2.50,l:7.5,bh:1.15,ch:1.10,cz:.20,cl:4.3,wr:.53,mx:24,acc:7,turn:.85,cam:[16,6],nm:'Garbage Truck',style:'truck',axles:3}
  },

  COL: {
    gold:[.85,.65,.12], ruby:[.65,.04,.08], black:[.035,.04,.055], pearl:[.9,.91,.93],
    blue:[.05,.22,.75], silver:[.62,.65,.69], green:[.02,.34,.19], orange:[.95,.32,.035],
    yellow:[.95,.72,.04], white:[.94,.94,.91], red:[.72,.035,.025], army:[.23,.29,.18],
    cyan:[.04,.58,.67], purple:[.34,.12,.52]
  },

  // ----------------------------------------------------------
  // PROCEDURAL VEHICLE MODELS
  // ----------------------------------------------------------
  mesh(type, colour) {
    type = this.TYPES[type] ? type : 'sedan';
    colour = this.COL[colour] ? colour : 'pearl';
    const key = type + ':' + colour;
    if (this.cache[key]) return this.cache[key];

    const T=this.TYPES[type], c=this.COL[colour], B=Mesh.B();
    const w=T.w,l=T.l,hw=w/2,hl=l/2,yb=T.wr+T.bh/2-.1,yt=T.wr+T.bh-.1;
    const body=T.pol?[.88,.9,.92]:c,glass=[.055,.10,.16,.3],trim=[.035,.04,.05];

    B.box(0,yb,0,w,T.bh,l,body);
    B.box(0,T.wr+.06,0,w*.94,.12,l*.82,trim);

    if(T.style==='bus') {
      B.box(0,yt+T.ch*.42,T.cz,w*.91,T.ch,l*.82,glass);
      B.box(0,yt+T.ch+.05,T.cz,w*.96,.12,l*.86,body);
      for(let z=-hl*.68;z<=hl*.69;z+=l/7.2) {
        B.box(-hw*.96,yt+T.ch*.40,z,.055,T.ch*.55,.68,[.08,.16,.23,.3]);
        B.box(hw*.96,yt+T.ch*.40,z,.055,T.ch*.55,.68,[.08,.16,.23,.3]);
      }
    } else if(T.style==='truck'||T.style==='trailer') {
      const cabZ=-hl*.28;
      B.box(0,yt+T.ch*.45,cabZ,w*.84,T.ch,l*.43,glass);
      B.box(0,yt+T.ch+.05,cabZ,w*.9,.12,l*.44,body);
      if(T.style==='trailer') B.box(0,yt+T.ch*.48,hl*.34,w*.95,T.ch*1.03,l*.58,[.68,.69,.70]);
      else B.box(0,yt+T.ch*.35,hl*.25,w*.92,T.ch*.55,l*.42,body);
    } else if(T.style==='van') {
      B.box(0,yt+T.ch*.43,T.cz,w*.88,T.ch,T.cl,glass);
      B.box(0,yt+T.ch+.04,T.cz,w*.9,.10,T.cl*1.02,body);
      for(const s of [-1,1]) B.box(s*hw*.92,yt+T.ch*.42,T.cz,.05,T.ch*.48,T.cl*.78,[.08,.14,.20,.3]);
    } else if(T.style==='bike') {
      B.box(0,yt+.25,0,w*.65,.34,l*.48,body);
      B.sph([0,yt+.28,-.12],.28,5,body,0,1,.9,1.3);
      B.box(0,yt+.66,-.22,.46,.42,.45,glass);
      B.cyl([-.48,yt+.58,-.62],[.48,yt+.58,-.62],.045,7,trim);
      B.box(0,yt+.14,.50,.45,.10,.5,body);
    } else if(T.style==='tractor') {
      B.box(0,yt+.48,-.5,w*.72,.88,1.15,glass);
      B.box(0,yt+.96,-.5,w*.77,.12,1.2,body);
      B.box(0,yt+.08,hl*.48,w*.85,.16,l*.18,body);
      B.cyl([0,yt+.2,.8],[0,yt+1.2,.8],.07,8,trim);
    } else {
      const cabW=(T.style==='military'?w*.88:w*.84);
      const cabL=T.style==='pickup'?l*.48:T.cl;
      B.box(0,yt+T.ch*.45,T.cz,cabW,T.ch,cabL,glass);
      B.box(0,yt+T.ch+.04,T.cz,cabW*.95,.08,cabL*.96,body);

      if(T.style==='pickup') {
        B.box(0,yt+.16,hl*.58,w*.86,.12,l*.24,trim);
        for(const s of [-1,1]) B.box(s*hw*.88,yt+.30,hl*.58,.10,.48,l*.25,body);
      }

      if(T.style==='military') {
        B.box(0,yt+T.ch+.13,T.cz,w*.78,.20,T.cl*.42,trim);
        B.sph([0,yt+T.ch+.34,T.cz],.22,5,[.16,.18,.14]);
      }

      if(T.style==='limo') {
        B.box(0,yt+T.ch*.44,hl*.35,w*.84,T.ch,l*.36,glass);
        B.box(0,yt+T.ch+.04,hl*.35,w*.86,.08,l*.36,body);
      }

      if(T.style==='sport'&&type!=='convertible') {
        B.box(0,yt+T.ch+.37,hl-.35,w*.90,.06,.48,body);
        for(const s of [-1,1]) B.box(s*.70,yt+T.ch+.20,hl-.35,.08,.34,.34,body);
      }
    }

    B.box(-hw*.67,yb+.08,-hl-.025,.42,.16,.055,[1,.93,.68,1]);
    B.box(hw*.67,yb+.08,-hl-.025,.42,.16,.055,[1,.93,.68,1]);
    B.box(-hw*.67,yb+.08,hl+.025,.42,.14,.055,[1,.06,.035,1]);
    B.box(hw*.67,yb+.08,hl+.025,.42,.14,.055,[1,.06,.035,1]);

    if(!T.bike) for(const s of [-1,1]) {
      B.box(s*(hw+.09),yt+.08,T.cz-T.cl*.30,.18,.13,.18,body);
    }

    if(T.emergency||T.pol) {
      B.box(0,yt+T.ch+.17,T.cz,.85,.12,.34,[.08,.08,.10]);
      B.box(-.27,yt+T.ch+.27,T.cz,.28,.14,.30,[1,.035,.025,1]);
      B.box(.27,yt+T.ch+.27,T.cz,.28,.14,.30,[.035,.12,1,1]);
    }

    if(T.taxi) {
      B.box(0,yt+T.ch+.22,T.cz,.58,.22,.30,[.97,.75,.08]);
      B.box(0,yt+T.ch+.34,T.cz,.44,.025,.22,[.05,.05,.045]);
    }

    if(T.electric) B.box(0,yb-.08,0,w*.32,.12,l*.35,[.025,.20,.20]);

    return this.cache[key]=B.done();
  },

  wheelMesh(radius,flat=false) {
    const r=Math.max(.12,radius*(flat?.62:1));
    const key=(flat?'flat:':'normal:')+r.toFixed(3);
    if(this.wheelCache[key]) return this.wheelCache[key];

    const B=Mesh.B(),rubber=[.025,.028,.032],rim=[.48,.50,.53];
    B.cyl([-.15,0,0],[.15,0,0],r,14,rubber);
    B.cyl([-.165,0,0],[-.145,0,0],r*.58,12,rim);
    B.cyl([.145,0,0],[.165,0,0],r*.58,12,rim);
    B.cyl([-.18,0,0],[.18,0,0],r*.12,10,[.12,.13,.15]);
    return this.wheelCache[key]=B.done();
  },

  wheelLayout(v) {
    const T=this.TYPES[v.type]||this.TYPES.sedan;
    if(T.bike) return [
      {x:0,z:-T.l*.40,index:0,front:true},
      {x:0,z:T.l*.40,index:1,front:false}
    ];

    const zs=T.axles>=3?[-T.l*.36,0,T.l*.36]:[-T.l*.34,T.l*.34];
    const out=[];
    let id=0;
    for(let a=0;a<zs.length;a++) for(const side of [-1,1]) {
      out.push({x:side*(T.w*.50+.04),z:zs[a],index:id++,front:a===0});
    }
    return out;
  },

  worldPoint(v,lx,ly,lz) {
    const c=Math.cos(v.yaw),s=Math.sin(v.yaw);
    return {x:v.x+c*lx-s*lz,y:v.y+ly,z:v.z+s*lx+c*lz};
  },

  // ----------------------------------------------------------
  // VEHICLE CREATION / SPAWNING
  // ----------------------------------------------------------
  add(o={}) {
    const type=this.TYPES[o.type]?o.type:'sedan';
    const T=this.TYPES[type];
    const v=Object.assign({x:0,y:0,z:0,yaw:0,pit:0,rol:0,sp:0,vy:0,ai:false,orig:false,rot:0},o);
    v.type=type;
    v.colour=o.colour||o.col||'pearl';

    if(!v.k) v.k='car';

    if(v.k==='car') {
      if(!v.m) v.m=this.mesh(type,o.colour||'pearl');
      v.mx=Number.isFinite(v.mx)?v.mx:T.mx;
      v.acc=Number.isFinite(v.acc)?v.acc:T.acc;
      v.turn=Number.isFinite(v.turn)?v.turn:T.turn;
      v.cam=v.cam||T.cam.slice();
      v.rad=Number.isFinite(v.rad)?v.rad:Math.max(2.5,T.l*.43);
      v.name=v.name||T.nm;
      v.emergency=!!(v.emergency||T.emergency);
      v.pol=!!(v.pol||T.pol);
      v.taxi=!!(v.taxi||T.taxi);
      v.electric=!!T.electric;
      v.axles=T.axles;
      v.tyres=Array.isArray(v.tyres)?v.tyres.slice():this.wheelLayout(v).map(()=>100);
      while(v.tyres.length<this.wheelLayout(v).length) v.tyres.push(100);
      v.engineHp=Number.isFinite(v.engineHp)?v.engineHp:100;
      v.fuel=Number.isFinite(v.fuel)?v.fuel:100;
      v.hp=Number.isFinite(v.hp)?v.hp:100;
      v.traction=1;
      v.steer=0;
      v.damageFlash=0;
    } else {
      v.rad=Number.isFinite(v.rad)?v.rad:3;
      v.cam=v.cam||[10,4];
      v.hp=Number.isFinite(v.hp)?v.hp:100;
    }

    if(o.y===undefined) {
      v.y=(v.k==='car'&&v.path&&typeof Road!=='undefined'&&Road.heightAt)
        ?Road.heightAt(v.x,v.z,undefined,v.path,v.pi)
        :Elevation.h(v.x,v.z);
    }

    v.hb=v.hb||[0,1.2,0,Math.max(2.2,v.rad*.75)];
    v.T=4;
    v.hit=(d)=>this.damage(v,d);
    v.burnt=false;
    this.list.push(v);
    return v;
  },

  spawnAt(type,colour='pearl',enter=true) {
    if(!this.TYPES[type]) type='sedan';
    if(typeof P==='undefined'||!Number.isFinite(P.x)) return null;
    if(P.cur) {
      this.exit(P);
      if(P.cur) return null;
    }

    const T=this.TYPES[type];
    let x=P.x-Math.sin(P.yaw)*7,z=P.z-Math.cos(P.yaw)*7;

    if(typeof Road!=='undefined'&&Road.near) {
      let best=null,bd=Infinity;
      for(const p of (Road.paths||[])) for(let i=0;i<p.length;i+=2) {
        const d=Math.hypot(p[i][0]-P.x,p[i][1]-P.z);
        if(d<bd&&!Building.hit(p[i][0],p[i][1],T.w*.7)) {
          bd=d;best=p[i];
        }
      }
      if(best&&bd<45) {x=best[0];z=best[1];}
    }

    if(Building.hit(x,z,T.w*.8)) {
      x=P.x+Math.cos(P.yaw)*8;
      z=P.z-Math.sin(P.yaw)*8;
    }

    const v=this.add({
      k:'car',type,colour,m:this.mesh(type,colour),x,z,
      y:Road.heightAt?Road.heightAt(x,z):Elevation.h(x,z),
      yaw:P.yaw,mx:T.mx,rad:Math.max(2.5,T.l*.43),name:T.nm
    });

    if(enter) {
      this.enter(P);
    }
    return v;
  },

  // ----------------------------------------------------------
  // TERRAIN / ROAD HEIGHT AND VEHICLE ALIGNMENT
  // ----------------------------------------------------------
  heightAt(v,x,z) {
    if(v&&v.path&&typeof Road!=='undefined'&&Road.heightAt) {
      return Road.heightAt(x,z,v.y,v.path,v.pi);
    }

    if(typeof Road!=='undefined'&&Road.heightAt&&Road.isRoadNear&&Road.isRoadNear(x,z,2,v?v.y:undefined)) {
      return Road.heightAt(x,z,v?v.y:undefined);
    }

    return Elevation.h(x,z);
  },

  align(v,dt) {
    if(v.k!=='car') return;
    const sy=Math.sin(v.yaw),cy=Math.cos(v.yaw),fx=-sy*2.2,fz=-cy*2.2;
    const H=(x,z)=>this.heightAt(v,x,z);
    const g=H(v.x,v.z),k=Math.min(1,dt*9);

    if(Number.isFinite(g)) v.y+=(g-v.y)*k;

    const front=H(v.x+fx,v.z+fz),back=H(v.x-fx,v.z-fz);
    const left=H(v.x+cy,v.z-sy),right=H(v.x-cy,v.z+sy);
    const targetPitch=Math.atan2(front-back,4.4);
    const targetRoll=Math.atan2(left-right,2.2);

    v.pit+=(targetPitch-v.pit)*k;
    v.rol+=(targetRoll+(v.tyreLean||0)-v.rol)*k;
  },

  // ----------------------------------------------------------
  // COLLISION GRID / SAFE MOVEMENT
  // ----------------------------------------------------------
  rebuildGrid() {
    const m=this._grid;
    m.clear();
    const c=this._gridCell;

    for(const v of this.list) {
      if(v.k!=='car'||v.burnt||v.isWheelProxy) continue;
      const x=Math.floor(v.x/c),z=Math.floor(v.z/c),key=x+','+z;
      let a=m.get(key);
      if(!a) m.set(key,a=[]);
      a.push(v);
    }
  },

  canOccupy(v,x,z) {
    const lim=Elevation.SIZE/2-8;
    if(Math.abs(x)>lim||Math.abs(z)>lim) return false;

    const road=typeof Road!=='undefined'&&Road.isRoadNear&&Road.isRoadNear(x,z,2.4,v.y);
    if(Elevation.h(x,z)<-.65&&!road) return false;
    if(Building.hit(x,z,Math.min(2.2,(v.rad||3)*.55))) return false;

    const c=this._gridCell,cx=Math.floor(x/c),cz=Math.floor(z/c);

    for(let ix=cx-1;ix<=cx+1;ix++) for(let iz=cz-1;iz<=cz+1;iz++) {
      const a=this._grid.get(ix+','+iz);
      if(!a) continue;

      for(const o of a) {
        if(o===v||o.burnt||Math.abs((o.y||0)-(v.y||0))>4) continue;
        const min=(v.rad||3)*.48+(o.rad||3)*.48;
        if(Math.hypot(o.x-x,o.z-z)<min) return false;
      }
    }
    return true;
  },

  moveGround(v,dx,dz,dt,player=false) {
    const distance=Math.hypot(dx,dz);
    const steps=Math.max(1,Math.min(12,Math.ceil(distance/1.35)));

    for(let i=1;i<=steps;i++) {
      const x=v.x+dx/steps,z=v.z+dz/steps;

      if(!this.canOccupy(v,x,z)) {
        if(player&&Math.abs(v.sp)>9) this.damage(v,Math.abs(v.sp)*.65);
        v.sp*=player?-.18:.1;
        if(!player) v.yaw+=Math.sign(v.dir||1)*.12;
        return false;
      }

      v.x=x;
      v.z=z;
    }
    return true;
  },

  // ----------------------------------------------------------
  // DAMAGE / TYRES / ENGINE / REPAIR
  // ----------------------------------------------------------
  flatTyre(v,index,damage=100) {
    if(!v||v.k!=='car'||v.burnt) return false;

    const layout=this.wheelLayout(v);
    if(index<0||index>=layout.length) return false;

    v.tyres=v.tyres||layout.map(()=>100);
    const old=v.tyres[index];
    v.tyres[index]=Math.max(0,old-damage*1.65);

    if(old>0&&v.tyres[index]===0) {
      v.flatAt=v.flatAt||0;
      v.tyreBurst=(v.tyreBurst||0)+1;
      Game.toast('TYRE PUNCTURE! Vehicle handling damaged');

      if(typeof Snd!=='undefined'&&Snd.tone) Snd.tone(120,.18,.12,'sawtooth');

      if(typeof Particles!=='undefined') {
        const p=this.worldPoint(v,layout[index].x,(this.TYPES[v.type]||this.TYPES.sedan).wr,layout[index].z);
        for(let k=0;k<5;k++) {
          Particles.emit('spark',p.x,p.y,p.z,(Math.random()-.5)*3,Math.random()*2,(Math.random()-.5)*3,.35,.08,4);
        }
      }

      if(v===this.cur&&typeof navigator!=='undefined'&&navigator.vibrate) navigator.vibrate([35,30,35]);
    }
    return true;
  },

  damage(v,d) {
    if(!v||Game.peace||v.burnt||v.k==='ship') return;
    if(v.pol&&typeof Police!=='undefined') Police.crime(.5);

    const amount=Math.max(0,Number(d)||0);
    v.hp=Math.max(0,(v.hp===undefined?100:v.hp)-amount/6);

    if(v.k==='car') {
      v.engineHp=Math.max(0,(v.engineHp===undefined?100:v.engineHp)-amount*.18);
      v.damageFlash=.25;
    }

    if(v.hp<=0) this.explode(v);
  },

  repair(v=this.cur) {
    if(!v&&typeof P!=='undefined') v=this.nearest(P,12);
    if(!v) {
      if(typeof Game!=='undefined') Game.toast('Move close to a vehicle to repair it');
      return false;
    }

    v.burnt=false;v.hp=100;v.engineHp=100;v.fuel=100;v.burn=0;v.sp=0;v.vy=0;
    if(v.k==='car') v.tyres=this.wheelLayout(v).map(()=>100);
    if(v.k==='plane'||v.k==='heli') v.y=Math.max(v.y,Elevation.h(v.x,v.z)+1);
    Game.toast('Vehicle repaired and refuelled');
    return true;
  },

  refuel(v=this.cur,amount=100) {
    if(!v&&typeof P!=='undefined') v=this.nearest(P,12);
    if(!v) {
      if(typeof Game!=='undefined') Game.toast('Move close to a vehicle to refuel it');
      return false;
    }

    v.fuel=Math.min(100,(v.fuel||0)+Math.max(0,amount));
    Game.toast('Fuel refilled');
    return true;
  },

  tune(v=this.cur,opts={}) {
    if(!v||v.k!=='car') return false;
    if(Number.isFinite(opts.mx)) v.mx=E.clamp(opts.mx,8,90);
    if(Number.isFinite(opts.acc)) v.acc=E.clamp(opts.acc,3,40);
    if(Number.isFinite(opts.turn)) v.turn=E.clamp(opts.turn,.5,3);
    return true;
  },

  explode(v) {
    if(!v||v.burnt) return;
    v.burnt=true;v.burn=20;v.sp=0;v.ai=false;v.m2=null;

    if(!this.bm) {
      const B=Mesh.B();
      B.box(0,.8,0,2,1,4.4,[.04,.04,.04]);
      this.bm=B.done();
    }
    v.m=this.bm;

    if(typeof Particles!=='undefined') Particles.boom(v.x,v.y+1,v.z);
    if(v.k==='heli'||v.k==='plane') v.y=Elevation.h(v.x,v.z)+.3;

    if(typeof People!=='undefined') {
      for(const n of People.list) {
        if(n.st==='walk'&&Math.hypot(n.x-v.x,n.z-v.z)<14) n.hit(80);
      }
    }

    if(v===this.cur) {
      this.cur=null;P.cur=null;P.x+=3;P.hp-=35;Game.hurt();
      if(typeof Snd!=='undefined') Snd.engine(false);

      if(v.k==='boat') {
        P.mode='swim';P.under=false;P.y=Swim.wl(P.x,P.z)+.5;
      } else {
        P.mode='foot';P.y=Elevation.h(P.x,P.z)+1.7;
      }
    } else {
      const d=Math.hypot(P.x-v.x,P.z-v.z);
      if(d<12) {P.hp-=40*(1-d/12);Game.hurt();}
    }

    if(this.taxi&&this.taxi.car===v) this.taxi.cancel(false);
  },

  // ----------------------------------------------------------
  // PLAYER CONTROLLED CAR PHYSICS
  // ----------------------------------------------------------
  car(v,dt,i) {
    const T=this.TYPES[v.type]||this.TYPES.sedan;
    if(v.burnt) return;

    const flat=(v.tyres||[]).filter(x=>x<=0).length;
    const tyreGrip=Math.max(.20,1-flat*.19);
    const rain=(typeof Weather!=='undefined'?Math.max(0,Weather.rain||0):0);
    const snow=(typeof Weather!=='undefined'?Math.max(0,Weather.snow||0):0);
    const surfaceGrip=E.clamp(1-rain*.28-snow*.48,.35,1);
    const grip=tyreGrip*surfaceGrip;
    const fuel=v.fuel===undefined?100:v.fuel;

    let throttle=i.f||0;
    if(v.engineHp<=0||fuel<=0) throttle=0;

    const max=v.mx*(flat?Math.max(.22,1-flat*.17):1)*(v.engineHp<35?.55:1);
    const target=E.clamp(throttle,-1,1)*v.acc*(i.run?1.3:1);

    if(throttle&&Math.sign(throttle)!==Math.sign(v.sp)&&Math.abs(v.sp)>2) {
      v.sp*=Math.pow(.12,dt);
    } else {
      v.sp+=target*dt;
    }

    if(!throttle) v.sp*=Math.pow(T.electric?.74:.58,dt);
    v.sp=E.clamp(v.sp,-max*.32,max*(i.run?1.12:1));

    const steerTarget=i.r||0;
    v.steer+=(steerTarget-v.steer)*Math.min(1,dt*8);
    const speedFactor=E.clamp(Math.abs(v.sp)/5,0,1);
    v.yaw-=v.steer*dt*(v.turn||T.turn)*speedFactor*grip;

    if(flat&&Math.abs(v.sp)>3) {
      const L=this.wheelLayout(v);
      const pull=v.tyres.reduce((a,h,j)=>{
        if(h>0) return a;
        const p=L[j];
        return a+(p.x<0?-1:1)*(p.front?1.25:.65);
      },0);

      v.yaw+=pull*.012*dt*Math.min(2,Math.abs(v.sp)/8);
      v.rol+=(E.clamp(pull*.035,-.18,.18)-v.rol)*Math.min(1,dt*2);
    }

    if(flat>=4) v.sp*=Math.pow(.08,dt);

    v.shake=(v.shake||0)+dt*(5+flat*8);
    v.tyreLean=flat?E.clamp(flat*.035*(v.steer||0),-.12,.12):0;

    const dx=-Math.sin(v.yaw)*v.sp*dt;
    const dz=-Math.cos(v.yaw)*v.sp*dt;

    this.moveGround(v,dx,dz,dt,true);
    this.align(v,dt);

    v.traction=grip;

    if(v.fuel>0&&Math.abs(v.sp)>1) {
      v.fuel=Math.max(0,v.fuel-dt*(.0025+Math.abs(v.sp)*.000035)*(T.electric?.35:1));
    }

    if(v.damageFlash>0) v.damageFlash=Math.max(0,v.damageFlash-dt);
    if(v.engineHp<=0&&v.sp<1) Game.toast('Engine disabled — visit a garage to repair');
  },

  // ----------------------------------------------------------
  // ROAD FOLLOWING / AI TRAFFIC
  // ----------------------------------------------------------
  follow(v,dt,spd) {
    const pts=v.path;
    if(!pts||pts.length<2) return false;

    v.pi=E.clamp(Number.isFinite(v.pi)?v.pi:0,0,pts.length-1);
    const dir=v.dir||1;
    let targetIndex=E.clamp(v.pi,0,pts.length-1);
    let target=pts[targetIndex];

    if(!target) return false;

    let dx=target[0]-v.x,dz=target[1]-v.z,dist=Math.hypot(dx,dz);

    while(dist<7) {
      const next=targetIndex+dir;

      if(next<0||next>=pts.length) {
        if(v.routeStop) {v.sp=0;v.routeDone=true;return false;}
        v.dir=-dir;
        v.pi=E.clamp(targetIndex-v.dir*2,0,pts.length-1);
        targetIndex=v.pi;
      } else {
        v.pi=next;
        targetIndex=next;
      }

      target=pts[targetIndex];
      dx=target[0]-v.x;
      dz=target[1]-v.z;
      dist=Math.hypot(dx,dz);

      if(dist>=7) break;
      if(targetIndex===0||targetIndex===pts.length-1) {
        if(v.routeStop) {v.sp=0;v.routeDone=true;return false;}
        break;
      }
    }

    const look=pts[E.clamp(targetIndex+dir*2,0,pts.length-1)]||target;
    const desired=Math.atan2(-(look[0]-v.x),-(look[1]-v.z));
    const delta=E.angd(desired-v.yaw);

    v.yaw+=E.clamp(delta,-(v.turn||1.6)*dt,(v.turn||1.6)*dt);

    let targetSpeed=Number.isFinite(spd)?spd:(v.cruise||12);
    const limit=typeof Road!=='undefined'&&Road.speedLimitAt?Road.speedLimitAt(v.x,v.z):0;

    if(limit>0) targetSpeed=Math.min(targetSpeed,limit/3.6*1.5);

    const turnSlow=E.clamp(1-Math.abs(delta)*.42,.45,1);
    targetSpeed*=turnSlow;

    const ahead=this.vehicleAhead(v,18);
    if(ahead) targetSpeed=Math.min(targetSpeed,Math.max(0,(ahead.d-5)*1.4));

    v.sp+=(targetSpeed-v.sp)*Math.min(1,dt*1.15);

    const dxm=-Math.sin(v.yaw)*v.sp*dt;
    const dzm=-Math.cos(v.yaw)*v.sp*dt;

    this.moveGround(v,dxm,dzm,dt,false);
    this.align(v,dt);
    return true;
  },

  vehicleAhead(v,range=18) {
    const fx=-Math.sin(v.yaw),fz=-Math.cos(v.yaw);
    let best=null,bd=range;
    const c=this._gridCell,cx=Math.floor(v.x/c),cz=Math.floor(v.z/c);

    for(let ix=cx-1;ix<=cx+1;ix++) for(let iz=cz-1;iz<=cz+1;iz++) {
      const a=this._grid.get(ix+','+iz);
      if(!a) continue;

      for(const o of a) {
        if(o===v||o.burnt||Math.abs((o.y||0)-(v.y||0))>4) continue;

        const dx=o.x-v.x,dz=o.z-v.z,d=Math.hypot(dx,dz);
        const ahead=dx*fx+dz*fz;

        if(ahead>0&&ahead<bd&&Math.abs(dx*fz-dz*fx)<4.2) {
          bd=ahead;
          best={v:o,d};
        }
      }
    }
    return best;
  },

  // ----------------------------------------------------------
  // ENTER / EXIT / NEAREST
  // ----------------------------------------------------------
  nearest(player,r) {
    let best=null,bd=r;

    for(const v of this.list) {
      if(v.isWheelProxy||v===this.cur||v.burnt||v.noEnter) continue;

      const d=Math.hypot(v.x-player.x,v.z-player.z)-(v.rad||2.5);
      if(d<bd&&(v.k!=='heli'||Math.abs(v.y-(player.y-1.7))<6)) {
        bd=d;
        best=v;
      }
    }
    return best;
  },

  enter(player) {
    const v=this.nearest(player,4);
    if(!v) return false;
    if(v.burnt) {Game.toast('This vehicle is destroyed');return false;}
    if(v.k==='car'&&v.engineHp<=0) {Game.toast('Engine damaged — repair first');return false;}

    this.cur=v;
    v.ai=false;
    player.cur=v;
    player.mode=v.k;
    Game.cam.yo=0;
    Game.cam.po=0;

    Game.toast(v.k==='plane'
      ?'✈ '+v.name+' — W/S throttle · Space climb · C descend · A/D bank · V change view'
      :'Driving: '+v.name+' — V changes the view');

    return true;
  },

  exit(player) {
    const v=this.cur;
    if(!v) return;

    if((v.k==='heli'||v.k==='plane')&&v.y-Elevation.h(v.x,v.z)>3) {
      Game.toast('Land first!');
      return;
    }

    if(v.k==='plane'&&Math.abs(v.sp)>9) {
      Game.toast('Stop the plane first (brake: C)');
      return;
    }

    const off=(v.rad||3)+1.5;
    let x=v.x+Math.cos(v.yaw)*off;
    let z=v.z-Math.sin(v.yaw)*off;

    if(Building.hit(x,z,.7)) {
      x=v.x-Math.cos(v.yaw)*off;
      z=v.z+Math.sin(v.yaw)*off;
    }

    player.x=x;
    player.z=z;

    if(v.k==='boat'||v.k==='ship') {
      player.mode='swim';
      player.under=false;
      player.y=Swim.wl(x,z)+.5;
    } else {
      player.mode='foot';
      player.y=Elevation.h(x,z)+1.7;
    }

    if(v.taxiPassenger) {
      v.taxiPassenger=false;
      v.taxiBusy=false;
      v.ai=false;
      v.sp=0;
      if(this.taxi) this.taxi.cancel(false);
    } else {
      v.sp=0;
      v.ai=v.k==='ship'&&v.orig&&Math.hypot(v.x,v.z)>=640*Elevation.K;
    }

    this.cur=null;
    player.cur=null;
    if(typeof Snd!=='undefined') Snd.engine(false);
  },

  // ----------------------------------------------------------
  // EXISTING VEHICLE API - PLANE / HELI / BOAT / SHIP PRESERVED
  // ----------------------------------------------------------
  step(v,dt,i,t) {
    if(v.k==='car') this.car(v,dt,i);
    else if(v.k==='boat'||v.k==='ship') Boat.step(v,dt,i,t);
    else if(v.k==='plane') Plane.step(v,dt,i);
    else Heli.step(v,dt,i);
  },

  // ----------------------------------------------------------
  // TAXI ROAD GRAPH
  // ----------------------------------------------------------
  buildRoadGraph() {
    const paths=(typeof Road!=='undefined'&&Road.paths)||[];
    const worldId=typeof World!=='undefined'?World.id:0;

    if(this._graph&&this._graph.worldId===worldId&&this._graph.pathCount===paths.length) {
      return this._graph;
    }

    const nodes=[],cell=24,bins=new Map();

    const addBin=(node)=>{
      const x=Math.floor(node.x/cell),z=Math.floor(node.z/cell),key=x+','+z;
      let a=bins.get(key);
      if(!a) bins.set(key,a=[]);
      a.push(node);
    };

    for(const path of paths) {
      if(!path||path.length<2) continue;
      let prev=null;

      for(let i=0;i<path.length;i++) {
        const p=path[i];
        if(!p||!Number.isFinite(p[0])||!Number.isFinite(p[1])) continue;

        const node={
          id:nodes.length,x:p[0],z:p[1],
          y:Number.isFinite(p.roadY)?p.roadY:Elevation.h(p[0],p[1]),
          path,index:i,edges:[]
        };

        nodes.push(node);
        addBin(node);

        if(prev) {
          const d=Math.hypot(node.x-prev.x,node.z-prev.z);
          if(d>.1) {
            prev.edges.push({n:node,c:d});
            node.edges.push({n:prev,c:d});
          }
        }
        prev=node;
      }
    }

    for(const n of nodes) {
      const cx=Math.floor(n.x/cell),cz=Math.floor(n.z/cell);

      for(let ix=cx-1;ix<=cx+1;ix++) for(let iz=cz-1;iz<=cz+1;iz++) {
        const a=bins.get(ix+','+iz);
        if(!a) continue;

        for(const q of a) {
          if(q.id<=n.id||q.path===n.path) continue;

          const d=Math.hypot(q.x-n.x,q.z-n.z);
          if(d>9.5||Math.abs(q.y-n.y)>2.8) continue;

          n.edges.push({n:q,c:d+Math.abs(q.y-n.y)*2});
          q.edges.push({n,c:d+Math.abs(q.y-n.y)*2});
        }
      }
    }

    return this._graph={nodes,bins,cell,worldId,pathCount:paths.length};
  },

  nearestRoadNode(x,z,maxDistance=55) {
    const g=this.buildRoadGraph();
    if(!g.nodes.length) return null;

    const cx=Math.floor(x/g.cell),cz=Math.floor(z/g.cell);
    const r=Math.ceil(maxDistance/g.cell)+1;
    let best=null,bd=maxDistance;

    for(let ix=cx-r;ix<=cx+r;ix++) for(let iz=cz-r;iz<=cz+r;iz++) {
      const a=g.bins.get(ix+','+iz);
      if(!a) continue;

      for(const n of a) {
        const d=Math.hypot(n.x-x,n.z-z);
        if(d<bd) {bd=d;best=n;}
      }
    }
    return best?{node:best,d:bd}:null;
  },

  roadRoute(from,to,maxSnap=65) {
    const g=this.buildRoadGraph();
    if(!g.nodes.length) return null;

    const A=this.nearestRoadNode(from.x,from.z,maxSnap);
    const B=this.nearestRoadNode(to.x,to.z,maxSnap);
    if(!A||!B) return null;

    if(A.node===B.node) {
      const p0=[from.x,from.z],p1=[A.node.x,A.node.z],p2=[to.x,to.z];
      p0.roadY=A.node.y;p1.roadY=A.node.y;p2.roadY=B.node.y;
      const same=[p0,p1,p2];
      same.speedLimit=45;same.width=3.5;same.roadName='Taxi route';
      return same;
    }

    const heap=[];
    const dist=new Float64Array(g.nodes.length);
    const parent=new Int32Array(g.nodes.length);
    const closed=new Uint8Array(g.nodes.length);

    dist.fill(Infinity);
    parent.fill(-1);

    const push=o=>{
      heap.push(o);
      let i=heap.length-1;

      while(i) {
        const p=(i-1)>>1;
        if(heap[p].f<=heap[i].f) break;
        [heap[p],heap[i]]=[heap[i],heap[p]];
        i=p;
      }
    };

    const pop=()=>{
      const top=heap[0],last=heap.pop();

      if(heap.length) {
        heap[0]=last;
        let i=0;

        for(;;) {
          let a=i*2+1,b=a+1,m=i;
          if(a<heap.length&&heap[a].f<heap[m].f) m=a;
          if(b<heap.length&&heap[b].f<heap[m].f) m=b;
          if(m===i) break;
          [heap[i],heap[m]]=[heap[m],heap[i]];
          i=m;
        }
      }
      return top;
    };

    const start=A.node.id,goal=B.node.id;
    const h=n=>Math.hypot(n.x-B.node.x,n.z-B.node.z);

    dist[start]=0;
    push({id:start,f:h(A.node)});

    let loops=0,found=false;

    while(heap.length&&loops++<50000) {
      const cur=pop(),id=cur.id;
      if(closed[id]) continue;
      closed[id]=1;

      if(id===goal) {found=true;break;}

      const n=g.nodes[id];

      for(const e of n.edges) {
        const q=e.n.id;
        if(closed[q]) continue;

        const nd=dist[id]+e.c;
        if(nd<dist[q]) {
          dist[q]=nd;
          parent[q]=id;
          push({id:q,f:nd+h(e.n)});
        }
      }
    }

    if(!found) return null;

    const ids=[];
    for(let id=goal;id!==-1;id=parent[id]) {
      ids.push(id);
      if(id===start) break;
    }

    if(ids[ids.length-1]!==start) return null;
    ids.reverse();

    const out=[];
    const first=[from.x,from.z];
    first.roadY=A.node.y;
    out.push(first);

    for(const id of ids) {
      const n=g.nodes[id],p=[n.x,n.z];
      p.roadY=n.y;
      out.push(p);
    }

    const last=[to.x,to.z];
    last.roadY=B.node.y;
    out.push(last);

    out.speedLimit=45;
    out.width=3.5;
    out.roadName='Taxi route';
    return out;
  },

  // ----------------------------------------------------------
  // TAXI SERVICE
  // ----------------------------------------------------------
  taxi: {
    status:'idle',
    car:null,
    route:null,
    destination:null,
    selecting:false,
    pickupAttempts:0,

    call() {
      if(typeof Game==='undefined'||Game.state!=='play') return false;
      if(P.cur) {Game.toast('Exit your current vehicle before calling a taxi');return false;}
      if(!World.towns.length||!Road.paths.length) {
        Game.toast('Taxi service needs a connected road network');
        return false;
      }

      if(this.status==='toPickup') {Game.toast('Your taxi is already coming');return true;}
      if(this.status==='waitingDestination') {this.openDestination();return true;}
      if(this.status==='toDestination') {this.openDestination();return true;}

      const routeGraph=Vehicle.buildRoadGraph();
      if(!routeGraph.nodes.length) {Game.toast('No drivable road network found');return false;}

      let car=null,bd=Infinity;

      for(const v of Vehicle.list) {
        if(v.k!=='car'||!v.taxi||v.taxiBusy||v.burnt||v===Vehicle.cur) continue;
        const d=Math.hypot(v.x-P.x,v.z-P.z);
        if(d<bd) {bd=d;car=v;}
      }

      if(!car) {
        const near=Vehicle.nearestRoadNode(P.x,P.z,180);
        if(!near) {Game.toast('No taxi road nearby');return false;}

        let spawn=near.node;
        for(const n of routeGraph.nodes) {
          const d=Math.hypot(n.x-P.x,n.z-P.z);
          if(d>55&&d<190&&d<bd) {bd=d;spawn=n;}
        }

        const x=spawn.x,z=spawn.z;
        car=Vehicle.add({
          k:'car',type:'taxi',col:'yellow',m:Vehicle.mesh('taxi','yellow'),
          x,z,y:spawn.y,yaw:Math.atan2(-(P.x-x),-(P.z-z)),
          ai:true,taxi:true,rad:3,name:'Your Taxi',cruise:11,mx:36
        });
      }

      const path=Vehicle.roadRoute({x:car.x,z:car.z},{x:P.x,z:P.z},75);
      if(!path) {Game.toast('No road route to your location. Move closer to a road');return false;}

      car.taxi=true;car.taxiBusy=true;car.ai=true;car.path=path;
      car.pi=1;car.dir=1;car.routeStop=true;car.routeDone=false;
      car.cruise=12;car.sp=0;

      this.car=car;
      this.route=path;
      this.destination=null;
      this.status='toPickup';
      this.pickupAttempts=0;

      Game.toast('🚕 Taxi is on the way');
      return true;
    },

    openDestination() {
      if(this.status!=='waitingDestination'&&this.status!=='toDestination') return false;
      if(this.status==='toDestination') {
        Game.toast('Taxi is already driving to your destination');
        return false;
      }

      if(typeof TravelMap==='undefined') {
        Game.toast('World map is unavailable');
        return false;
      }

      this.selecting=true;
      TravelMap.open();
      Game.toast('Tap anywhere on the map to choose a taxi destination');
      return true;
    },

    setDestination(x,z) {
      const car=this.car;
      if(!car||this.status!=='waitingDestination') return false;

      x=E.clamp(x,-Elevation.SIZE*.44,Elevation.SIZE*.44);
      z=E.clamp(z,-Elevation.SIZE*.44,Elevation.SIZE*.44);

      const near=Vehicle.nearestRoadNode(x,z,70);
      if(!near) {
        this.selecting=true;
        Game.toast('No road near that destination. Choose another map point');
        return false;
      }

      const path=Vehicle.roadRoute({x:car.x,z:car.z},{x:near.node.x,z:near.node.z},80);
      if(!path) {
        this.selecting=true;
        Game.toast('No connected road route. Choose another destination');
        return false;
      }

      this.destination={x:near.node.x,z:near.node.z};

      car.path=path;
      car.pi=1;
      car.dir=1;
      car.routeStop=true;
      car.routeDone=false;
      car.cruise=13;
      car.sp=0;
      car.ai=false;
      car.taxiPassenger=true;

      this.status='toDestination';
      this.selecting=false;

      Game.toast('Taxi route selected — enjoy the ride');
      return true;
    },

    onPickup() {
      const v=this.car;
      if(!v) return;

      if(Math.hypot(v.x-P.x,v.z-P.z)>22) {
        if(this.pickupAttempts++<2) {
          const p=Vehicle.roadRoute({x:v.x,z:v.z},{x:P.x,z:P.z},85);
          if(p) {v.path=p;v.pi=1;v.routeDone=false;v.sp=0;return;}
        }
        this.cancel(true);
        Game.toast('Taxi could not reach the pickup point');
        return;
      }

      Vehicle.cur=v;
      P.cur=v;
      P.mode='car';
      P.x=v.x;
      P.z=v.z;
      P.y=v.y+1.7;
      v.ai=false;
      v.taxiPassenger=true;
      v.sp=0;

      this.status='waitingDestination';
      Game.toast('Taxi arrived. Open the map and tap your destination');
    },

    onDropoff() {
      const v=this.car;
      if(!v) return;

      const x=v.x+Math.cos(v.yaw)*(v.rad+1.7);
      const z=v.z-Math.sin(v.yaw)*(v.rad+1.7);

      P.x=Building.hit(x,z,.7)?v.x-Math.cos(v.yaw)*(v.rad+1.7):x;
      P.z=Building.hit(x,z,.7)?v.z+Math.sin(v.yaw)*(v.rad+1.7):z;
      P.mode='foot';
      P.cur=null;
      P.y=Elevation.h(P.x,P.z)+1.7;

      Vehicle.cur=null;
      v.taxiPassenger=false;
      v.taxiBusy=false;
      v.ai=false;
      v.sp=0;
      v.path=null;
      v.routeDone=false;

      this.status='idle';
      this.car=null;
      this.route=null;
      this.destination=null;

      Game.toast('Taxi reached destination. Thank you!');
    },

    update() {
      const v=this.car;
      if(!v) return;

      if(this.status==='toPickup'&&v.routeDone) this.onPickup();
      else if(this.status==='toDestination'&&this.destination&&Math.hypot(v.x-this.destination.x,v.z-this.destination.z)<15) {
        this.onDropoff();
      }
    },

    cancel(show=true) {
      if(this.car) {
        this.car.taxiPassenger=false;
        this.car.taxiBusy=false;
        this.car.ai=false;
        this.car.sp=0;
        this.car.path=null;
        this.car.routeDone=false;
      }

      if(Vehicle.cur===this.car) Vehicle.cur=null;

      if(typeof P!=='undefined'&&P.cur===this.car) {
        P.cur=null;
        P.mode='foot';
        P.y=Elevation.h(P.x,P.z)+1.7;
      }

      this.status='idle';
      this.car=null;
      this.route=null;
      this.destination=null;
      this.selecting=false;

      if(show) Game.toast('Taxi request cancelled');
    }
  },

  // ----------------------------------------------------------
  // GARAGE / VEHICLE SELECTION UI
  // ----------------------------------------------------------
  garageTypes:[
    'sedan','gt','suv','hyper','limo','police','taxi',
    'motorcycle','scooter','pickup','van','minibus','bus',
    'truck','trailer','ambulance','firetruck','military',
    'apc','tractor','rally','electric','convertible','garbage'
  ],

  installUI() {
    if(this._uiBuilt||typeof document==='undefined'||!document.body) return;
    this._uiBuilt=true;

    const style=document.createElement('style');
    style.textContent=`
#vehUI{position:fixed;left:12px;top:calc(12px + env(safe-area-inset-top));z-index:8;display:flex;gap:7px;font:700 12px system-ui;pointer-events:auto}
#vehUI button,#vehGarage button{border:1px solid rgba(255,255,255,.35);border-radius:10px;background:rgba(9,22,34,.86);color:#fff;padding:10px 12px;font-weight:700;touch-action:manipulation}
#vehGarage{position:fixed;z-index:9;left:12px;top:65px;width:min(300px,calc(100vw - 24px));max-height:65vh;overflow:auto;padding:10px;border-radius:14px;background:rgba(7,17,27,.96);border:1px solid rgba(255,255,255,.25);color:#fff;font:13px system-ui;display:none;pointer-events:auto}
#vehGarage .vehGrid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}
#vehGarage .vehActions{display:flex;gap:6px;margin-top:8px}
#vehGarage .vehHead{display:flex;justify-content:space-between;align-items:center;font-weight:800}
`;
    document.head.appendChild(style);

    const bar=document.createElement('div');
    bar.id='vehUI';
    bar.innerHTML='<button id="vehTaxi">🚕 CALL TAXI</button><button id="vehGarageOpen">🚘 GARAGE</button><span id="vehStatus" style="align-self:center;color:#fff;text-shadow:0 1px 3px #000;font-size:11px;padding:4px 6px;max-width:42vw"></span>';
    document.body.appendChild(bar);

    const panel=document.createElement('div');
    panel.id='vehGarage';
    panel.innerHTML='<div class="vehHead"><span>VEHICLE GARAGE</span><button id="vehGarageClose">✕</button></div><div class="vehActions"><button id="vehRepair">REPAIR</button><button id="vehFuel">REFUEL</button></div><div class="vehGrid" id="vehGrid"></div>';
    document.body.appendChild(panel);

    document.getElementById('vehTaxi').onclick=()=>{
      if(this.taxi.status==='waitingDestination') this.taxi.openDestination();
      else if(this.taxi.status==='toPickup') this.taxi.cancel();
      else if(this.taxi.status==='toDestination') Game.toast('Taxi is already travelling');
      else this.taxi.call();
    };

    document.getElementById('vehGarageOpen').onclick=()=>{
      panel.style.display=panel.style.display==='block'?'none':'block';
    };
    document.getElementById('vehGarageClose').onclick=()=>panel.style.display='none';
    document.getElementById('vehRepair').onclick=()=>this.repair(this.cur);
    document.getElementById('vehFuel').onclick=()=>this.refuel(this.cur,100);

    const grid=document.getElementById('vehGrid');

    for(const type of this.garageTypes) {
      const b=document.createElement('button');
      b.textContent=this.TYPES[type].nm;

      b.onclick=()=>{
        panel.style.display='none';

        const colour=type==='taxi'?'yellow'
          :type==='police'||type==='ambulance'?'white'
          :type==='firetruck'?'red'
          :type==='military'||type==='apc'?'army'
          :type==='tractor'||type==='garbage'?'green'
          :'pearl';

        this.spawnAt(type,colour,true);
      };

      grid.appendChild(b);
    }

    this._bar=bar;
    this._panel=panel;
  },

  // ----------------------------------------------------------
  // WORLD MAP DESTINATION PICKER FOR TAXI
  // ----------------------------------------------------------
  installMapHook() {
    if(this._mapHooked||typeof document==='undefined') return;
    this._mapHooked=true;

    document.addEventListener('pointerdown',e=>{
      if(!this.taxi.selecting||typeof Game==='undefined'||Game.state!=='map') return;

      const cv=document.getElementById('mapc');
      if(!cv||!cv.contains(e.target)) return;

      const M=TravelMap;
      const x=(e.clientX-M.ox)/M.sc;
      const z=(e.clientY-M.oy)/M.sc;

      if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>Elevation.SIZE*.49||Math.abs(z)>Elevation.SIZE*.49) return;

      e.preventDefault();
      e.stopPropagation();
      if(e.stopImmediatePropagation) e.stopImmediatePropagation();

      const ok=this.taxi.setDestination(x,z);
      if(ok) TravelMap.close();
    },true);
  },

  // ----------------------------------------------------------
  // GUN HIT DETECTION: INDIVIDUAL TYRES + VEHICLE BODY
  // ----------------------------------------------------------
  installGunPatch() {
    if(this._gunPatched||typeof Gun==='undefined'||typeof Gun.fire!=='function') return;
    this._gunPatched=true;

    const self=this;

    Gun.fire=function(c) {
      const w=this.W[this.i];

      if(w.ammo<=0) {
        Snd.tone(200,.05,.1,'square');
        this.cd=.3;
        return;
      }

      w.ammo--;
      this.cd=w.rate;
      this.rec=1;
      this.fl=.05;
      Snd.shot(this.i);

      if(typeof navigator!=='undefined'&&navigator.vibrate) navigator.vibrate(8);

      let d=[
        c.f[0]+(Math.random()-.5)*w.spr*2,
        c.f[1]+(Math.random()-.5)*w.spr*2,
        c.f[2]+(Math.random()-.5)*w.spr*2
      ];

      const len=Math.hypot(d[0],d[1],d[2])||1;
      d=d.map(v=>v/len);

      const o=c.p;
      let tb=200;

      for(let t=1;t<200;t+=1.5) {
        const x=o[0]+d[0]*t,y=o[1]+d[1]*t,z=o[2]+d[2]*t;
        if(y<Elevation.h(x,z)||Building.hitY(x,y,z)) {tb=t;break;}
      }

      let best=null,bt=tb;

      const raySphere=(cx,cy,cz,r)=>{
        const ox=cx-o[0],oy=cy-o[1],oz=cz-o[2];
        const tca=ox*d[0]+oy*d[1]+oz*d[2];

        if(tca<0||tca>bt) return null;

        const d2=ox*ox+oy*oy+oz*oz-tca*tca;
        if(d2>r*r) return null;

        const t=tca-Math.sqrt(Math.max(0,r*r-d2));
        return t>=0?t:null;
      };

      const rayBox=(v,T)=>{
        const cs=Math.cos(v.yaw),sn=Math.sin(v.yaw);
        const rx=o[0]-v.x,rz=o[2]-v.z;

        const ox=cs*rx+sn*rz;
        const oz=-sn*rx+cs*rz;
        const oy=o[1]-v.y;

        const dx=cs*d[0]+sn*d[2];
        const dz=-sn*d[0]+cs*d[2];
        const dy=d[1];

        const min=[-T.w*.48,T.wr*.70,-T.l*.47];
        const max=[T.w*.48,T.wr+T.bh+T.ch*.88,T.l*.47];

        let lo=0,hi=bt;

        for(let a=0;a<3;a++) {
          const p=[ox,oy,oz][a],q=[dx,dy,dz][a];

          if(Math.abs(q)<1e-7) {
            if(p<min[a]||p>max[a]) return null;
            continue;
          }

          let t1=(min[a]-p)/q,t2=(max[a]-p)/q;
          if(t1>t2) {const z=t1;t1=t2;t2=z;}

          lo=Math.max(lo,t1);
          hi=Math.min(hi,t2);
          if(lo>hi) return null;
        }

        return lo;
      };

      const consider=(entity,t,kind,index)=>{
        if(t===null||t===undefined||t>=bt) return;
        bt=t;
        best={entity,kind,index};
      };

      for(const L of [People.list,Shark.list,Fish.list,Animals.list]) {
        for(const e of L) {
          if(!e||e.dead||e.st==='down'||e.burnt||!e.hb) continue;

          const t=raySphere(
            e.x+e.hb[0],e.y+e.hb[1],e.z+e.hb[2],e.hb[3]
          );

          if(t!==null) consider(e,t,'body',-1);
        }
      }

      for(const v of Vehicle.list) {
        if(!v||v.burnt||v===Vehicle.cur||v.isWheelProxy) continue;

        if(v.k==='car') {
          const T=self.TYPES[v.type]||self.TYPES.sedan;
          const L=self.wheelLayout(v);

          for(let j=0;j<L.length;j++) {
            const p=self.worldPoint(v,L[j].x,T.wr,L[j].z);
            const health=(v.tyres&&v.tyres[j]!==undefined)?v.tyres[j]:100;
            if(health<=0) continue;

            const t=raySphere(p.x,p.y,p.z,T.wr*.78);
            if(t!==null) consider(v,t,'tyre',j);
          }

          const t=rayBox(v,T);
          if(t!==null) consider(v,t,'body',-1);
        } else if(v.hb) {
          const t=raySphere(
            v.x+v.hb[0],v.y+v.hb[1],v.z+v.hb[2],v.hb[3]
          );
          if(t!==null) consider(v,t,'body',-1);
        }
      }

      if(best) {
        if(best.kind==='tyre') self.flatTyre(best.entity,best.index,w.dmg);
        else if(best.entity&&typeof best.entity.hit==='function') best.entity.hit(w.dmg);
      } else if(tb<200) {
        for(let k=0;k<4;k++) {
          Particles.emit(
            'spark',
            o[0]+d[0]*tb,o[1]+d[1]*tb,o[2]+d[2]*tb,
            (Math.random()-.5)*4,Math.random()*4,(Math.random()-.5)*4,
            .4,.07,9
          );
        }
      }

      People.alert(o[0],o[2],160);
      Animals.alert(o[0],o[2],140);
      if(People.near(o[0],o[2],70)) Police.crime(.34);

      this.bul.push({
        p:[o[0]+d[0]*1.2,o[1]+d[1]*1.2-.1,o[2]+d[2]*1.2],
        d,l:bt,t:0,y:Math.atan2(-d[0],-d[2]),pt:Math.asin(d[1])
      });
    };
  },

  // ----------------------------------------------------------
  // MAIN UPDATE / DRAW / WORLD SPAWN
  // ----------------------------------------------------------
  update(dt,t,i,player) {
    this.installUI();
    this.installMapHook();
    this.installGunPatch();

    if(this._bar) this._bar.style.display=Game.state==='play'?'flex':'none';
    if(this._panel&&Game.state!=='play') this._panel.style.display='none';

    const taxiButton=typeof document!=='undefined'?document.getElementById('vehTaxi'):null;

    if(taxiButton) {
      taxiButton.textContent=this.taxi.status==='toPickup'?'✕ CANCEL TAXI'
        :this.taxi.status==='waitingDestination'?'🗺 DESTINATION'
        :this.taxi.status==='toDestination'?'🚕 TAXI EN ROUTE'
        :'🚕 CALL TAXI';
    }

    const statusEl=typeof document!=='undefined'?document.getElementById('vehStatus'):null;

    if(statusEl) {
      const cv=this.cur&&this.cur.k==='car'?this.cur:null;

      if(cv) {
        const flats=(cv.tyres||[]).filter(h=>h<=0).length;
        statusEl.textContent='Fuel '+Math.round(cv.fuel||0)+'% · Tyres '+(cv.tyres||[]).filter(h=>h>0).length+'/'+(cv.tyres||[]).length+(flats?' · PUNCTURE':'');
      } else {
        statusEl.textContent=this.taxi.status==='toPickup'?'Taxi approaching'
          :this.taxi.status==='waitingDestination'?'Choose taxi destination'
          :this.taxi.status==='toDestination'?'Taxi en route':'';
      }
    }

    if(typeof World!=='undefined'&&this._lastWorld!==World.id) {
      this._lastWorld=World.id;
      this._graph=null;
      if(this.taxi) this.taxi.cancel(false);
    }

    this.rebuildGrid();

    for(const v of this.list) {
      if(v.burnt) {v.burn-=dt;continue;}

      if(v===this.cur&&v.taxiPassenger) {
        if(this.taxi.status==='toDestination') this.follow(v,dt,v.cruise||13);
        else v.sp=0;
      } else if(v===this.cur) {
        this.step(v,dt,i,t);
      } else if(v===this.taxi.car&&this.taxi.status==='toPickup') {
        this.follow(v,dt,v.cruise||12);
      } else if(v.ai) {
        if(v.pol&&typeof Police!=='undefined') Police.ai(v,dt,player,t);
        else if(v.k==='ship') Ship.ai(v,dt,t);
        else if(v.k==='car'&&v.path) this.follow(v,dt,v.cruise);
      } else if(v.k==='boat'||v.k==='ship') {
        Boat.float(v,dt,t);
      } else if(v.k==='heli') {
        v.rot+=(v.pol?30:0)*dt;
      }
    }

    this.taxi.update(dt,player);
  },

  draw(cam) {
    if(!this.sh) {
      const B=Mesh.B();
      B.cyl([0,.03,0],[0,.06,0],1,14,[.02,.03,.02]);
      this.sh=B.done();
    }

    for(const v of this.list) {
      if(v.isWheelProxy) continue;

      const R=v.big?1100:500;
      if(Math.abs(v.x-cam[0])>R||Math.abs(v.z-cam[2])>R) continue;

      if(v.k==='car'||v.k==='heli'||v.k==='plane') {
        const ground=v.k==='car'?this.heightAt(v,v.x,v.z):Elevation.h(v.x,v.z);
        Mesh.draw(this.sh,E.model(v.x,ground+.1,v.z,v.yaw,v.k==='car'?v.rad*.62:v.k==='plane'?7:3));
      }

      if(v===this.cur&&typeof Drive!=='undefined'&&Drive.inside()) continue;

      if(v.m) {
        const wobble=v.k==='car'&&v.tyres
          ?Math.sin(v.shake||0)*v.tyres.filter(h=>h<=0).length*.004
          :0;
        Mesh.draw(v.m,E.model(v.x,v.y,v.z,v.yaw,1,v.pit,v.rol+wobble));
      }

      if(v.k==='car'&&!v.burnt) {
        const T=this.TYPES[v.type]||this.TYPES.sedan,L=this.wheelLayout(v);

        for(let j=0;j<L.length;j++) {
          const q=L[j],p=this.worldPoint(v,q.x,T.wr,q.z);
          const flat=v.tyres&&v.tyres[j]<=0;
          const y=p.y-(flat?.12:0);
          const yaw=v.yaw+(q.front?v.steer*.22:0);
          Mesh.draw(this.wheelMesh(T.wr,flat),E.model(p.x,y,p.z,yaw,1));
        }

        if(v.damageFlash>0&&v.hp<60&&Math.random()<.35&&typeof Particles!=='undefined') {
          Particles.emit('dust',v.x,v.y+1.1,v.z,0,.5,0,.35,.22,.1);
        }
      }

      if(v.m2&&v.k!=='plane') {
        Mesh.draw(v.m2,E.model(v.x,v.y+2.55,v.z,v.yaw+v.rot));
      }
    }
  },

  spawn(towns,rng) {
    this.list=[];
    this.cur=null;
    this._grid.clear();
    this._graph=null;

    const random=a=>a[Math.floor(rng()*a.length)];

    const trafficTypes=[
      'sedan','suv','gt','taxi','electric','pickup',
      'van','minibus','bus','truck','motorcycle','rally'
    ];

    const colours=Object.keys(this.COL);

    towns.forEach(t=>{
      for(let k=0;k<7;k++) {
        const type=random(trafficTypes),colour=random(colours),T=this.TYPES[type];
        const x=t.x+(k%2?-8:8),z=t.z-48+k*15;

        if(Building.hit(x,z,T.w*.65)) continue;

        this.add({
          k:'car',type,colour,m:this.mesh(type,colour),
          x,z,y:Elevation.h(x,z),yaw:k%2?Math.PI:0,name:T.nm
        });
      }
    });

    let count=0;

    for(const p of (Road.paths||[])) {
      if(!p||p.length<24||count>=90) continue;

      for(let k=0;k<2&&count<90;k++) {
        const type=random(trafficTypes),colour=random(colours),T=this.TYPES[type];
        const pi=Math.floor(rng()*p.length),q=p[pi];

        if(!q||Building.hit(q[0],q[1],T.w*.6)) continue;

        this.add({
          k:'car',type,col:colour,m:this.mesh(type,colour),
          x:q[0],z:q[1],
          y:Number.isFinite(q.roadY)?q.roadY:Elevation.h(q[0],q[1]),
          path:p,pi,dir:rng()<.5?1:-1,ai:true,orig:true,
          cruise:Math.min(T.mx*.38,8+rng()*8),mx:T.mx,name:T.nm
        });

        count++;
      }
    }
  }
};
