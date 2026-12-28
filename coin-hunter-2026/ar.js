/* Coin Hunter 2026 — AR Hunt view: live rear camera (getUserMedia) + compass/gyro (DeviceOrientation)
   + canvas projected 3D coins, with a graceful street-photo simulator fallback. */
(function () {
  'use strict';
  const CH = (window.CH = window.CH || {});
  const TAU = Math.PI * 2;
  const D2R = Math.PI / 180;
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const normDeg = function (d) { d = (d + 180) % 360; if (d < 0) d += 360; return d - 180; };
  const tr = function (k, v) { return window.t ? window.t(k, v) : k; };

  /* ---------------- 3D coin rendering helpers ---------------- */
  const WHITE = [255, 255, 255], BLACK = [0, 0, 0];
  function hexRgb(h) {
    if (!h) return [255, 200, 61];
    h = String(h).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    if (!isFinite(n)) return [255, 200, 61];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixRgb(a, b, t) {
    return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  }
  function rgba(c, a) {
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')';
  }
  /* silhouette of a cylinder rotated around its vertical axis: hull of the two face ellipses */
  function hullPath(ctx, leftCx, rightCx, cy, a, r) {
    const rx = Math.max(a, 0.01);
    ctx.beginPath();
    ctx.ellipse(leftCx, cy, rx, r, 0, Math.PI / 2, Math.PI * 1.5, false);   // bottom → left → top
    ctx.lineTo(rightCx, cy - r);
    ctx.ellipse(rightCx, cy, rx, r, 0, -Math.PI / 2, Math.PI / 2, false);    // top → right → bottom
    ctx.closePath();
  }

  const COIN_H = 2.05;    // coin float height above ground (m)
  const EYE_H = 1.55;     // viewer eye height (m)
  const COIN_D = 1.05;    // coin diameter (m) — feels like a large AR coin
  const NEAR_BONUS_M = 10;

  class ARView {
    constructor(root, opts) {
      this.root = root;
      this.opts = opts || {};
      this.cv = root.querySelector('#arCanvas');
      this.ctx = this.cv.getContext('2d');
      this.video = root.querySelector('#arVideo');
      this.bgImg = root.querySelector('#arBg');
      this.compass = root.querySelector('#arCompass');
      this.cctx = this.compass.getContext('2d');
      this.radar = root.querySelector('#arRadar');
      this.rctx = this.radar.getContext('2d');
      this.startEl = root.querySelector('#arStart');
      this.badgeEl = root.querySelector('#arBadgeTxt');
      this.noticeEl = root.querySelector('#arNotice');
      this.hintEl = root.querySelector('#arHint');
      this.arrowL = root.querySelector('#arArrowL');
      this.arrowR = root.querySelector('#arArrowR');
      this.arrowLTxt = root.querySelector('#arArrowLTxt');
      this.arrowRTxt = root.querySelector('#arArrowRTxt');
      this.targetName = root.querySelector('#arTargetName');
      this.targetMeta = root.querySelector('#arTargetMeta');

      this.active = false;
      this.started = false;      // start card dismissed at least once this session
      this.camOn = false;
      this.cameraBusy = false;
      this.hasCompass = false;
      this.stream = null;
      this.images = {};
      this._backs = {};
      this.heading = 0;
      this.pitch = 8;
      this.simHeading = 0;
      this.simPitch = 8;
      this.devHeading = null;
      this.devPitch = 8;
      this.targetId = null;
      this.vis = [];
      this.bursts = [];
      this.floaters = [];
      this.dpr = 1; this.W = 0; this.H = 0;
      this._bind();
      this._resize();
      window.addEventListener('resize', this._resize.bind(this));
      this._loop = this._loop.bind(this);
      requestAnimationFrame(this._loop);
    }

    preload(keys, srcOf) {
      const self = this;
      keys.forEach(function (sym) {
        if (self.images[sym]) return;
        const img = new Image();
        img.onload = function () { self.images[sym] = img; };
        img.src = srcOf(sym);
      });
      // pre-warm the metallic back-face medallions off the critical path
      setTimeout(function () { keys.forEach(function (sym) { self._backFace(sym); }); }, 180);
    }

    /* Off-screen metallic back face for a coin (cached per symbol). */
    _backFace(sym) {
      if (this._backs[sym]) return this._backs[sym];
      const d = (CH.COINS && CH.COINS[sym]) || {};
      const col = hexRgb(d.color || '#FFC83D');
      const short = d.short || sym;
      const S = 480, cv = document.createElement('canvas');
      cv.width = S; cv.height = S;
      const g = cv.getContext('2d');
      const R = S / 2, cx = R, cy = R;
      // base metal disc
      let gr = g.createRadialGradient(cx - R * 0.32, cy - R * 0.38, R * 0.04, cx, cy, R * 1.04);
      gr.addColorStop(0, rgba(mixRgb(col, WHITE, 0.55)));
      gr.addColorStop(0.28, rgba(mixRgb(col, WHITE, 0.18)));
      gr.addColorStop(0.55, rgba(mixRgb(col, BLACK, 0.12)));
      gr.addColorStop(0.82, rgba(mixRgb(col, BLACK, 0.52)));
      gr.addColorStop(1, rgba(mixRgb(col, BLACK, 0.74)));
      g.beginPath(); g.arc(cx, cy, R - 1, 0, TAU); g.fillStyle = gr; g.fill();
      // rim bevel rings
      for (let k = 0; k < 4; k++) {
        g.beginPath(); g.arc(cx, cy, R * (0.955 - k * 0.03), 0, TAU);
        g.strokeStyle = k % 2 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.32)';
        g.lineWidth = R * 0.012;
        g.stroke();
      }
      // reeding ticks around the rim
      g.lineCap = 'round';
      const ticks = 80;
      for (let i = 0; i < ticks; i++) {
        const a = (i / ticks) * TAU;
        const ca = Math.cos(a), sa = Math.sin(a);
        g.beginPath();
        g.moveTo(cx + ca * R * 0.84, cy + sa * R * 0.84);
        g.lineTo(cx + ca * R * 0.925, cy + sa * R * 0.925);
        g.strokeStyle = 'rgba(0,0,0,0.26)'; g.lineWidth = R * 0.018; g.stroke();
        g.beginPath();
        g.moveTo(cx + ca * R * 0.84 - 1.5, cy + sa * R * 0.84 - 1.5);
        g.lineTo(cx + ca * R * 0.925 - 1.5, cy + sa * R * 0.925 - 1.5);
        g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = R * 0.008; g.stroke();
      }
      // inner plate
      const pr = R * 0.70;
      gr = g.createRadialGradient(cx - pr * 0.3, cy - pr * 0.35, pr * 0.05, cx, cy, pr * 1.05);
      gr.addColorStop(0, rgba(mixRgb(col, WHITE, 0.16)));
      gr.addColorStop(0.5, rgba(mixRgb(col, BLACK, 0.26)));
      gr.addColorStop(1, rgba(mixRgb(col, BLACK, 0.66)));
      g.beginPath(); g.arc(cx, cy, pr, 0, TAU); g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = R * 0.016; g.stroke();
      g.beginPath(); g.arc(cx, cy, pr - R * 0.014, 0, TAU);
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = R * 0.007; g.stroke();
      // guilloche rings
      for (let k = 1; k <= 3; k++) {
        g.beginPath(); g.arc(cx, cy, pr * (0.52 + k * 0.11), 0, TAU);
        g.strokeStyle = k % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.20)';
        g.lineWidth = R * 0.006; g.stroke();
      }
      // arc lettering
      const arcText = function (txt, radius, centerAng, spread, size2, fill, flip) {
        g.font = '800 ' + Math.round(size2) + 'px Pretendard, system-ui, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = fill;
        const n = txt.length;
        for (let k = 0; k < n; k++) {
          const f = n === 1 ? 0 : (k / (n - 1) - 0.5);
          const ang = flip ? centerAng - f * spread : centerAng + f * spread;
          g.save();
          g.translate(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius);
          g.rotate(ang + (flip ? -Math.PI / 2 : Math.PI / 2));
          g.fillText(txt[k], 0, 0);
          g.restore();
        }
      };
      arcText('COIN HUNTER', R * 0.875, -Math.PI / 2, 1.55, R * 0.105, rgba(mixRgb(col, BLACK, 0.5), 0.85), false);
      arcText('2026', R * 0.875, Math.PI / 2, 0.5, R * 0.105, rgba(mixRgb(col, WHITE, 0.55), 0.8), true);
      // engraved symbol
      const size = short.length <= 2 ? R * 0.66 : (short.length === 3 ? R * 0.52 : R * 0.4);
      g.font = '900 ' + Math.round(size) + 'px Pretendard, "Arial Black", system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = rgba(mixRgb(col, BLACK, 0.62), 0.9);
      g.fillText(short, cx, cy + size * 0.07);
      const tg = g.createLinearGradient(0, cy - size * 0.55, 0, cy + size * 0.55);
      tg.addColorStop(0, rgba(mixRgb(col, WHITE, 0.78), 0.95));
      tg.addColorStop(0.55, rgba(mixRgb(col, WHITE, 0.25), 0.85));
      tg.addColorStop(1, rgba(col, 0.55));
      g.fillStyle = tg;
      g.fillText(short, cx, cy - size * 0.02);
      // small diamonds above / below the symbol
      const diamond = function (x, y, s2, fill) {
        g.beginPath(); g.moveTo(x, y - s2); g.lineTo(x + s2 * 0.7, y); g.lineTo(x, y + s2); g.lineTo(x - s2 * 0.7, y); g.closePath();
        g.fillStyle = fill; g.fill();
      };
      diamond(cx, cy - pr * 0.8, R * 0.032, rgba(mixRgb(col, BLACK, 0.45), 0.8));
      diamond(cx, cy + pr * 0.8, R * 0.032, rgba(mixRgb(col, WHITE, 0.55), 0.85));
      this._backs[sym] = cv;
      return cv;
    }

    /* Draw one coin as a spinning 3D disc (Y-axis rotation) on Canvas 2D. */
    _drawCoin3D(ctx, cx, cy, r, coin, theta, dim) {
      const d = (CH.COINS && CH.COINS[coin.sym]) || {};
      const col = hexRgb(d.color || '#FFC83D');
      const T = r * 0.24;                       // coin thickness (px)
      const c = Math.cos(theta), s = Math.sin(theta);
      const ac = Math.abs(c), as = Math.abs(s);
      const front = c >= 0;                     // front image faces the viewer
      const off = (T / 2) * s;                  // projected offset between the two faces
      const a = r * ac;                         // face half-width (cos foreshortening)
      const fx = cx + (front ? off : -off);     // centre of the visible face
      const leftCx = cx - Math.abs(off), rightCx = cx + Math.abs(off);

      ctx.save();
      // ---- metallic rim / side wall ----
      ctx.save();
      hullPath(ctx, leftCx, rightCx, cy, a, r);
      ctx.clip();
      const xL = leftCx - a, xR = rightCx + a;
      const w = (xR - xL) + 4, x0 = xL - 2, y0 = cy - r - 2, hh = r * 2 + 4;
      let gr = ctx.createLinearGradient(xL, 0, xR, 0);
      gr.addColorStop(0, rgba(mixRgb(col, WHITE, 0.58)));
      gr.addColorStop(0.2, rgba(mixRgb(col, WHITE, 0.2)));
      gr.addColorStop(0.5, rgba(mixRgb(col, BLACK, 0.05)));
      gr.addColorStop(0.78, rgba(mixRgb(col, BLACK, 0.36)));
      gr.addColorStop(1, rgba(mixRgb(col, BLACK, 0.62)));
      ctx.fillStyle = gr;
      ctx.fillRect(x0, y0, w, hh);
      const vg = ctx.createLinearGradient(0, cy - r, 0, cy + r);
      vg.addColorStop(0, 'rgba(255,255,255,0.5)');
      vg.addColorStop(0.2, 'rgba(255,255,255,0.06)');
      vg.addColorStop(0.55, 'rgba(0,0,0,0)');
      vg.addColorStop(0.82, 'rgba(0,0,0,0.3)');
      vg.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = vg;
      ctx.fillRect(x0, y0, w, hh);
      // reeded edge teeth (grooves across the thickness)
      if (T * as > 0.8 && r > 9) {
        const step = Math.max(2.6, r * 0.09);
        const n = Math.ceil((2 * r) / step);
        const alpha = clamp(as * 1.2, 0, 1) * 0.55;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        for (let k = 1; k < n; k++) {
          const yy = cy - r + k * step;
          const dy = (yy - cy) / r;
          const hw = a * Math.sqrt(Math.max(0, 1 - dy * dy));
          ctx.moveTo(leftCx - hw + 0.5, yy); ctx.lineTo(rightCx + hw - 0.5, yy);
        }
        ctx.strokeStyle = 'rgba(0,0,0,' + (alpha * 0.62).toFixed(3) + ')';
        ctx.lineWidth = Math.max(0.9, step * 0.34);
        ctx.stroke();
        ctx.beginPath();
        for (let k = 1; k < n; k++) {
          const yy = cy - r + k * step - step * 0.32;
          const dy = (yy - cy) / r;
          const hw = a * Math.sqrt(Math.max(0, 1 - dy * dy));
          ctx.moveTo(leftCx - hw + 0.5, yy); ctx.lineTo(rightCx + hw - 0.5, yy);
        }
        ctx.strokeStyle = 'rgba(255,255,255,' + (alpha * 0.6).toFixed(3) + ')';
        ctx.lineWidth = Math.max(0.7, step * 0.2);
        ctx.stroke();
      }
      ctx.restore();

      // ---- visible face: front PNG image or metallic back medallion ----
      if (ac > 0.015) {
        const rx = Math.max(a, 0.01);
        ctx.save();
        ctx.beginPath(); ctx.ellipse(fx, cy, rx, r, 0, 0, TAU); ctx.clip();
        ctx.translate(fx, cy);
        ctx.scale(ac, 1);
        ctx.fillStyle = rgba(mixRgb(col, BLACK, 0.15));
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
        if (front) {
          const img = this.images[coin.sym];
          if (img) ctx.drawImage(img, -r, -r, r * 2, r * 2);
        } else {
          const bc = this._backFace(coin.sym);
          if (bc) ctx.drawImage(bc, -r, -r, r * 2, r * 2);
        }
        // diagonal specular sweep following the spin
        const sx = Math.sin(theta) * r * 0.95;
        const bw = r * 0.62;
        const sg = ctx.createLinearGradient(sx - bw, -r, sx + bw, r);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.42, 'rgba(255,255,255,0)');
        sg.addColorStop(0.5, 'rgba(255,255,255,0.32)');
        sg.addColorStop(0.58, 'rgba(255,255,255,0)');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
        ctx.restore();
        ctx.restore();
        // face edge bevel
        ctx.beginPath(); ctx.ellipse(fx, cy, rx, r, 0, 0, TAU);
        ctx.strokeStyle = 'rgba(0,0,0,0.42)'; ctx.lineWidth = Math.max(1, r * 0.022); ctx.stroke();
        if (a > 2) {
          ctx.beginPath(); ctx.ellipse(fx, cy, Math.max(a - r * 0.03, 0.01), r - r * 0.02, 0, 0, TAU);
          ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = Math.max(0.8, r * 0.015); ctx.stroke();
        }
      }
      // outer contour
      hullPath(ctx, leftCx, rightCx, cy, a, r);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = Math.max(1, r * 0.018); ctx.stroke();
      // out of reach → slightly dimmed
      if (dim) {
        hullPath(ctx, leftCx, rightCx, cy, a, r);
        ctx.fillStyle = 'rgba(6,14,20,0.28)'; ctx.fill();
      }
      ctx.restore();
    }

    _resize() {
      const r = this.cv.getBoundingClientRect();
      if (!r.width) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.W = r.width; this.H = r.height;
      this.cv.width = Math.round(this.W * this.dpr);
      this.cv.height = Math.round(this.H * this.dpr);
      const cr = this.compass.getBoundingClientRect();
      this.compass.width = Math.round(Math.max(1, cr.width) * this.dpr);
      this.compass.height = Math.round(Math.max(1, cr.height) * this.dpr);
    }

    _bind() {
      const self = this;
      const cv = this.cv;
      let down = null, moved = 0;
      cv.addEventListener('pointerdown', function (e) {
        cv.setPointerCapture(e.pointerId);
        down = { x: e.clientX, y: e.clientY, t: performance.now() };
        moved = 0;
      });
      cv.addEventListener('pointermove', function (e) {
        if (!down) return;
        const dx = e.clientX - down.x, dy = e.clientY - down.y;
        moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
        if (moved > 4 && (!this.camOn || !this.hasCompass)) {
          // drag to look around
          this.simHeading = (this._h() - dx * 0.22 + 360) % 360;
          this.simPitch = clamp(this._p() + dy * 0.12, -30, 42);
          down.x = e.clientX; down.y = e.clientY;
        }
      }.bind(this));
      cv.addEventListener('pointerup', function (e) {
        if (!down) return;
        const dt = performance.now() - down.t;
        down = null;
        if (moved > 8 || dt > 600) return;
        const rect = cv.getBoundingClientRect();
        const x = e.clientX - rect.left, y = e.clientY - rect.top;
        self._tap(x, y);
      });
      cv.addEventListener('pointercancel', function () { down = null; });

      this.arrowL.addEventListener('click', function () { self.faceNearest(); });
      this.arrowR.addEventListener('click', function () { self.faceNearest(); });
    }

    _tap(x, y) {
      let best = null, bd = 1e9;
      for (let i = this.vis.length - 1; i >= 0; i--) {
        const v = this.vis[i];
        const d = Math.hypot(v.x - x, v.y - y);
        if (d <= Math.max(v.r * 0.95, 34) && d < bd) { bd = d; best = v; }
      }
      if (!best) return;
      if (this.opts.onTapCoin) this.opts.onTapCoin(best.coin, best);
    }

    setActive(v) {
      this.active = !!v;
      if (v) {
        this._resize();
        if (!this.started) this.startEl.hidden = false;
        else this.startEl.hidden = true;
      }
    }

    getHeading() { return this.hasCompass ? this.heading : this.simHeading; }
    getPitch() { return (this.camOn && this.hasCompass) ? this.pitch : this.simPitch; }
    _h() { return this.getHeading(); }
    _p() { return this.getPitch(); }

    setTarget(id) { this.targetId = id; }
    faceNearest(targetCoin) {
      const f = this.opts.getField();
      if (!f) return;
      let c = targetCoin;
      if (!c) {
        if (this.targetId) c = f.coins.find(function (x) { return x.id === this.targetId; }.bind(this));
        if (!c) c = this._nearest(f);
      }
      if (!c) return;
      this.simHeading = ((this._bearing(c) % 360) + 360) % 360;
      this.simPitch = 8;
      if (this.camOn && this.hasCompass) {
        if (this.opts.onNeedTurn) this.opts.onNeedTurn(c);
      }
    }
    turnBy(deg) {
      this.simHeading = (this._h() + deg + 360) % 360;
      this.devHeading = null; // manual override while dragging/turning
    }

    _bearing(c) {
      const f = this.opts.getField();
      const br = f && c ? f.bearingTo(c) : 0;
      return br;
    }
    _nearest(f) {
      let best = null;
      for (let i = 0; i < f.coins.length; i++) if (!best || f.coins[i].dist < best.dist) best = f.coins[i];
      return best;
    }

    /* ---------------- camera ---------------- */
    async startCamera() {
      if (this.cameraBusy) return { ok: false, busy: true };
      this.cameraBusy = true;
      // Orientation permission must be requested inside the user gesture (iOS 13+)
      const orientPromise = this._requestOrientation();
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          const err = new Error('unsupported'); err.name = 'NotSupportedError'; throw err;
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } }, audio: false
        });
        this.stream = stream;
        this.video.srcObject = stream;
        this.video.muted = true;
        this.video.setAttribute('playsinline', '');
        await this.video.play().catch(function () {});
        this.camOn = true;
        this.root.classList.add('cam-on');
        this.started = true;
        this.startEl.hidden = true;
        this._hideNotice();
        let orientOk = false;
        try { orientOk = await orientPromise; } catch (e) { orientOk = false; }
        this.cameraBusy = false;
        this._setBadge();
        if (this.opts.onStatus) this.opts.onStatus('camera', orientOk);
        if (!orientOk) {
          const self = this;
          setTimeout(function () {
            if (self.camOn && !self.hasCompass) self._showNotice(tr('arCamNoCompass'));
          }, 1600);
        }
        return { ok: true, compass: orientOk };
      } catch (err) {
        this.cameraBusy = false;
        this.camOn = false;
        this.root.classList.remove('cam-on');
        try { await orientPromise; } catch (e) {}
        this.useSimulator(true);
        if (this.opts.onStatus) this.opts.onStatus('denied', err && err.name);
        this._showNotice(tr('arCamDenied'));
        return { ok: false, error: (err && err.name) || 'Error' };
      }
    }

    async _requestOrientation() {
      if (typeof window.DeviceOrientationEvent === 'undefined') return false;
      let granted = true;
      if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        try {
          granted = (await window.DeviceOrientationEvent.requestPermission()) === 'granted';
        } catch (e) { granted = false; }
      }
      // Always attach the listener: some browsers expose requestPermission but do not gate events.
      if (!this._orientBound) {
        this._orientBound = true;
        window.addEventListener('deviceorientationabsolute', this._onOrient.bind(this), true);
        window.addEventListener('deviceorientation', this._onOrient.bind(this), true);
      }
      return granted;
    }

    _onOrient(e) {
      let h = null;
      if (typeof e.webkitCompassHeading === 'number' && isFinite(e.webkitCompassHeading)) h = e.webkitCompassHeading;
      else if (typeof e.alpha === 'number' && isFinite(e.alpha)) h = (360 - e.alpha) % 360;
      if (h !== null) {
        if (this.devHeading === null) this.devHeading = h;
        else {
          // handle wraparound smoothing (snap on large turns so fast rotations stay responsive)
          let diff = normDeg(h - this.devHeading);
          if (Math.abs(diff) > 10) this.devHeading = h;
          else this.devHeading = (this.devHeading + diff * 0.35 + 360) % 360;
        }
        this.heading = this.devHeading;
        if (!this.hasCompass) { this.hasCompass = true; this._setBadge(); }
      }
      if (typeof e.beta === 'number' && isFinite(e.beta)) {
        const p = clamp(e.beta - 90, -35, 50);
        this.devPitch = this.devPitch + (p - this.devPitch) * 0.25;
        this.pitch = this.devPitch;
        if (!this.hasCompass) this.hasCompass = true;
      }
    }

    stopCamera() {
      if (this.stream) {
        try { this.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        this.stream = null;
      }
      this.camOn = false;
      this.root.classList.remove('cam-on');
      try { this.video.srcObject = null; } catch (e) {}
    }

    useSimulator(fromDenied) {
      this.camOn = false;
      this.root.classList.remove('cam-on');
      this.started = true;
      this.startEl.hidden = true;
      this._setBadge();
      if (fromDenied) this._showNotice(tr('arCamDenied'));
      else this._hideNotice();
      if (this.opts.onStatus) this.opts.onStatus(fromDenied ? 'denied' : 'sim');
    }

    _setBadge() {
      this.badgeEl.textContent = this.camOn ? tr('arCamBadge') : tr('arSimBadge');
      this.hintEl.textContent = tr('arTapCatch');
    }

    _showNotice(text) {
      this.noticeEl.textContent = text;
      this.noticeEl.hidden = false;
    }
    _hideNotice() { this.noticeEl.hidden = true; }

    /* ---------------- capture fx ---------------- */
    burst(coin, v) {
      const x = v ? v.x : this.W / 2, y = v ? v.y : this.H / 2, r = v ? v.r : 60;
      this.bursts.push({ sym: coin.sym, x: x, y: y, r: r, t0: performance.now(), dur: 560 });
      this.floaters.push({ text: this.opts.captureText ? this.opts.captureText(coin) : ('+' + coin.sym), x: x, y: y - r * 0.6, t0: performance.now(), dur: 1300, color: coin.kind === 'capsule' ? '#FFD54A' : '#7CF2D6' });
    }

    /* ---------------- frame ---------------- */
    _loop() {
      requestAnimationFrame(this._loop);
      if (!this.active) return;
      const field = this.opts.getField ? this.opts.getField() : null;
      if (!field) return;
      this._draw(field, performance.now());
    }

    _project(field, c) {
      const W = this.W, H = this.H;
      const vFov = (this.camOn && this.hasCompass) ? 68 * D2R : 82 * D2R;
      const aspect = W / H;
      const tanV = Math.tan(vFov / 2), tanH = tanV * aspect;
      const heading = this._h(), pitch = this._p();
      const brg = field.bearingTo(c);
      const rel = normDeg(brg - heading);
      const relRad = rel * D2R;
      // visible horizontally?
      const hfov = 2 * Math.atan(tanH) / D2R;
      let x = W / 2 + (Math.tan(relRad) / tanH) * (W / 2);
      if (Math.abs(rel) >= hfov / 2 * 0.96) return null;
      // clamp x inside
      x = clamp(x, 30, W - 30);
      const dist = Math.max(1.5, c.dist);
      const elev = Math.atan2(COIN_H - EYE_H, dist);
      let y = H / 2 - (Math.tan(elev - pitch * D2R) / tanV) * (H / 2);
      y = clamp(y, 150, H - 170);
      const px = (COIN_D / dist) / (2 * tanV) * H;
      const r = clamp(px / 2, 26, 96) * (this.targetId === c.id ? 1.08 : 1);
      return { x: x, y: y, r: r, rel: rel, dist: dist };
    }

    _labelBox(v, W, bob) {
      const ctx = this.ctx, c = v.coin;
      const near = v.dist <= NEAR_BONUS_M;
      const amtStr = CH.fmtAmt ? CH.fmtAmt(c.sym, c.amount) : String(c.amount);
      const usdStr = CH.fmtUsd ? CH.fmtUsd(c.amount * c.price) : '';
      let label = tr('arWeightFmt', { amt: amtStr, sym: c.sym, d: (Math.round(v.dist * 10) / 10).toString() });
      if (usdStr) label += ' · ' + usdStr;
      if (near) label += ' · ×1.5';
      const fs = clamp(v.r * 0.28, 11, 14);
      ctx.font = '700 ' + fs.toFixed(1) + 'px Pretendard, system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      const bw = tw + 22, bh = fs + 13;
      const bx = clamp(v.x - bw / 2, 8, W - bw - 8);
      const by = v.y + bob + v.r + 12;
      return { label: label, fs: fs, bw: bw, bh: bh, bx: bx, by: by };
    }

    _draw(field, now) {
      const ctx = this.ctx, W = this.W, H = this.H;
      if (!this.W) return;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const t = now / 1000;

      // fallback street photo parallax follows the view
      if (!this.camOn) {
        const h = this._h(), p = this._p();
        const tx = Math.sin(h * D2R) * 46;
        const ty = clamp(-p * 1.1, -46, 46);
        this.bgImg.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) scale(1.06)';
      }

      const capR = field.captureRadius || 45;
      const vis = [];
      const coins = field.coins;
      for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        const pr = this._project(field, c);
        if (!pr) continue;
        vis.push({ coin: c, x: pr.x, y: pr.y, r: pr.r, dist: c.dist, rel: pr.rel, inReach: c.dist <= capR });
      }
      vis.sort(function (a, b) { return b.dist - a.dist; });
      this.vis = vis;

      // label boxes: the target's label is always drawn, other labels that would collide are hidden
      const placedLabels = [];
      let targetBox = null;
      const tVis = vis.find(function (x) { return x.coin.id === this.targetId; }.bind(this));
      if (tVis) targetBox = this._labelBox(tVis, W, 0);
      const overlaps = function (a, b, m) {
        return !(a.bx + a.bw + m < b.bx || b.bx + b.bw + m < a.bx || a.by + a.bh + m < b.by || b.by + b.bh + m < a.by);
      };

      // ---- draw coins ----
      for (let i = 0; i < vis.length; i++) {
        const v = vis[i], c = v.coin;
        const near = v.dist <= NEAR_BONUS_M;
        const target = this.targetId === c.id;
        const bob = Math.sin(t * 1.9 + (c.phase || i)) * Math.min(7, v.r * 0.12);
        const cx = v.x, cy = v.y + bob;
        const reachCol = c.kind === 'capsule' ? '#F5B400' : (near ? '#FFC83D' : '#2ED3C6');
        const pulse = 0.5 + 0.5 * Math.sin(t * 3 + i);

        ctx.save();
        // ground glow / capture halo
        if (v.inReach) {
          ctx.beginPath(); ctx.arc(cx, cy, v.r * 1.18 + pulse * 6, 0, TAU);
          ctx.strokeStyle = reachCol;
          ctx.globalAlpha = 0.35 + pulse * 0.3;
          ctx.lineWidth = 2.2;
          ctx.setLineDash([6, 7]);
          ctx.lineDashOffset = -now / 40;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
          const gl = ctx.createRadialGradient(cx, cy, v.r * 0.4, cx, cy, v.r * 1.7);
          gl.addColorStop(0, c.kind === 'capsule' ? 'rgba(245,180,0,.32)' : 'rgba(46,211,198,.26)');
          gl.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gl;
          ctx.beginPath(); ctx.arc(cx, cy, v.r * 1.7, 0, TAU); ctx.fill();
        }
        if (target) {
          ctx.beginPath(); ctx.arc(cx, cy, v.r + 13 + pulse * 4, 0, TAU);
          ctx.strokeStyle = 'rgba(255,255,255,.85)';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.5 + pulse * 0.4;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        // drop shadow (below, on the ground)
        ctx.beginPath();
        ctx.ellipse(cx, cy + v.r * 1.02, v.r * 0.72, v.r * 0.2, 0, 0, TAU);
        ctx.fillStyle = 'rgba(0,0,0,.28)';
        ctx.filter = 'blur(3px)';
        ctx.fill();
        ctx.filter = 'none';

        // spinning 3D coin (Y-axis rotation, metallic rim, reeded edge, back face)
        const ringR = v.r;
        const theta = t * 1.45 + (c.phase || 0) + i * 0.37;
        this._drawCoin3D(ctx, cx, cy, ringR, c, theta, !v.inReach);

        if (!v.inReach) {
          // lock badge
          ctx.beginPath(); ctx.arc(cx + ringR * 0.72, cy - ringR * 0.72, Math.max(9, ringR * 0.28), 0, TAU);
          ctx.fillStyle = 'rgba(9,19,24,.82)'; ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = '700 ' + Math.max(9, Math.round(ringR * 0.24)) + 'px Pretendard, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('!', cx + ringR * 0.72, cy - ringR * 0.72 + 0.5);
        }
        if (c.kind === 'capsule') {
          ctx.beginPath(); ctx.arc(cx - ringR * 0.72, cy - ringR * 0.72, Math.max(9, ringR * 0.27), 0, TAU);
          ctx.fillStyle = '#F5B400'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = '#1D1600'; ctx.font = '800 ' + Math.max(10, Math.round(ringR * 0.28)) + 'px Pretendard, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('★', cx - ringR * 0.72, cy - ringR * 0.72 + 0.5);
        }

        // dark capsule label — "0.004 BTC · $27.20 · 6.5m away"
        const box = this._labelBox({ coin: c, x: cx, y: v.y + bob, r: v.r, dist: v.dist }, W, 0);
        let showLabel = true;
        if (!target) {
          if (targetBox && overlaps(box, targetBox, 10)) showLabel = false;
          if (showLabel && placedLabels.some(function (b) { return overlaps(box, b, 4); })) showLabel = false;
        }
        if (showLabel) {
          const label = box.label, fs = box.fs, bw = box.bw, bh = box.bh, bx = box.bx, by = box.by;
          ctx.font = '700 ' + fs.toFixed(1) + 'px Pretendard, system-ui, sans-serif';
          ctx.fillStyle = 'rgba(7,15,20,.72)';
          CH.roundRect(ctx, bx, by, bw, bh, bh / 2); ctx.fill();
          ctx.strokeStyle = near ? 'rgba(255,200,61,.65)' : 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = near ? '#FFE28A' : '#FFFFFF';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(label, bx + bw / 2, by + bh / 2 + 0.5);
          placedLabels.push(box);
        }
        ctx.restore();
      }

      // ---- capture bursts ----
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const b = this.bursts[i];
        const p = (now - b.t0) / b.dur;
        if (p >= 1) { this.bursts.splice(i, 1); continue; }
        const e = 1 - Math.pow(1 - p, 3);
        const tx = W - 44, ty = 86;
        const mx = (b.x + tx) / 2, my = Math.min(b.y, ty) - 90;
        const x = (1 - e) * (1 - e) * b.x + 2 * (1 - e) * e * mx + e * e * tx;
        const y = (1 - e) * (1 - e) * b.y + 2 * (1 - e) * e * my + e * e * ty;
        const rr = b.r * (1 - e * 0.72);
        const img = this.images[b.sym];
        ctx.save();
        ctx.globalAlpha = 1 - Math.pow(p, 4);
        ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU);
        ctx.fillStyle = '#F5B400'; ctx.fill();
        if (img) {
          ctx.save(); ctx.beginPath(); ctx.arc(x, y, rr * 0.9, 0, TAU); ctx.clip();
          ctx.drawImage(img, x - rr * 0.9, y - rr * 0.9, rr * 1.8, rr * 1.8); ctx.restore();
        }
        // ring
        ctx.beginPath(); ctx.arc(x, y, rr * (1.2 + p * 0.6), 0, TAU);
        ctx.strokeStyle = 'rgba(255,215,90,' + (0.6 * (1 - p)) + ')'; ctx.lineWidth = 3; ctx.stroke();
        // sparks
        for (let s = 0; s < 6; s++) {
          const a = s * TAU / 6 + p * 2;
          const sd = rr * (1.1 + p * 1.6);
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * sd, y + Math.sin(a) * sd, 3.2 * (1 - p), 0, TAU);
          ctx.fillStyle = 'rgba(255,214,80,' + (1 - p) + ')'; ctx.fill();
        }
        ctx.restore();
      }
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        const p = (now - f.t0) / f.dur;
        if (p >= 1) { this.floaters.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = 1 - Math.pow(p, 2);
        ctx.font = '800 16px Pretendard, system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.55)';
        ctx.strokeText(f.text, f.x, f.y - p * 64);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y - p * 64);
        ctx.restore();
      }

      // ---- edges, hint, compass, radar ----
      this._updateHud(field, vis);
      this._drawCompass();
      this._drawRadar(field);
    }

    _updateHud(field, vis) {
      const capR = field.captureRadius || 45;
      // arrows: nearest coin out of view
      const near = this._nearest(field);
      let arrowCoin = null;
      if (near) {
        const inView = vis.some(function (v) { return v.coin.id === near.id; });
        if (!inView) arrowCoin = near;
      }
      if (arrowCoin) {
        const rel = normDeg(field.bearingTo(arrowCoin) - this._h());
        const txt = Math.round(arrowCoin.dist) + 'm';
        if (rel < 0) { this.arrowL.hidden = false; this.arrowR.hidden = true; this.arrowLTxt.textContent = txt; this.arrowL.classList.add('pulse'); }
        else { this.arrowR.hidden = false; this.arrowL.hidden = true; this.arrowRTxt.textContent = txt; this.arrowR.classList.add('pulse'); }
      } else {
        this.arrowL.hidden = true; this.arrowR.hidden = true;
      }
      // target label
      let tc = null;
      if (this.targetId) tc = field.coins.find(function (c) { return c.id === this.targetId; }.bind(this));
      if (!tc) tc = near;
      if (tc) {
        this.targetId = tc.id;
        this.targetName.textContent = tc.sym + (tc.kind === 'capsule' ? ' ★' : '') + ' · ' + Math.round(tc.dist) + 'm';
        this.targetMeta.textContent = tr('arTargetMetaFmt', { r: field.captureRadius || 45, n: field.coins.length });
      } else {
        this.targetName.textContent = 'Coin Hunter';
        this.targetMeta.textContent = '';
      }
      // hint
      if (!field.coins.length) {
        this.hintEl.textContent = tr('arNoCoins');
        this.hintEl.classList.add('muted');
      } else {
        const nearInView = near && vis.some(function (v) { return v.coin.id === near.id; });
        const targetV = vis.find(function (v) { return v.coin.id === this.targetId; }.bind(this));
        if (targetV && !targetV.inReach) {
          this.hintEl.textContent = tr('arFarFmt', { d: Math.round(targetV.dist) });
          this.hintEl.classList.remove('muted');
        } else if (targetV && targetV.inReach) {
          this.hintEl.textContent = targetV.dist <= NEAR_BONUS_M ? tr('arTapNear') : tr('arTapCatch');
          this.hintEl.classList.remove('muted');
        } else if (nearInView) {
          this.hintEl.textContent = tr('arTapCatch');
          this.hintEl.classList.remove('muted');
        } else {
          this.hintEl.textContent = tr('arTurnFind');
          this.hintEl.classList.add('muted');
        }
      }
    }

    _drawCompass() {
      const ctx = this.cctx, cw = this.compass.width / this.dpr, ch = this.compass.height / this.dpr;
      if (!cw) return;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      const heading = this._h();
      const span = 70; // degrees visible each side
      const cx = cw / 2;
      // pill background
      ctx.fillStyle = 'rgba(9,19,24,.58)';
      CH.roundRect(ctx, 0, 0, cw, ch, ch / 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.stroke();
      // ticks
      ctx.save();
      ctx.beginPath(); CH.roundRect(ctx, 6, 0, cw - 12, ch, ch / 2); ctx.clip();
      const start = Math.floor((heading - span) / 15) * 15;
      const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
      for (let d = start; d <= heading + span; d += 15) {
        const rel = d - heading;
        const x = cx + (rel / span) * (cw / 2 - 14);
        const norm = ((d % 360) + 360) % 360;
        const big = norm % 90 === 0;
        const mid = norm % 45 === 0;
        ctx.strokeStyle = big ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.4)';
        ctx.lineWidth = big ? 2 : 1;
        ctx.beginPath(); ctx.moveTo(x, ch - (big ? 14 : 9)); ctx.lineTo(x, ch - 5); ctx.stroke();
        if (rank(norm)) {
          ctx.fillStyle = norm === 0 ? '#FFC83D' : (big ? '#FFFFFF' : 'rgba(255,255,255,.72)');
          ctx.font = (big ? '800 12px ' : '700 10px ') + 'Pretendard, system-ui, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(names[norm] || String(norm), x, 13);
        }
        void mid;
      }
      ctx.restore();
      // centre caret + heading readout
      ctx.fillStyle = '#FFC83D';
      ctx.beginPath(); ctx.moveTo(cx - 5, ch - 1); ctx.lineTo(cx + 5, ch - 1); ctx.lineTo(cx, ch - 7); ctx.closePath(); ctx.fill();
    }

    _drawRadar(field) {
      const rw = 176, rh = 176, cx = rw / 2, cy = rh / 2, R = rw / 2 - 8;
      const ctx = this.rctx;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, rw, rh);
      ctx.beginPath(); ctx.arc(cx, cy, R + 5, 0, TAU); ctx.fillStyle = 'rgba(9,19,24,.62)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2; ctx.stroke();
      // rings + crosshair
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.5;
      [0.33, 0.66].forEach(function (f) { ctx.beginPath(); ctx.arc(cx, cy, R * f, 0, TAU); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
      // view cone
      const hd = this._h() * D2R;
      const hf = 0.5;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, (hd - 90 * D2R) - hf, (hd - 90 * D2R) + hf);
      ctx.closePath(); ctx.fillStyle = 'rgba(46,211,198,.2)'; ctx.fill();
      // N marker
      ctx.fillStyle = '#FFC83D'; ctx.font = '800 18px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('N', cx, 15);
      // coins
      const maxR = Math.max(60, field.spawnRadius || 150);
      const coins = field.coins;
      for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        const d = clamp(c.dist / maxR, 0, 1);
        const br = field.bearingTo(c) * D2R;
        const px = cx + Math.sin(br) * d * (R - 10);
        const py = cy - Math.cos(br) * d * (R - 10);
        const isT = c.id === this.targetId;
        ctx.beginPath(); ctx.arc(px, py, isT ? 7 : 5, 0, TAU);
        ctx.fillStyle = c.kind === 'capsule' ? '#F5B400' : (c.dist <= (field.captureRadius || 45) ? '#5FE6D6' : '#F2A7A9');
        ctx.fill();
        if (isT) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
      }
      // player
      ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, TAU); ctx.fillStyle = '#0F8B8D'; ctx.fill();
      ctx.restore();
    }
  }
  function rank(n) { return n % 45 === 0; }

  CH.ARView = ARView;
})();
