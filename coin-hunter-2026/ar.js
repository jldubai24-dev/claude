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

        // outer coin ring
        const ringR = v.r;
        const grd = ctx.createLinearGradient(cx - ringR, cy - ringR, cx + ringR, cy + ringR);
        grd.addColorStop(0, '#FFE28A'); grd.addColorStop(0.5, '#F5B400'); grd.addColorStop(1, '#B97A00');
        ctx.beginPath(); ctx.arc(cx, cy, ringR, 0, TAU);
        ctx.fillStyle = v.inReach ? grd : 'rgba(120,130,140,.55)';
        ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = v.r * 0.35; ctx.shadowOffsetY = v.r * 0.12;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.beginPath(); ctx.arc(cx, cy, ringR, 0, TAU);
        ctx.strokeStyle = v.inReach ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.45)';
        ctx.lineWidth = Math.max(1.5, v.r * 0.05);
        ctx.stroke();

        // coin face (spin illusion)
        const img = this.images[c.sym];
        const spin = 0.72 + 0.28 * Math.abs(Math.cos(t * 1.25 + (c.phase || 0)));
        const ir = ringR * 0.86;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(spin, 1);
        ctx.beginPath(); ctx.arc(0, 0, ir, 0, TAU); ctx.clip();
        if (img) ctx.drawImage(img, -ir, -ir, ir * 2, ir * 2);
        else { ctx.fillStyle = '#F5B400'; ctx.fillRect(-ir, -ir, ir * 2, ir * 2); }
        // glass highlight
        const hl = ctx.createLinearGradient(-ir, -ir, ir * 0.4, ir * 0.6);
        hl.addColorStop(0, 'rgba(255,255,255,.35)'); hl.addColorStop(0.45, 'rgba(255,255,255,0)');
        ctx.fillStyle = hl; ctx.fillRect(-ir, -ir, ir * 2, ir * 2);
        ctx.restore();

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
