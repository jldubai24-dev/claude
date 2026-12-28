/* Coin Hunter 2026 — vector map (CartoDB Voyager style, fully offline, canvas 2D)
   Draws a light city map around the active field, coin pins, sponsor capsules and the user. */
(function () {
  'use strict';
  const CH = (window.CH = window.CH || {});
  const TAU = Math.PI * 2;

  const STAGE_MAP = {
    gangnam: { angle: 0.36, seed: 1107, names: ['테헤란로', '강남대로', '봉은사로', '역삼로', '선릉로', '테헤란로 4길', '테헤란로 8길'], areas: ['강남역', '역삼동', '선릉역', '강남파이낸스', 'GS타워'], water: [{ x0: -260, x1: -190, y0: 130, y1: 190, round: 0.5 }] },
    dubai: { angle: -0.32, seed: 2203, names: ['Sheikh Zayed Rd', 'Downtown Blvd', 'Al Mustaqbal St', 'Burj Khalifa Blvd', 'Financial Centre Rd'], areas: ['Burj Khalifa', 'Dubai Mall', 'Downtown Dubai', 'Dubai Opera', 'Burj Park'], water: [{ ellipse: true, x: 95, y: -25, rx: 75, ry: 50 }] },
    bangkok: { angle: 0.18, seed: 3307, names: ['Sukhumvit Rd', 'Soi 42', 'Soi 44', 'Rama IV Rd', 'Phra Khanong'], areas: ['Phra Khanong', 'Gateway Ekamai', 'Sukhumvit 42', 'Benjasiri Park', 'EmQuartier'], water: [{ x0: -470, x1: -420, y0: -1400, y1: 1400 }] },
    danang: { angle: 0.5, seed: 4409, names: ['Võ Nguyên Giáp', 'Hồ Xuân Hương', 'Nguyễn Văn Thoại', 'Trần Phú', 'Phạm Văn Đồng'], areas: ['Mỹ An Beach', 'My Khe Beach', 'An Thượng', 'Bắc Mỹ Phú', 'Biển Đông'], water: [{ x0: 330, x1: 2000, y0: -2000, y1: 2000 }] },
    gps: { angle: 0.22, seed: 5501, names: ['Main St', 'Park Ave', 'Central Blvd', 'Market St', 'Station Rd'], areas: ['City Center', 'Central Park', 'Station', 'Market Square', 'Riverside'], water: [{ ellipse: true, x: 260, y: 230, rx: 150, ry: 95 }] }
  };
  CH.STAGE_MAP = STAGE_MAP;

  function mulberry32(seed) {
    let s = seed >>> 0;
    return function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const tr = function (k, v) { return window.t ? window.t(k, v) : k; };

  function buildFeatures(cfg) {
    const rnd = mulberry32(cfg.seed);
    const MAJOR = 260, MINOR = 65, RANGE = 720;
    const blocks = [];
    const parks = [];
    const plazas = [];
    const N = Math.ceil(RANGE / MINOR);
    for (let i = -N; i < N; i++) {
      for (let j = -N; j < N; j++) {
        const u0 = i * MINOR, v0 = j * MINOR;
        const r = rnd();
        const majorU = i % 4 === 0, majorV = j % 4 === 0;
        if (majorU || majorV) continue;
        if (r < 0.085) { parks.push({ u: u0 + 3, v: v0 + 3, w: MINOR - 6, h: MINOR - 6 }); continue; }
        if (r < 0.115) { plazas.push({ u: u0 + 5, v: v0 + 5, w: MINOR - 10, h: MINOR - 10 }); continue; }
        // buildings inside the block
        const cols = rnd() < 0.45 ? 2 : 1;
        const rows = rnd() < 0.45 ? 2 : 1;
        for (let cx = 0; cx < cols; cx++) {
          for (let cy = 0; cy < rows; cy++) {
            if (cols * rows > 1 && rnd() < 0.14) continue;
            const cw = (MINOR - 10) / cols, ch = (MINOR - 10) / rows;
            const pad = 2 + rnd() * 4;
            const w = cw - pad * 2, h = ch - pad * 2;
            if (w < 8 || h < 8) continue;
            const tone = rnd();
            blocks.push({
              u: u0 + 5 + cx * cw + pad, v: v0 + 5 + cy * ch + pad, w: w, h: h,
              fill: tone < 0.5 ? '#E5E0D6' : tone < 0.82 ? '#DDD7CB' : '#EBE7DE'
            });
          }
        }
      }
    }
    const trees = [];
    parks.forEach(function (p) {
      const count = 3 + Math.floor(rnd() * 4);
      for (let k = 0; k < count; k++) trees.push({ u: p.u + 4 + rnd() * (p.w - 8), v: p.v + 4 + rnd() * (p.h - 8) });
    });
    return { blocks: blocks, parks: parks, plazas: plazas, trees: trees, MAJOR: MAJOR, MINOR: MINOR, RANGE: RANGE };
  }

  class MapView {
    constructor(canvas, opts) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.opts = opts || {};
      this.dpr = 1; this.W = 0; this.H = 0;
      this.stageId = 'gangnam';
      this.cfg = STAGE_MAP.gangnam;
      this.feat = buildFeatures(this.cfg);
      this.view = { u: 0, v: 0, k: 1.6 };
      this.active = false;
      this.selectedId = null;
      this.pins = [];
      this.images = {};
      this._bind();
      this._resize();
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

    _bind() {
      const cv = this.cv;
      const self = this;
      const pointers = new Map();
      let startDist = 0, startK = 1, moved = 0, last = null, pinchMid = null;
      cv.addEventListener('pointerdown', function (e) {
        cv.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        moved = 0;
        last = { x: e.clientX, y: e.clientY };
        if (pointers.size === 2) {
          const p = Array.from(pointers.values());
          startDist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
          startK = self.view.k;
          pinchMid = { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
        }
      });
      cv.addEventListener('pointermove', function (e) {
        if (!pointers.has(e.pointerId)) return;
        const prev = pointers.get(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2) {
          const p = Array.from(pointers.values());
          const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
          const rect = cv.getBoundingClientRect();
          self.zoomAt(pinchMid.x - rect.left, pinchMid.y - rect.top, (startK * (d / startDist)) / self.view.k);
          moved = 10;
          return;
        }
        const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 5) {
          cv.classList.add('dragging');
          self.panBy(dx, dy);
        }
      });
      const up = function (e) {
        if (!pointers.has(e.pointerId)) return;
        const had = pointers.size;
        pointers.delete(e.pointerId);
        cv.classList.remove('dragging');
        if (had === 1 && moved < 6) {
          const rect = cv.getBoundingClientRect();
          const x = e.clientX - rect.left, y = e.clientY - rect.top;
          const hit = self._hit(x, y);
          if (self.opts.onSelect) self.opts.onSelect(hit);
        }
        last = null;
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', function (e) { pointers.delete(e.pointerId); cv.classList.remove('dragging'); });
      cv.addEventListener('wheel', function (e) {
        e.preventDefault();
        const rect = cv.getBoundingClientRect();
        self.zoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.14 : 1 / 1.14);
      }, { passive: false });
      cv.addEventListener('dblclick', function (e) {
        const rect = cv.getBoundingClientRect();
        self.zoomAt(e.clientX - rect.left, e.clientY - rect.top, 1.4);
      });
    }

    _resize() {
      const r = this.cv.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
      this.cv.width = Math.round(this.W * this.dpr);
      this.cv.height = Math.round(this.H * this.dpr);
      this.cx = this.W / 2; this.cy = this.H / 2;
    }
    resize() { this._resize(); }

    setActive(v) {
      this.active = !!v;
      if (v) this._resize();
    }

    setStage(id) {
      if (!STAGE_MAP[id]) id = 'gangnam';
      this.stageId = id;
      this.cfg = STAGE_MAP[id];
      this.feat = buildFeatures(this.cfg);
      this.selectedId = null;
      this.recenter();
      this.view.k = clamp(this.W / 250, 1.25, 2.1);
    }

    // world meters (east, north) relative to field centre -> grid (u,v)
    toGrid(x, y) {
      const a = this.cfg.angle;
      return { u: x * Math.cos(a) + y * Math.sin(a), v: -x * Math.sin(a) + y * Math.cos(a) };
    }
    toWorld(u, v) {
      const a = this.cfg.angle;
      return { x: u * Math.cos(a) - v * Math.sin(a), y: u * Math.sin(a) + v * Math.cos(a) };
    }
    // world meters -> screen pixels
    toScreen(x, y) {
      const g = this.toGrid(x, y);
      const a = this.cfg.angle, k = this.view.k;
      const du = g.u - this.view.u, dv = g.v - this.view.v;
      return {
        x: this.cx + (du * Math.cos(a) - dv * Math.sin(a)) * k,
        y: this.cy - (du * Math.sin(a) + dv * Math.cos(a)) * k
      };
    }
    userWorld() {
      const f = this.opts.getField && this.opts.getField();
      return (f && f.userRel) ? f.userRel : { x: 0, y: 0 };
    }
    recenter() {
      const w = this.userWorld();
      const g = this.toGrid(w.x, w.y);
      this.view.u = g.u; this.view.v = g.v;
    }
    focusWorld(x, y) {
      const g = this.toGrid(x, y);
      this.view.u = g.u; this.view.v = g.v;
    }
    panBy(dx, dy) {
      const a = this.cfg.angle, k = this.view.k;
      const du = (dx * Math.cos(a) - dy * Math.sin(a)) / k;
      const dv = -(dx * Math.sin(a) + dy * Math.cos(a)) / k;
      this.view.u -= du; this.view.v -= dv;
    }
    zoomAt(px, py, factor) {
      const a = this.cfg.angle, k = this.view.k;
      const nk = clamp(k * factor, 0.55, 7);
      const dX = px - this.cx, dY = py - this.cy;
      const du = (dX * Math.cos(a) - dY * Math.sin(a)) / k;
      const dv = -(dX * Math.sin(a) + dY * Math.cos(a)) / k;
      const gu = this.view.u + du, gv = this.view.v + dv;
      this.view.k = nk;
      this.view.u = gu - du * (k / nk);
      this.view.v = gv - dv * (k / nk);
    }
    zoomBy(f) { this.zoomAt(this.cx, this.cy, f); }

    _hit(x, y) {
      let best = null, bd = 1e9;
      for (let i = this.pins.length - 1; i >= 0; i--) {
        const p = this.pins[i];
        const d = Math.hypot(p.x - x, p.y - (y - 6));
        if (d < Math.max(28, p.r + 10) && d < bd) { bd = d; best = p; }
      }
      return best ? best.coin : null;
    }

    _drawMap(field) {
      const ctx = this.ctx, W = this.W, H = this.H, k = this.view.k, a = this.cfg.angle;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      // land
      ctx.fillStyle = '#F2F0EA';
      ctx.fillRect(0, 0, W, H);

      const vw = this.toWorld(this.view.u, this.view.v);
      // ---- world-space layers (water, big landuse) ----
      ctx.save();
      ctx.translate(this.cx, this.cy); ctx.scale(k, -k); ctx.translate(-vw.x, -vw.y);
      const halfW = W / 2 / k + 40, halfH = H / 2 / k + 40;
      (this.cfg.water || []).forEach(function (w) {
        ctx.fillStyle = '#A9D3EC';
        if (w.ellipse) {
          ctx.beginPath();
          ctx.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2 / k; ctx.stroke();
        } else {
          ctx.fillRect(w.x0, w.y0, w.x1 - w.x0, w.y1 - w.y0);
        }
      });
      // subtle city boundary blocks tint
      ctx.restore();

      // ---- grid-space layers (parks, buildings, roads) ----
      const drawGrid = function (fn) {
        ctx.save();
        ctx.translate(this.cx, this.cy); ctx.scale(k, -k); ctx.rotate(a); ctx.translate(-this.view.u, -this.view.v);
        fn.call(this);
        ctx.restore();
      }.bind(this);

      const uMin = this.view.u - (halfW + halfH);
      const uMax = this.view.u + (halfW + halfH);
      const vMin = this.view.v - (halfW + halfH);
      const vMax = this.view.v + (halfW + halfH);

      drawGrid(function () {
        const f = this.feat;
        // parks
        ctx.fillStyle = '#CBE8B1';
        f.parks.forEach(function (p) {
          if (p.u > uMax || p.u + p.w < uMin || p.v > vMax || p.v + p.h < vMin) return;
          ctx.fillRect(p.u, p.v, p.w, p.h);
        });
        // park trees
        ctx.fillStyle = '#AED28F';
        f.trees.forEach(function (t) {
          if (t.u < uMin || t.u > uMax || t.v < vMin || t.v > vMax) return;
          ctx.beginPath(); ctx.arc(t.u, t.v, 3.2, 0, TAU); ctx.fill();
        });
        // plazas
        ctx.fillStyle = '#EAE6DC';
        f.plazas.forEach(function (p) {
          if (p.u > uMax || p.u + p.w < uMin || p.v > vMax || p.v + p.h < vMin) return;
          ctx.fillRect(p.u, p.v, p.w, p.h);
        });
        // buildings
        f.blocks.forEach(function (b) {
          if (b.u > uMax || b.u + b.w < uMin || b.v > vMax || b.v + b.h < vMin) return;
          ctx.fillStyle = b.fill;
          ctx.fillRect(b.u, b.v, b.w, b.h);
        });
        // minor road casings
        const lw = function (px) { return px / k; };
        ctx.strokeStyle = '#E1DDD4'; ctx.lineWidth = lw(7);
        ctx.beginPath();
        const iMin = Math.floor(uMin / f.MINOR), iMax = Math.ceil(uMax / f.MINOR);
        const jMin = Math.floor(vMin / f.MINOR), jMax = Math.ceil(vMax / f.MINOR);
        for (let i = iMin; i <= iMax; i++) {
          if (i % 4 === 0) continue;
          const u = i * f.MINOR; ctx.moveTo(u, vMin); ctx.lineTo(u, vMax);
        }
        for (let j = jMin; j <= jMax; j++) {
          if (j % 4 === 0) continue;
          const v = j * f.MINOR; ctx.moveTo(uMin, v); ctx.lineTo(uMax, v);
        }
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = lw(4.4);
        ctx.stroke();
        // major road casings
        ctx.strokeStyle = '#E3D3A3'; ctx.lineWidth = lw(18);
        ctx.beginPath();
        const miMin = Math.floor(uMin / f.MAJOR) - 1, miMax = Math.ceil(uMax / f.MAJOR) + 1;
        const mjMin = Math.floor(vMin / f.MAJOR) - 1, mjMax = Math.ceil(vMax / f.MAJOR) + 1;
        for (let i = miMin; i <= miMax; i++) { const u = i * f.MAJOR + f.MAJOR / 2; ctx.moveTo(u, vMin - f.MAJOR); ctx.lineTo(u, vMax + f.MAJOR); }
        for (let j = mjMin; j <= mjMax; j++) { const v = j * f.MAJOR + f.MAJOR / 2; ctx.moveTo(uMin - f.MAJOR, v); ctx.lineTo(uMax + f.MAJOR, v); }
        ctx.stroke();
        ctx.strokeStyle = '#FFF4CF'; ctx.lineWidth = lw(13.5);
        ctx.stroke();
        // major centre line
        ctx.strokeStyle = 'rgba(232,201,120,.65)'; ctx.lineWidth = lw(1);
        ctx.setLineDash([lw(10), lw(8)]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // ---- screen-space labels ----
      const self = this;
      const labels = [];
      const f = this.feat;
      // major road names
      for (let i = -3; i <= 3; i++) {
        const u = i * f.MAJOR + f.MAJOR / 2;
        const g1 = { u: u, v: 0 };
        const w = this.toWorld(g1.u, g1.v);
        const p = this.toScreen(w.x, w.y);
        if (p.x > -200 && p.x < W + 200 && p.y > -100 && p.y < H + 100) labels.push({ x: p.x, y: p.y, text: this.cfg.names[((i % 4) + 4) % 4], rot: -a, major: true });
        const u2 = i * f.MAJOR + f.MAJOR / 2;
        const w2 = this.toWorld(0, u2);
        const p2 = this.toScreen(w2.x, w2.y);
        if (p2.x > -200 && p2.x < W + 200 && p2.y > -100 && p2.y < H + 100) labels.push({ x: p2.x, y: p2.y, text: this.cfg.names[((i + 1) % 4 + 4) % 4], rot: -a + Math.PI / 2, major: true });
      }
      // area / POI labels at fixed world offsets
      const poi = [[0, 0, 0], [150, 120, 1], [-170, 110, 2], [120, -150, 3], [-140, -140, 4]];
      poi.forEach(function (arr) {
        const p = self.toScreen(arr[0], arr[1]);
        if (p.x < -80 || p.x > W + 80 || p.y < 0 || p.y > H) return;
        labels.push({ x: p.x, y: p.y, text: self.cfg.areas[arr[2]], poi: true });
      });
      labels.forEach(function (l) {
        ctx.save();
        ctx.translate(l.x, l.y);
        if (l.poi) {
          ctx.font = '700 11.5px Pretendard, system-ui, sans-serif';
          const tw = ctx.measureText(l.text).width;
          ctx.fillStyle = 'rgba(255,255,255,.82)';
          const bw = tw + 26, bh = 20;
          roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 7); ctx.fill();
          ctx.fillStyle = '#0A6C74';
          ctx.beginPath(); ctx.arc(-bw / 2 + 10, 0, 3.2, 0, TAU); ctx.fill();
          ctx.fillStyle = '#3C4A54';
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(l.text, -bw / 2 + 17, 0.5);
        } else {
          if (l.rot) ctx.rotate(l.rot);
          ctx.font = '600 10.5px Pretendard, system-ui, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)';
          ctx.strokeText(l.text, 0, 0);
          ctx.fillStyle = '#8B867D';
          ctx.fillText(l.text, 0, 0);
        }
        ctx.restore();
      });

      // ---- coins (screen space, upright) ----
      this.pins = [];
      const coins = (field && field.coins) || [];
      const now = performance.now();
      for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        const p = this.toScreen(c.x, c.y);
        if (p.x < -40 || p.x > W + 40 || p.y < 40 || p.y > H + 40) continue;
        const sel = this.selectedId === c.id;
        const r = sel ? 22 : 18;
        const pulse = 0.5 + 0.5 * Math.sin(now / 380 + i);
        // shadow + halo
        ctx.save();
        ctx.shadowColor = 'rgba(16,24,40,.28)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
        if (sel || c.kind === 'capsule') {
          ctx.beginPath(); ctx.arc(p.x, p.y, r + 7 + pulse * 3, 0, TAU);
          ctx.fillStyle = c.kind === 'capsule' ? 'rgba(245,180,0,' + (0.18 + pulse * 0.12) + ')' : 'rgba(15,139,141,' + (0.16 + pulse * 0.1) + ')';
          ctx.fill();
        }
        // pointer
        ctx.beginPath();
        ctx.moveTo(p.x - 6, p.y + r - 2); ctx.lineTo(p.x, p.y + r + 7); ctx.lineTo(p.x + 6, p.y + r - 2);
        ctx.closePath(); ctx.fillStyle = '#FFFFFF'; ctx.fill();
        // white disc
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fillStyle = '#FFFFFF'; ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = sel ? 2.8 : 1.5;
        ctx.strokeStyle = sel ? '#0F8B8D' : (c.kind === 'capsule' ? '#F5B400' : 'rgba(17,24,39,.12)');
        ctx.stroke();
        ctx.restore();
        // coin image
        const img = this.images[c.sym];
        const ir = r - 4;
        if (img) {
          ctx.save();
          ctx.beginPath(); ctx.arc(p.x, p.y, ir, 0, TAU); ctx.clip();
          ctx.drawImage(img, p.x - ir - 1, p.y - ir - 1, ir * 2 + 2, ir * 2 + 2);
          ctx.restore();
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, ir, 0, TAU); ctx.fillStyle = '#F5B400'; ctx.fill();
        }
        if (c.kind === 'capsule') {
          // gold crown badge
          ctx.beginPath(); ctx.arc(p.x + r - 3, p.y - r + 3, 8, 0, TAU); ctx.fillStyle = '#F5B400'; ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = '#1D1600'; ctx.font = '800 9px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('★', p.x + r - 3, p.y - r + 3.5);
        }
        // distance pill
        const dist = c.dist != null ? Math.round(c.dist) : Math.round(Math.hypot(c.x - this.userWorld().x, c.y - this.userWorld().y));
        const txt = dist + 'm';
        ctx.font = '800 10px Pretendard, system-ui, sans-serif';
        const tw = ctx.measureText(txt).width;
        const bw = tw + 12, bh = 17;
        ctx.fillStyle = sel ? '#0A6C74' : 'rgba(17,24,39,.78)';
        roundRect(ctx, p.x - bw / 2, p.y + r + 9, bw, bh, 8.5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, p.x, p.y + r + 9 + bh / 2 + 0.5);
        this.pins.push({ x: p.x, y: p.y + 6, r: r, coin: c });
      }

      // ---- user location ----
      const uw = this.userWorld();
      const up = this.toScreen(uw.x, uw.y);
      const ua = this.ctx ? 0 : 0;
      ctx.save();
      // accuracy ring
      ctx.beginPath(); ctx.arc(up.x, up.y, 24 * k, 0, TAU);
      ctx.fillStyle = 'rgba(15,139,141,.12)'; ctx.fill();
      ctx.strokeStyle = 'rgba(15,139,141,.28)'; ctx.lineWidth = 1; ctx.stroke();
      // heading cone (from shared heading, 0 = north/up)
      const hd = (field && field.heading != null) ? field.heading : 0;
      const ang = (hd - 90) * Math.PI / 180;
      const grad = ctx.createRadialGradient(up.x, up.y, 4, up.x, up.y, 34);
      grad.addColorStop(0, 'rgba(15,139,141,.34)'); grad.addColorStop(1, 'rgba(15,139,141,0)');
      ctx.beginPath(); ctx.moveTo(up.x, up.y);
      ctx.arc(up.x, up.y, 34, ang - 0.42, ang + 0.42); ctx.closePath();
      ctx.fillStyle = grad; ctx.fill();
      // dot
      ctx.shadowColor = 'rgba(16,24,40,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      ctx.beginPath(); ctx.arc(up.x, up.y, 8.5, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.beginPath(); ctx.arc(up.x, up.y, 5.8, 0, TAU); ctx.fillStyle = '#0F8B8D'; ctx.fill();
      ctx.restore();
      ctx.restore();
    }

    _loop() {
      requestAnimationFrame(this._loop);
      if (!this.active) return;
      const field = this.opts.getField ? this.opts.getField() : null;
      if (!field) return;
      // keep the displayed distance fresh on pins
      this._drawMap(field);
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  CH.roundRect = roundRect;
  CH.MapView = MapView;
})();
