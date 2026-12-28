/* Coin Hunter 2026 — app state, field, wallet, airdrops, admin, navigation */
(function () {
  'use strict';
  const CH = (window.CH = window.CH || {});
  const $ = function (id) { return document.getElementById(id); };
  const TAU = Math.PI * 2;
  const D2R = Math.PI / 180;
  const R2D = 180 / Math.PI;
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };
  const tr = function (k, v) { return window.t ? window.t(k, v) : k; };

  /* ---------- persistent store (one localStorage key per thing, ch.* namespace) ---------- */
  const S = {
    get: function (k, def) { try { const v = localStorage.getItem('ch.' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
    set: function (k, v) { try { localStorage.setItem('ch.' + k, JSON.stringify(v)); } catch (e) {} },
    remove: function (k) { try { localStorage.removeItem('ch.' + k); } catch (e) {} },
    clearAll: function () {
      try {
        const ks = [];
        for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('ch.') === 0) ks.push(k); }
        ks.forEach(function (k) { localStorage.removeItem(k); });
      } catch (e) {}
    }
  };

  /* ---------- geodesy ---------- */
  const EARTH_R = 6371000;
  function haversine(lat1, lng1, lat2, lng2) {
    const dLat = (lat2 - lat1) * D2R, dLng = (lng2 - lng1) * D2R;
    const s1 = Math.sin(dLat / 2), s2 = Math.sin(dLng / 2);
    const a = s1 * s1 + Math.cos(lat1 * D2R) * Math.cos(lat2 * D2R) * s2 * s2;
    return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function bearingDeg(lat1, lng1, lat2, lng2) {
    const p1 = lat1 * D2R, p2 = lat2 * D2R, dl = (lng2 - lng1) * D2R;
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return ((Math.atan2(y, x) * R2D) % 360 + 360) % 360;
  }
  function movePoint(lat, lng, distM, brgDeg) {
    const d = distM / EARTH_R, brg = brgDeg * D2R;
    const p1 = lat * D2R, l1 = lng * D2R;
    const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(brg));
    const l2 = l1 + Math.atan2(Math.sin(brg) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
    return { lat: p2 * R2D, lng: ((l2 * R2D + 540) % 360) - 180 };
  }
  CH.geo = { haversine: haversine, bearingDeg: bearingDeg, movePoint: movePoint };

  /* ---------- stage centres (real coordinates) ---------- */
  const STAGE_CENTER = {
    gangnam: { lat: 37.4979, lng: 127.0276 },
    dubai: { lat: 25.1972, lng: 55.2744 },
    bangkok: { lat: 13.7308, lng: 100.5697 },
    danang: { lat: 16.0500, lng: 108.2470 }
  };
  const STAGE_IDS = ['gangnam', 'dubai', 'bangkok', 'danang'];
  CH.STAGE_IDS = STAGE_IDS;

  /* ---------- coins (14) ---------- */
  const COINS = {
    BTC: { sym: 'BTC', short: 'BTC', price: 68000, rarity: 'epic', rare: true, dec: 6, color: '#ffcf4a', range: [0.00004, 0.00012], src: 'assets/coin_btc.png' },
    ETH: { sym: 'ETH', short: 'ETH', price: 3200, rarity: 'rare', rare: true, dec: 4, color: '#9fc4ff', range: [0.0008, 0.0022], src: 'assets/coin_eth.png' },
    BNB: { sym: 'BNB', short: 'BNB', price: 640, rarity: 'rare', rare: true, dec: 4, color: '#ffd76a', range: [0.004, 0.01], src: 'assets/coin_bnb.png' },
    SOL: { sym: 'SOL', short: 'SOL', price: 150, rarity: 'rare', rare: true, dec: 4, color: '#b58cff', range: [0.02, 0.05], src: 'assets/coin_sol.png' },
    HYPE: { sym: 'HYPE', short: 'HYPE', price: 32, rarity: 'rare', rare: true, dec: 3, color: '#7dffd0', range: [0.07, 0.18], src: 'assets/coin_hype.png' },
    XRP: { sym: 'XRP', short: 'XRP', price: 2.2, rarity: 'uncommon', rare: false, dec: 2, color: '#ffd9a0', range: [1.2, 3.2], src: 'assets/coin_xrp.png' },
    LINK: { sym: 'LINK', short: 'LINK', price: 14, rarity: 'uncommon', rare: false, dec: 3, color: '#6f9bff', range: [0.2, 0.55], src: 'assets/coin_link.png' },
    ZEC: { sym: 'ZEC', short: 'ZEC', price: 45, rarity: 'uncommon', rare: false, dec: 3, color: '#ffc46a', range: [0.05, 0.14], src: 'assets/coin_zec.png' },
    ADA: { sym: 'ADA', short: 'ADA', price: 0.55, rarity: 'uncommon', rare: false, dec: 1, color: '#7fb4ff', range: [4, 10], src: 'assets/coin_ada.png' },
    TRX: { sym: 'TRX', short: 'TRX', price: 0.30, rarity: 'common', rare: false, color: '#ff8a7a', range: [8, 20], src: 'assets/coin_trx.png' },
    DOGE: { sym: 'DOGE', short: 'DOGE', price: 0.18, rarity: 'common', rare: false, color: '#ffe08a', range: [15, 40], src: 'assets/coin_doge.png' },
    USDC: { sym: 'USDC', short: 'USDC', price: 1.00, rarity: 'common', rare: false, color: '#4f8cff', range: [2, 6], src: 'assets/coin_usdc.png' },
    USDT: { sym: 'USDT', short: 'USDT', price: 1.00, rarity: 'common', rare: false, color: '#5ff0d0', range: [2, 6], src: 'assets/coin_usdt.png' },
    CHC: { sym: 'CHC', short: 'CHC', price: 0.10, rarity: 'common', rare: false, color: '#ffc83d', range: [8, 24], src: 'assets/coin_chc.png' }
  };
  const COIN_KEYS = ['BTC', 'ETH', 'BNB', 'SOL', 'HYPE', 'XRP', 'LINK', 'ZEC', 'ADA', 'TRX', 'DOGE', 'USDC', 'USDT', 'CHC'];
  CH.COINS = COINS;
  CH.COIN_KEYS = COIN_KEYS;
  const COIN_RANK = { BTC: 1, ETH: 2, USDT: 3, XRP: 4, BNB: 5, SOL: 6, USDC: 7, DOGE: 8, ADA: 9, TRX: 10, LINK: 11, HYPE: 12, ZEC: 13, CHC: 14 };

  function defaultWeight(sym, lv) {
    switch (sym) {
      case 'CHC': return Math.max(10, 22 - 2 * lv);
      case 'USDT': case 'USDC': return 8;
      case 'DOGE': case 'TRX': return 9;
      case 'ADA': case 'XRP': return 7;
      case 'LINK': case 'ZEC': return 5;
      case 'SOL': case 'BNB': case 'HYPE': return 4 + 0.5 * lv;
      case 'ETH': return 5 + 1 * lv;
      case 'BTC': return 4 + 0.5 * lv;
      default: return 5;
    }
  }
  const scanRange = function (lv) { return 14 + 7 * lv; };

  /* ---------- 2026 B2B packages ---------- */
  const PKGS = [
    { id: 'pilot', nameK: 'pkgPilot', descK: 'pkgPilotDesc', price: '$490', mult: 0.5, caps: 2, dur: 45 },
    { id: 'bronze', nameK: 'pkgBronze', descK: 'pkgBronzeDesc', price: '$1,500', mult: 1, caps: 3, dur: 60 },
    { id: 'silver', nameK: 'pkgSilver', descK: 'pkgSilverDesc', price: '$4,500', mult: 2, caps: 4, dur: 60 },
    { id: 'platinum', nameK: 'pkgPlatinum', descK: 'pkgPlatinumDesc', price: '$11,900', mult: 4, caps: 6, dur: 60 }
  ];
  const CAP_BASE = { CHC: 220, BTC: 0.0008, ETH: 0.008, BNB: 0.04, SOL: 0.25, HYPE: 1.6, XRP: 12, LINK: 2, ZEC: 1.2, ADA: 50, TRX: 90, DOGE: 150, USDC: 30, USDT: 30 };

  /* ---------- testnets · mainnets · official receiving (treasury) wallets ---------- */
  /* One EVM address works on both the testnet and the mainnet of its chain family.
     BSC/BEP-20 (Testnet 97 / Mainnet 56) and Base (Sepolia 84532 / Mainnet 8453) use separate wallets. */
  const DEFAULT_TREASURY = {
    bsc: '0xAb6F8f039e282A04062eb0d428d4cAc3803e6631',
    base: '0xbB628dfD52C304261CA2cc61A493FfaBA77EF291'
  };
  const TESTNET_ORDER = ['bsc-testnet', 'base-sepolia'];
  const TESTNETS = {
    'bsc-testnet': {
      id: 'bsc-testnet', family: 'bsc', name: 'BSC Testnet', badgeShort: '🟡 BSC Testnet', badge: '🟡 BSC Testnet (BEP-20)',
      chainId: 97, chainIdHex: '0x61', chainName: 'BSC Testnet (BEP-20)',
      rpc: 'https://data-seed-prebsc-1-s1.bnbchain.org:8545', rpcHost: 'data-seed-prebsc-1-s1.bnbchain.org:8545',
      nativeSymbol: 'tBNB', explorer: 'https://testnet.bscscan.com', explorerName: 'BscScan Testnet',
      faucet: 'https://www.bnbchain.org/en/testnet-faucet', usdc: null, usdcDec: 6,
      gasFeeKey: 'redeemFeeBsc', supportKey: 'tnetSupportBsc', pillKey: 'tnetPillBscFmt', trTitleKey: 'trTitleBsc',
      mainnet: 'bsc-mainnet'
    },
    'base-sepolia': {
      id: 'base-sepolia', family: 'base', name: 'Base Sepolia', badgeShort: '🔵 Base Sepolia', badge: '🔵 Base Sepolia',
      chainId: 84532, chainIdHex: '0x14a34', chainName: 'Base Sepolia Testnet',
      rpc: 'https://sepolia.base.org', rpcHost: 'sepolia.base.org',
      nativeSymbol: 'ETH', explorer: 'https://sepolia.basescan.org', explorerName: 'BaseScan Sepolia',
      faucet: 'https://portal.cdp.coinbase.com/products/faucet',
      usdc: '0x036CbD53842c5426634e7929541eC2318f3dCF7e', usdcDec: 6,
      gasFeeKey: 'redeemFeeBase', supportKey: 'tnetSupportBase', pillKey: 'tnetPillBaseFmt', trTitleKey: 'trTitleBase',
      mainnet: 'base-mainnet'
    }
  };
  const MAINNET_ORDER = ['bsc-mainnet', 'base-mainnet'];
  const MAINNETS = {
    'bsc-mainnet': {
      id: 'bsc-mainnet', family: 'bsc', name: 'BSC Mainnet', badge: '🟡 BSC Mainnet',
      chainId: 56, chainIdHex: '0x38', chainName: 'BNB Smart Chain',
      rpc: 'https://bsc-dataseed.binance.org', nativeSymbol: 'BNB',
      explorer: 'https://bscscan.com', explorerName: 'BscScan',
      stable: { sym: 'USDT', contract: '0x55d398326f99059fF775485246999027B3197955', dec: 18 }
    },
    'base-mainnet': {
      id: 'base-mainnet', family: 'base', name: 'Base Mainnet', badge: '🔵 Base Mainnet',
      chainId: 8453, chainIdHex: '0x2105', chainName: 'Base',
      rpc: 'https://mainnet.base.org', nativeSymbol: 'ETH',
      explorer: 'https://basescan.org', explorerName: 'BaseScan',
      stable: { sym: 'USDC', contract: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', dec: 6 }
    }
  };
  /* coin support per testnet: native | bep20 | erc20 | usdc | bridge | none */
  const COIN_SUPPORT = {
    'bsc-testnet': {
      BTC: 'bep20', ETH: 'bep20', BNB: 'native', SOL: 'bep20', HYPE: 'bridge', XRP: 'bep20', LINK: 'bep20', ZEC: 'bridge',
      ADA: 'bep20', TRX: 'bep20', DOGE: 'bep20', USDC: 'bep20', USDT: 'bep20', CHC: 'bep20'
    },
    'base-sepolia': {
      BTC: 'erc20', ETH: 'native', BNB: 'none', SOL: 'erc20', HYPE: 'none', XRP: 'erc20', LINK: 'erc20', ZEC: 'none',
      ADA: 'erc20', TRX: 'erc20', DOGE: 'erc20', USDC: 'usdc', USDT: 'erc20', CHC: 'erc20'
    }
  };
  CH.TESTNETS = TESTNETS; CH.TESTNET_ORDER = TESTNET_ORDER;
  CH.MAINNETS = MAINNETS; CH.MAINNET_ORDER = MAINNET_ORDER;
  CH.COIN_SUPPORT = COIN_SUPPORT; CH.DEFAULT_TREASURY = DEFAULT_TREASURY;

  /* ---------- state ---------- */
  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function freshDaily() { return { date: todayKey(), c: 0, comboBest: 0, rare: 0, claimed: [false, false, false] }; }

  const state = {
    holds: {}, ups: { scan: 0, magnet: 0, luck: 0 }, found: {},
    stats: { captured: 0, bestCombo: 0, earned: 0 },
    daily: freshDaily(),
    stage: 'gangnam', settings: { bgm: true, sfx: true },
    campaign: null, lastReport: null,
    tab: 'map', airTab: 'live', pkg: 'bronze', campCoin: 'CHC',
    selectedCoinId: null,
    admin: {
      spawnRadius: 150, captureRadius: 45,
      coins: {}, pool: 0,
      limits: {
        day: { on: false, type: 'count', value: 10 },
        week: { on: false, type: 'count', value: 50 },
        month: { on: false, type: 'count', value: 200 }
      },
      sec: { oneWallet: true, kyc: false },
      defaultTestnet: 'bsc-testnet',
      treasury: { bsc: DEFAULT_TREASURY.bsc, base: DEFAULT_TREASURY.base }
    },
    deviceId: '',
    wallet: { address: null, boundAt: 0, device: null },
    limits: { day: null, week: null, month: null },
    poolUsed: 0,
    tx: [],
    /* selected testnet (ch.testnet) + web3 wallet + on-chain/mainnet balance read states */
    testnet: 'bsc-testnet',
    web3: { hasProvider: false, address: null, chainId: null, busy: false, msg: '', bindRes: '', at: 0 },
    onchain: { status: 'idle', testnet: null, address: null, native: null, usdc: null, at: 0, err: '' },
    mainnet: {
      'bsc-mainnet': { status: 'idle', native: '', stable: '', at: 0, err: '' },
      'base-mainnet': { status: 'idle', native: '', stable: '', at: 0, err: '' }
    },
    mnOpen: false,
    /* GPS + demo walk offset (meters east/north from the base point) */
    gps: { on: false, lat: null, lng: null, acc: 0, at: 0, watchId: null },
    walk: { x: 0, y: 0 }
  };
  CH.state = state;

  function loadState() {
    COIN_KEYS.forEach(function (sym) {
      state.holds[sym] = Number(S.get('hold.' + sym, 0)) || 0;
      const f = S.get('found.' + sym, 0);
      if (f) state.found[sym] = f;
    });
    state.ups.scan = clamp(Math.round(Number(S.get('up.scan', 0)) || 0), 0, 5);
    state.ups.magnet = clamp(Math.round(Number(S.get('up.magnet', 0)) || 0), 0, 5);
    state.ups.luck = clamp(Math.round(Number(S.get('up.luck', 0)) || 0), 0, 5);
    state.stats.captured = Number(S.get('stat.captured', 0)) || 0;
    state.stats.bestCombo = Number(S.get('stat.bestcombo', 0)) || 0;
    state.stats.earned = Number(S.get('stat.earned', 0)) || 0;
    const st = S.get('stage', 'gangnam');
    state.stage = STAGE_IDS.indexOf(st) >= 0 ? st : 'gangnam';
    state.settings.bgm = S.get('snd.bgm', true) !== false;
    state.settings.sfx = S.get('snd.sfx', true) !== false;
    const savedLang = S.get('lang', null);
    const navLang = String(navigator.language || 'ko').toLowerCase();
    CH.lang = (savedLang === 'ko' || savedLang === 'en') ? savedLang : (navLang.indexOf('ko') === 0 ? 'ko' : 'en');
    const d = S.get('daily', null);
    if (d && d.date === todayKey()) state.daily = Object.assign(freshDaily(), d);
    else state.daily = freshDaily();
    const tx = S.get('tx', []);
    state.tx = Array.isArray(tx) ? tx : [];
    loadAdmin();
    const savedNet = S.get('testnet', null);
    state.testnet = TESTNETS[savedNet] ? savedNet : state.admin.defaultTestnet;
  }

  /* ---------- admin settings (ch.admin.*) ---------- */
  const LIMIT_PERIODS = ['day', 'week', 'month'];
  function loadAdmin() {
    const A = state.admin;
    const sp = Number(S.get('admin.spawn', 150));
    const cp = Number(S.get('admin.capture', 45));
    A.spawnRadius = clamp(isFinite(sp) && sp > 0 ? sp : 150, 50, 500);
    A.captureRadius = clamp(isFinite(cp) && cp > 0 ? cp : 45, 20, 200);
    if (A.captureRadius > A.spawnRadius) A.captureRadius = A.spawnRadius;
    COIN_KEYS.forEach(function (sym) {
      const av = S.get('admin.coin.' + sym + '.amt', 1);
      const wv = S.get('admin.coin.' + sym + '.w', 1);
      const ov = S.get('admin.coin.' + sym + '.on', true);
      A.coins[sym] = {
        amt: (typeof av === 'number' && isFinite(av) && av > 0) ? clamp(av, 0.1, 20) : 1,
        w: (typeof wv === 'number' && isFinite(wv)) ? clamp(wv, 0, 10) : 1,
        on: ov !== false
      };
    });
    LIMIT_PERIODS.forEach(function (p) {
      const d = S.get('admin.limit.' + p, null);
      if (d && typeof d === 'object') {
        A.limits[p] = {
          on: !!d.on,
          type: (d.type === 'usd' || d.type === 'chc') ? d.type : 'count',
          value: Math.max(0, Number(d.value) || 0)
        };
      }
    });
    const pool = Number(S.get('admin.pool', 0));
    A.pool = (isFinite(pool) && pool > 0) ? pool : 0;
    state.poolUsed = Math.max(0, Number(S.get('pool.used', 0)) || 0);
    LIMIT_PERIODS.forEach(function (p) {
      const rec = S.get('limit.' + p, null);
      state.limits[p] = (rec && typeof rec === 'object') ? rec : null;
    });
    let did = S.get('device.id', null);
    if (typeof did !== 'string' || !did) {
      did = 'DEV-' + Math.random().toString(16).slice(2, 6).toUpperCase() + '-' + Math.random().toString(16).slice(2, 6).toUpperCase();
      S.set('device.id', did);
    }
    state.deviceId = did;
    state.wallet.address = (typeof S.get('wallet.address', null) === 'string' && S.get('wallet.address', null)) || null;
    state.wallet.boundAt = Number(S.get('wallet.boundAt', 0)) || 0;
    state.wallet.device = (typeof S.get('wallet.device', null) === 'string' && S.get('wallet.device', null)) || null;
    A.sec.oneWallet = S.get('admin.sec.oneWallet', true) !== false;
    A.sec.kyc = S.get('admin.sec.kyc', false) === true;
    const savedDefault = S.get('admin.testnet', 'bsc-testnet');
    A.defaultTestnet = TESTNETS[savedDefault] ? savedDefault : 'bsc-testnet';
    const tb = S.get('admin.treasury.bsc', null);
    const ta = S.get('admin.treasury.base', null);
    A.treasury = {
      bsc: (typeof tb === 'string' && /^0x[a-fA-F0-9]{40}$/.test(tb)) ? tb : DEFAULT_TREASURY.bsc,
      base: (typeof ta === 'string' && /^0x[a-fA-F0-9]{40}$/.test(ta)) ? ta : DEFAULT_TREASURY.base
    };
  }
  function saveAdminNum(key, v) { S.set('admin.' + key, v); }
  function adminCoin(sym) { return state.admin.coins[sym] || { amt: 1, w: 1, on: true }; }
  function coinEnabled(sym) { const a = adminCoin(sym); return a.on && a.w > 0; }

  /* ---------- formatting ---------- */
  function fmtInt(n) { return Math.round(n).toLocaleString('en-US'); }
  function fmtUsd(v) {
    v = Number(v) || 0;
    if (v >= 100000) return '$' + Math.round(v).toLocaleString('en-US');
    return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtUsdSmart(v) {
    v = Number(v) || 0;
    if (v > 0 && v < 0.01) return '$' + v.toFixed(4);
    return fmtUsd(v);
  }
  function roundAmt(sym, a) {
    const d = COINS[sym];
    if (d.dec) { const p = Math.pow(10, d.dec); return Math.max(1 / p, Math.round(a * p) / p); }
    return Math.max(1, Math.round(a));
  }
  function fmtAmt(sym, a) {
    a = Number(a) || 0;
    const d = COINS[sym];
    if (d && d.dec) { let s = a.toFixed(d.dec).replace(/0+$/, ''); if (s.slice(-1) === '.') s += '0'; return s; }
    return fmtInt(a);
  }
  function fmtDate(ts) {
    const d = new Date(ts);
    return String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }
  function fmtTime(ts) {
    const d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function totalValue() {
    let v = 0;
    COIN_KEYS.forEach(function (sym) { v += (state.holds[sym] || 0) * COINS[sym].price; });
    return v;
  }
  function heldCount() {
    let n = 0;
    COIN_KEYS.forEach(function (sym) { if ((state.holds[sym] || 0) > 0) n++; });
    return n;
  }
  CH.fmtAmt = fmtAmt;
  CH.fmtUsd = fmtUsd;

  /* ---------- economy ---------- */
  function pickCoinType(rnd) {
    rnd = rnd || Math.random;
    const lv = state.ups.luck;
    const w = {};
    let total = 0;
    COIN_KEYS.forEach(function (k) {
      const a = adminCoin(k);
      if (!a.on || a.w <= 0) return;
      const v = defaultWeight(k, lv) * a.w;
      if (v > 0) { w[k] = v; total += v; }
    });
    if (total <= 0) return null;
    let r = rnd() * total;
    for (const k in w) { r -= w[k]; if (r <= 0) return k; }
    const ks = Object.keys(w);
    return ks.length ? ks[0] : null;
  }
  function rollAmount(sym, mult, rnd) {
    rnd = rnd || Math.random;
    const d = COINS[sym];
    let a = (d.range[0] + (d.range[1] - d.range[0]) * Math.pow(rnd(), 1.3)) * (mult || 1);
    a *= 1 + 0.08 * state.ups.luck;
    a *= adminCoin(sym).amt;
    return roundAmt(sym, a);
  }
  function targetCoinCount() {
    return Math.round(clamp(8 + scanRange(state.ups.scan) * 0.3, 10, 22));
  }

  /* ---------- period limits + campaign pool ---------- */
  function dateKeyNow(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function weekKeyNow(d) {
    d = d || new Date();
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((t - yearStart) / 86400000) + 1) / 7);
    return t.getUTCFullYear() + '-W' + String(week).padStart(2, '0');
  }
  function monthKeyNow(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  const PERIOD_KEY = { day: dateKeyNow, week: weekKeyNow, month: monthKeyNow };
  function ensureLimit(period) {
    const key = PERIOD_KEY[period]();
    let rec = state.limits[period];
    if (!rec || rec.key !== key || typeof rec.n !== 'number') {
      rec = { key: key, n: 0, usd: 0, chc: 0 };
      state.limits[period] = rec;
    }
    return rec;
  }
  function limitUsed(rec, type) {
    if (type === 'usd') return Number(rec.usd) || 0;
    if (type === 'chc') return Number(rec.chc) || 0;
    return Number(rec.n) || 0;
  }
  function fmtLimitVal(type, v) {
    if (type === 'usd') return fmtUsd(v);
    if (type === 'chc') return fmtInt(v) + ' CHC';
    return fmtInt(v) + tr('unitCount');
  }
  function fmtLimitPair(s) {
    if (!s.on || s.value <= 0) return fmtLimitVal(s.type, s.used);
    return fmtLimitVal(s.type, s.used) + ' / ' + fmtLimitVal(s.type, s.value);
  }
  function periodSummary(period) {
    const L = state.admin.limits[period];
    const rec = ensureLimit(period);
    const used = limitUsed(rec, L.type);
    const max = L.value;
    const remaining = Math.max(0, max - used);
    return {
      period: period, on: !!L.on, type: L.type, value: max, used: used, remaining: remaining,
      reached: !!L.on && max > 0 && used >= max,
      pct: (L.on && max > 0) ? clamp(used / max, 0, 1) : 0
    };
  }
  function checkLimits() {
    for (let i = 0; i < LIMIT_PERIODS.length; i++) {
      const s = periodSummary(LIMIT_PERIODS[i]);
      if (s.reached) return s.period;
    }
    return null;
  }
  function canCapture() {
    if (state.admin.pool > 0 && state.poolUsed >= state.admin.pool) {
      toast(tr('poolEmpty'));
      return false;
    }
    const hit = checkLimits();
    if (hit) {
      toast(tr(hit === 'day' ? 'limitDayReached' : hit === 'week' ? 'limitWeekReached' : 'limitMonthReached'));
      return false;
    }
    return true;
  }
  function recordCapture(sym, amt, usdGain) {
    LIMIT_PERIODS.forEach(function (p) {
      const r = ensureLimit(p);
      r.n += 1;
      r.usd = Math.round((r.usd + usdGain) * 100) / 100;
      if (sym === 'CHC') r.chc = Math.round((r.chc + amt) * 100) / 100;
      S.set('limit.' + p, r);
    });
    if (state.admin.pool > 0) {
      state.poolUsed = Math.round((state.poolUsed + usdGain) * 100) / 100;
      S.set('pool.used', state.poolUsed);
    }
  }

  /* ---------- one-person-one-wallet binding ---------- */
  function walletOwnedByOther() {
    return !!(state.wallet.address && state.wallet.device && state.wallet.device !== state.deviceId);
  }
  function walletIsLocked() {
    if (!state.wallet.address) return false;
    return state.admin.sec.oneWallet || walletOwnedByOther();
  }
  function maskAddr(a) { return String(a).slice(0, 6) + '…' + String(a).slice(-4); }
  function bindWallet(raw) {
    const addr = String(raw == null ? '' : raw).trim();
    const msg = $('bindMsg');
    const fail = function (key) {
      if (msg) { msg.textContent = tr(key); msg.hidden = false; }
      CH.Audio.play('deny');
      return false;
    };
    if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) return fail('walletInvalid');
    const lower = addr.toLowerCase();
    const cur = state.wallet.address;
    if (cur && cur.toLowerCase() === lower) return fail('walletSame');
    if (cur && walletOwnedByOther()) return fail('walletOtherDevice');
    if (cur && state.admin.sec.oneWallet) return fail('walletLockedErr');
    const owner = S.get('reg.' + lower, null);
    if (owner && owner !== state.deviceId) return fail('walletAlready');
    if (cur && state.wallet.device === state.deviceId) S.remove('reg.' + cur.toLowerCase());
    state.wallet.address = addr;
    state.wallet.boundAt = Date.now();
    state.wallet.device = state.deviceId;
    S.set('wallet.address', addr);
    S.set('wallet.boundAt', state.wallet.boundAt);
    S.set('wallet.device', state.deviceId);
    S.set('reg.' + lower, state.deviceId);
    toast(tr('walletBoundToast'));
    CH.Audio.play('upgrade');
    renderWalletAll();
    if (!$('adminSheet').hidden) renderAdmin();
    return true;
  }
  function unbindWallet() {
    const cur = state.wallet.address;
    if (cur) S.remove('reg.' + cur.toLowerCase());
    state.wallet.address = null; state.wallet.boundAt = 0; state.wallet.device = null;
    S.remove('wallet.address'); S.remove('wallet.boundAt'); S.remove('wallet.device');
    renderWalletAll();
    if (!$('adminSheet').hidden) renderAdmin();
  }

  /* ========================================================= TESTNETS · WEB3 WALLET · OFFICIAL TREASURY ========================================================= */
  const TINY_WEI = 100000000000000; /* 0.0001 native token */
  function currentTestnet() { return TESTNETS[state.testnet] || TESTNETS['bsc-testnet']; }
  function treasuryFor(netId) {
    const fam = String(netId || '').indexOf('bsc') === 0 ? 'bsc' : 'base';
    const trs = state.admin && state.admin.treasury;
    const v = trs && trs[fam];
    return (typeof v === 'string' && /^0x[a-fA-F0-9]{40}$/.test(v)) ? v : DEFAULT_TREASURY[fam];
  }
  function coinSupport(netId, sym) { const m = COIN_SUPPORT[netId]; return (m && m[sym]) || 'none'; }
  function supportedCoins(netId) { return COIN_KEYS.filter(function (s) { return coinSupport(netId, s) !== 'none'; }); }
  function errCode(e) {
    if (!e) return null;
    if (typeof e.code === 'number') return e.code;
    if (e.data && e.data.originalError && typeof e.data.originalError.code === 'number') return e.data.originalError.code;
    return null;
  }
  function hasEth() {
    try { return typeof window !== 'undefined' && !!window.ethereum && typeof window.ethereum.request === 'function'; } catch (e) { return false; }
  }
  function web3Request(method, params) { return window.ethereum.request({ method: method, params: params || [] }); }
  function pad32(addr) { return String(addr).replace(/^0x/i, '').toLowerCase().padStart(64, '0'); }
  function fmtUnits(hex, dec, maxFrac) {
    try {
      if (!hex || hex === '0x') return '0';
      const v = BigInt(hex);
      const base = 10n ** BigInt(dec);
      const whole = v / base;
      const frac = v % base;
      const digits = maxFrac || 4;
      if (frac === 0n) return whole.toString();
      const scaled = (frac * (10n ** BigInt(digits))) / base;
      const fs = scaled.toString().padStart(digits, '0').replace(/0+$/, '');
      return whole.toString() + (fs ? '.' + fs : '');
    } catch (e) { return '0'; }
  }
  function rpcCall(url, method, params, timeoutMs) {
    const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, timeoutMs || 5000) : null;
    const opts = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: Math.floor(Math.random() * 1e9), method: method, params: params || [] }) };
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(url, opts).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (j) {
      if (j && j.error) throw new Error(j.error.message || 'rpc error');
      return j ? j.result : null;
    }).then(function (r) { if (timer) clearTimeout(timer); return r; }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  function testnetTxHash(seed) {
    let out = '';
    for (let i = 0; i < 8; i++) {
      let y = hashStr(String(seed) + ':' + i) >>> 0;
      y = Math.imul(y ^ (y >>> 16), 0x85ebca6b) >>> 0;
      y = Math.imul(y ^ (y >>> 13), 0xc2b2ae35) >>> 0;
      y = (y ^ (y >>> 16)) >>> 0;
      out += y.toString(16).padStart(8, '0');
    }
    return '0x' + out;
  }
  function fallbackCopy(txt) {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { ta.setSelectionRange(0, txt.length); } catch (e) {}
      const ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
    } catch (e) { return false; }
  }
  function copyText(txt, srcEl) {
    const ok = function () { toast(tr('trCopied')); CH.Audio.play('tap'); };
    const bad = function () {
      /* webview: clipboard API can be blocked (iPhone refuses it). Select the address text so a long-press copies it. */
      try {
        if (srcEl) {
          const scope = (srcEl.parentElement && srcEl.parentElement.parentElement) || srcEl.parentElement || srcEl;
          const target = (srcEl.classList && srcEl.classList.contains('copy-btn'))
            ? scope.querySelector('.tnet-addr, b.mono, input') : srcEl;
          if (target) {
            if (typeof target.select === 'function') target.select();
            else if (window.getSelection && document.createRange) {
              const r = document.createRange(); r.selectNodeContents(target);
              const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
            }
          }
        }
      } catch (e) {}
      toast(tr('trCopyFail'), 3200);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(ok, function () { if (fallbackCopy(txt)) ok(); else bad(); });
        return;
      }
    } catch (e) {}
    if (fallbackCopy(txt)) ok(); else bad();
  }

  function chainParams(t) {
    return {
      chainId: t.chainIdHex, chainName: t.chainName,
      nativeCurrency: { name: t.nativeSymbol, symbol: t.nativeSymbol, decimals: 18 },
      rpcUrls: [t.rpc], blockExplorerUrls: [t.explorer]
    };
  }
  function switchChainForTestnet(netId) {
    const t = TESTNETS[netId];
    if (!hasEth() || !t) return Promise.resolve({ ok: false, reason: 'noprovider' });
    return web3Request('wallet_switchEthereumChain', [{ chainId: t.chainIdHex }]).then(function () {
      state.web3.chainId = t.chainId;
      return { ok: true, added: false };
    }, function (e) {
      if (errCode(e) === 4902) {
        return web3Request('wallet_addEthereumChain', [chainParams(t)]).then(function () {
          return web3Request('wallet_switchEthereumChain', [{ chainId: t.chainIdHex }]);
        }).then(function () {
          state.web3.chainId = t.chainId;
          return { ok: true, added: true };
        }, function (e2) {
          return { ok: false, reason: errCode(e2) === 4001 ? 'rejected' : 'error' };
        });
      }
      return { ok: false, reason: errCode(e) === 4001 ? 'rejected' : 'error' };
    });
  }

  function connectWeb3() {
    if (state.web3.busy) return Promise.resolve(false);
    if (!hasEth()) {
      state.web3.msg = 'noprovider';
      renderWalletCard();
      toast(tr('web3NoProvider')); CH.Audio.play('deny');
      return Promise.resolve(false);
    }
    state.web3.busy = true; state.web3.msg = ''; state.web3.bindRes = '';
    renderWalletCard();
    return web3Request('eth_requestAccounts').then(function (accs) {
      const addr = (Array.isArray(accs) && accs[0]) ? String(accs[0]) : '';
      if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
        state.web3.busy = false; state.web3.msg = 'noaccount';
        renderWalletCard(); CH.Audio.play('deny');
        return false;
      }
      state.web3.address = addr; state.web3.at = Date.now(); state.web3.hasProvider = true;
      const t = currentTestnet();
      return switchChainForTestnet(t.id).then(function (sw) {
        state.web3.msg = sw.ok ? (sw.added ? 'added' : 'switched') : (sw.reason === 'rejected' ? 'chainrejected' : 'chainerror');
        if (!state.wallet.address) {
          const ok = bindWallet(addr);
          state.web3.bindRes = ok ? 'bound' : 'bindfail';
        } else if (state.wallet.address.toLowerCase() === addr.toLowerCase()) {
          state.web3.bindRes = 'same';
        } else {
          state.web3.bindRes = 'diff';
        }
        state.web3.busy = false;
        try {
          web3Request('eth_chainId').then(function (cid) {
            const n = parseInt(cid, 16);
            if (isFinite(n)) { state.web3.chainId = n; renderWalletCard(); }
          }, function () {});
        } catch (e) {}
        renderWalletAll();
        toast(tr('web3ConnectedToast', { addr: maskAddr(addr) }));
        CH.Audio.play('upgrade');
        refreshOnchain();
        return true;
      });
    }).catch(function (e) {
      state.web3.busy = false;
      state.web3.msg = errCode(e) === 4001 ? 'rejected' : 'error';
      renderWalletCard();
      CH.Audio.play('deny');
      return false;
    });
  }
  function disconnectWeb3() {
    state.web3.address = null; state.web3.chainId = null; state.web3.msg = ''; state.web3.bindRes = ''; state.web3.busy = false;
    state.onchain = { status: hasEth() ? 'needconnect' : 'noprovider', testnet: state.testnet, address: null, native: null, usdc: null, at: 0, err: '' };
    renderWalletCard();
    toast(tr('web3DisconnectedToast'));
    CH.Audio.play('tap');
  }
  function refreshOnchain() {
    const t = currentTestnet();
    if (!hasEth()) {
      state.onchain = { status: 'noprovider', testnet: t.id, address: null, native: null, usdc: null, at: 0, err: '' };
      renderWalletCard();
      return Promise.resolve();
    }
    if (!state.web3.address) {
      state.onchain = { status: 'needconnect', testnet: t.id, address: null, native: null, usdc: null, at: 0, err: '' };
      renderWalletCard();
      return Promise.resolve();
    }
    const addr = state.web3.address;
    state.onchain = { status: 'loading', testnet: t.id, address: addr, native: null, usdc: null, at: Date.now(), err: '' };
    renderWalletCard();
    const jobs = [rpcCall(t.rpc, 'eth_getBalance', [addr, 'latest'], 5000)];
    if (t.usdc) jobs.push(rpcCall(t.rpc, 'eth_call', [{ to: t.usdc, data: '0x70a08231' + pad32(addr) }, 'latest'], 5000));
    else jobs.push(Promise.resolve(null));
    return Promise.all(jobs).then(function (res) {
      if (state.onchain.address !== addr || state.onchain.testnet !== t.id) return;
      state.onchain.native = fmtUnits(res[0], 18, 4);
      state.onchain.usdc = res[1] != null ? fmtUnits(res[1], t.usdcDec || 6, 4) : null;
      state.onchain.status = 'ok';
      state.onchain.at = Date.now();
      renderWalletCard();
    }).catch(function (e) {
      if (state.onchain.address !== addr || state.onchain.testnet !== t.id) return;
      state.onchain.status = 'offline';
      state.onchain.err = String((e && e.message) || e || 'offline');
      state.onchain.at = Date.now();
      renderWalletCard();
    });
  }
  function initWeb3() {
    state.web3.hasProvider = hasEth();
    if (!hasEth()) {
      state.onchain = { status: 'noprovider', testnet: state.testnet, address: null, native: null, usdc: null, at: 0, err: '' };
      return;
    }
    try {
      if (typeof window.ethereum.on === 'function') {
        window.ethereum.on('accountsChanged', function (accs) {
          try {
            const a = (Array.isArray(accs) && accs[0]) ? String(accs[0]) : null;
            state.web3.address = a; state.web3.at = Date.now();
            if (a) refreshOnchain();
            else {
              state.onchain = { status: 'needconnect', testnet: state.testnet, address: null, native: null, usdc: null, at: 0, err: '' };
              renderWalletCard();
            }
          } catch (e) {}
        });
        window.ethereum.on('chainChanged', function (cid) {
          try { const n = parseInt(cid, 16); if (isFinite(n)) state.web3.chainId = n; renderWalletCard(); } catch (e) {}
        });
      }
    } catch (e) {}
    let p;
    try { p = web3Request('eth_accounts'); } catch (e) { p = null; }
    if (!p || typeof p.then !== 'function') return;
    p.then(function (accs) {
      const a = (Array.isArray(accs) && accs[0]) ? String(accs[0]) : null;
      if (a) {
        state.web3.address = a; state.web3.at = Date.now();
        return web3Request('eth_chainId').then(function (cid) {
          const n = parseInt(cid, 16);
          if (isFinite(n)) state.web3.chainId = n;
        }, function () {});
      }
      state.onchain = { status: 'needconnect', testnet: state.testnet, address: null, native: null, usdc: null, at: 0, err: '' };
      renderWalletCard();
    }).then(function () {
      if (state.web3.address) { renderWalletCard(); refreshOnchain(); }
    }).catch(function () {});
  }
  function setTestnet(id, silent) {
    if (!TESTNETS[id]) return false;
    const changed = state.testnet !== id;
    state.testnet = id;
    S.set('testnet', id);
    if (state.web3.address && hasEth()) {
      switchChainForTestnet(id).then(function (sw) {
        state.web3.msg = sw.ok ? (sw.added ? 'added' : 'switched') : (sw.reason === 'rejected' ? 'chainrejected' : 'chainerror');
        renderWalletCard();
        return refreshOnchain();
      }).catch(function () { renderWalletCard(); });
    } else {
      state.onchain = { status: hasEth() ? 'needconnect' : 'noprovider', testnet: id, address: null, native: null, usdc: null, at: 0, err: '' };
    }
    renderTestnetCard(); renderWalletCard();
    if (changed && !silent) toast(tr('web3SwitchedToast', { net: TESTNETS[id].badge }));
    if (!silent) CH.Audio.play('tap');
    return true;
  }
  function mainnetOutText(id) {
    const m = MAINNETS[id];
    const rec = (state.mainnet && state.mainnet[id]) || { status: 'idle' };
    switch (rec.status) {
      case 'loading': return tr('mnLoading');
      case 'ok': return tr('mnBalFmt', { native: rec.native + ' ' + m.nativeSymbol, stable: rec.stable + ' ' + m.stable.sym });
      case 'offline': return tr('mnOffline');
      case 'needconnect': return tr('mnNeedConnect');
      case 'noprovider': return tr('mnNoProvider');
      default: return tr('mnIdle');
    }
  }
  function updateMainnetRow(id) {
    const out = $('mnOut-' + id), btn = $('mnBtn-' + id);
    if (!out) return;
    const rec = state.mainnet[id] || { status: 'idle' };
    out.textContent = mainnetOutText(id);
    out.className = 'mn-out' + (rec.status === 'ok' ? ' ok' : rec.status === 'offline' ? ' err' : '');
    if (btn) { btn.disabled = rec.status === 'loading'; btn.textContent = rec.status === 'loading' ? tr('mnChecking') : tr('mnCheck'); }
  }
  function checkMainnet(id) {
    const m = MAINNETS[id];
    if (!m) return Promise.resolve();
    const rec = state.mainnet[id];
    if (!hasEth()) {
      rec.status = 'noprovider'; updateMainnetRow(id);
      toast(tr('mnNoProvider'));
      return Promise.resolve();
    }
    if (!state.web3.address) {
      rec.status = 'needconnect'; updateMainnetRow(id);
      toast(tr('mnNeedConnect'));
      return Promise.resolve();
    }
    rec.status = 'loading'; rec.native = ''; rec.stable = '';
    updateMainnetRow(id);
    const addr = treasuryFor(id);
    const callData = '0x70a08231' + pad32(addr);
    return Promise.all([
      rpcCall(m.rpc, 'eth_getBalance', [addr, 'latest'], 6000),
      rpcCall(m.rpc, 'eth_call', [{ to: m.stable.contract, data: callData }, 'latest'], 6000)
    ]).then(function (res) {
      rec.native = fmtUnits(res[0], 18, 5);
      rec.stable = fmtUnits(res[1], m.stable.dec, 2);
      rec.status = 'ok'; rec.at = Date.now();
      if (state.mainnet[id] === rec) updateMainnetRow(id);
    }).catch(function (e) {
      rec.status = 'offline'; rec.err = String((e && e.message) || e || 'offline'); rec.at = Date.now();
      if (state.mainnet[id] === rec) updateMainnetRow(id);
    });
  }
  function testnetCardHtml() {
    const t = currentTestnet();
    const tpl = treasuryFor(t.id);
    const mnet = MAINNETS[t.mainnet];
    let h = '<div class="wcard tnet-card" id="tnetCard">';
    h += '<div class="wcard-head"><h3>' + esc(tr('tnetTitle')) + '</h3><span class="pill gold mono" id="tnetChainPill">' + esc(tr('tnetChainFmt', { id: t.chainId, hex: t.chainIdHex })) + '</span></div>';
    h += '<div class="tnet-seg" role="tablist" aria-label="' + esc(tr('tnetTitle')) + '">' + TESTNET_ORDER.map(function (id) {
      const x = TESTNETS[id], on = id === t.id;
      return '<button type="button" class="' + (on ? 'on' : '') + '" data-testnet="' + id + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">' +
        '<span>' + esc(x.badgeShort) + '</span><small>' + esc(tr(id === 'bsc-testnet' ? 'tnetBscTabSub' : 'tnetBaseTabSub')) + '</small></button>';
    }).join('') + '</div>';
    h += '<div class="tnet-meta">' +
      '<div class="tnet-row"><small>' + esc(tr('tnetGas')) + '</small><b id="tnetGas">' + esc(t.nativeSymbol) + '</b></div>' +
      '<div class="tnet-row"><small>Chain ID</small><b class="mono" id="tnetChainId">' + esc(t.chainId + ' · ' + t.chainIdHex) + '</b></div>' +
      '<div class="tnet-row"><small>RPC</small><b class="mono" id="tnetRpc">' + esc(t.rpc) + '</b></div>' +
      (t.usdc ? '<div class="tnet-row"><small>USDC</small><b class="mono" id="tnetUsdc">' + esc(t.usdc) + '</b></div>' : '') +
      '</div>';
    h += '<p class="tnet-support" id="tnetSupport">' + esc(tr(t.supportKey)) + '</p>';
    h += '<div class="tnet-links">' +
      '<a class="tnet-link" id="tnetExplorerLink" href="' + esc(t.explorer) + '" target="_blank" rel="noopener noreferrer">' + esc(t.explorerName) + ' ↗</a>' +
      '<a class="tnet-link" id="tnetFaucetLink" href="' + esc(t.faucet) + '" target="_blank" rel="noopener noreferrer">' + esc(tr('tnetFaucet')) + '</a>' +
      '</div>';
    h += '<div class="tnet-treasury">' +
      '<div class="tt-head"><small>' + esc(tr(t.trTitleKey)) + '</small><button type="button" class="copy-btn" data-copy="' + esc(tpl) + '">' + esc(tr('trCopy')) + '</button></div>' +
      '<b class="mono tnet-addr" id="treasuryAddr">' + esc(tpl) + '</b>' +
      '<div class="tnet-links">' +
      '<a class="tnet-link" id="tnetTreasuryTestLink" href="' + esc(t.explorer + '/address/' + tpl) + '" target="_blank" rel="noopener noreferrer">' + esc(t.explorerName) + ' ↗</a>' +
      '<a class="tnet-link" id="tnetTreasuryMainLink" href="' + esc(mnet.explorer + '/address/' + tpl) + '" target="_blank" rel="noopener noreferrer">' + esc(mnet.explorerName) + ' ↗</a>' +
      '</div>' +
      '<p class="bind-note">' + esc(tr('trNotice')) + '</p>' +
      '<p class="bind-note">' + esc(tr('trTestnetNote')) + '</p>' +
      '</div>';
    h += '<details class="tnet-mainnet"' + (state.mnOpen ? ' open' : '') + '><summary>' + esc(tr('mnSummary')) + '</summary>';
    MAINNET_ORDER.forEach(function (id) {
      const m = MAINNETS[id];
      const addrUrl = m.explorer + '/address/' + treasuryFor(id);
      const st = state.mainnet[id] ? state.mainnet[id].status : 'idle';
      h += '<div class="mn-row" id="mnRow-' + id + '">' +
        '<div class="mn-t"><b>' + esc(m.badge) + '</b><small>' + esc('Chain ' + m.chainId + ' · ' + tr(id === 'bsc-mainnet' ? 'mnBscSub' : 'mnBaseSub')) + '</small></div>' +
        '<div class="mn-a">' +
        '<a class="tnet-link" id="mnLink-' + id + '" href="' + esc(addrUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(m.explorerName) + ' ↗</a>' +
        '<button type="button" class="mn-btn" id="mnBtn-' + id + '" data-mainnet-check="' + id + '"' + (st === 'loading' ? ' disabled' : '') + '>' + esc(st === 'loading' ? tr('mnChecking') : tr('mnCheck')) + '</button>' +
        '</div>' +
        '<small class="mn-out' + (st === 'ok' ? ' ok' : st === 'offline' ? ' err' : '') + '" id="mnOut-' + id + '">' + esc(mainnetOutText(id)) + '</small>' +
        '</div>';
    });
    h += '<p class="bind-note">' + esc(tr('mnNote')) + '</p></details>';
    h += '</div>';
    return h;
  }
  function renderTestnetCard() {
    const box = $('testnetCard');
    if (!box) return;
    box.innerHTML = testnetCardHtml();
  }

  /* ---------- daily ---------- */
  function ensureDaily() {
    if (!state.daily || state.daily.date !== todayKey()) {
      state.daily = freshDaily();
      S.set('daily', state.daily);
    }
  }

  /* ========================================================= FIELD ========================================================= */
  const field = {
    center: { lat: STAGE_CENTER.gangnam.lat, lng: STAGE_CENTER.gangnam.lng },
    user: { lat: STAGE_CENTER.gangnam.lat, lng: STAGE_CENTER.gangnam.lng },
    userRel: { x: 0, y: 0 },
    coins: [],
    captureRadius: 45,
    spawnRadius: 150,
    epochKey: null,
    nextId: 1,
    heading: 0,
    bearingTo: function (c) { return bearingDeg(field.user.lat, field.user.lng, c.lat, c.lng); },
    distTo: function (c) { return haversine(field.user.lat, field.user.lng, c.lat, c.lng); }
  };
  CH.field = field;

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(seed) {
    let s = seed >>> 0;
    return function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function computeBase() {
    if (state.gps.on && state.gps.lat != null) return { lat: state.gps.lat, lng: state.gps.lng };
    return STAGE_CENTER[state.stage];
  }
  function currentEpochKey(base) {
    if (state.gps.on && state.gps.lat != null) {
      return 'gps:' + Math.round(base.lat * 200) + ':' + Math.round(base.lng * 200);
    }
    return 'stage:' + state.stage;
  }
  function setCoinGeometry(c) {
    const lat0 = field.center.lat, lng0 = field.center.lng;
    c.x = (c.lng - lng0) * 111320 * Math.cos(lat0 * D2R);
    c.y = (c.lat - lat0) * 111320;
    c.dist = field.distTo(c);
    c.bearing = field.bearingTo(c);
    c.price = COINS[c.sym].price;
  }
  function refreshField() {
    const base = computeBase();
    const cosLat = Math.cos(base.lat * D2R) || 1;
    const userLat = base.lat + state.walk.y / 111320;
    const userLng = base.lng + state.walk.x / (111320 * cosLat);
    field.user = { lat: userLat, lng: userLng };
    const cLat = field.center.lat;
    field.userRel = {
      x: (userLng - field.center.lng) * 111320 * Math.cos(cLat * D2R),
      y: (userLat - field.center.lat) * 111320
    };
    field.captureRadius = state.admin.captureRadius;
    field.spawnRadius = state.admin.spawnRadius;
    const now = Date.now();
    field.coins = field.coins.filter(function (c) { return c.kind !== 'capsule' || (c.ttl && c.ttl > now); });
    for (let i = 0; i < field.coins.length; i++) setCoinGeometry(field.coins[i]);
    field.coins.sort(function (a, b) { return a.dist - b.dist; });
    field.heading = arView ? arView.getHeading() : 0;
  }
  function makeCoin(sym, lat, lng, amount, kind, extra) {
    const c = Object.assign({
      id: 'c' + (field.nextId++), sym: sym, amount: amount, lat: lat, lng: lng,
      kind: kind || 'coin', phase: Math.random() * TAU, born: Date.now()
    }, extra || {});
    setCoinGeometry(c);
    return c;
  }
  function generateField(centerLat, centerLng, key) {
    const rnd = mulberry32(hashStr(key));
    field.center = { lat: centerLat, lng: centerLng };
    field.coins = [];
    const n = targetCoinCount();
    const spawnR = state.admin.spawnRadius, capR = state.admin.captureRadius;
    const capCount = Math.max(3, Math.round(n * 0.34));
    const nearMax = Math.max(6, Math.min(capR, 45) - 2);
    for (let i = 0; i < n; i++) {
      const sym = pickCoinType(rnd);
      if (!sym) continue;
      let dist, brg;
      if (i < capCount) {
        dist = 4 + rnd() * Math.max(2, nearMax - 4);
        brg = (i * (360 / capCount) + (rnd() - 0.5) * 18) % 360;
      } else {
        dist = Math.min(spawnR, Math.max(capR + 4, 14 + rnd() * Math.max(20, spawnR - 14)));
        brg = rnd() * 360;
      }
      const ll = movePoint(centerLat, centerLng, dist, brg);
      const amount = rollAmount(sym, 1, rnd);
      field.coins.push(makeCoin(sym, ll.lat, ll.lng, amount, 'coin', { phase: rnd() * TAU }));
    }
  }
  function addRandomCoin(near) {
    const rnd = Math.random;
    const sym = pickCoinType(rnd);
    if (!sym) return;
    const base = computeBase();
    const capR = state.admin.captureRadius, spawnR = state.admin.spawnRadius;
    let dist, brg = rnd() * 360;
    if (near) dist = 4 + rnd() * Math.max(2, Math.min(capR, 45) - 6);
    else dist = Math.min(spawnR, Math.max(capR + 4, 14 + rnd() * Math.max(20, spawnR - 14)));
    const ll = movePoint(field.center.lat, field.center.lng, dist, brg);
    field.coins.push(makeCoin(sym, ll.lat, ll.lng, rollAmount(sym, 1, rnd), 'coin', {}));
    refreshField();
  }
  function topUpField() {
    const target = targetCoinCount();
    let guard = 0;
    while (field.coins.filter(function (c) { return c.kind === 'coin'; }).length < target && guard++ < 30) addRandomCoin(false);
  }
  function ensureField(force) {
    const base = computeBase();
    const key = currentEpochKey(base);
    if (force || key !== field.epochKey) {
      field.epochKey = key;
      state.walk = { x: 0, y: 0 };
      generateField(base.lat, base.lng, key);
      if (state.campaign && state.campaign.sym) spawnCapsules(state.campaign.sym, state.campaign.amountEach, state.campaign.total - state.campaign.caught, state.campaign.ends);
    } else {
      topUpField();
    }
    refreshField();
  }
  function nearestCoin() {
    let best = null;
    for (let i = 0; i < field.coins.length; i++) if (!best || field.coins[i].dist < best.dist) best = field.coins[i];
    return best;
  }
  function coinById(id) {
    for (let i = 0; i < field.coins.length; i++) if (field.coins[i].id === id) return field.coins[i];
    return null;
  }

  /* ---------- capture ---------- */
  let respawnTimer = null;
  function scheduleRespawn() {
    if (respawnTimer) clearTimeout(respawnTimer);
    const key = field.epochKey;
    respawnTimer = setTimeout(function () {
      respawnTimer = null;
      if (key !== field.epochKey) return;
      if (field.coins.filter(function (c) { return c.kind === 'coin'; }).length < targetCoinCount()) {
        addRandomCoin(true);
        updateMapSummary();
      }
    }, 9000);
  }
  function tryCapture(coin) {
    if (!coin) return null;
    if (!canCapture()) { CH.Audio.play('deny'); return null; }
    const def = COINS[coin.sym];
    const nearBonus = coin.dist <= 10 ? 1.5 : 1;
    const amt = roundAmt(coin.sym, coin.amount * nearBonus);
    const usd = Math.round(amt * def.price * 100) / 100;
    state.holds[coin.sym] = (state.holds[coin.sym] || 0) + amt;
    S.set('hold.' + coin.sym, state.holds[coin.sym]);
    if (!state.found[coin.sym]) { state.found[coin.sym] = Date.now(); S.set('found.' + coin.sym, state.found[coin.sym]); }
    state.stats.captured += 1;
    state.stats.earned = Math.round((state.stats.earned + usd) * 100) / 100;
    S.set('stat.captured', state.stats.captured);
    S.set('stat.earned', state.stats.earned);
    ensureDaily();
    state.daily.c += 1;
    if (def.rare) state.daily.rare += 1;
    S.set('daily', state.daily);
    recordCapture(coin.sym, amt, usd);
    const isCap = coin.kind === 'capsule';
    if (isCap && state.campaign) {
      state.campaign.caught += 1;
      state.campaign.dropped = Math.round((state.campaign.dropped + amt) * 1000000) / 1000000;
    }
    field.coins = field.coins.filter(function (c) { return c.id !== coin.id; });
    if (state.selectedCoinId === coin.id) { state.selectedCoinId = null; hideMapCard(); }
    if (arView && arView.targetId === coin.id) arView.setTarget(null);
    if (!isCap) scheduleRespawn();
    else if (state.campaign && state.campaign.caught >= state.campaign.total) setTimeout(endCampaign, 650);
    // feedback
    try { if (navigator.vibrate) navigator.vibrate(isCap ? [18, 28, 36] : 22); } catch (e) {}
    CH.Audio.play(isCap ? 'capsule' : (def.rare ? 'rare' : 'coin'), 1);
    walletDirty = true;
    if (state.tab === 'wallet') renderWalletAll();
    updateMapSummary();
    if (state.tab === 'map') updateMapCard();
    if (!$('adminSheet').hidden) updateAdminLiveValues();
    if (state.airTab === 'b2b' && state.campaign && state.tab === 'air') renderB2B();
    return { amt: amt, usd: usd, nearBonus: nearBonus > 1, isCap: isCap };
  }

  /* ---------- campaign capsules ---------- */
  function spawnCapsules(sym, each, n, ends) {
    const capR = Math.max(12, Math.min(state.admin.captureRadius, 45));
    for (let i = 0; i < n; i++) {
      const dist = 6 + Math.random() * Math.max(4, capR - 8);
      const brg = (i * (360 / Math.max(1, n)) + Math.random() * 30) % 360;
      const ll = movePoint(field.user.lat, field.user.lng, dist, brg);
      field.coins.push(makeCoin(sym, ll.lat, ll.lng, each, 'capsule', { ttl: ends, phase: Math.random() * TAU }));
    }
    refreshField();
  }
  function launchCampaign() {
    if (state.campaign) { toast(tr('campLiveFmt', { s: Math.max(0, Math.ceil((state.campaign.ends - Date.now()) / 1000)) })); return; }
    const pkg = PKGS.find(function (x) { return x.id === state.pkg; }) || PKGS[1];
    const sym = state.campCoin;
    if (!coinEnabled(sym) || adminCoin(sym).w <= 0) { toast(tr('adminColOn') + ' OFF'); return; }
    refreshField();
    const each = roundAmt(sym, CAP_BASE[sym] * pkg.mult * adminCoin(sym).amt);
    const dur = pkg.dur;
    state.campaign = {
      pkg: pkg.id, sym: sym, total: pkg.caps, caught: 0, dropped: 0,
      start: Date.now(), ends: Date.now() + dur * 1000, dur: dur,
      hunters: 800 + Math.floor(Math.random() * 1800), amountEach: each
    };
    spawnCapsules(sym, each, pkg.caps, state.campaign.ends);
    CH.Audio.play('ping');
    renderB2B();
    updateMapSummary();
    toast(tr('campSpawnToast'));
  }
  function endCampaign() {
    const c = state.campaign;
    if (!c) return;
    state.campaign = null;
    state.lastReport = Object.assign({}, c, { finishedAt: Date.now() });
    field.coins = field.coins.filter(function (x) { return x.kind !== 'capsule'; });
    refreshField();
    CH.Audio.play('ping');
    toast(tr('campEndToast'));
    if (state.tab === 'air' && state.airTab === 'b2b') renderB2B();
    updateMapSummary();
  }

  /* ========================================================= UI HELPERS ========================================================= */
  let toastTimer = null;
  function toast(msg, ms) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('on-ar', !!(state.tab === 'ar' && $('view-ar') && !$('view-ar').hidden));
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2200);
  }
  function haptic(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {} }

  const ICON = {
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
    unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.6-1.6"/></svg>',
    redeem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15.5V4.5M7.5 8.5 12 4l4.5 4.5"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4.5v13M3.5 8 7 4.5 10.5 8M17 19.5v-13M13.5 16 17 19.5l3.5-3.5"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v11M7.5 11.5 12 16l4.5-4.5"/><path d="M5 19.5h14"/></svg>',
    inn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V8M7.5 12.5 12 8l4.5 4.5"/><path d="M5 4.5h14"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9.5 5.5 6.5 6.5-6.5 6.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'
  };

  /* ========================================================= NAVIGATION ========================================================= */
  let mapView = null, arView = null;
  let walletDirty = true;

  function switchTab(tab, silent) {
    if (tab !== 'map' && tab !== 'ar' && tab !== 'wallet' && tab !== 'air') tab = 'map';
    state.tab = tab;
    ['map', 'ar', 'wallet', 'air'].forEach(function (t) {
      const v = $('view-' + t);
      if (v) v.hidden = (t !== tab);
    });
    document.querySelectorAll('#tabbar .tab').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-tab') === tab);
    });
    if (tab === 'map') {
      if (mapView) { mapView.setActive(true); mapView.resize(); }
      refreshField();
      updateMapSummary();
      updateMapCard();
    } else if (mapView) {
      mapView.setActive(false);
    }
    if (tab === 'ar') {
      refreshField();
      if (arView) {
        arView.setActive(true);
        // choose target: selected map coin, else nearest
        let target = state.selectedCoinId ? coinById(state.selectedCoinId) : null;
        if (!target) target = nearestCoin();
        if (target) {
          arView.setTarget(target.id);
          if (!arView.camOn) arView.faceNearest(target);
        }
        if (!arView.started) $('arStart').hidden = false;
      }
    } else if (arView) {
      arView.setActive(false);
    }
    if (tab === 'wallet' && (walletDirty || silent)) { walletDirty = false; renderWalletAll(); }
    if (tab === 'air') {
      if (state.airTab === 'live') renderLive(); else renderB2B();
    }
    if (!silent) CH.Audio.play('tap');
  }
  CH.switchTab = switchTab;

  /* ========================================================= MAP UI ========================================================= */
  function renderStagePills() {
    const box = $('mapStages');
    if (!box) return;
    const cur = state.gps.on ? 'gps' : state.stage;
    let h = '';
    STAGE_IDS.forEach(function (id) {
      h += '<button type="button" class="stage-pill' + (cur === id ? ' on' : '') + '" data-stage="' + id + '" role="radio" aria-checked="' + (cur === id) + '">' + esc(tr('st_' + id)) + '</button>';
    });
    h += '<button type="button" class="stage-pill' + (cur === 'gps' ? ' on' : '') + '" data-stage="gps" role="radio" aria-checked="' + (cur === 'gps') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="8"/><path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22"/></svg>' + esc(tr('st_gps')) + '</button>';
    box.innerHTML = h;
    // keep the active pill in view
    const on = box.querySelector('.on');
    if (on && on.scrollIntoView) { try { on.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} }
  }

  function updateGpsChip() {
    const chip = $('mapGpsChip');
    const wrap = $('view-map');
    if (state.gps.on && state.gps.lat != null) {
      chip.hidden = false;
      wrap.classList.add('gps-on');
      $('gpsChipTxt').textContent = 'GPS ±' + Math.round(state.gps.acc || 0) + 'm · ' + state.gps.lat.toFixed(4) + ', ' + state.gps.lng.toFixed(4);
      $('mapGps').classList.add('on');
    } else {
      chip.hidden = true;
      wrap.classList.remove('gps-on');
      $('mapGps').classList.remove('on');
    }
  }

  function updateMapSummary() {
    const el = $('mapSummary');
    if (!el) return;
    const near = nearestCoin();
    if (!near) { el.innerHTML = '<span>' + esc(tr('mapNone')) + '</span>'; return; }
    el.innerHTML = '<img src="' + COINS[near.sym].src + '" alt=""><span>' + esc(tr('mapNearestLabel')) + ' <b>' + esc(near.sym) + '</b> · ' + Math.round(near.dist) + 'm</span><span>·</span><span>' + esc(tr('mapNearbyFmt', { n: field.coins.length })) + '</span>';
  }

  function onMapSelect(coin) {
    if (!coin) {
      state.selectedCoinId = null;
      if (mapView) mapView.selectedId = null;
      hideMapCard();
      return;
    }
    refreshField();
    const c = coinById(coin.id);
    if (!c) return;
    state.selectedCoinId = c.id;
    if (mapView) mapView.selectedId = c.id;
    updateMapCard();
    CH.Audio.play('tap');
  }
  function hideMapCard() {
    const el = $('mapCard');
    if (el) el.hidden = true;
  }
  function updateMapCard() {
    const el = $('mapCard');
    if (!el) return;
    if (!state.selectedCoinId) { el.hidden = true; return; }
    const c = coinById(state.selectedCoinId);
    if (!c) { state.selectedCoinId = null; el.hidden = true; if (mapView) mapView.selectedId = null; return; }
    el.hidden = false;
    $('mcImg').src = COINS[c.sym].src;
    $('mcName').textContent = tr('cn_' + c.sym) || c.sym;
    $('mcSym').textContent = c.sym + ' · ' + (c.kind === 'capsule' ? tr('mapSponsor') : tr('rarity_' + COINS[c.sym].rarity));
    const d = Math.round(c.dist);
    const de = $('mcDist');
    de.textContent = d + 'm';
    de.classList.toggle('near', c.dist <= 10);
    $('mcAmt').textContent = fmtAmt(c.sym, c.amount);
    $('mcUsd').textContent = fmtUsdSmart(c.amount * c.price);
    $('mcNear').textContent = c.dist <= 10 ? '×1.5' : '—';
  }

  function setStage(id) {
    if (id === 'gps') { requestGps(); return; }
    stopGpsWatch();
    state.gps.on = false;
    state.stage = id;
    S.set('stage', id);
    state.walk = { x: 0, y: 0 };
    state.selectedCoinId = null;
    hideMapCard();
    if (mapView) { mapView.setStage(id); mapView.selectedId = null; }
    ensureField(true);
    if (mapView) { mapView.recenter(); mapView.resize(); }
    renderStagePills();
    updateGpsChip();
    updateMapSummary();
    CH.Audio.play('tap');
    if (state.tab === 'ar' && arView) {
      const near = nearestCoin();
      if (near) { arView.setTarget(near.id); arView.faceNearest(near); }
    }
  }

  function stopGpsWatch() {
    if (state.gps.watchId != null && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(state.gps.watchId); } catch (e) {}
    }
    state.gps.watchId = null;
  }
  function requestGps() {
    if (!navigator.geolocation) { toast(tr('gpsUnsupported')); return; }
    toast(tr('gpsAsking'), 2600);
    navigator.geolocation.getCurrentPosition(function (pos) {
      const c = pos.coords;
      state.gps.on = true;
      state.gps.lat = c.latitude; state.gps.lng = c.longitude;
      state.gps.acc = Math.round(c.accuracy || 0); state.gps.at = Date.now();
      state.walk = { x: 0, y: 0 };
      state.selectedCoinId = null; hideMapCard();
      const prevKey = field.epochKey;
      ensureField(false);
      if (field.epochKey !== prevKey && mapView) mapView.setStage('gps');
      if (mapView) { mapView.selectedId = null; mapView.recenter(); mapView.resize(); }
      renderStagePills();
      updateGpsChip();
      updateMapSummary();
      refreshField();
      toast(tr('gpsNoteOk'), 2600);
      CH.Audio.play('ping');
      if (state.gps.watchId == null && navigator.geolocation.watchPosition) {
        state.gps.watchId = navigator.geolocation.watchPosition(onGpsWatch, function () {}, { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 });
      }
      if (state.tab === 'ar' && arView) { const n = nearestCoin(); if (n) { arView.setTarget(n.id); arView.faceNearest(n); } }
    }, function (err) {
      const k = err && err.code === 1 ? 'gpsDenied' : err && err.code === 3 ? 'gpsTimeout' : 'gpsUnavailable';
      toast(tr(k), 2600);
      CH.Audio.play('deny');
      renderStagePills();
    }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 0 });
  }
  function onGpsWatch(pos) {
    if (!state.gps.on) return;
    const c = pos.coords;
    const prevKey = field.epochKey;
    state.gps.lat = c.latitude; state.gps.lng = c.longitude;
    state.gps.acc = Math.round(c.accuracy || 0); state.gps.at = Date.now();
    ensureField(false);
    if (field.epochKey !== prevKey) {
      toast(tr('gpsNewArea'));
      if (mapView) { mapView.setStage('gps'); mapView.recenter(); }
      if (state.tab === 'ar' && arView) { const n = nearestCoin(); if (n) { arView.setTarget(n.id); arView.faceNearest(n); } }
    }
    refreshField();
    updateGpsChip();
    updateMapSummary();
  }

  function simWalk() {
    refreshField();
    let target = state.selectedCoinId ? coinById(state.selectedCoinId) : null;
    if (!target) target = nearestCoin();
    if (!target) { toast(tr('mapNone')); return; }
    if (target.dist <= 1.3) { toast(tr('gpsSimClose')); return; }
    const step = Math.min(10, target.dist - 0.4);
    const brg = field.bearingTo(target) * D2R;
    state.walk.x += Math.sin(brg) * step;
    state.walk.y += Math.cos(brg) * step;
    // 500 m from the field origin → regenerate the field around the new area
    const off = Math.hypot(state.walk.x, state.walk.y);
    if (off > 500 && !state.gps.on) {
      state.walk = { x: 0, y: 0 };
      ensureField(true);
      toast(tr('gpsNewArea'));
    } else {
      refreshField();
      toast(tr('gpsSimToast', { d: Math.round(step) }));
    }
    CH.Audio.play('step');
    haptic(10);
    updateMapSummary();
    updateMapCard();
    updateGpsChip();
    if (state.tab === 'ar' && arView) {
      // if the target coin is now gone / stale, keep nearest
      if (arView.targetId && !coinById(arView.targetId)) { const n = nearestCoin(); if (n) arView.setTarget(n.id); }
    }
  }
  CH.simWalk = simWalk;
  CH.requestGps = requestGps;
  CH.setStage = setStage;

  /* ========================================================= WALLET UI ========================================================= */
  function pendingTxCount() { return state.tx.filter(function (t) { return t.status === 'pending'; }).length; }
  function coinPendingCount(sym) { return state.tx.filter(function (t) { return t.status === 'pending' && t.sym === sym; }).length; }
  function addTx(tx) {
    tx.id = 'tx-' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    tx.at = Date.now();
    state.tx.unshift(tx);
    state.tx = state.tx.slice(0, 120);
    S.set('tx', state.tx);
  }

  function updateWalletHero() {
    const total = totalValue();
    $('walTotal').textContent = fmtUsd(total);
    $('walSub').textContent = fmtInt(state.holds.CHC || 0) + ' CHC · ' + tr('wHoldingsFmt', { n: heldCount() }) + ' · ' + pendingTxCount() + ' Pending';
    if (state.wallet.address) {
      $('walSub').title = tr('wBoundToFmt', { addr: maskAddr(state.wallet.address) });
    }
  }

  function walletBindCardHtml() {
    const w = state.wallet, sec = state.admin.sec;
    const bound = !!w.address;
    const other = walletOwnedByOther();
    const locked = walletIsLocked();
    let h = '<div class="wcard" id="bindCard">';
    h += '<div class="wcard-head"><h3>' + esc(tr('walletBindTitle')) + '</h3>' +
      '<span class="pill ' + (bound ? (other ? 'warn' : 'ok') : 'off') + '">' + esc(bound ? (other ? tr('walletOtherBadge') : tr('walletBindActive')) : tr('walletNone')) + '</span></div>';
    h += '<div class="bind-dev"><small>' + esc(tr('walletDevice')) + '</small><b class="mono">' + esc(state.deviceId) + '</b></div>';
    if (bound) {
      h += '<div class="bind-addr"><span class="bind-lock" aria-hidden="true">' + (locked ? ICON.lock : ICON.unlock) + '</span><div class="bind-addr-t"><b class="mono">' + esc(maskAddr(w.address)) + '</b><small class="mono">' + esc(w.address) + '</small></div></div>';
      const when = w.boundAt ? (fmtDate(w.boundAt) + ' ' + fmtTime(w.boundAt)) : '—';
      h += '<p class="bind-note">' + esc(tr('walletBoundAt', { d: when }) + ' · ' + (locked ? tr('walletLocked') : tr('walletUnlocked'))) + '</p>';
      if (other) h += '<p class="bind-note warn">' + esc(tr('walletOtherDevice')) + '</p>';
      if (!locked) {
        h += '<div class="bind-form"><input id="bindInput" class="bind-input mono" type="text" maxlength="42" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(tr('walletPlaceholder')) + '" aria-label="' + esc(tr('walletPlaceholder')) + '"><button id="bindBtn" class="bind-btn" type="button">' + esc(tr('walletRebindBtn')) + '</button></div>';
      }
    } else {
      h += '<p class="bind-note">' + esc(tr('walletBindIntro')) + '</p>';
      h += '<div class="bind-form"><input id="bindInput" class="bind-input mono" type="text" maxlength="42" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(tr('walletPlaceholder')) + '" aria-label="' + esc(tr('walletPlaceholder')) + '"><button id="bindBtn" class="bind-btn" type="button">' + esc(tr('walletBindBtn')) + '</button></div>';
    }
    h += '<p id="bindMsg" class="bind-note warn" hidden></p>';
    h += '<div class="bind-badges"><span class="bind-badge' + (sec.oneWallet ? ' on' : '') + '">' + esc(tr('walletRuleOne')) + '</span>' +
      (sec.kyc ? '<span class="bind-badge on kyc">' + esc(tr('walletKycNote')) + '</span>' : '') + '</div>';
    h += web3BoxHtml();
    h += '</div>';
    return h;
  }

  function web3MsgData() {
    const w = state.web3;
    if (!hasEth()) return { text: tr('web3NoProvider'), cls: 'warn' };
    if (w.busy) return { text: tr('web3Connecting'), cls: '' };
    if (!w.address) {
      if (w.msg === 'rejected') return { text: tr('web3Rejected'), cls: 'warn' };
      if (w.msg === 'error') return { text: tr('web3ConnectErr'), cls: 'warn' };
      if (w.msg === 'noaccount') return { text: tr('web3NoAccount'), cls: 'warn' };
      return { text: tr('web3Hint'), cls: '' };
    }
    let text = tr('web3ConnectedFmt', { addr: maskAddr(w.address), chain: (w.chainId != null ? w.chainId : '—') });
    let cls = 'ok';
    const net = currentTestnet();
    if (w.msg === 'chainrejected') { text += ' · ' + tr('web3ChainRejected'); cls = 'warn'; }
    else if (w.msg === 'chainerror') { text += ' · ' + tr('web3ChainErr'); cls = 'warn'; }
    else if (w.msg === 'added') { text += ' · ' + tr('web3ChainAdded', { net: net.badge }); }
    else if (w.msg === 'switched') { text += ' · ' + tr('web3Switched', { net: net.badge }); }
    if (w.bindRes === 'diff') { text += ' · ' + tr('web3DiffBound'); cls = 'warn'; }
    if (w.bindRes === 'same') { text += ' · ' + tr('web3SameAsBound'); }
    return { text: text, cls: cls };
  }
  function onchainBoxData() {
    const oc = state.onchain || {};
    const t = currentTestnet();
    if (!hasEth() || oc.status === 'noprovider') return { text: tr('onchainNoProvider'), cls: '' };
    if (!state.web3.address || oc.status === 'needconnect' || oc.status === 'idle') return { text: tr('onchainNeedConnect'), cls: '' };
    if (oc.status === 'loading') return { text: tr('onchainLoading'), cls: '' };
    if (oc.status === 'offline') return { text: tr('onchainOffline'), cls: 'warn' };
    if (oc.status === 'ok') {
      if (oc.testnet !== t.id) return { text: tr('onchainNeedConnect'), cls: '' };
      const native = (oc.native || '0') + ' ' + t.nativeSymbol;
      const text = t.usdc && oc.usdc != null ? tr('onchainFmt2', { native: native, usdc: oc.usdc }) : tr('onchainFmt', { bal: native });
      return { text: text, cls: 'ok' };
    }
    return { text: tr('onchainNeedConnect'), cls: '' };
  }
  function web3BoxHtml() {
    const w = state.web3;
    const connected = !!w.address;
    const msg = web3MsgData();
    const oc = onchainBoxData();
    const t = currentTestnet();
    let h = '<div class="web3-box" id="web3Box">';
    h += '<div class="web3-head"><b>' + esc(tr('web3Title')) + '</b><span class="pill ' + (connected ? 'ok' : 'off') + '" id="web3Status">' + esc(connected ? tr('web3Connected') : tr('web3NotConnected')) + '</span></div>';
    h += '<div class="web3-btn-row">' +
      '<button id="web3Connect" class="web3-btn" type="button"' + (w.busy ? ' disabled' : '') + '>' + esc(w.busy ? tr('web3Connecting') : tr('web3Connect')) + '</button>' +
      (connected ? '<button id="web3Disconnect" class="web3-ghost" type="button">' + esc(tr('web3Disconnect')) + '</button>' : '') +
      '</div>';
    h += '<p class="web3-msg' + (msg.cls ? ' ' + msg.cls : '') + '" id="web3Msg">' + esc(msg.text) + '</p>';
    h += '<div class="onchain-box' + (oc.cls ? ' ' + oc.cls : '') + '" id="onchainBox">' + esc(oc.text) + '<small>' + esc(t.badge + ' · ' + tr('tnetChainFmt', { id: t.chainId, hex: t.chainIdHex })) + '</small></div>';
    h += '</div>';
    return h;
  }

  function limitCardHtml() {
    let h = '<div class="wcard" id="limitCard"><div class="wcard-head"><h3>' + esc(tr('wLimitsTitle')) + '</h3><small>' + esc(tr('limitSub')) + '</small></div>';
    LIMIT_PERIODS.forEach(function (p) {
      const s = periodSummary(p);
      h += '<div class="lim-row' + (s.reached ? ' reached' : '') + '"><b>' + esc(tr('limitShort_' + p)) + '</b>' +
        '<span class="lim-bar"><i style="width:' + Math.round((s.on ? s.pct : 0) * 100) + '%"></i></span>' +
        '<span class="lim-val' + (s.on ? '' : ' off') + '">' + esc(s.on ? fmtLimitPair(s) : tr('limitOff')) + '</span></div>';
    });
    h += '</div>';
    return h;
  }

  function coinCardHtml(sym) {
    const d = COINS[sym];
    const hold = state.holds[sym] || 0;
    const pend = coinPendingCount(sym);
    const held = hold > 0;
    const name = tr('cn_' + sym);
    return '<div class="coin-card' + (held ? '' : ' cc-zero') + '" data-sym="' + sym + '">' +
      '<div class="cc-head"><img src="' + d.src + '" alt=""><div class="cc-names"><b>' + esc(name) + '</b><small>' + esc(sym) + ' · ' + esc(tr('rarity_' + d.rarity)) + '</small></div>' +
      '<span class="cc-rank">#' + (COIN_RANK[sym] || '-') + '</span></div>' +
      '<div class="cc-stats">' +
      '<div><b>' + esc(fmtAmt(sym, hold)) + '</b><small>Coins</small></div>' +
      '<div><b>' + esc(fmtUsdSmart(hold * d.price)) + '</b><small>Balance</small></div>' +
      '<div><b>' + esc(fmtUsd(d.price)) + '</b><small>Price</small></div>' +
      '</div>' +
      '<div class="cc-foot"><span class="cc-pending">Pending Tx <b class="' + (pend ? '' : 'zero') + '">' + pend + '</b></span>' +
      '<div class="cc-icons">' +
      '<button class="cc-ibtn" type="button" data-cc-redeem="' + sym + '" aria-label="Redeem ' + esc(sym) + '">' + ICON.redeem + '</button>' +
      '<button class="cc-ibtn" type="button" data-cc-exchange="' + sym + '" aria-label="Exchange ' + esc(sym) + '">' + ICON.swap + '</button>' +
      '</div></div></div>';
  }

  function renderCoinList() {
    const box = $('coinList');
    if (!box) return;
    const order = COIN_KEYS.slice().sort(function (a, b) {
      const va = (state.holds[a] || 0) * COINS[a].price;
      const vb = (state.holds[b] || 0) * COINS[b].price;
      if (va > 0 && vb > 0) return vb - va;
      if (va > 0) return -1;
      if (vb > 0) return 1;
      return COIN_KEYS.indexOf(a) - COIN_KEYS.indexOf(b);
    });
    box.innerHTML = order.map(coinCardHtml).join('');
    $('assetCount').textContent = String(COIN_KEYS.length);
  }

  function bindWalletCardEvents() {
    const btn = $('bindBtn');
    const inp = $('bindInput');
    if (btn && inp) {
      btn.addEventListener('click', function () { bindWallet(inp.value); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') bindWallet(inp.value); });
    }
    const wc = $('web3Connect');
    if (wc) wc.addEventListener('click', function () { connectWeb3(); });
    const wd = $('web3Disconnect');
    if (wd) wd.addEventListener('click', function () { disconnectWeb3(); });
  }

  function renderWalletCard() {
    const box = $('walletCard');
    if (!box) return;
    box.innerHTML = walletBindCardHtml();
    bindWalletCardEvents();
  }
  function renderLimitCard() {
    const box = $('limitCard');
    if (box) box.innerHTML = limitCardHtml();
  }
  function renderWalletAll() {
    updateWalletHero();
    renderTestnetCard();
    renderWalletCard();
    renderLimitCard();
    renderCoinList();
  }
  CH.renderWalletAll = renderWalletAll;

  /* ---------- modals: redeem / transfer / exchange / history ---------- */
  function openModal(titleKey, bodyHtml) {
    $('modalTitle').textContent = tr(titleKey);
    $('modalBody').innerHTML = bodyHtml;
    $('modal').hidden = false;
  }
  function closeModal() { $('modal').hidden = true; }
  function closeAllSheets() {
    ['settingsSheet', 'adminSheet', 'modal'].forEach(function (id) { const el = $(id); if (el) el.hidden = true; });
  }

  function coinOptionsHtml(selected, onlyHeld) {
    const order = COIN_KEYS.slice().sort(function (a, b) {
      const va = (state.holds[a] || 0) * COINS[a].price, vb = (state.holds[b] || 0) * COINS[b].price;
      return vb - va;
    });
    return order.map(function (sym) {
      const hold = state.holds[sym] || 0;
      if (onlyHeld && hold <= 0) return '';
      return '<option value="' + sym + '"' + (sym === selected ? ' selected' : '') + '>' + esc(sym + ' — ' + tr('cn_' + sym) + ' (' + fmtAmt(sym, hold) + ')') + '</option>';
    }).join('');
  }

  function firstHeldCoin() {
    let best = 'CHC', bv = -1;
    COIN_KEYS.forEach(function (sym) {
      const v = (state.holds[sym] || 0) * COINS[sym].price;
      if (v > bv) { bv = v; best = sym; }
    });
    return best;
  }

  function redeemSupportText(t, sym) {
    const sup = coinSupport(t.id, sym);
    let st = tr('redeemSup_' + sup, { sym: t.nativeSymbol });
    if (sup === 'usdc' && t.usdc) st += ' ' + t.usdc;
    return tr('redeemCoinLineFmt', { sym: sym, status: st, gas: t.nativeSymbol });
  }
  function redeemNetInfoHtml(sym) {
    const t = currentTestnet();
    const cls = t.id === 'bsc-testnet' ? 'bsc' : 'base';
    const cnt = supportedCoins(t.id).length;
    const sup = coinSupport(t.id, sym);
    let h = '<div class="tnet-pill-row">' +
      '<span class="tnet-pill ' + cls + '" id="mTnetBadge">' + esc(tr(t.pillKey, { id: t.chainId })) + '</span>' +
      '<span class="pill dark" id="mTnetSupportPill">' + esc(tr('redeemSupportFmt', { n: cnt })) + ' · ' + esc(tr('redeemGasFmt', { fee: tr(t.gasFeeKey) })) + '</span>' +
      '</div>';
    h += '<div class="modal-note tnet-note" id="mTnetInfo">' +
      '<b id="mTnetSummary">' + esc(tr(t.supportKey)) + '</b><br>' +
      '<span id="mTnetCoin">' + esc(redeemSupportText(t, sym)) + '</span>' +
      '<span class="tnet-warn-txt" id="mTnetWarn"' + (sup === 'none' ? '' : ' hidden') + '>' + esc(tr('redeemUnsupportedNote')) + '</span>' +
      '</div>';
    return h;
  }
  function openRedeem(sym) {
    sym = sym || firstHeldCoin();
    const t = currentTestnet();
    if (!state.wallet.address) {
      openModal('wRedeemTitle',
        redeemNetInfoHtml(sym) +
        '<div class="modal-coin"><img src="' + COINS[sym].src + '" alt=""><div class="mt"><b>' + esc(sym) + '</b><small>' + esc(tr('cn_' + sym)) + '</small></div><div class="avail"><b>' + esc(fmtAmt(sym, state.holds[sym] || 0)) + '</b><small>' + esc(fmtUsdSmart((state.holds[sym] || 0) * COINS[sym].price)) + '</small></div></div>' +
        '<div class="modal-note err">' + esc(tr('wNoWallet')) + '</div>' +
        '<button class="modal-submit gold" type="button" id="mGoBind">' + esc(tr('wGoBind')) + '</button>');
      $('mGoBind').addEventListener('click', function () {
        closeModal(); switchTab('wallet');
        const el = $('bindCard'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function () { const i = $('bindInput'); if (i) i.focus(); }, 350);
      });
      return;
    }
    const heldList = COIN_KEYS.filter(function (k) { return (state.holds[k] || 0) > 0; });
    if (!heldList.length) {
      openModal('wRedeemTitle', '<div class="empty">' + esc(tr('wInsufficient')) + '</div>');
      return;
    }
    const kyc = state.admin.sec.kyc;
    const web3Ready = hasEth() && !!state.web3.address;
    const txHtml = web3Ready
      ? '<div class="field"><label>' + esc(tr('redeemTxLabel')) + '</label>' +
        '<select id="mTxKind"><option value="zero">' + esc(tr('redeemTxZero')) + '</option><option value="tiny">' + esc(tr('redeemTxTiny', { amt: '0.0001', sym: t.nativeSymbol })) + '</option></select>' +
        '<div class="hint">' + esc(tr('redeemTxHint', { addr: maskAddr(state.web3.address) })) + '</div></div>'
      : '<div class="modal-note tnet-sim-note" id="mTxSimNote">' + esc(tr('redeemTxSim')) + '</div>';
    const html =
      redeemNetInfoHtml(sym) +
      '<div class="field"><label>' + esc(tr('wSelectCoin')) + '</label><select id="mCoin">' + coinOptionsHtml(sym, true) + '</select></div>' +
      '<div class="field"><label>' + esc(tr('wAmount')) + '</label><div class="field-row"><input id="mAmt" type="number" inputmode="decimal" min="0" step="any" placeholder="0.00"><button class="mini-btn" type="button" id="mMax">' + esc(tr('wMax')) + '</button></div><div class="hint" id="mHint">' + esc(tr('wMinNote')) + '</div></div>' +
      '<div class="field"><label>' + esc(tr('wToAddress')) + '</label><input id="mTo" class="mono" type="text" readonly value="' + esc(state.wallet.address) + '"><div class="hint">' + esc(tr('wToAddressHint')) + '</div></div>' +
      (kyc ? '<div class="field"><label>' + esc(tr('wOtp')) + '</label><input id="mOtp" type="text" inputmode="numeric" maxlength="6" placeholder="123456"><div class="hint">' + esc(tr('wOtpHint')) + '</div></div>' : '') +
      txHtml +
      '<div class="modal-note" id="mNote"></div>' +
      '<button class="modal-submit gold" type="button" id="mSubmit">' + esc(tr('wSubmitRedeem')) + '</button>';
    openModal('wRedeemTitle', html);
    const coinSel = $('mCoin'), amtIn = $('mAmt'), note = $('mNote');
    const curCoin = function () { return coinSel.value; };
    const refreshNote = function () {
      const s = curCoin();
      const v = (state.holds[s] || 0) * COINS[s].price;
      const infoCoin = $('mTnetCoin');
      if (infoCoin) infoCoin.textContent = redeemSupportText(t, s);
      const infoWarn = $('mTnetWarn');
      if (infoWarn) infoWarn.hidden = coinSupport(t.id, s) !== 'none';
      note.className = 'modal-note';
      note.textContent = tr('wMinNote') + ' · ' + tr('walletDevice') + ' ' + state.deviceId + ' · ' + fmtUsd(v) + ' ' + tr('held');
    };
    coinSel.addEventListener('change', refreshNote);
    refreshNote();
    $('mMax').addEventListener('click', function () { amtIn.value = fmtAmt(curCoin(), state.holds[curCoin()] || 0); });
    const submitBtn = $('mSubmit');
    submitBtn.addEventListener('click', function () {
      const s = curCoin();
      const amt = Number(amtIn.value);
      const hold = state.holds[s] || 0;
      const price = COINS[s].price;
      note.className = 'modal-note err';
      if (!isFinite(amt) || amt <= 0) { note.textContent = tr('wInvalidAmt'); return; }
      if (amt > hold + 1e-9) { note.textContent = tr('wInsufficient'); return; }
      if (amt * price < 10 - 1e-9) { note.textContent = tr('wMinErr'); return; }
      if (kyc) {
        const otp = ($('mOtp').value || '').trim();
        if (!/^\d{6}$/.test(otp)) { note.textContent = tr('wOtpErr'); return; }
      }
      const usd = Math.round(amt * price * 100) / 100;
      const to = state.wallet.address;
      const finalize = function (hash, mode) {
        state.holds[s] = (state.holds[s] || 0) - amt;
        if (state.holds[s] < 1e-9) state.holds[s] = 0;
        S.set('hold.' + s, state.holds[s]);
        addTx({
          type: 'redeem', sym: s, amt: amt, usd: usd, to: to, status: 'pending',
          net: t.id, hash: hash || null, txMode: mode || 'sim',
          explorer: hash ? (t.explorer + '/tx/' + hash) : null
        });
        CH.Audio.play('upgrade'); haptic(25);
        closeModal();
        toast(tr(mode === 'onchain' ? 'redeemOnchainDone' : 'wRedeemDone'), 2800);
        walletDirty = false; renderWalletAll();
      };
      if (web3Ready && $('mTxKind')) {
        const kind = $('mTxKind').value === 'tiny' ? 'tiny' : 'zero';
        const valueHex = kind === 'tiny' ? ('0x' + TINY_WEI.toString(16)) : '0x0';
        submitBtn.disabled = true;
        note.className = 'modal-note';
        note.textContent = tr('redeemTxSending');
        web3Request('eth_sendTransaction', [{ from: state.web3.address, to: to, value: valueHex }]).then(function (hash) {
          if (!hash || typeof hash !== 'string') throw new Error('no hash');
          finalize(hash, 'onchain');
        }).catch(function (err) {
          submitBtn.disabled = false;
          note.className = 'modal-note err';
          if (errCode(err) === 4001) note.textContent = tr('redeemTxRejected');
          else note.textContent = tr('redeemTxFailedFmt', { msg: String((err && err.message) || err || 'error').slice(0, 90) });
          CH.Audio.play('deny');
        });
        return;
      }
      const seed = [state.deviceId, t.id, s, amt, to, Date.now(), state.tx.length].join('|');
      finalize(testnetTxHash(seed), 'sim');
    });
  }

  function openTransfer(sym) {
    sym = sym || firstHeldCoin();
    const html =
      '<div class="field"><label>' + esc(tr('wSelectCoin')) + '</label><select id="mCoin">' + coinOptionsHtml(sym, false) + '</select></div>' +
      '<div class="field"><label>' + esc(tr('wToAddress')) + '</label><input id="mAddr" class="mono" type="text" maxlength="42" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="0x…"></div>' +
      '<div class="field"><label>' + esc(tr('wAmount')) + '</label><div class="field-row"><input id="mAmt" type="number" inputmode="decimal" min="0" step="any" placeholder="0.00"><button class="mini-btn" type="button" id="mMax">' + esc(tr('wMax')) + '</button></div><div class="hint" id="mHint"></div></div>' +
      '<div class="modal-note" id="mNote"></div>' +
      '<button class="modal-submit" type="button" id="mSubmit">' + esc(tr('wSubmitTransfer')) + '</button>';
    openModal('wTransferTitle', html);
    const coinSel = $('mCoin'), amtIn = $('mAmt'), note = $('mNote'), hint = $('mHint');
    const refreshHint = function () {
      const s = coinSel.value;
      hint.textContent = tr('held') + ' ' + fmtAmt(s, state.holds[s] || 0) + ' ' + s + ' (' + fmtUsdSmart((state.holds[s] || 0) * COINS[s].price) + ')';
    };
    coinSel.addEventListener('change', refreshHint); refreshHint();
    $('mMax').addEventListener('click', function () { amtIn.value = fmtAmt(coinSel.value, state.holds[coinSel.value] || 0); });
    $('mSubmit').addEventListener('click', function () {
      const s = coinSel.value;
      const addr = ($('mAddr').value || '').trim();
      const amt = Number(amtIn.value);
      note.className = 'modal-note err';
      if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) { note.textContent = tr('wAddrErr'); return; }
      if (!isFinite(amt) || amt <= 0) { note.textContent = tr('wInvalidAmt'); return; }
      if (amt > (state.holds[s] || 0) + 1e-9) { note.textContent = tr('wInsufficient'); return; }
      const usd = Math.round(amt * COINS[s].price * 100) / 100;
      state.holds[s] = (state.holds[s] || 0) - amt;
      if (state.holds[s] < 1e-9) state.holds[s] = 0;
      S.set('hold.' + s, state.holds[s]);
      addTx({ type: 'transfer', sym: s, amt: amt, usd: usd, to: addr, status: 'pending', net: state.testnet });
      CH.Audio.play('upgrade'); haptic(25);
      closeModal();
      toast(tr('wTransferDone'), 2600);
      walletDirty = false; renderWalletAll();
    });
  }

  function openExchange(sym) {
    const anyHeld = COIN_KEYS.some(function (k) { return k !== 'USDT' && (state.holds[k] || 0) > 0; });
    if (!anyHeld) { toast(tr('wInsufficient')); return; }
    sym = sym && sym !== 'USDT' ? sym : 'CHC';
    if ((state.holds[sym] || 0) <= 0) {
      const h = COIN_KEYS.find(function (k) { return k !== 'USDT' && (state.holds[k] || 0) > 0; });
      if (h) sym = h;
    }
    const html =
      '<div class="field"><label>' + esc(tr('wSelectCoin')) + '</label><select id="mCoin">' + coinOptionsHtml(sym, true) + '</select></div>' +
      '<div class="field"><label>' + esc(tr('wAmount')) + '</label><div class="field-row"><input id="mAmt" type="number" inputmode="decimal" min="0" step="any" placeholder="0.00"><button class="mini-btn" type="button" id="mMax">' + esc(tr('wMax')) + '</button></div><div class="hint" id="mHint"></div></div>' +
      '<div class="modal-note" id="mNote"></div>' +
      '<button class="modal-submit" type="button" id="mSubmit">' + esc(tr('wSubmitExchange')) + '</button>';
    openModal('wExchangeTitle', html);
    const coinSel = $('mCoin'), amtIn = $('mAmt'), note = $('mNote'), hint = $('mHint');
    const refresh = function () {
      const s = coinSel.value;
      const v = (Number(amtIn.value) || 0) * COINS[s].price;
      hint.textContent = tr('held') + ' ' + fmtAmt(s, state.holds[s] || 0) + ' ' + s + ' · ' + tr('wExchangeRateFmt', { amt: fmtUsd(v).replace('$', '') });
      note.textContent = tr('wExchangeTo') + ' · 1 ' + s + ' = ' + fmtUsdSmart(COINS[s].price) + ' → USDT';
    };
    coinSel.addEventListener('change', refresh); amtIn.addEventListener('input', refresh); refresh();
    $('mMax').addEventListener('click', function () { amtIn.value = fmtAmt(coinSel.value, state.holds[coinSel.value] || 0); refresh(); });
    $('mSubmit').addEventListener('click', function () {
      const s = coinSel.value;
      const amt = Number(amtIn.value);
      note.className = 'modal-note err';
      if (s === 'USDT') { note.textContent = tr('wSelectCoin') + ' ≠ USDT'; return; }
      if (!isFinite(amt) || amt <= 0) { note.textContent = tr('wInvalidAmt'); return; }
      if (amt > (state.holds[s] || 0) + 1e-9) { note.textContent = tr('wInsufficient'); return; }
      const usd = amt * COINS[s].price;
      const out = Math.round(usd * 100) / 100;
      state.holds[s] = (state.holds[s] || 0) - amt;
      if (state.holds[s] < 1e-9) state.holds[s] = 0;
      state.holds.USDT = (state.holds.USDT || 0) + out;
      S.set('hold.' + s, state.holds[s]);
      S.set('hold.USDT', state.holds.USDT);
      addTx({ type: 'exchange', sym: s, amt: amt, usd: out, toSym: 'USDT', toAmt: out, status: 'done', net: state.testnet });
      CH.Audio.play('upgrade');
      closeModal();
      toast(tr('wExchangeDone'));
      walletDirty = false; renderWalletAll();
    });
  }

  function openHistory() {
    let h = '';
    if (!state.tx.length) {
      h = '<div class="empty">' + esc(tr('wTxEmpty')) + '</div>';
    } else {
      h = '<div class="tx-list">' + state.tx.map(function (t) {
        const isOut = t.type === 'redeem' || t.type === 'transfer';
        const ico = t.type === 'exchange' ? ICON.swap : (isOut ? ICON.out : ICON.inn);
        const icoCls = t.type === 'exchange' ? 'in' : (isOut ? 'out' : 'in');
        const title = tr(t.type === 'redeem' ? 'wTxRedeem' : t.type === 'transfer' ? 'wTxTransfer' : 'wTxExchange') + ' · ' + fmtAmt(t.sym, t.amt) + ' ' + t.sym;
        const sub = t.type === 'exchange' ? ('→ ' + fmtAmt('USDT', t.toAmt || t.usd) + ' USDT') : (t.type === 'redeem' ? ('→ ' + maskAddr(t.to)) : ('→ ' + maskAddr(t.to)));
        const net = t.net && TESTNETS[t.net] ? TESTNETS[t.net] : null;
        let meta = '';
        if (net) {
          meta += '<span class="tx-net ' + (net.id === 'bsc-testnet' ? 'bsc' : 'base') + '">' + esc(net.badgeShort) + '</span>';
          if (t.txMode === 'onchain') meta += '<span class="tx-mode">' + esc(tr('txModeOnchain')) + '</span>';
          else if (t.txMode === 'sim') meta += '<span class="tx-mode">' + esc(tr('txModeSim')) + '</span>';
        }
        const hashHtml = t.hash ? '<small class="tx-hash mono">' + esc(String(t.hash).slice(0, 12) + '…' + String(t.hash).slice(-8)) + '</small>' : '';
        const link = (t.hash && net) ? '<a class="tx-link" href="' + esc(net.explorer + '/tx/' + t.hash) + '" target="_blank" rel="noopener noreferrer">' + esc(net.explorerName + ' ↗') + '</a>' : '';
        return '<div class="tx-item">' +
          '<span class="tx-ico ' + icoCls + '">' + ico + '</span>' +
          '<div class="tx-t"><b>' + esc(title) + '</b>' +
          (meta ? '<div class="tx-meta">' + meta + '</div>' : '') +
          '<small>' + esc(fmtDate(t.at) + ' ' + fmtTime(t.at) + ' · ' + sub) + '</small>' +
          hashHtml + link +
          '</div>' +
          '<div class="tx-r"><b>' + esc(fmtUsdSmart(t.usd)) + '</b><span class="st ' + (t.status === 'pending' ? 'pending' : 'done') + '">' + esc(t.status === 'pending' ? tr('wTxPending') : tr('wTxDone')) + '</span>' +
          (t.status === 'pending' ? '<button class="tx-confirm" type="button" data-tx-confirm="' + esc(t.id) + '">' + esc(tr('wTxDemo')) + '</button>' : '') + '</div></div>';
      }).join('') + '</div>';
    }
    openModal('wHistoryTitle', h);
    $('modalBody').querySelectorAll('[data-tx-confirm]').forEach(function (b) {
      b.addEventListener('click', function () {
        const id = b.getAttribute('data-tx-confirm');
        const tx = state.tx.find(function (x) { return x.id === id; });
        if (!tx) return;
        tx.status = 'done';
        S.set('tx', state.tx);
        CH.Audio.play('upgrade');
        openHistory();
        updateWalletHero(); renderCoinList();
      });
    });
  }

  /* ========================================================= AIRDROPS & B2B ========================================================= */
  function pick(o) { return (o && typeof o === 'object' && !Array.isArray(o)) ? (o[CH.lang] || o.en || o.ko) : o; }
  function applyI18nIn(el) {
    el.querySelectorAll('[data-i18n]').forEach(function (n) { n.textContent = tr(n.getAttribute('data-i18n')); });
    el.querySelectorAll('[data-i18n-aria]').forEach(function (n) { n.setAttribute('aria-label', tr(n.getAttribute('data-i18n-aria'))); });
  }

  function renderLive() {
    const L = CH.LIVE;
    const box = $('airLive');
    if (!box) return;
    if (!L) { box.innerHTML = ''; return; }
    const openRanks = {};
    box.querySelectorAll('details.air[open]').forEach(function (d) { openRanks[d.getAttribute('data-rank')] = 1; });
    const disc = pick(L.disclaimer) || '';
    let h = '<div class="live-head"><h3>' + esc(tr('liveTitle')) + '</h3><small>' + esc(tr('liveAsOf', { d: L.as_of })) + '</small>' +
      '<p class="note">' + esc(tr('liveIntro')) + '</p>' +
      '<p class="note warn">' + esc(disc) + '</p>' +
      '<p class="note">' + esc(tr('airMoreNote')) + '</p></div>';
    L.airdrops.forEach(function (a) {
      const stCls = a.status === 'confirmed' ? 'ok' : 'pts';
      const stTxt = a.status === 'confirmed' ? tr('stTokenConfirmed') : tr('stPoints');
      const x = a.x ? String(a.x).replace(/^@/, '') : null;
      const links = [];
      if (a.official_url) links.push('<a href="' + esc(a.official_url) + '" target="_blank" rel="noopener noreferrer">' + esc(tr('liveOfficial')) + '</a>');
      if (a.app_url) links.push('<a href="' + esc(a.app_url) + '" target="_blank" rel="noopener noreferrer">' + esc(tr('liveApp')) + '</a>');
      if (a.docs_url) links.push('<a href="' + esc(a.docs_url) + '" target="_blank" rel="noopener noreferrer">' + esc(tr('liveDocs')) + '</a>');
      if (x) links.push('<a href="https://x.com/' + esc(x) + '" target="_blank" rel="noopener noreferrer">' + esc(a.x) + ' ' + esc(tr('liveX')) + '</a>');
      const cautions = pick(a.cautions) || [];
      h += '<details class="air" data-rank="' + a.rank + '"' + (openRanks[a.rank] ? ' open' : '') + '>' +
        '<summary><i class="rk">' + a.rank + '</i>' +
        '<div class="ai-t"><b>' + esc(a.name) + (a.token ? '<span class="tk">' + esc(a.token) + '</span>' : '') + '</b>' +
        '<small>' + esc(a.category) + ' · ' + esc(a.chain) + '</small></div>' +
        '<span class="st ' + stCls + '">' + esc(stTxt) + '</span></summary>' +
        '<div class="ai-b">' +
        '<p><b>' + esc(tr('liveReward')) + '</b>' + esc(pick(a.reward)) + '</p>' +
        '<p><b>' + esc(tr('liveHow')) + '</b>' + esc(pick(a.how)) + '</p>' +
        '<p><b>' + esc(tr('liveDeadline')) + '</b>' + esc(pick(a.deadline)) + '</p>' +
        '<p><b>' + esc(tr('liveCost')) + '</b>' + esc(pick(a.cost)) + '</p>' +
        '<p class="cw"><b>' + esc(tr('liveCautions')) + '</b>' + esc((Array.isArray(cautions) ? cautions : [cautions]).join(' · ')) + '</p>' +
        '<div class="ai-links">' + links.join('') + '</div></div></details>';
    });
    box.innerHTML = h;
  }

  function b2bTreasuryHtml() {
    const curFam = currentTestnet().family;
    let h = '<div class="wcard b2b-pay" style="margin-bottom:12px"><div class="wcard-head"><h3>' + esc(tr('trB2bTitle')) + '</h3><span class="pill ok">' + esc(tr('trB2bBadge')) + '</span></div>';
    [['bsc', 'bsc-testnet', 'bsc-mainnet', 'trBscRow'], ['base', 'base-sepolia', 'base-mainnet', 'trBaseRow']].forEach(function (row) {
      const fam = row[0], tn = TESTNETS[row[1]], mn = MAINNETS[row[2]];
      const addr = treasuryFor(row[1]);
      const on = fam === curFam;
      h += '<div class="b2b-tr-row' + (on ? ' on' : '') + '" data-trfam="' + fam + '">' +
        '<div class="btr-head"><small>' + esc(tr(row[3])) + '</small>' + (on ? '<span class="pill gold">' + esc(tr('trCurrent')) + '</span>' : '') + '</div>' +
        '<div class="b2b-addr-row"><b class="mono">' + esc(addr) + '</b><button type="button" class="copy-btn" data-copy="' + esc(addr) + '">' + esc(tr('trCopy')) + '</button></div>' +
        '<div class="tnet-links">' +
        '<a class="tnet-link" href="' + esc(tn.explorer + '/address/' + addr) + '" target="_blank" rel="noopener noreferrer">' + esc(tn.explorerName) + ' ↗</a>' +
        '<a class="tnet-link" href="' + esc(mn.explorer + '/address/' + addr) + '" target="_blank" rel="noopener noreferrer">' + esc(mn.explorerName) + ' ↗</a>' +
        '</div></div>';
    });
    h += '<p class="bind-note">' + esc(tr('trNotice')) + '</p><p class="bind-note">' + esc(tr('trTestnetNote')) + '</p></div>';
    return h;
  }

  function renderB2B() {
    const box = $('airB2B');
    if (!box) return;
    const c = state.campaign;
    const rep = state.lastReport;
    let h = '<div class="b2b-intro"><h3>' + esc(tr('b2bTitle')) + '</h3><p>' + esc(tr('b2bIntro')) + '</p></div>';
    h += b2bTreasuryHtml();
    h += '<div class="pkgs" role="radiogroup">' + PKGS.map(function (p) {
      return '<button type="button" class="pkg' + (state.pkg === p.id ? ' on' : '') + '" role="radio" aria-checked="' + (state.pkg === p.id) + '" data-pkg="' + p.id + '"><span class="rd"></span><b>' + esc(tr(p.nameK)) + '</b><small>' + esc(tr(p.descK)) + '</small></button>';
    }).join('') + '</div>';
    h += '<p class="foot-note" style="margin-top:4px">' + esc(tr('setupFee')) + '</p>';
    h += '<p class="seg-label">' + esc(tr('pickCoin')) + '</p><div class="coinchips">' + COIN_KEYS.map(function (sym) {
      return '<button type="button" class="cchip' + (state.campCoin === sym ? ' on' : '') + '" data-cc="' + sym + '" aria-pressed="' + (state.campCoin === sym) + '"><img src="' + COINS[sym].src + '" alt="">' + esc(COINS[sym].short) + '</button>';
    }).join('') + '</div>';
    if (c) {
      const rem = Math.max(0, Math.ceil((c.ends - Date.now()) / 1000));
      h += '<button type="button" class="launch" id="btnLaunchLive" disabled>' + esc(tr('campLiveFmt', { s: rem })) + '</button>';
    } else {
      h += '<button type="button" class="launch" id="btnLaunch">' + esc(tr('launchCampaign')) + '</button>';
    }
    if (rep) {
      const p = PKGS.find(function (x) { return x.id === rep.pkg; }) || PKGS[1];
      h += '<div class="wcard" style="margin-top:12px"><div class="wcard-head"><h3>' + esc(tr('campReport')) + '</h3><small>' + esc(fmtDate(rep.finishedAt) + ' ' + fmtTime(rep.finishedAt)) + '</small></div><div class="rep">' +
        '<span>' + esc(tr('repPackage')) + '</span><b>' + esc(tr(p.nameK) + ' · ' + p.price) + '</b>' +
        '<span>' + esc(tr('repCoin')) + '</span><b>' + esc(rep.sym) + '</b>' +
        '<span>' + esc(tr('repSpawn')) + '</span><b>' + rep.total + '</b>' +
        '<span>' + esc(tr('repCaught')) + '</span><b>' + rep.caught + '</b>' +
        '<span>' + esc(tr('repDropped')) + '</span><b>+' + esc(fmtAmt(rep.sym, rep.dropped) + ' ' + rep.sym) + '</b>' +
        '<span>' + esc(tr('repHunters')) + '</span><b>' + esc(fmtInt(rep.hunters)) + '</b>' +
        '<span>' + esc(tr('repTime')) + '</span><b>' + esc(tr('secFmt', { n: rep.dur })) + '</b>' +
        '</div></div>';
    }
    h += '<a class="sug-link" href="prompt:코인헌터 2026 B2B 에어드랍 캠페인 문의 — 프로젝트명: / 코인: / 희망 패키지: ">' + esc(tr('b2bInquiry')) + '</a>' +
      '<p class="foot-note">' + esc(tr('b2bInquiryHint')) + '</p>';
    box.innerHTML = h;
    box.querySelectorAll('[data-pkg]').forEach(function (b) {
      b.addEventListener('click', function () { state.pkg = b.getAttribute('data-pkg'); renderB2B(); CH.Audio.play('tap'); });
    });
    box.querySelectorAll('[data-cc]').forEach(function (b) {
      b.addEventListener('click', function () { state.campCoin = b.getAttribute('data-cc'); renderB2B(); CH.Audio.play('tap'); });
    });
    const lb = $('btnLaunch');
    if (lb) lb.addEventListener('click', launchCampaign);
  }
  function tickCampaignUi() {
    if (state.tab !== 'air' || state.airTab !== 'b2b') return;
    const btn = $('btnLaunchLive');
    if (btn && state.campaign) {
      const rem = Math.max(0, Math.ceil((state.campaign.ends - Date.now()) / 1000));
      btn.textContent = tr('campLiveFmt', { s: rem });
    }
  }
  function setAirTab(sub) {
    state.airTab = sub === 'b2b' ? 'b2b' : 'live';
    document.querySelectorAll('#airSeg button').forEach(function (b) {
      const on = b.getAttribute('data-air') === state.airTab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('airLive').hidden = state.airTab !== 'live';
    $('airB2B').hidden = state.airTab !== 'b2b';
    if (state.airTab === 'live') renderLive(); else renderB2B();
  }

  /* ========================================================= ADMIN ========================================================= */
  function applyAdminRadii() {
    field.captureRadius = state.admin.captureRadius;
    field.spawnRadius = state.admin.spawnRadius;
    refreshField();
    updateMapSummary();
    updateMapCard();
  }
  function adminProgressHtml() {
    let h = '';
    LIMIT_PERIODS.forEach(function (p) {
      const s = periodSummary(p);
      h += '<div class="ad-prog"><b>' + esc(tr('limit_' + p)) + '</b>' +
        '<span class="bar"><i style="width:' + Math.round(s.pct * 100) + '%"></i></span>' +
        '<small>' + esc(s.on ? (fmtLimitPair(s) + ' · ' + tr('limitRemainFmt', { r: fmtLimitVal(s.type, s.remaining) })) : tr('limitOff')) + '</small></div>';
    });
    return h;
  }
  function updateAdminLiveValues() {
    const out = $('adPoolOut');
    if (out) {
      const A = state.admin;
      out.textContent = A.pool > 0 ? tr('adminPoolFmt', { used: fmtUsd(state.poolUsed), total: fmtUsd(A.pool), left: fmtUsd(Math.max(0, A.pool - state.poolUsed)) }) : tr('adminPoolUnlimited');
    }
    const prog = $('adminProgress');
    if (prog) prog.innerHTML = adminProgressHtml();
  }
  function renderAdmin() {
    const body = $('adminBody');
    if (!body) return;
    const A = state.admin;
    const typeOpts = function (cur) {
      return ['count', 'usd', 'chc'].map(function (v) {
        return '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + esc(tr('limitType_' + v)) + '</option>';
      }).join('');
    };
    let h = '<p class="foot-note" style="margin:0 2px 10px">' + esc(tr('adminIntro')) + '</p>';
    h += '<div class="ad-card" id="adTnetCard"><div class="card-head"><h3>' + esc(tr('adminTnet')) + '</h3><small>Chain 97 · 84532</small></div>' +
      '<label class="ad-field"><span>' + esc(tr('adminDefaultNet')) + '</span>' +
      '<select id="adTestnet" class="ad-sel">' + TESTNET_ORDER.map(function (id) {
        return '<option value="' + id + '"' + (A.defaultTestnet === id ? ' selected' : '') + '>' + esc(TESTNETS[id].badge) + '</option>';
      }).join('') + '</select></label>' +
      '<p class="note">' + esc(tr('adminDefaultNetNote')) + '</p>' +
      '<label class="ad-field"><span>' + esc(tr('adminTreasuryBsc')) + '</span>' +
      '<div class="ad-tre-row"><input id="adTreasuryBsc" class="ad-num ad-tre-in mono" type="text" maxlength="42" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(A.treasury.bsc) + '">' +
      '<button type="button" id="adTreasuryBscCopy" class="ad-pool-reset">' + esc(tr('trCopy')) + '</button>' +
      '<button type="button" id="adTreasuryBscSave" class="ad-pool-reset">' + esc(tr('adminTreasurySave')) + '</button></div></label>' +
      '<label class="ad-field"><span>' + esc(tr('adminTreasuryBase')) + '</span>' +
      '<div class="ad-tre-row"><input id="adTreasuryBase" class="ad-num ad-tre-in mono" type="text" maxlength="42" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(A.treasury.base) + '">' +
      '<button type="button" id="adTreasuryBaseCopy" class="ad-pool-reset">' + esc(tr('trCopy')) + '</button>' +
      '<button type="button" id="adTreasuryBaseSave" class="ad-pool-reset">' + esc(tr('adminTreasurySave')) + '</button></div></label>' +
      '<p class="note" id="adTreasuryMsg">' + esc(tr('trNotice')) + '</p>' +
      '<p class="note">' + esc(tr('trTestnetNote')) + '</p>' +
      '<p class="note" style="font-weight:700;color:var(--text-2)">' + esc(tr('adminFaucets')) + '</p>' +
      '<div class="ad-faucets">' +
      '<a class="ad-faucet" id="adFaucetBsc" href="' + esc(TESTNETS['bsc-testnet'].faucet) + '" target="_blank" rel="noopener noreferrer">' + esc(tr('adminFaucetBsc')) + '</a>' +
      '<a class="ad-faucet" id="adFaucetBase" href="' + esc(TESTNETS['base-sepolia'].faucet) + '" target="_blank" rel="noopener noreferrer">' + esc(tr('adminFaucetBase')) + '</a>' +
      '</div></div>';
    h += '<div class="ad-card"><div class="card-head"><h3>' + esc(tr('adminRadius')) + '</h3></div>' +
      '<label class="ad-row"><span>' + esc(tr('adminSpawn')) + '</span><input id="adSpawn" class="ad-range" type="range" min="50" max="500" step="10" value="' + A.spawnRadius + '"><output id="adSpawnOut" class="ad-out">' + A.spawnRadius + 'm</output></label>' +
      '<label class="ad-row"><span>' + esc(tr('adminCap')) + '</span><input id="adCap" class="ad-range" type="range" min="20" max="200" step="5" value="' + A.captureRadius + '"><output id="adCapOut" class="ad-out">' + A.captureRadius + 'm</output></label>' +
      '<p class="note">' + esc(tr('adminRadiusNote')) + '</p></div>';
    h += '<div class="ad-card"><div class="card-head"><h3>' + esc(tr('adminCoins')) + '</h3><small>' + COIN_KEYS.length + '</small></div>' +
      '<div class="ad-coin ad-coin-head"><span>' + esc(tr('adminColCoin')) + '</span><span>' + esc(tr('adminColAmt')) + '</span><span>' + esc(tr('adminColW')) + '</span><span>' + esc(tr('adminColOn')) + '</span></div>';
    COIN_KEYS.forEach(function (sym) {
      const a = A.coins[sym], d = COINS[sym];
      h += '<div class="ad-coin" data-adrow="' + sym + '">' +
        '<span class="ad-sym"><img src="' + d.src + '" alt=""><b>' + esc(d.short) + '</b></span>' +
        '<input class="ad-num" type="number" inputmode="decimal" data-ad-amt="' + sym + '" min="0.1" max="20" step="0.1" value="' + a.amt + '" aria-label="' + esc(sym + ' ' + tr('adminColAmt')) + '">' +
        '<input class="ad-num" type="number" inputmode="decimal" data-ad-w="' + sym + '" min="0" max="10" step="0.5" value="' + a.w + '" aria-label="' + esc(sym + ' ' + tr('adminColW')) + '">' +
        '<button type="button" class="ad-tg' + (a.on ? ' on' : '') + '" data-ad-on="' + sym + '" role="switch" aria-checked="' + (a.on ? 'true' : 'false') + '" aria-label="' + esc(sym + ' ' + tr('adminColOn')) + '"><i></i></button></div>';
    });
    h += '<p class="note">' + esc(tr('adminCoinNote')) + '</p></div>';
    h += '<div class="ad-card"><div class="card-head"><h3>' + esc(tr('adminLimits')) + '</h3></div>';
    LIMIT_PERIODS.forEach(function (p) {
      const L = A.limits[p];
      h += '<div class="ad-limit" data-ad-limit="' + p + '">' +
        '<div class="ad-limit-top"><button type="button" class="ad-tg' + (L.on ? ' on' : '') + '" data-ad-lim-on="' + p + '" role="switch" aria-checked="' + (L.on ? 'true' : 'false') + '" aria-label="' + esc(tr('limit_' + p) + ' ' + tr('adminColOn')) + '"><i></i></button>' +
        '<b>' + esc(tr('limit_' + p)) + '</b>' +
        '<select class="ad-sel" data-ad-lim-type="' + p + '" aria-label="' + esc(tr('limit_' + p) + ' ' + tr('adminColType')) + '">' + typeOpts(L.type) + '</select>' +
        '<input class="ad-num" type="number" inputmode="numeric" data-ad-lim-val="' + p + '" min="0" step="1" value="' + L.value + '" aria-label="' + esc(tr('limit_' + p) + ' ' + tr('adminColValue')) + '"></div></div>';
    });
    h += '<p class="note">' + esc(tr('adminLimitNote')) + '</p><div class="ad-progs" id="adminProgress">' + adminProgressHtml() + '</div></div>';
    const bound = state.wallet.address;
    const bindLine = bound
      ? '<b class="mono">' + esc(maskAddr(bound)) + '</b><small class="mono">' + esc(bound) + '</small><small class="mono">' + esc(tr('walletDevice') + ' ' + (state.wallet.device || '—')) + '</small>'
      : '<b>' + esc(tr('adminBindNone')) + '</b><small class="mono">' + esc(tr('walletDevice') + ' ' + state.deviceId) + '</small>';
    h += '<div class="ad-card"><div class="card-head"><h3>' + esc(tr('adminSecurity')) + '</h3></div>' +
      '<button id="adSecOne" class="srow" type="button" role="switch" aria-checked="' + (A.sec.oneWallet ? 'true' : 'false') + '" style="margin-bottom:8px"><span><b>' + esc(tr('adminOneWallet')) + '</b></span><i class="sw' + (A.sec.oneWallet ? ' on' : '') + '"></i></button>' +
      '<button id="adSecKyc" class="srow" type="button" role="switch" aria-checked="' + (A.sec.kyc ? 'true' : 'false') + '"><span><b>' + esc(tr('adminKyc')) + '</b></span><i class="sw' + (A.sec.kyc ? ' on' : '') + '"></i></button>' +
      '<div class="ad-bind"><small>' + esc(tr('adminBindCur')) + '</small>' + bindLine + '</div>' +
      (bound ? '<button id="adUnbind" class="ad-ghost" type="button">' + esc(tr('adminUnbind')) + '</button>' : '') +
      '<p class="note">' + esc(tr('adminSecNote')) + '</p></div>';
    h += '<div class="ad-card"><div class="card-head"><h3>' + esc(tr('adminPool')) + '</h3></div>' +
      '<div class="ad-pool-row"><input id="adPool" class="ad-num ad-pool-in" type="number" inputmode="numeric" min="0" step="100" value="' + A.pool + '" aria-label="' + esc(tr('adminPool')) + '"><button type="button" id="adPoolReset" class="ad-pool-reset">' + esc(tr('adminPoolReset')) + '</button></div>' +
      '<p class="note" id="adPoolOut"></p><p class="note">' + esc(tr('adminPoolNote')) + '</p></div>';
    h += '<button type="button" id="adReset" class="danger-btn" style="width:100%">' + esc(tr('adminReset')) + '</button>';
    body.innerHTML = h;
    bindAdmin();
    updateAdminLiveValues();
  }
  function bindAdmin() {
    const A = state.admin;
    const body = $('adminBody');
    const spawn = $('adSpawn'), cap = $('adCap');
    if (spawn) spawn.addEventListener('input', function () {
      let v = clamp(Number(spawn.value) || 150, 50, 500);
      if (A.captureRadius > v) { A.captureRadius = v; if (cap) cap.value = v; saveAdminNum('capture', A.captureRadius); const o = $('adCapOut'); if (o) o.textContent = v + 'm'; }
      A.spawnRadius = v; saveAdminNum('spawn', v);
      const o = $('adSpawnOut'); if (o) o.textContent = v + 'm';
      applyAdminRadii();
    });
    if (cap) cap.addEventListener('input', function () {
      let v = clamp(Number(cap.value) || 45, 20, 200);
      if (v > A.spawnRadius) { A.spawnRadius = v; if (spawn) spawn.value = v; saveAdminNum('spawn', v); const o = $('adSpawnOut'); if (o) o.textContent = v + 'm'; }
      A.captureRadius = v; saveAdminNum('capture', v);
      const o = $('adCapOut'); if (o) o.textContent = v + 'm';
      applyAdminRadii();
    });
    body.querySelectorAll('[data-ad-amt]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        const sym = inp.getAttribute('data-ad-amt');
        const v = clamp(Number(inp.value) || 1, 0.1, 20);
        inp.value = v; A.coins[sym].amt = v; saveAdminNum('coin.' + sym + '.amt', v);
      });
    });
    body.querySelectorAll('[data-ad-w]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        const sym = inp.getAttribute('data-ad-w');
        const v = clamp(Number(inp.value) || 0, 0, 10);
        inp.value = v; A.coins[sym].w = v; saveAdminNum('coin.' + sym + '.w', v);
        filterDisabledCoins();
      });
    });
    body.querySelectorAll('[data-ad-on]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const sym = btn.getAttribute('data-ad-on');
        A.coins[sym].on = !A.coins[sym].on;
        btn.classList.toggle('on', A.coins[sym].on);
        btn.setAttribute('aria-checked', A.coins[sym].on ? 'true' : 'false');
        saveAdminNum('coin.' + sym + '.on', A.coins[sym].on);
        filterDisabledCoins();
        CH.Audio.play('tap');
      });
    });
    body.querySelectorAll('[data-ad-lim-on]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const p = btn.getAttribute('data-ad-lim-on');
        A.limits[p].on = !A.limits[p].on;
        btn.classList.toggle('on', A.limits[p].on);
        btn.setAttribute('aria-checked', A.limits[p].on ? 'true' : 'false');
        S.set('admin.limit.' + p, A.limits[p]);
        updateAdminLiveValues();
        renderLimitCard();
        CH.Audio.play('tap');
      });
    });
    body.querySelectorAll('[data-ad-lim-type]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const p = sel.getAttribute('data-ad-lim-type');
        A.limits[p].type = (sel.value === 'usd' || sel.value === 'chc') ? sel.value : 'count';
        S.set('admin.limit.' + p, A.limits[p]);
        updateAdminLiveValues(); renderLimitCard();
      });
    });
    body.querySelectorAll('[data-ad-lim-val]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        const p = inp.getAttribute('data-ad-lim-val');
        const v = Math.max(0, Number(inp.value) || 0);
        inp.value = v; A.limits[p].value = v;
        S.set('admin.limit.' + p, A.limits[p]);
        updateAdminLiveValues(); renderLimitCard();
      });
    });
    const pool = $('adPool');
    if (pool) pool.addEventListener('change', function () {
      const v = Math.max(0, Number(pool.value) || 0);
      pool.value = v; A.pool = v; S.set('admin.pool', v);
      updateAdminLiveValues();
    });
    const secOne = $('adSecOne');
    if (secOne) secOne.addEventListener('click', function () {
      A.sec.oneWallet = !A.sec.oneWallet;
      S.set('admin.sec.oneWallet', A.sec.oneWallet);
      renderAdmin(); renderWalletCard();
      CH.Audio.play('tap');
    });
    const secKyc = $('adSecKyc');
    if (secKyc) secKyc.addEventListener('click', function () {
      A.sec.kyc = !A.sec.kyc;
      S.set('admin.sec.kyc', A.sec.kyc);
      renderAdmin(); renderWalletCard();
      CH.Audio.play('tap');
    });
    const unb = $('adUnbind');
    if (unb) unb.addEventListener('click', function () { unbindWallet(); toast(tr('adminUnbindDone')); renderAdmin(); });
    const pr = $('adPoolReset');
    if (pr) pr.addEventListener('click', function () {
      state.poolUsed = 0; S.set('pool.used', 0);
      updateAdminLiveValues(); updateWalletHero();
      toast(tr('adminApplied'));
    });
    const tnSel = $('adTestnet');
    if (tnSel) tnSel.addEventListener('change', function () {
      const v = TESTNETS[tnSel.value] ? tnSel.value : 'bsc-testnet';
      A.defaultTestnet = v;
      S.set('admin.testnet', v);
      setTestnet(v, true);
      renderAdmin();
      toast(tr('adminApplied'));
    });
    [['Bsc', 'bsc'], ['Base', 'base']].forEach(function (pair) {
      const key = pair[0], fam = pair[1];
      const inp = $('adTreasury' + key), sv = $('adTreasury' + key + 'Save'), cp = $('adTreasury' + key + 'Copy');
      if (cp) cp.addEventListener('click', function () { copyText(A.treasury[fam] || DEFAULT_TREASURY[fam], inp || cp); });
      if (sv && inp) sv.addEventListener('click', function () {
        const v = String(inp.value || '').trim();
        const msgEl = $('adTreasuryMsg');
        if (!/^0x[a-fA-F0-9]{40}$/.test(v)) {
          if (msgEl) msgEl.textContent = tr('adminTreasuryInvalid');
          CH.Audio.play('deny');
          return;
        }
        A.treasury[fam] = v;
        S.set('admin.treasury.' + fam, v);
        toast(tr('adminTreasurySaved'));
        CH.Audio.play('upgrade');
        renderAdmin();
        renderWalletAll();
        if (state.airTab === 'b2b') renderB2B();
      });
    });
    const rs = $('adReset');
    if (rs) rs.addEventListener('click', function () {
      resetAdminDefaults();
      renderAdmin();
      toast(tr('adminResetDone'));
    });
  }
  function filterDisabledCoins() {
    field.coins = field.coins.filter(function (c) { return c.kind === 'capsule' || coinEnabled(c.sym); });
    topUpField();
    refreshField();
    updateMapSummary();
    updateMapCard();
    if (state.tab === 'ar' && arView && arView.targetId && !coinById(arView.targetId)) {
      const n = nearestCoin(); arView.setTarget(n ? n.id : null);
    }
  }
  function resetAdminDefaults() {
    const A = state.admin;
    A.spawnRadius = 150; A.captureRadius = 45; A.pool = 0;
    A.sec.oneWallet = true; A.sec.kyc = false;
    COIN_KEYS.forEach(function (sym) { A.coins[sym] = { amt: 1, w: 1, on: true }; });
    A.limits.day = { on: false, type: 'count', value: 10 };
    A.limits.week = { on: false, type: 'count', value: 50 };
    A.limits.month = { on: false, type: 'count', value: 200 };
    try {
      const ks = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('ch.admin.') === 0) ks.push(k); }
      ks.forEach(function (k) { localStorage.removeItem(k); });
      localStorage.removeItem('ch.pool.used');
    } catch (e) {}
    state.poolUsed = 0;
    A.defaultTestnet = 'bsc-testnet';
    A.treasury = { bsc: DEFAULT_TREASURY.bsc, base: DEFAULT_TREASURY.base };
    S.remove('testnet');
    state.testnet = 'bsc-testnet';
    applyAdminRadii();
    renderTestnetCard();
    renderWalletCard(); renderLimitCard(); updateWalletHero();
  }

  /* ========================================================= SETTINGS / LANG / I18N ========================================================= */
  function applyI18n() {
    document.documentElement.lang = CH.lang;
    document.title = tr('docTitle');
    applyI18nIn(document);
    ['langLabelMap', 'langLabelWal', 'langLabelAir'].forEach(function (id) {
      const el = $(id); if (el) el.textContent = CH.lang === 'ko' ? 'EN' : 'KO';
    });
    const ko = $('langKo'), en = $('langEn');
    if (ko) ko.classList.toggle('on', CH.lang === 'ko');
    if (en) en.classList.toggle('on', CH.lang === 'en');
  }
  function setLang(lang) {
    CH.lang = lang === 'en' ? 'en' : 'ko';
    S.set('lang', CH.lang);
    applyI18n();
    renderStagePills();
    renderWalletAll();
    updateMapSummary();
    updateMapCard();
    renderLive();
    renderB2B();
    setAirTab(state.airTab);
    if (arView) { arView._setBadge(); if (!arView.camOn) { if (!arView.noticeEl.hidden) arView.noticeEl.textContent = tr('arCamDenied'); } }
    if (!$('adminSheet').hidden) renderAdmin();
    syncSettings();
    CH.Audio.play('tap');
  }
  CH.setLang = setLang;

  function syncSettings() {
    const bgm = $('swBgm'), sfx = $('swSfx');
    if (bgm) { bgm.setAttribute('aria-checked', state.settings.bgm ? 'true' : 'false'); bgm.querySelector('.sw').classList.toggle('on', state.settings.bgm); }
    if (sfx) { sfx.setAttribute('aria-checked', state.settings.sfx ? 'true' : 'false'); sfx.querySelector('.sw').classList.toggle('on', state.settings.sfx); }
    if (CH.Audio) { CH.Audio.setBgm(state.settings.bgm); CH.Audio.setSfx(state.settings.sfx); }
  }

  function openSheet(name) {
    closeAllSheets();
    if (name === 'settings') { $('settingsSheet').hidden = false; syncSettings(); }
    else if (name === 'admin') { $('adminSheet').hidden = false; renderAdmin(); }
  }
  CH.openAdmin = function () { openSheet('admin'); };

  /* ========================================================= EVENTS ========================================================= */
  function bindEvents() {
    // tab bar
    document.querySelectorAll('#tabbar .tab').forEach(function (b) {
      b.addEventListener('click', function () { CH.Audio.unlock(); switchTab(b.getAttribute('data-tab')); });
    });
    // header buttons
    ['btnSetMap', 'btnSetWal', 'btnSetAir'].forEach(function (id) {
      const el = $(id); if (el) el.addEventListener('click', function () { openSheet('settings'); });
    });
    ['btnLangMap', 'btnLangWal', 'btnLangAir'].forEach(function (id) {
      const el = $(id); if (el) el.addEventListener('click', function () { setLang(CH.lang === 'ko' ? 'en' : 'ko'); });
    });

    // map
    $('mapStages').addEventListener('click', function (e) {
      const b = e.target.closest ? e.target.closest('[data-stage]') : null;
      if (b) setStage(b.getAttribute('data-stage'));
    });
    $('mapZoomIn').addEventListener('click', function () { if (mapView) mapView.zoomBy(1.35); });
    $('mapZoomOut').addEventListener('click', function () { if (mapView) mapView.zoomBy(1 / 1.35); });
    $('mapRecenter').addEventListener('click', function () { if (mapView) { mapView.recenter(); CH.Audio.play('tap'); } });
    $('mapGps').addEventListener('click', requestGps);
    $('mapWalkBtn').addEventListener('click', simWalk);
    $('btnArMode').addEventListener('click', function () { CH.Audio.unlock(); switchTab('ar'); });
    $('mcArBtn').addEventListener('click', function () {
      const id = state.selectedCoinId;
      hideMapCard();
      switchTab('ar');
      if (id && arView) {
        const c = coinById(id);
        if (c) { arView.setTarget(id); arView.faceNearest(c); }
      }
    });
    $('mcClose').addEventListener('click', function () {
      state.selectedCoinId = null; if (mapView) mapView.selectedId = null; hideMapCard();
    });

    // AR
    $('arBack').addEventListener('click', function () { switchTab('map'); });
    $('arBtnCam').addEventListener('click', function () {
      CH.Audio.unlock();
      if (arView) arView.startCamera();
    });
    $('arBtnSim').addEventListener('click', function () {
      CH.Audio.unlock();
      if (arView) arView.useSimulator(false);
      haptic(10);
    });
    $('arCamBtn').addEventListener('click', function () {
      if (!arView) return;
      if (arView.camOn) { arView.stopCamera(); arView.useSimulator(false); toast(tr('arSimBadge')); }
      else arView.startCamera();
    });
    $('arTurnL').addEventListener('click', function () { if (arView) arView.turnBy(-22); });
    $('arTurnR').addEventListener('click', function () { if (arView) arView.turnBy(22); });
    $('arWalk').addEventListener('click', simWalk);

    // wallet
    $('walRedeem').addEventListener('click', function () { openRedeem(); });
    $('walTransfer').addEventListener('click', function () { openTransfer(); });
    $('walExchange').addEventListener('click', function () { openExchange(); });
    $('btnHistory').addEventListener('click', openHistory);
    const tnetBox = $('testnetCard');
    if (tnetBox) {
      tnetBox.addEventListener('click', function (e) {
        const tb = e.target.closest ? e.target.closest('[data-testnet]') : null;
        if (tb) { setTestnet(tb.getAttribute('data-testnet')); return; }
        const mn = e.target.closest ? e.target.closest('[data-mainnet-check]') : null;
        if (mn) checkMainnet(mn.getAttribute('data-mainnet-check'));
      });
      tnetBox.addEventListener('toggle', function (e) {
        if (e.target && e.target.classList && e.target.classList.contains('tnet-mainnet')) state.mnOpen = !!e.target.open;
      }, true);
    }
    document.addEventListener('click', function (e) {
      const c = e.target && e.target.closest ? e.target.closest('[data-copy]') : null;
      if (c) copyText(c.getAttribute('data-copy'), c);
    });
    $('coinList').addEventListener('click', function (e) {
      const rb = e.target.closest ? e.target.closest('[data-cc-redeem]') : null;
      if (rb) { openRedeem(rb.getAttribute('data-cc-redeem')); return; }
      const ex = e.target.closest ? e.target.closest('[data-cc-exchange]') : null;
      if (ex) { openExchange(ex.getAttribute('data-cc-exchange')); return; }
    });

    // airdrops
    $('airSeg').addEventListener('click', function (e) {
      const b = e.target.closest ? e.target.closest('[data-air]') : null;
      if (b) setAirTab(b.getAttribute('data-air'));
    });
    $('airAdminBtn').addEventListener('click', function () { openSheet('admin'); });

    // sheets: close buttons / backdrops
    document.querySelectorAll('.sheet-wrap').forEach(function (w) {
      w.addEventListener('click', function (e) {
        const c = e.target && e.target.closest ? e.target.closest('[data-close]') : null;
        if (c && w.contains(c)) {
          w.hidden = true; CH.Audio.play('tap');
        }
      });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAllSheets(); });

    // settings
    $('swBgm').addEventListener('click', function () {
      state.settings.bgm = !state.settings.bgm;
      S.set('snd.bgm', state.settings.bgm);
      syncSettings(); CH.Audio.unlock(); CH.Audio.play('tap');
    });
    $('swSfx').addEventListener('click', function () {
      state.settings.sfx = !state.settings.sfx;
      S.set('snd.sfx', state.settings.sfx);
      syncSettings(); CH.Audio.unlock(); CH.Audio.play('tap');
    });
    $('langKo').addEventListener('click', function () { setLang('ko'); });
    $('langEn').addEventListener('click', function () { setLang('en'); });
    $('btnAdmin').addEventListener('click', function () { openSheet('admin'); });
    $('btnReset').addEventListener('click', function () { $('resetRow').classList.add('open'); });
    $('resetNo').addEventListener('click', function () { $('resetRow').classList.remove('open'); });
    $('resetYes').addEventListener('click', function () {
      closeAllSheets();
      S.clearAll();
      toast(tr('resetDone'));
      setTimeout(function () { location.reload(); }, 350);
    });
  }

  /* ========================================================= INIT ========================================================= */
  function liveField() { refreshField(); return field; }
  function mapFieldData() {
    return { userRel: field.userRel, coins: field.coins, heading: arView ? arView.getHeading() : 0 };
  }

  function init() {
    loadState();
    // field first (mapView needs it)
    ensureField(true);

    mapView = new CH.MapView($('mapCanvas'), { getField: mapFieldData, onSelect: onMapSelect });
    mapView.preload(COIN_KEYS, function (sym) { return COINS[sym].src; });
    mapView.setStage(state.stage);
    mapView.recenter();
    CH.mapView = mapView;

    arView = new CH.ARView($('view-ar'), {
      getField: liveField,
      captureText: function (coin) {
        const amt = CH._lastCapture ? CH._lastCapture.amt : coin.amount;
        return tr('arCapturedFmt', { amt: fmtAmt(coin.sym, amt), sym: coin.sym, usd: fmtUsdSmart(amt * COINS[coin.sym].price) });
      },
      onTapCoin: function (coin) {
        if (!coin) return;
        if (coin.dist > field.captureRadius) {
          toast(tr('arFarFmt', { d: Math.round(coin.dist) }));
          CH.Audio.play('deny');
          return;
        }
        const res = tryCapture(coin);
        if (!res) return;
        CH._lastCapture = res;
        const vis = arView.vis.find(function (v) { return v.coin.id === coin.id; });
        arView.burst(coin, vis);
        if (res.nearBonus) toast(tr('arNearBonusToast'));
        if (!coinById(arView.targetId)) arView.setTarget(null);
        // in simulator, gently face the next nearest coin once the burst lands
        if (!arView.camOn) setTimeout(function () {
          if (state.tab !== 'ar' || !arView || arView.camOn) return;
          let n = arView.targetId ? coinById(arView.targetId) : null;
          if (!n) n = nearestCoin();
          if (n) { arView.setTarget(n.id); arView.faceNearest(n); }
        }, 650);
      },
      onStatus: function (status) {
        if (arView) {
          arView.root.classList.toggle('cam-active', status === 'camera' && arView.hasCompass);
        }
      },
      onNeedTurn: function () { toast(tr('arTurnFind')); }
    });
    arView.preload(COIN_KEYS, function (sym) { return COINS[sym].src; });
    CH.arView = arView;

    applyI18n();
    renderStagePills();
    updateGpsChip();
    updateMapSummary();
    renderWalletAll();
    renderLive();
    setAirTab('live');
    syncSettings();
    bindEvents();
    switchTab('map', true);
    initWeb3();
    if (CH.Audio) { CH.Audio.setBgm(state.settings.bgm); CH.Audio.setSfx(state.settings.sfx); }

    setInterval(function () {
      if (state.campaign) {
        if (Date.now() >= state.campaign.ends) endCampaign();
        else tickCampaignUi();
      }
      // prune expired capsules
      const before = field.coins.length;
      const now = Date.now();
      field.coins = field.coins.filter(function (c) { return c.kind !== 'capsule' || (c.ttl && c.ttl > now); });
      if (field.coins.length !== before) { refreshField(); updateMapSummary(); }
      if (state.tab === 'map') updateMapSummary();
      if (state.tab === 'map' && state.selectedCoinId) updateMapCard();
      if (state.tab === 'wallet') updateWalletHero();
    }, 1000);

    // testing / integration handle
    window.__ch = {
      state: state, COINS: COINS, PKGS: PKGS, COIN_KEYS: COIN_KEYS,
      field: field, get mapView() { return mapView; }, get arView() { return arView; },
      switchTab: switchTab, setStage: setStage, setLang: setLang, requestGps: requestGps, simWalk: simWalk,
      tryCapture: tryCapture, ensureField: ensureField, refreshField: refreshField, nearestCoin: nearestCoin, coinById: coinById,
      renderAdmin: renderAdmin, openAdmin: function () { openSheet('admin'); }, openSettings: function () { openSheet('settings'); },
      bindWallet: bindWallet, unbindWallet: unbindWallet, walletIsLocked: walletIsLocked, walletOwnedByOther: walletOwnedByOther,
      totalValue: totalValue, periodSummary: periodSummary, canCapture: canCapture, launchCampaign: launchCampaign, endCampaign: endCampaign,
      openRedeem: openRedeem, openTransfer: openTransfer, openExchange: openExchange, openHistory: openHistory,
      addRandomCoin: addRandomCoin, renderWalletAll: renderWalletAll, updateMapSummary: updateMapSummary,
      toast: toast, setAirTab: setAirTab, renderB2B: renderB2B, renderLive: renderLive,
      setTestnet: setTestnet, currentTestnet: currentTestnet, connectWeb3: connectWeb3, disconnectWeb3: disconnectWeb3,
      refreshOnchain: refreshOnchain, checkMainnet: checkMainnet, renderTestnetCard: renderTestnetCard,
      treasuryFor: treasuryFor, testnetTxHash: testnetTxHash, coinSupport: coinSupport, copyText: copyText
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
