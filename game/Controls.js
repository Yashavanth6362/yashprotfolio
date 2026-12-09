// Mobile controls: joystick, look pad, action buttons. Works in portrait AND landscape (re-layouts on rotate).
const Controls = {
  move: [0, 0], dx: 0, dy: 0, jump: false, run: false, fire: false, dive: false, gyro: false, photo: false, sensBtn: false, sens: 1, enter: false, view: false, wx: false, map: false, drive: false, torch: false, missile: false, sw: false, globe: false, peace: false, qual: false, on: false, el: null,
  init() {
    if (!('ontouchstart' in window) && !navigator.maxTouchPoints) return; this.on = true;
    const st = document.createElement('style');
    st.textContent = `#ui *{box-sizing:border-box;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:none}
#ui{position:fixed;inset:0;pointer-events:none;z-index:4}#ui>*{pointer-events:auto}
#look{position:absolute;right:0;top:0;width:60%;height:100%;z-index:1}
#stick{position:absolute;left:calc(22px + env(safe-area-inset-left));bottom:calc(26px + env(safe-area-inset-bottom));width:140px;height:140px;border-radius:50%;background:rgba(255,255,255,.13);border:2px solid rgba(255,255,255,.4);z-index:5}
#knob{position:absolute;left:45px;top:45px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.6)}
.b{position:absolute;border-radius:50%;border:2px solid rgba(255,255,255,.55);background:rgba(255,255,255,.17);color:#fff;font:700 12px sans-serif;z-index:5;padding:0}
.b.on{background:rgba(255,200,60,.65)}
#bfire{width:88px;height:88px;right:calc(18px + env(safe-area-inset-right));bottom:calc(30px + env(safe-area-inset-bottom));background:rgba(255,70,50,.35);font-size:15px}
#bj{width:66px;height:66px;right:calc(118px + env(safe-area-inset-right));bottom:calc(26px + env(safe-area-inset-bottom))}
#be{width:66px;height:66px;right:calc(24px + env(safe-area-inset-right));bottom:calc(132px + env(safe-area-inset-bottom))}
#br{width:56px;height:56px;right:calc(104px + env(safe-area-inset-right));bottom:calc(100px + env(safe-area-inset-bottom))}
#bd{width:56px;height:56px;right:calc(194px + env(safe-area-inset-right));bottom:calc(30px + env(safe-area-inset-bottom))}
#bw{width:50px;height:50px;right:calc(190px + env(safe-area-inset-right));bottom:calc(96px + env(safe-area-inset-bottom));font-size:20px}
#bms{width:60px;height:60px;right:calc(112px + env(safe-area-inset-right));bottom:calc(166px + env(safe-area-inset-bottom));font-size:26px}#bx12{top:calc(58px + env(safe-area-inset-top));right:calc(202px + env(safe-area-inset-right))}#bx8{top:calc(58px + env(safe-area-inset-top));right:calc(10px + env(safe-area-inset-right))}#bx9{top:calc(58px + env(safe-area-inset-top));right:calc(58px + env(safe-area-inset-right))}#bx10{top:calc(58px + env(safe-area-inset-top));right:calc(106px + env(safe-area-inset-right))}#bx11{top:calc(58px + env(safe-area-inset-top));right:calc(154px + env(safe-area-inset-right))}
.t{width:42px;height:42px;top:calc(10px + env(safe-area-inset-top));font-size:18px}
#bx1{right:calc(10px + env(safe-area-inset-right))}#bx2{right:calc(58px + env(safe-area-inset-right))}#bx3{right:calc(106px + env(safe-area-inset-right))}#bx4{right:calc(154px + env(safe-area-inset-right))}#bx5{right:calc(202px + env(safe-area-inset-right))}#bx6{right:calc(250px + env(safe-area-inset-right))}#bx7{right:calc(298px + env(safe-area-inset-right))}
@media (orientation:portrait){#stick{width:120px;height:120px;bottom:calc(40px + env(safe-area-inset-bottom))}#knob{left:35px;top:35px}
#bfire{width:78px;height:78px;bottom:calc(46px + env(safe-area-inset-bottom))}#bj{width:60px;height:60px;right:calc(104px + env(safe-area-inset-right));bottom:calc(40px + env(safe-area-inset-bottom))}
#be{bottom:calc(136px + env(safe-area-inset-bottom))}#br{right:calc(92px + env(safe-area-inset-right));bottom:calc(112px + env(safe-area-inset-bottom))}
#bd{right:calc(168px + env(safe-area-inset-right));bottom:calc(46px + env(safe-area-inset-bottom))}#bw{right:calc(168px + env(safe-area-inset-right));bottom:calc(108px + env(safe-area-inset-bottom))}#look{width:100%}}`;
    document.head.appendChild(st);
    const ui = this.el = document.createElement('div'); ui.id = 'ui';
    ui.innerHTML = '<div id="look"></div><div id="stick"><div id="knob"></div></div><button class="b" id="bfire">FIRE</button><button class="b" id="bj">JUMP</button><button class="b" id="be">ENTER</button><button class="b" id="br">RUN</button><button class="b" id="bd">DIVE</button><button class="b" id="bw">🔫</button><button class="b t" id="bx1">⛶</button><button class="b t" id="bx2">🌍</button><button class="b t" id="bx3">☮</button><button class="b t" id="bx4">HD</button><button class="b t" id="bx5">🧭</button><button class="b t" id="bx6">📷</button><button class="b t" id="bx7">👆</button><button class="b t" id="bx12">🔦</button><button class="b" id="bms">🚀</button><button class="b t" id="bx8">⛅</button><button class="b t" id="bx9">👁</button><button class="b t" id="bx10">🗺</button><button class="b t" id="bx11">🚗</button>';
    document.body.appendChild(ui);
    const $ = id => document.getElementById(id), stick = $('stick'), knob = $('knob'); let sid = null, lid = null, lx = 0, ly = 0;
    const setStick = t => { const r = stick.getBoundingClientRect(), h = r.width/2, R = h*.7; let x = t.clientX-r.left-h, y = t.clientY-r.top-h; const l = Math.hypot(x, y); if (l > R) { x *= R/l; y *= R/l; }
      knob.style.left = h-25+x+'px'; knob.style.top = h-25+y+'px'; this.move = [x/R, -y/R]; };
    const endStick = () => { sid = null; const h = stick.getBoundingClientRect().width/2; knob.style.left = knob.style.top = h-25+'px'; this.move = [0, 0]; };
    stick.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; sid = t.identifier; setStick(t); }, { passive:false });
    stick.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === sid) setStick(t); }, { passive:false });
    stick.addEventListener('touchend', e => { for (const t of e.changedTouches) if (t.identifier === sid) endStick(); }); stick.addEventListener('touchcancel', endStick);
    const lk = $('look');
    lk.addEventListener('touchstart', e => { const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive:true });
    lk.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === lid) { this.dx += t.clientX-lx; this.dy += t.clientY-ly; lx = t.clientX; ly = t.clientY; } }, { passive:false });
    lk.addEventListener('touchend', () => lid = null);
    const hold = (id, k) => { const b = $(id); b.addEventListener('touchstart', e => { e.preventDefault(); this[k] = true; b.classList.add('on'); }, { passive:false }); const up = () => { this[k] = false; b.classList.remove('on'); }; b.addEventListener('touchend', up); b.addEventListener('touchcancel', up); };
    const tap = (id, k) => $(id).addEventListener('touchstart', e => { e.preventDefault(); this[k] = true; }, { passive:false });
    hold('bfire', 'fire'); hold('bj', 'jump'); hold('bd', 'dive'); tap('be', 'enter'); tap('bw', 'sw'); tap('bx2', 'globe'); tap('bx3', 'peace'); tap('bx4', 'qual'); tap('bx5', 'gyro'); tap('bx6', 'photo'); tap('bx7', 'sensBtn'); tap('bx8', 'wx'); tap('bx12', 'torch'); tap('bms', 'missile'); tap('bx9', 'view'); tap('bx10', 'map'); tap('bx11', 'drive');
    $('br').addEventListener('touchstart', e => { e.preventDefault(); this.run = !this.run; $('br').classList.toggle('on', this.run); }, { passive:false });
    $('bx1').addEventListener('touchstart', e => { e.preventDefault(); const d = document.documentElement, on = document.fullscreenElement || document.webkitFullscreenElement;
      if (on) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else { const p = (d.requestFullscreen || d.webkitRequestFullscreen || (() => Promise.resolve())).call(d); if (screen.orientation && screen.orientation.lock) Promise.resolve(p).then(() => screen.orientation.lock('landscape')).catch(() => {}); } }, { passive:false });
  },
  show(v) { if (this.el) this.el.style.display = v ? 'block' : 'none'; }
};
