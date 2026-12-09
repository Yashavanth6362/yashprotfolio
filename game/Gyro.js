// Tilt-to-look: rotate your phone to look around (button 🧭 or key G). Handles portrait + landscape.
const Gyro = {
  on: false, yaw: 0, pitch: 0, last: 0, t0: 0, mode: 0, M: [[1,1],[-1,-1],[1,-1],[-1,1]],
  toggle() {
    if (this.on && performance.now()-this.t0 < 1500) { this.mode = (this.mode+1)%4; this.t0 = performance.now(); Game.toast('Tilt direction ' + (this.mode+1) + '/4 — tap 🧭 again quickly to change'); return; }
    if (this.on) { this.on = false; removeEventListener('devicemotion', this.h); Game.toast('Tilt look off'); return; }
    const go = () => { this.on = true; this.last = 0; this.t0 = performance.now(); addEventListener('devicemotion', this.h); Game.toast('Tilt look on — rotate your phone'); };
    if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().then(r => r === 'granted' ? go() : Game.toast('Motion permission denied')).catch(() => Game.toast('Tilt look unavailable'));
    else if (typeof DeviceMotionEvent !== 'undefined') go(); else Game.toast('Tilt look unavailable');
  },
  h(e) {
    const r = e.rotationRate, now = performance.now(); if (!r || !Gyro.on) return; const dt = Gyro.last ? Math.min((now-Gyro.last)/1000, .1) : 0; Gyro.last = now;
    const a = (((screen.orientation && screen.orientation.angle !== undefined ? screen.orientation.angle : (window.orientation || 0)) % 360)+360)%360, be = r.beta || 0, ga = r.gamma || 0, d = Math.PI/180; let yw, up;
    if (a === 0) { yw = ga; up = -be; } else if (a === 90) { yw = be; up = ga; } else if (a === 180) { yw = -ga; up = be; } else { yw = -be; up = -ga; }
    const m = Gyro.M[Gyro.mode]; Gyro.yaw += yw*d*dt*m[0]; Gyro.pitch += up*d*dt*m[1];
  }
};
