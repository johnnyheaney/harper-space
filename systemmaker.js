/* Harper's Space Adventure: Solar System Maker.
   Build a whole solar system of your own: pick the star, add up to 8 planets (each one designed in the
   Planet Maker), move them closer to or further from the star, add a belt and a comet, and watch it all go round.
   Exposes window.SystemMaker. Needs global THREE (r128) and window.PlanetMaker. */
(function () {
  'use strict';
  var T = window.THREE;
  function PMk() { return window.PlanetMaker; }

  /* ======================================================================
     LINES. Every fixed spoken line lives here as a literal ['who', 'text'] pair.
     "Harper" always means the player (the game swaps names when Oda is captain).
     ====================================================================== */
  var OPEN_LINES = [
    ['leo', 'Welcome to the Solar System Maker, Harper! You are in charge of a whole solar system. Pick a star, then add some planets!'],
    ['leo', 'Welcome back to your solar system, Harper!']
  ];
  var FIRST_ADD_LINE = ['leo', 'Your first planet! Tap it to design it, or move it closer to the star or further away.'];
  var ADD_LINES = [
    ['oda', 'Another planet! Yay!'],
    ['harper', 'This solar system is getting busy!'],
    ['dad', 'Ooh, I like that one.'],
    ['mum', 'What a lovely colour!']
  ];
  var FULL_LINE = ['leo', 'Eight planets, just like our Solar System! That is the most you can have.'];
  var REMOVE_LINE = ['harper', 'Bye bye, little planet!'];
  var SURPRISE_LINES = [
    ['oda', 'Again! Again!'],
    ['harper', 'Whoa, a whole new solar system!'],
    ['dad', 'Ha! I did not see that coming!']
  ];
  // Same order as STAR_IDS.
  var STAR_LINES = [
    ['leo', 'A yellow star, just like our Sun. It is a great star for planets.'],
    ['leo', 'A red dwarf! It is small and cool, so the warm, cosy zone is very close to the star.'],
    ['leo', 'A blue star! It is super hot and bright, so the warm zone is far away from it.'],
    ['leo', 'A white dwarf is a tiny leftover star. It is only about as big as Earth!'],
    ['leo', 'Two suns! Your planets will have two sunrises and two sunsets every day.']
  ];
  // Things Leo says once when a planet lands somewhere interesting.
  var ZONE_LINES = {
    goldilocks: ['leo', 'That planet is in the Goldilocks zone! Not too hot, not too cold, just right for water.'],
    alive: ['leo', 'Perfect! Water and warm starlight. Living things might grow on a planet like that!'],
    melt: ['leo', 'Uh oh! An ice planet that close to its star would melt into an ocean!'],
    freeze: ['leo', 'Brrr! Out there, a lava planet would cool down and freeze solid.'],
    hotgas: ['leo', 'A gas giant right next to its star is called a hot Jupiter. Astronomers have found lots of them!'],
    frozenocean: ['leo', 'That far out, the oceans would freeze into ice!'],
    farout: ['harper', 'That planet is so far away! It must be really dark and cold.']
  };
  var BELT_LINE = ['leo', 'A belt is a big ring of space rocks. Our Solar System has two: the asteroid belt and the Kuiper belt.'];
  var COMET_LINE = ['leo', 'A comet! Its tail always points away from the star, because starlight and the star wind push it.'];
  var ZONE_SHOW_LINE = ['leo', 'The green ring is the Goldilocks zone. A planet there is just the right warmth for water.'];
  var EARTH_LINE = ['leo', 'The blue dashed line shows how far Earth is from our Sun, so you can compare.'];
  var TOP_LINE = ['harper', 'Wow, I can see the whole solar system from above!'];
  var FAST_LINE = ['oda', 'Wheee! Faster!'];
  var VISIT_LINE = ['leo', 'Let us go and explore it! Hold on tight, Captain!'];
  var NAME_LINES = [
    ['oda', 'That is a silly name!'],
    ['harper', 'Ha ha, I love that name!']
  ];
  var STAR_REWARD_LINES = [
    ['leo', 'Three planets! You have won a star!'],
    ['leo', 'A planet in the Goldilocks zone! That is another star for you!'],
    ['leo', 'A full solar system with eight planets! You are a real star maker!']
  ];

  /* ------------------------------------------------------------------ data */
  var TAU = Math.PI * 2;
  var MAX_PLANETS = 8, MAX_NAME = 30;
  // Where things can orbit, in AU (1 AU = how far Earth is from the Sun). Shown evenly spaced so it all fits.
  var SLOTS = [0.05, 0.1, 0.2, 0.3, 0.5, 0.7, 1, 1.5, 2.5, 4, 6, 10, 15, 20, 30, 45];
  var R0 = 3.6, GAP = 2.8;
  function slotR(i) { return R0 + GAP * i; }
  // Any distance in AU to a distance in the picture (smooth in-between the slots).
  function visR(au) {
    if (au <= SLOTS[0]) return R0 * Math.max(0.15, au / SLOTS[0]);
    for (var i = 1; i < SLOTS.length; i++) {
      if (au <= SLOTS[i]) {
        var f = Math.log(au / SLOTS[i - 1]) / Math.log(SLOTS[i] / SLOTS[i - 1]);
        return slotR(i - 1) + GAP * f;
      }
    }
    return slotR(SLOTS.length - 1) + GAP * Math.log(au / SLOTS[SLOTS.length - 1]) / Math.log(1.5);
  }

  var STAR_IDS = ['sun', 'red', 'blue', 'white', 'twin'];
  // L = brightness compared with our Sun, M = weight compared with our Sun. Real values for real kinds of star.
  var STARS = {
    sun: { label: 'Yellow star', like: 'like our Sun', color: '#ffd166', core: '#fff6c8', glow: '#ffb347', size: 1.6, L: 1, M: 1, minSlot: 0,
      fact: 'A yellow star like our Sun. Its surface is about 5,500 °C and it will shine for about 10 billion years.' },
    red: { label: 'Red dwarf', like: 'like Proxima Centauri', color: '#ff6a4d', core: '#ffc2a8', glow: '#ff4d3a', size: 1.0, L: 0.04, M: 0.4, minSlot: 0,
      fact: 'Red dwarfs are small, cool stars. They are the most common stars in our galaxy and can shine for trillions of years.' },
    blue: { label: 'Blue star', like: 'like Vega', color: '#8fd0ff', core: '#eef8ff', glow: '#5aa8ff', size: 2.2, L: 40, M: 2.1, minSlot: 0,
      fact: 'Blue stars are big, bright and super hot, about 10,000 °C on the surface. They use up their fuel much faster than our Sun.' },
    white: { label: 'White dwarf', like: 'like Sirius B', color: '#e8f0ff', core: '#ffffff', glow: '#b9c8ff', size: 0.5, L: 0.003, M: 0.6, minSlot: 0,
      fact: 'A white dwarf is what is left when a star like our Sun runs out of fuel. It is only about as big as Earth, but super heavy.' },
    twin: { label: 'Two suns', like: 'like Kepler-16', color: '#ffb35c', core: '#fff0d0', glow: '#ff9a3a', size: 0.95, L: 0.6, M: 0.9, minSlot: 2,
      fact: 'Two stars can dance around each other. Astronomers have found real planets that orbit two suns, like Kepler-16b.' }
  };
  // Goldilocks zone, in AU for a star as bright as our Sun (it grows with the square root of brightness).
  var HZ_IN = 0.95, HZ_OUT = 1.67;

  var SPEEDS = [['pause', '⏸', 'Pause', 0], ['slow', '🐢', 'Slow', 0.35], ['normal', '▶️', 'Normal', 1], ['fast', '🐇', 'Fast', 5]];

  var SYS_A = ['Sparkle', 'Twinkle', 'Cosmic', 'Galaxy', 'Rainbow', 'Starlight', 'Moonbeam', 'Comet', 'Wobble', 'Giggle', 'Biscuit', 'Glitter', 'Snuggle', 'Bubble', 'Zoom', 'Marshmallow', 'Jellybean', 'Super'];
  var SYS_B = ['System', 'Star System', 'Solar System', 'Planet Family', 'Space Gang'];
  var STAR_NAMES = ['Sunny', 'Blaze', 'Glimmer', 'Sparky', 'Twinkles', 'Goldie', 'Shine', 'Flare', 'Ember', 'Nova', 'Lumi', 'Dazzle'];

  /* --------------------------------------------------------------- helpers */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function chars(s) { return Array.from ? Array.from(s) : String(s).split(''); }
  function cleanText(s, max) {
    s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>{}\\]/g, '').replace(/\s+/g, ' ').trim();
    return chars(s).slice(0, max).join('');
  }
  function cleanInput(s, max) {
    s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>{}\\]/g, '').replace(/\s+/g, ' ').replace(/^\s+/, '');
    return chars(s).slice(0, max).join('');
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pick(a) { return a[Math.floor(Math.random() * a.length) % a.length]; }
  function hook(fn, a, b, c) { try { var H = window.GameHooks; if (H && typeof H[fn] === 'function') return H[fn](a, b, c); } catch (e) { /* ignore */ } return undefined; }
  function num(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function hexToInt(h) { return parseInt(String(h).replace('#', ''), 16); }

  /* ------------------------------------------------------------ the science */
  function starOf(sys) { return STARS[sys.star] || STARS.sun; }
  function zoneAU(sys) { var s = Math.sqrt(starOf(sys).L); return [HZ_IN * s, HZ_OUT * s]; }
  // How warm a planet is from where it orbits: 0 scorching, 1 hot, 2 just right, 3 cold, 4 freezing
  function warmth(sys, au) {
    var z = zoneAU(sys);
    if (au < z[0] * 0.45) return 0;
    if (au < z[0]) return 1;
    if (au <= z[1]) return 2;
    if (au < z[1] * 4) return 3;
    return 4;
  }
  var WARMTH = [
    { emoji: '🔥', label: 'Scorching hot', cls: 'hot' },
    { emoji: '☀️', label: 'Too hot', cls: 'warm' },
    { emoji: '🌱', label: 'Just right', cls: 'ok' },
    { emoji: '❄️', label: 'Too cold', cls: 'cool' },
    { emoji: '🧊', label: 'Freezing', cls: 'cold' }
  ];
  function yearDays(sys, au) { return 365.25 * Math.sqrt(au * au * au / starOf(sys).M); }
  function yearText(days) {
    if (days < 2) return Math.max(1, Math.round(days * 24)) + ' hours';
    if (days < 700) return num(days) + ' days';
    var y = days / 365.25;
    return (y < 10 ? y.toFixed(1).replace(/\.0$/, '') : num(y)) + ' Earth years';
  }
  function lightText(au) {
    var min = au * 8.317;
    if (min < 1) return Math.max(1, Math.round(min * 60)) + ' seconds';
    if (min < 90) { var m = Math.round(min); return m + (m === 1 ? ' minute' : ' minutes'); }
    var h = min / 60; return h.toFixed(1).replace(/\.0$/, '') + ' hours';
  }
  // How long one trip round the star takes on screen, in seconds at Normal speed. Inner planets are faster, like real ones.
  function visPeriod(sys, au) { return Math.max(2.5, 12 * Math.pow(yearDays(sys, au) / 365.25, 0.4)); }

  function planetFacts(sys, p) {
    var au = SLOTS[p.slot], w = warmth(sys, au), S = starOf(sys), d = p.d, out = [];
    var dist = au < 1 ? (au === 0.5 ? 'half' : num(au * 100) + '%') + ' as far from its star as Earth is from the Sun' :
      au === 1 ? 'exactly as far from its star as Earth is from the Sun' : au + ' times as far from its star as Earth is from the Sun';
    out.push(d.name + ' is ' + dist + '.');
    out.push('A year here lasts ' + yearText(yearDays(sys, au)) + '.');
    out.push('Starlight takes ' + lightText(au) + ' to reach it.');
    var wf = [
      'It is scorching hot here, much hotter than an oven!',
      'It is too hot here for water to stay liquid.',
      'It is in the Goldilocks zone: not too hot, not too cold, just right for water!',
      'It is too cold here for liquid water, so any water is frozen.',
      'It is freezing out here, even colder than Pluto!'
    ][w];
    if (w === 4 && au < 30) wf = 'It is freezing out here, so far that the star looks small.';
    out.push(wf);
    if (sys.star === 'twin') out.push('It has two suns in its sky!');
    else if (sys.star === 'red' && w >= 1 && w <= 2) out.push('Its red dwarf star makes the sky glow orange and red.');
    return out;
  }

  /* ------------------------------------------------------- system + normalize */
  function sillySystemName() {
    var a = pick(SYS_A), b = pick(SYS_B), f = Math.floor(Math.random() * 3);
    if (f === 0) return 'The ' + a + ' ' + b;
    if (f === 1) return a + ' ' + b;
    return 'The ' + pick(STAR_NAMES) + ' ' + b;
  }
  function randomPlanet(maker) {
    var P = PMk(), types = P.TYPES, pal = P.PALETTE;
    var t = pick(types), src = { type: t, seed: 1 + Math.floor(Math.random() * 2147483000), maker: maker, name: P.sillyName() };
    if (Math.random() < 0.55) { src.color = pick(pal); src.color2 = pick(pal); }
    src.pattern = Math.random() < 0.5 ? undefined : pick(P.PATTERNS);
    src.size = t === 'gas' ? 'big' : pick(P.SIZES);
    src.rings = t === 'gas' ? pick(['thin', 'wide', 'rainbow', 'none']) : pick(['none', 'none', 'none', 'thin', 'wide', 'rainbow']);
    src.ringColor = pick(pal);
    src.moons = pick([0, 0, 1, 1, 2, 3, 4]);
    src.moonColor = pick(['#9aa0b5', '#e8c9a8', '#fdf8ff', '#ffb3d1', '#a0643c', pick(pal)]);
    src.clouds = Math.random() < 0.35; src.glow = Math.random() < 0.6; src.face = Math.random() < 0.12;
    return P.normalize(src);
  }

  function normalize(src, captain) {
    var s = src && typeof src === 'object' ? src : {}, P = PMk();
    var star = STAR_IDS.indexOf(s.star) >= 0 ? s.star : 'sun', minSlot = STARS[star].minSlot;
    var used = {}, planets = [];
    (Array.isArray(s.planets) ? s.planets : []).slice(0, MAX_PLANETS).forEach(function (p) {
      if (!p || typeof p !== 'object') return;
      var slot = Math.round(+p.slot); if (!isFinite(slot)) slot = 6;
      slot = clamp(slot, minSlot, SLOTS.length - 1);
      while (used[slot] && slot < SLOTS.length - 1) slot++;
      while (used[slot] && slot > minSlot) slot--;
      if (used[slot]) return;
      used[slot] = 1;
      var d = P.normalize(Object.assign({}, p.d || {}, captain && !(p.d && p.d.maker) ? { maker: captain } : {}));
      var a0 = +p.a0; if (!isFinite(a0)) a0 = Math.random() * TAU;
      planets.push({ d: d, slot: slot, a0: a0 });
    });
    planets.sort(function (a, b) { return a.slot - b.slot; });
    var belt = s.belt && typeof s.belt === 'object' ? s.belt : {};
    var bslot = Math.round(+belt.slot); if (!isFinite(bslot)) bslot = 8;
    var show = s.show && typeof s.show === 'object' ? s.show : {};
    var b = function (v, fb) { return typeof v === 'boolean' ? v : fb; };
    return {
      v: 1,
      name: cleanText(s.name, MAX_NAME) || (captain ? cleanText(captain + "'s Solar System", MAX_NAME) : 'My Solar System'),
      starName: cleanText(s.starName, 14) || 'Sunny',
      star: star,
      planets: planets,
      belt: { on: !!belt.on, slot: clamp(bslot, minSlot, SLOTS.length - 1) },
      comet: !!s.comet,
      show: { zone: b(show.zone, true), earth: b(show.earth, false), orbits: b(show.orbits, true), names: b(show.names, true) },
      awarded: clamp(Math.round(+s.awarded) || 0, 0, 3)
    };
  }
  function defaultSystem(captain, myPlanet) {
    var s = { star: 'sun', planets: [] };
    if (myPlanet) s.planets.push({ d: myPlanet, slot: 6, a0: 0.6 });
    return normalize(s, captain);
  }
  function surpriseSystem(captain, keepName) {
    var star = pick(STAR_IDS), S = STARS[star], n = 3 + Math.floor(Math.random() * 4), slots = [];
    for (var i = S.minSlot; i < SLOTS.length; i++) slots.push(i);
    slots.sort(function () { return Math.random() - 0.5; });
    slots = slots.slice(0, n);
    var sys = {
      name: keepName || sillySystemName(), starName: pick(STAR_NAMES), star: star,
      planets: slots.map(function (sl) { return { d: randomPlanet(captain), slot: sl, a0: Math.random() * TAU }; }),
      belt: { on: Math.random() < 0.6, slot: S.minSlot + Math.floor(Math.random() * (SLOTS.length - S.minSlot)) },
      comet: Math.random() < 0.5
    };
    return normalize(sys, captain);
  }
  function freeSlot(sys, near) {
    var min = starOf(sys).minSlot, used = {};
    sys.planets.forEach(function (p) { used[p.slot] = 1; });
    var order = [];
    for (var k = 0; k < SLOTS.length; k++) order.push(k);
    order.sort(function (a, b) { return Math.abs(a - near) - Math.abs(b - near) || a - b; });
    for (var j = 0; j < order.length; j++) if (order[j] >= min && !used[order[j]]) return order[j];
    return -1;
  }

  /* ------------------------------------------------------------------- CSS */
  var CSS = [
    '.sm-overlay{position:fixed;inset:0;z-index:1500;display:grid;grid-template-columns:100%;grid-template-rows:minmax(240px,52%) minmax(0,1fr);',
    'background:var(--space,#0d0b2e);color:var(--ink,#fdf8ff);font-family:var(--body,"Atkinson Hyperlegible",Verdana,sans-serif);font-size:18px;',
    'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px);overflow:hidden;',
    '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:contain;animation:sm-in .28s ease-out;}',
    '.sm-overlay *,.sm-overlay *::before,.sm-overlay *::after{box-sizing:border-box;}',
    '@keyframes sm-in{from{opacity:0;transform:scale(.98);}}',
    '@media (min-width:720px) and (min-aspect-ratio:1/1){.sm-overlay{grid-template-columns:minmax(0,1fr) min(440px,44%);grid-template-rows:100%;}',
    '.sm-panel{border-left:2px solid var(--line,rgba(255,255,255,.16));border-top:0!important;border-radius:0!important;}}',
    '.sm-overlay button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;touch-action:manipulation;margin:0;}',
    '.sm-overlay button:focus-visible,.sm-overlay input:focus-visible{outline:3px solid var(--gold,#ffd166);outline-offset:3px;}',
    '.sm-stage{position:relative;min-height:0;min-width:0;overflow:hidden;touch-action:none;background:radial-gradient(ellipse at 50% 50%,#1d1660,#0b0820 75%);}',
    '.sm-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;}',
    '.sm-labels{position:absolute;inset:0;pointer-events:none;overflow:hidden;}',
    '.sm-lbl{position:absolute;left:0;top:0;transform:translate(-50%,0);pointer-events:auto;white-space:nowrap;font-weight:800;font-size:15px;line-height:1;padding:5px 10px;border-radius:999px;background:rgba(13,11,46,.62);border:2px solid rgba(255,255,255,.18);color:var(--ink,#fdf8ff);will-change:transform;}',
    '.sm-lbl.sm-sel{border-color:var(--gold,#ffd166);color:var(--gold,#ffd166);}',
    '.sm-lbl.sm-star{background:rgba(60,40,10,.55);border-color:rgba(255,209,102,.4);}',
    '.sm-top{position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none;}',
    '.sm-title{pointer-events:none;font-family:var(--display,"Baloo 2",sans-serif);font-weight:800;font-size:22px;line-height:1.05;padding:9px 16px;border-radius:999px;background:var(--panel,rgba(30,25,84,.88));border:2px solid var(--line,rgba(255,255,255,.16));max-width:48%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.sm-ctl{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;pointer-events:auto;}',
    '.sm-ctl .sm-grp{display:flex;gap:4px;padding:4px;border-radius:18px;background:var(--panel,rgba(30,25,84,.88));border:2px solid var(--line,rgba(255,255,255,.16));}',
    '.sm-cb{min-width:52px;min-height:48px;padding:2px 6px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:20px;line-height:1;}',
    '.sm-cb span{font-size:11px;font-weight:800;color:var(--ink-soft,#c9c3f0);margin-top:2px;}',
    '.sm-cb[aria-pressed="true"]{background:rgba(255,209,102,.22);box-shadow:inset 0 0 0 2px var(--gold,#ffd166);}',
    '.sm-cb[aria-pressed="true"] span{color:var(--gold,#ffd166);}',
    '.sm-info{position:absolute;left:12px;bottom:12px;width:min(400px,calc(100% - 24px));max-height:calc(100% - 96px);overflow-y:auto;background:var(--panel,rgba(30,25,84,.92));border:2px solid rgba(255,209,102,.45);border-radius:22px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.4);animation:sm-in .2s ease-out;}',
    '.sm-info[hidden]{display:none;}',
    '.sm-info h3{margin:0 34px 4px 0;font-family:var(--display,"Baloo 2",sans-serif);font-size:24px;line-height:1.1;color:var(--gold,#ffd166);}',
    '.sm-info ul{margin:6px 0 10px;padding-left:20px;font-size:17px;line-height:1.35;}',
    '.sm-info li{margin:3px 0;}',
    '.sm-x{position:absolute;top:8px;right:8px;width:40px;height:40px;border-radius:50%!important;background:rgba(255,255,255,.1)!important;font-size:20px!important;}',
    '.sm-row{display:flex;flex-wrap:wrap;gap:8px;}',
    '.sm-btn{min-height:48px;padding:6px 14px;border-radius:999px!important;background:rgba(255,255,255,.1)!important;font-weight:800;font-size:17px!important;display:inline-flex;align-items:center;gap:6px;}',
    '.sm-btn:active,.sm-cb:active,.sm-opt:active,.sm-card:active{transform:scale(.95);}',
    '.sm-btn.sm-hot{background:var(--gold,#ffd166)!important;color:#2a1a05;}',
    '.sm-btn.sm-pink{background:linear-gradient(180deg,#ff8fc0,var(--pink,#ff6fa8))!important;color:#2a0a1c;}',
    '.sm-btn[disabled]{opacity:.4;pointer-events:none;}',
    '.sm-badge{display:inline-block;font-size:14px;font-weight:800;padding:2px 9px;border-radius:999px;margin:0 4px 2px 0;background:rgba(255,255,255,.12);white-space:nowrap;}',
    '.sm-badge.hot{background:#ff6a4d;color:#2a0800;}.sm-badge.warm{background:#ffb35c;color:#2a1400;}.sm-badge.ok{background:#7ed957;color:#0b2a05;}',
    '.sm-badge.cool{background:#8fd0ff;color:#051c2a;}.sm-badge.cold{background:#cfe0ff;color:#0a1430;}',
    '.sm-panel{display:flex;flex-direction:column;min-height:0;min-width:0;background:var(--panel-solid,#1e1954);border-top:2px solid var(--line,rgba(255,255,255,.16));border-radius:22px 22px 0 0;}',
    '.sm-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;padding:12px 12px 8px;flex:none;}',
    '.sm-tab{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:58px;min-width:0;border-radius:14px!important;background:rgba(255,255,255,.07)!important;border:2px solid var(--line,rgba(255,255,255,.16))!important;font-family:var(--display,"Baloo 2",sans-serif)!important;font-weight:800;font-size:16px!important;color:var(--ink-soft,#c9c3f0)!important;line-height:1.05;padding:4px 2px;}',
    '.sm-tab b{font-size:22px;line-height:1.1;}',
    '.sm-tab span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.sm-tab[aria-selected="true"]{background:var(--gold,#ffd166)!important;color:#2a1a05!important;border-color:transparent!important;}',
    '.sm-tab.sm-surprise{background:linear-gradient(180deg,#ff8fc0,var(--pink,#ff6fa8))!important;color:#2a0a1c!important;border-color:transparent!important;}',
    '.sm-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:4px 14px 16px;}',
    '.sm-sec[hidden]{display:none!important;}',
    '.sm-label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-family:var(--display,"Baloo 2",sans-serif);font-weight:800;font-size:20px;margin:10px 0 8px;}',
    '.sm-label small{font-family:var(--body,sans-serif);font-size:16px;color:var(--ink-soft,#c9c3f0);}',
    '.sm-tip{font-size:16px;line-height:1.35;color:var(--ink-soft,#c9c3f0);margin:8px 0;}',
    '.sm-stars{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px;}',
    '.sm-opt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:52px;min-width:0;padding:10px 4px 8px;border-radius:18px!important;background:rgba(255,255,255,.07)!important;border:3px solid transparent!important;font-weight:800;font-size:17px!important;text-align:center;line-height:1.15;}',
    '.sm-opt small{font-weight:700;font-size:13px;color:var(--ink-soft,#c9c3f0);}',
    '.sm-opt[aria-pressed="true"]{border-color:var(--gold,#ffd166)!important;background:rgba(255,209,102,.14)!important;}',
    '.sm-staricon{width:64px;height:64px;display:block;}',
    '.sm-fact{margin:12px 0 0;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.07);font-size:17px;line-height:1.4;}',
    '.sm-list{display:flex;flex-direction:column;gap:10px;}',
    '.sm-card{display:grid;grid-template-columns:56px minmax(0,1fr);gap:4px 10px;align-items:center;padding:10px;border-radius:18px;background:rgba(255,255,255,.07);border:3px solid transparent;cursor:pointer;}',
    '.sm-card.sm-sel{border-color:var(--gold,#ffd166);background:rgba(255,209,102,.12);}',
    '.sm-card canvas{width:56px;height:56px;grid-row:span 2;}',
    '.sm-card .sm-cname{font-weight:800;font-size:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.sm-card .sm-cmeta{font-size:14px;color:var(--ink-soft,#c9c3f0);}',
    '.sm-card .sm-row{grid-column:1/-1;margin-top:4px;}',
    '.sm-card .sm-btn{min-height:44px;padding:4px 12px;font-size:16px!important;}',
    '.sm-del.sm-arm{background:#ff4d6d!important;color:#fff;}',
    '.sm-add{width:100%;justify-content:center;min-height:58px;font-size:19px!important;}',
    '.sm-toggles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
    '.sm-tg{display:flex;align-items:center;gap:10px;min-height:60px;padding:8px 12px;border-radius:18px!important;background:rgba(255,255,255,.07)!important;border:3px solid transparent!important;font-weight:800;font-size:17px!important;text-align:left;line-height:1.15;}',
    '.sm-tg b{font-size:26px;}',
    '.sm-tg i{margin-left:auto;font-style:normal;font-size:14px;font-weight:800;padding:0 10px;border-radius:999px;background:rgba(255,255,255,.12);line-height:26px;color:var(--ink-soft,#c9c3f0);}',
    '.sm-tg[aria-pressed="true"]{border-color:var(--gold,#ffd166)!important;}',
    '.sm-tg[aria-pressed="true"] i{background:var(--teal,#5fe0c8);color:#06302a;}',
    '.sm-namein{width:100%;font:inherit;font-size:22px;font-weight:800;padding:12px 16px;border-radius:16px;border:3px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:inherit;-webkit-user-select:text;user-select:text;}',
    '.sm-actions{flex:none;display:flex;gap:10px;padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 12px);border-top:2px solid var(--line,rgba(255,255,255,.12));}',
    '.sm-done{flex:1;min-height:58px;border-radius:999px!important;background:linear-gradient(180deg,#ffe08a,var(--gold,#ffd166))!important;color:#2a1a05!important;font-family:var(--display,"Baloo 2",sans-serif)!important;font-weight:800;font-size:22px!important;box-shadow:0 4px 0 #c89a2a;}',
    '.sm-say{position:absolute;left:50%;top:74px;transform:translateX(-50%);max-width:min(520px,calc(100% - 32px));width:max-content;display:flex;gap:10px;align-items:center;background:#fff;color:#231a4f;font-weight:700;font-size:17px;line-height:1.3;padding:10px 16px;border-radius:18px;box-shadow:0 6px 18px rgba(0,0,0,.35);pointer-events:none;opacity:0;transition:opacity .3s;}',
    '.sm-say.sm-show{opacity:1;}',
    '.sm-say b{font-size:26px;}',
    '.sm-toast{position:absolute;left:50%;bottom:16px;transform:translate(-50%,10px);max-width:calc(100% - 32px);width:max-content;text-align:center;background:var(--gold,#ffd166);color:#2a1a05;font-weight:800;font-size:18px;padding:10px 18px;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,.35);opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;}',
    '.sm-toast.sm-show{opacity:1;transform:translate(-50%,0);}',
    '.sm-nogl{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:20px;color:var(--ink-soft,#c9c3f0);}',
    '@media (max-width:560px){.sm-cb{min-width:44px;}.sm-cb span{display:none;}.sm-title{font-size:18px;}}'
  ].join('\n');

  /* ------------------------------------------------------------- 2D icons */
  function starIcon(cv, S) {
    var c = cv.getContext('2d'), w = cv.width, h = cv.height;
    c.clearRect(0, 0, w, h);
    var draw = function (x, y, r) {
      var g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 1.9);
      g.addColorStop(0, S.glow + 'aa'); g.addColorStop(1, S.glow + '00');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.9, 0, TAU); c.fill();
      var g2 = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      g2.addColorStop(0, S.core); g2.addColorStop(1, S.color);
      c.fillStyle = g2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    };
    var r = w * 0.13 * Math.min(2.2, Math.max(0.55, S.size));
    if (S === STARS.twin) { draw(w * 0.34, h * 0.5, w * 0.16); draw(w * 0.68, h * 0.5, w * 0.13); }
    else draw(w / 2, h / 2, r);
  }
  // The planet's looks, leaving out its names (renaming never needs a redraw).
  function looksKey(d) { var o = {}; for (var k in d) if (k !== 'name' && k !== 'moonNames' && k !== 'maker') o[k] = d[k]; return JSON.stringify(o); }
  // A quick shaded ball made from the Planet Maker's paint.
  var ballCache = {};
  function ballIcon(cv, d) {
    var key = looksKey(d), c = cv.getContext('2d'), S = cv.width;
    var tex = ballCache[key];
    if (!tex) {
      tex = document.createElement('canvas'); tex.width = 128; tex.height = 64;
      try { PMk().paint(d, tex.getContext('2d'), 128, 64); } catch (e) { var tc = tex.getContext('2d'); tc.fillStyle = d.color || '#888'; tc.fillRect(0, 0, 128, 64); }
      ballCache[key] = tex;
    }
    c.clearRect(0, 0, S, S);
    var R = S * 0.42, cx = S / 2;
    c.save(); c.beginPath(); c.arc(cx, cx, R, 0, TAU); c.clip();
    c.drawImage(tex, 0, 0, 64, 64, cx - R, cx - R, R * 2, R * 2);
    var g = c.createRadialGradient(cx - R * 0.4, cx - R * 0.4, R * 0.1, cx, cx, R * 1.05);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
    c.fillStyle = g; c.fillRect(0, 0, S, S); c.restore();
    if (d.rings && d.rings !== 'none') {
      c.save(); c.translate(cx, cx); c.rotate(-0.35); c.scale(1, 0.28);
      c.strokeStyle = d.rings === 'rainbow' ? '#ffd166' : d.ringColor; c.lineWidth = 5; c.globalAlpha = 0.85;
      c.beginPath(); c.arc(0, 0, R * 1.45, 0.15 * Math.PI, 0.85 * Math.PI, true); c.stroke(); c.restore();
    }
  }
  function softDot(size, inner) {
    var cv = document.createElement('canvas'); cv.width = cv.height = size;
    var c = cv.getContext('2d'), g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(inner || 0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, size, size); return cv;
  }

  /* ============================================================== the game */
  var active = null;
  var spokenOnce = {};
  var lastTab = 'planets';

  /** Open the Solar System Maker. opts: { system, captainName, myPlanet, onChange(system), onVisit(planetDesign, info, done), onStars(n), onClose } */
  function open(opts) {
    opts = opts || {};
    if (active) active.close();
    if (!PMk()) throw new Error('SystemMaker needs PlanetMaker');
    var captain = cleanText(opts.captainName, 16) || 'Harper';
    var hadSystem = !!(opts.system && typeof opts.system === 'object');
    var sys = hadSystem ? normalize(opts.system, captain) : defaultSystem(captain, opts.myPlanet);
    var closed = false, sel = -1, speedId = 'normal', topView = false, visiting = false, editing = false;
    var fillName = function (s) { var f = hook('fill', s); return typeof f === 'string' ? f : String(s).replace(/Harper/g, captain); };

    var style = document.createElement('style'); style.setAttribute('data-systemmaker', ''); style.textContent = CSS; document.head.appendChild(style);

    var TABS = [['star', '⭐', 'Star'], ['planets', '🪐', 'Planets'], ['extras', '☄️', 'Extras'], ['name', '🏷️', 'Name']];
    var html = '<div class="sm-stage"><canvas class="sm-canvas" aria-label="Your solar system. Drag to look around, pinch to zoom, tap a planet."></canvas><div class="sm-labels"></div>';
    html += '<div class="sm-top"><div class="sm-title"></div><div class="sm-ctl"><div class="sm-grp sm-speeds">';
    SPEEDS.forEach(function (s) { html += '<button class="sm-cb" data-speed="' + s[0] + '" aria-label="' + s[2] + '">' + s[1] + '<span>' + s[2] + '</span></button>'; });
    html += '</div><div class="sm-grp"><button class="sm-cb" data-act="top" aria-label="Look from above">🔭<span>From above</span></button>';
    html += '<button class="sm-cb" data-act="all" aria-label="See the whole system">🌐<span>See all</span></button></div></div></div>';
    html += '<div class="sm-say" role="status" aria-live="polite"><b>🧑‍🚀</b><span></span></div>';
    html += '<div class="sm-info" hidden></div><div class="sm-toast" role="status" aria-live="polite"></div></div>';
    html += '<div class="sm-panel"><div class="sm-tabs" role="tablist">';
    TABS.forEach(function (t) { html += '<button class="sm-tab" role="tab" data-tab="' + t[0] + '"><b>' + t[1] + '</b><span>' + t[2] + '</span></button>'; });
    html += '<button class="sm-tab sm-surprise" data-act="surprise" aria-label="Surprise me! Make a random solar system"><b>🎲</b><span>Surprise!</span></button></div><div class="sm-body">';
    // star
    html += '<div class="sm-sec" data-sec="star"><div class="sm-label">Pick your star</div><div class="sm-stars">';
    STAR_IDS.forEach(function (id) { html += '<button class="sm-opt" data-star="' + id + '"><canvas class="sm-staricon" width="128" height="128"></canvas><span>' + STARS[id].label + '</span><small>' + STARS[id].like + '</small></button>'; });
    html += '</div><p class="sm-fact sm-starfact"></p><p class="sm-tip sm-zonetip"></p></div>';
    // planets
    html += '<div class="sm-sec" data-sec="planets"><div class="sm-label">Your planets <small class="sm-pcount"></small></div><div class="sm-list"></div>';
    html += '<p class="sm-tip">Planets near the star are hot and zoom round fast. Planets far away are cold and slow.</p></div>';
    // extras
    html += '<div class="sm-sec" data-sec="extras"><div class="sm-label">Add some extras</div><div class="sm-toggles">';
    [['belt', '🪨', 'Rock belt'], ['comet', '☄️', 'Comet'], ['zone', '🌱', 'Goldilocks zone'], ['earth', '🌍', "Earth's path"], ['orbits', '⭕', 'Orbit lines'], ['names', '🏷️', 'Names']].forEach(function (x) {
      html += '<button class="sm-tg" data-toggle="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span><i></i></button>';
    });
    html += '</div><div class="sm-beltctl"><div class="sm-label">Move the belt <small class="sm-beltinfo"></small></div><div class="sm-row">';
    html += '<button class="sm-btn" data-act="beltin">⬅️ Closer</button><button class="sm-btn" data-act="beltout">Further ➡️</button></div></div>';
    html += '<p class="sm-tip">A belt is a ring of space rocks. Close to the star it is rocky like the asteroid belt. Far away it is icy like the Kuiper belt, where Pluto lives!</p></div>';
    // name
    html += '<div class="sm-sec" data-sec="name"><div class="sm-label">Name your solar system</div>';
    html += '<input class="sm-namein" data-name="name" type="text" maxlength="' + MAX_NAME + '" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Solar system name">';
    html += '<div class="sm-row" style="margin-top:8px"><button class="sm-btn sm-pink" data-act="sillyname">🎲 Silly name</button><button class="sm-btn" data-act="myname"></button></div>';
    html += '<div class="sm-label">Name your star</div>';
    html += '<input class="sm-namein" data-name="starName" type="text" maxlength="14" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Star name">';
    html += '<div class="sm-row" style="margin-top:8px"><button class="sm-btn sm-pink" data-act="starname">🎲 New star name</button></div>';
    html += '<p class="sm-tip">Real stars get names too. Our Sun\'s star name is Sol, and Proxima Centauri means the closest star in Centaurus.</p></div>';
    html += '</div><div class="sm-actions"><button class="sm-done">Done</button></div></div>';

    var root = document.createElement('div');
    root.className = 'sm-overlay'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Solar System Maker');
    root.innerHTML = html;
    document.body.appendChild(root);
    var $ = function (s) { return root.querySelector(s); };
    var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
    var stage = $('.sm-stage'), canvas = $('.sm-canvas'), labelsEl = $('.sm-labels'), infoEl = $('.sm-info'), bodyEl = $('.sm-body');
    var sayEl = $('.sm-say'), toastEl = $('.sm-toast');

    var timers = [];
    function later(fn, ms) { var id = setTimeout(function () { var k = timers.indexOf(id); if (k >= 0) timers.splice(k, 1); if (!closed) fn(); }, ms); timers.push(id); return id; }
    var toastTimer = 0, sayTimer = 0;
    function toast(msg) { toastEl.textContent = fillName(msg); toastEl.classList.add('sm-show'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('sm-show'); }, 2600); }

    var lastSpeak = 0;
    var FACES = { leo: '🧑‍🚀', harper: '👧', oda: '👧', mum: '👩', dad: '👨' };
    function speak(line, o) {
      o = o || {};
      var now = Date.now();
      if (!o.force && now - lastSpeak < (o.gap || 5000)) return false;
      if (o.once) { if (spokenOnce[line[1]]) return false; spokenOnce[line[1]] = 1; }
      lastSpeak = now;
      hook('say', line[0], line[1]);
      sayEl.querySelector('b').textContent = FACES[line[0]] || '🧑‍🚀';
      sayEl.querySelector('span').textContent = (line[0] === 'leo' ? 'Leo: ' : line[0] === 'harper' ? captain + ': ' : line[0] === 'oda' ? (captain === 'Oda' ? 'Harper' : 'Oda') + ': ' : line[0] === 'mum' ? 'Mum: ' : 'Dad: ') + fillName(line[1]);
      sayEl.classList.add('sm-show');
      clearTimeout(sayTimer); sayTimer = setTimeout(function () { sayEl.classList.remove('sm-show'); }, 2600 + line[1].length * 55);
      return true;
    }

    function changed(quiet) {
      sys = normalize(sys, captain);
      if (!quiet) checkStars();
      try { if (typeof opts.onChange === 'function') opts.onChange(JSON.parse(JSON.stringify(sys))); } catch (e) { console.error('SystemMaker onChange failed', e); }
    }
    function starsEarned() {
      var n = sys.planets.length, z = sys.planets.some(function (p) { return warmth(sys, SLOTS[p.slot]) === 2; });
      return n >= MAX_PLANETS && z ? 3 : n >= 3 && z ? 2 : n >= 3 ? 1 : 0;
    }
    function checkStars() {
      var e = starsEarned();
      if (e > sys.awarded) {
        var prev = sys.awarded; sys.awarded = e;
        later(function () { speak(STAR_REWARD_LINES[e - 1], { force: true }); hook('sfx', 'happy'); }, 900);
        try { if (typeof opts.onStars === 'function') opts.onStars(e, prev); } catch (err) { console.error(err); }
      }
    }

    /* --- 3D --- */
    var renderer = null, scene, camera, starGroup, starMeshes = [], starGlows = [], light, zoneMesh, earthLine, beltPts, comet, bg;
    var objs = []; // one per planet: { g (orbit holder), pl (PM group), line, lbl, slot }
    var dotTex;
    try {
      if (!T) throw new Error('no THREE');
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
    } catch (e) {
      renderer = null;
      var ng = document.createElement('div'); ng.className = 'sm-nogl';
      ng.innerHTML = '<p>The 3D view could not start on this device, but you can still build your solar system in the list!</p>';
      stage.appendChild(ng);
    }
    var cam = { theta: 0.5, phi: 1.02, dist: 40, tx: 0, ty: 0, tz: 0, gDist: 40, gPhi: 1.02, follow: 1, followSel: -1, fx: 0, fz: 0, off: 0 };
    var compact = false, showFacts = false, naming = false;
    if (renderer) {
      scene = new T.Scene();
      camera = new T.PerspectiveCamera(45, 1, 0.1, 2000);
      scene.add(new T.AmbientLight(0xffffff, 0.32));
      light = new T.PointLight(0xffffff, 1.25, 0, 0); scene.add(light);
      dotTex = new T.CanvasTexture(softDot(64));
      // background stars
      var bp = new Float32Array(1400 * 3), bc = new Float32Array(1400 * 3);
      for (var i = 0; i < 1400; i++) {
        var u = Math.random() * 2 - 1, th = Math.random() * TAU, rr = 600 + Math.random() * 300, sq = Math.sqrt(1 - u * u);
        bp[i * 3] = rr * sq * Math.cos(th); bp[i * 3 + 1] = rr * u; bp[i * 3 + 2] = rr * sq * Math.sin(th);
        var tint = [[1, 1, 1], [1, 0.9, 0.7], [0.75, 0.88, 1], [1, 0.8, 0.9]][i % 4], br = 0.45 + Math.random() * 0.55;
        bc[i * 3] = tint[0] * br; bc[i * 3 + 1] = tint[1] * br; bc[i * 3 + 2] = tint[2] * br;
      }
      var bgg = new T.BufferGeometry(); bgg.setAttribute('position', new T.BufferAttribute(bp, 3)); bgg.setAttribute('color', new T.BufferAttribute(bc, 3));
      bg = new T.Points(bgg, new T.PointsMaterial({ size: 5, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true }));
      scene.add(bg);
      starGroup = new T.Group(); scene.add(starGroup);
    }

    function disposeObj(o) {
      if (!o) return;
      o.traverse(function (x) { if (x.geometry) x.geometry.dispose(); if (x.material) { (Array.isArray(x.material) ? x.material : [x.material]).forEach(function (m) { if (m.map && m.map !== dotTex) m.map.dispose(); m.dispose(); }); } });
      if (o.parent) o.parent.remove(o);
    }
    function circleLine(r, color, opacity, dashed) {
      var pts = [], n = 160;
      for (var i = 0; i <= n; i++) { var a = i / n * TAU; pts.push(new T.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
      var g = new T.BufferGeometry().setFromPoints(pts);
      var m = dashed ? new T.LineDashedMaterial({ color: color, dashSize: 0.6, gapSize: 0.45, transparent: true, opacity: opacity }) : new T.LineBasicMaterial({ color: color, transparent: true, opacity: opacity });
      var l = new T.Line(g, m); if (dashed) l.computeLineDistances(); return l;
    }

    function buildStar() {
      if (!renderer) return;
      while (starGroup.children.length) disposeObj(starGroup.children[0]);
      starMeshes = []; starGlows = [];
      var S = starOf(sys);
      var mk = function (size, col, core, glow) {
        var cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
        var c = cv.getContext('2d'); c.fillStyle = col; c.fillRect(0, 0, 256, 128);
        for (var k = 0; k < 260; k++) { c.globalAlpha = 0.18 + Math.random() * 0.25; c.fillStyle = Math.random() < 0.5 ? core : glow; c.beginPath(); c.arc(Math.random() * 256, Math.random() * 128, 2 + Math.random() * 7, 0, TAU); c.fill(); }
        var tex = new T.CanvasTexture(cv);
        var m = new T.Mesh(new T.SphereGeometry(size, 40, 24), new T.MeshBasicMaterial({ map: tex }));
        var gm = new T.SpriteMaterial({ map: new T.CanvasTexture(softDot(128, 0.2)), color: hexToInt(glow), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.85 });
        var sp = new T.Sprite(gm); sp.scale.setScalar(size * 4.6);
        var holder = new T.Group(); holder.add(m); holder.add(sp); starGroup.add(holder);
        starMeshes.push(holder); starGlows.push(sp);
        return holder;
      };
      if (sys.star === 'twin') { mk(S.size, S.color, S.core, S.glow); mk(S.size * 0.8, '#ff8a4a', '#ffd9b0', '#ff6a2a'); }
      else mk(S.size, S.color, S.core, S.glow);
      light.color.set(sys.star === 'red' ? 0xffc8b0 : sys.star === 'blue' ? 0xd8ecff : sys.star === 'twin' ? 0xffe0c0 : 0xffffff);
      buildZone();
    }
    function buildZone() {
      if (!renderer) return;
      disposeObj(zoneMesh); zoneMesh = null; disposeObj(earthLine); earthLine = null;
      var z = zoneAU(sys), r1 = visR(z[0]), r2 = visR(z[1]);
      var zm = new T.Mesh(new T.RingGeometry(r1, Math.max(r1 + 0.3, r2), 128, 1), new T.MeshBasicMaterial({ color: 0x5fe08a, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false }));
      zm.rotation.x = -Math.PI / 2; zm.position.y = -0.02; scene.add(zm); zoneMesh = zm;
      earthLine = circleLine(visR(1), 0x3fc1ff, 0.85, true); earthLine.position.y = 0.01; scene.add(earthLine);
      applyShow();
    }
    // Planets grow a bit when you zoom out, so they never shrink to dots.
    function zoomScale() { return clamp(cam.dist / 20, 1, 2.4); }
    function planetScale(d) {
      var P = PMk(), ss = P.sizeScale(d), s = 0.46 * ss;
      var ro = { none: 1, thin: 1.62, wide: 2.15, rainbow: 2.0 }[d.rings] || 1;
      var outer = d.moons ? ro + 0.35 + (d.moons - 1) * 0.3 + 0.2 : ro;
      return Math.min(s, 1.3 / outer);
    }
    function buildPlanet(p, i) {
      var o = { slot: p.slot, key: looksKey(p.d), a0: p.a0, ang: p.a0, r: slotR(p.slot), curR: slotR(p.slot) };
      var lbl = document.createElement('button'); lbl.className = 'sm-lbl'; lbl.setAttribute('data-pick', String(i)); lbl.textContent = p.d.name; labelsEl.appendChild(lbl);
      o.lbl = lbl;
      if (renderer) {
        o.g = new T.Group(); scene.add(o.g);
        try {
          o.pl = PMk().build(p.d, { texSize: 512 });
          var ud = o.pl.userData, ro = { none: 1, thin: 1.62, wide: 2.15, rainbow: 2.0 }[p.d.rings] || 1;
          (ud.moons || []).forEach(function (m, q) { m.mesh.position.x = ro + 0.35 + q * 0.3; m.mesh.scale.multiplyScalar(0.9); });
          o.base = planetScale(p.d);
          o.pl.scale.setScalar(o.base * zoomScale());
          o.g.add(o.pl);
        } catch (e) { console.error(e); o.pl = null; }
        o.line = circleLine(o.r, hexToInt(p.d.color), 0.35, false); scene.add(o.line);
      }
      return o;
    }
    function freeObj(o) {
      if (o.pl && o.pl.userData.dispose) { try { o.pl.userData.dispose(); } catch (e) { /* ignore */ } }
      if (o.g) disposeObj(o.g);
      if (o.line) disposeObj(o.line);
      if (o.lbl && o.lbl.parentNode) o.lbl.parentNode.removeChild(o.lbl);
    }
    // Keep the 3D planets matched to the list (only rebuild what changed).
    function syncPlanets() {
      var next = [];
      sys.planets.forEach(function (p, i) {
        var key = looksKey(p.d), found = -1;
        for (var k = 0; k < objs.length; k++) if (objs[k] && objs[k].key === key) { found = k; break; }
        var o;
        if (found >= 0) { o = objs[found]; objs[found] = null; }
        else o = buildPlanet(p, i);
        if (o.slot !== p.slot) {
          o.slot = p.slot; o.r = slotR(p.slot);
          if (o.line) { disposeObj(o.line); o.line = circleLine(o.r, hexToInt(p.d.color), 0.35, false); scene.add(o.line); }
        }
        o.lbl.setAttribute('data-pick', String(i)); o.lbl.textContent = p.d.name;
        next.push(o);
      });
      objs.forEach(function (o) { if (o) freeObj(o); });
      objs = next;
      applyShow();
    }
    function buildBelt() {
      if (!renderer) return;
      if (beltPts) { disposeObj(beltPts); beltPts = null; }
      if (!sys.belt.on) return;
      var r = slotR(sys.belt.slot), icy = warmth(sys, SLOTS[sys.belt.slot]) >= 3, n = 900;
      var pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      for (var i = 0; i < n; i++) {
        var a = Math.random() * TAU, rr = r + (Math.random() + Math.random() - 1) * 0.9;
        pos[i * 3] = Math.cos(a) * rr; pos[i * 3 + 1] = (Math.random() - 0.5) * 0.35; pos[i * 3 + 2] = Math.sin(a) * rr;
        var c = icy ? [0.7 + Math.random() * 0.3, 0.85 + Math.random() * 0.15, 1] : [0.65 + Math.random() * 0.3, 0.55 + Math.random() * 0.25, 0.45 + Math.random() * 0.2];
        col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
      }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
      beltPts = new T.Points(g, new T.PointsMaterial({ size: 0.32, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.05 }));
      scene.add(beltPts);
    }
    function buildComet() {
      if (!renderer) return;
      if (comet) { disposeObj(comet.g); comet = null; }
      if (!sys.comet) return;
      var g = new T.Group();
      var head = new T.Mesh(new T.SphereGeometry(0.22, 16, 12), new T.MeshBasicMaterial({ color: 0xeaf6ff }));
      var coma = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(softDot(64, 0.15)), color: 0x9fdcff, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      coma.scale.setScalar(1.6);
      var n = 70, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      var tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(pos, 3)); tg.setAttribute('color', new T.BufferAttribute(col, 3));
      var tail = new T.Points(tg, new T.PointsMaterial({ size: 0.7, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      tail.frustumCulled = false;
      g.add(head); g.add(coma);
      var line = null;
      var a = (visR(0.3) + slotR(SLOTS.length - 1) + 4) / 2, e = 1 - visR(0.3) / a, b = a * Math.sqrt(1 - e * e);
      var pts = [];
      for (var i = 0; i <= 200; i++) { var E = i / 200 * TAU; pts.push(new T.Vector3(a * (Math.cos(E) - e), 0, b * Math.sin(E))); }
      line = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: 0x9fdcff, dashSize: 0.5, gapSize: 0.7, transparent: true, opacity: 0.4 }));
      line.computeLineDistances(); line.rotation.y = 0.9; line.rotation.x = 0.12;
      // one group so it all goes away together
      var all = new T.Group(); all.add(g); all.add(tail); all.add(line); scene.add(all);
      comet = { g: all, body: g, tail: tail, line: line, a: a, e: e, b: b, M: 0.4, period: 50 };
    }
    function applyShow() {
      if (!renderer) return;
      if (zoneMesh) zoneMesh.visible = sys.show.zone;
      if (earthLine) earthLine.visible = sys.show.earth;
      objs.forEach(function (o) { if (o.line) o.line.visible = sys.show.orbits; });
    }

    /* --- camera --- */
    var lastW = 0, lastH = 0;
    function outerR() {
      var r = slotR(2);
      sys.planets.forEach(function (p) { r = Math.max(r, slotR(p.slot) + 1.2); });
      if (sys.belt.on) r = Math.max(r, slotR(sys.belt.slot) + 1);
      if (sys.show.earth) r = Math.max(r, visR(1) + 0.5);
      return r;
    }
    function fitDist() {
      var tn = Math.tan(45 / 2 * Math.PI / 180), asp = camera ? camera.aspect : 1.4;
      var r = outerR(), tilt = topView ? 1 : 0.75;
      return Math.max(10, r * 1.08 / (tn * Math.min(1, asp)) * tilt);
    }
    function seeAll() { sel = -1; cam.gDist = fitDist(); renderInfo(); refreshUI(); }
    function fit() {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h || (w === lastW && h === lastH)) return;
      var first = !lastW; lastW = w; lastH = h;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      var c2 = h < 680; if (c2 !== compact) { compact = c2; renderInfo(); }
      if (first) { cam.gDist = cam.dist = fitDist(); }
    }
    var tmpV = T ? new T.Vector3() : null;
    function planetWorld(i, out) {
      var o = objs[i]; if (!o) return out.set(0, 0, 0);
      return out.set(Math.cos(o.ang) * o.curR, 0, Math.sin(o.ang) * o.curR);
    }

    /* --- loop --- */
    var raf = 0, lastT = performance.now(), simT = 0;
    function loop() {
      if (closed) return;
      raf = requestAnimationFrame(loop);
      if (visiting || editing) { lastT = performance.now(); return; }
      var now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      fit();
      var sp = 0; SPEEDS.forEach(function (s) { if (s[0] === speedId) sp = s[3]; });
      var sdt = dt * sp; simT += sdt;
      // stars
      if (sys.star === 'twin' && starMeshes.length === 2) {
        var ta = simT * 1.6; starMeshes[0].position.set(Math.cos(ta) * 1.25, 0, Math.sin(ta) * 1.25); starMeshes[1].position.set(-Math.cos(ta) * 1.55, 0, -Math.sin(ta) * 1.55);
      }
      starMeshes.forEach(function (h, k) { h.children[0].rotation.y += dt * 0.08; starGlows[k].material.opacity = 0.75 + 0.12 * Math.sin(now / 600 + k); });
      // planets
      var zf = zoomScale();
      starMeshes.forEach(function (h) { h.scale.setScalar(clamp(cam.dist / 28, 1, 1.7)); });
      if (beltPts) beltPts.material.size = 0.24 * Math.pow(zf, 1.4);
      objs.forEach(function (o, i) {
        var p = sys.planets[i]; if (!p) return;
        o.curR += (o.r - o.curR) * Math.min(1, dt * 5);
        o.ang += TAU / visPeriod(sys, SLOTS[p.slot]) * sdt;
        p.a0 = o.ang % TAU;
        if (o.g) {
          o.g.position.set(Math.cos(o.ang) * o.curR, 0, Math.sin(o.ang) * o.curR);
          if (o.pl) {
            var ud = o.pl.userData; ud.update(sdt);
            o.pl.scale.setScalar(o.base * zf);
            if (ud.surface) ud.surface.rotation.y += sdt * 0.8;
          }
        }
      });
      if (beltPts) beltPts.rotation.y += sdt * 0.02;
      if (comet) {
        comet.M += TAU / comet.period * sdt;
        var E = comet.M; for (var it = 0; it < 6; it++) E = comet.M + comet.e * Math.sin(E);
        var cx = comet.a * (Math.cos(E) - comet.e), cz = comet.b * Math.sin(E);
        var cp = new T.Vector3(cx, 0, cz).applyEuler(comet.line.rotation);
        comet.body.position.copy(cp);
        var away = cp.clone().normalize(), dist = cp.length(), len = clamp(60 / Math.max(3, dist), 0.4, 9);
        var pos = comet.tail.geometry.attributes.position.array, col = comet.tail.geometry.attributes.color.array, n = pos.length / 3;
        for (var k = 0; k < n; k++) {
          var f = k / n, spread = f * len * 0.18;
          pos[k * 3] = cp.x + away.x * f * len + (Math.random() - 0.5) * spread;
          pos[k * 3 + 1] = cp.y + away.y * f * len + (Math.random() - 0.5) * spread;
          pos[k * 3 + 2] = cp.z + away.z * f * len + (Math.random() - 0.5) * spread;
          var fade = (1 - f) * clamp(14 / dist, 0.25, 1);
          col[k * 3] = 0.65 * fade; col[k * 3 + 1] = 0.85 * fade; col[k * 3 + 2] = 1 * fade;
        }
        comet.tail.geometry.attributes.position.needsUpdate = true; comet.tail.geometry.attributes.color.needsUpdate = true;
      }
      // camera: follow the chosen planet
      var tx = 0, tz = 0;
      if (sel >= 0 && objs[sel]) { planetWorld(sel, tmpV); tx = tmpV.x; tz = tmpV.z; }
      if (sel !== cam.followSel) { cam.followSel = sel; cam.follow = 0; cam.fx = cam.tx; cam.fz = cam.tz; }
      cam.follow = Math.min(1, cam.follow + dt * 1.2);
      var ease = cam.follow * cam.follow * (3 - 2 * cam.follow);
      cam.tx = cam.fx + (tx - cam.fx) * ease; cam.tz = cam.fz + (tz - cam.fz) * ease;
      // lift the view so the chosen planet sits above its info card
      var wantOff = sel >= 0 && !infoEl.hidden ? lastH * (compact ? 0.1 : 0.15) : 0;
      cam.off += (wantOff - cam.off) * Math.min(1, dt * 4);
      if (Math.abs(cam.off) > 0.5) camera.setViewOffset(lastW, lastH, 0, cam.off, lastW, lastH); else camera.clearViewOffset();
      cam.dist += (cam.gDist - cam.dist) * Math.min(1, dt * 3);
      cam.phi += (cam.gPhi - cam.phi) * Math.min(1, dt * 3);
      if (!dragging && sel < 0) cam.theta += dt * 0.02;
      var sphi = Math.sin(cam.phi), cphi = Math.cos(cam.phi);
      camera.position.set(cam.tx + cam.dist * sphi * Math.sin(cam.theta), cam.dist * cphi, cam.tz + cam.dist * sphi * Math.cos(cam.theta));
      camera.up.set(0, 1, 0);
      if (cam.phi < 0.05) camera.up.set(-Math.sin(cam.theta), 0, -Math.cos(cam.theta));
      camera.lookAt(cam.tx, 0, cam.tz);
      bg.position.copy(camera.position);
      starGlows.forEach(function (g) { g.quaternion.copy(camera.quaternion); });
      renderer.render(scene, camera);
      placeLabels(); placeStarLabel();
    }
    var projV = T ? new T.Vector3() : null, upV = T ? new T.Vector3() : null;
    function placeLabels() {
      var w = lastW, h = lastH, show = sys.show.names;
      upV.set(0, 1, 0).applyQuaternion(camera.quaternion);
      objs.forEach(function (o, i) {
        if (!o.lbl) return;
        if (!show && i !== sel) { o.lbl.style.display = 'none'; return; }
        planetWorld(i, projV); projV.addScaledVector(upV, -(o.pl ? o.pl.scale.x * 1.25 : 0.6));
        projV.project(camera);
        if (projV.z > 1 || projV.x < -1.2 || projV.x > 1.2 || projV.y < -1.2 || projV.y > 1.2) { o.lbl.style.display = 'none'; return; }
        o.lbl.style.display = '';
        o.lbl.style.transform = 'translate(' + Math.round((projV.x + 1) / 2 * w) + 'px,' + Math.round((1 - projV.y) / 2 * h + 6) + 'px) translate(-50%,0)';
        o.lbl.classList.toggle('sm-sel', i === sel);
      });
    }

    /* --- picking + camera gestures --- */
    var pointers = {}, dragging = false, downX = 0, downY = 0, downT = 0, lastPX = 0, lastPY = 0, pinchD = 0, moved = 0;
    function onDown(e) {
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 1) { dragging = true; downX = lastPX = e.clientX; downY = lastPY = e.clientY; downT = Date.now(); moved = 0; }
      else if (ids.length === 2) { var a = pointers[ids[0]], b = pointers[ids[1]]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); moved = 99; }
    }
    function onMove(e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length >= 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchD > 0) cam.gDist = clamp(cam.gDist * pinchD / d, 3, 160);
        cam.dist = cam.gDist; pinchD = d; return;
      }
      var dx = e.clientX - lastPX, dy = e.clientY - lastPY; lastPX = e.clientX; lastPY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 8) {
        cam.theta -= dx * 0.006;
        cam.gPhi = cam.phi = clamp(cam.phi - dy * 0.005, 0.02, 1.45);
        if (topView && cam.phi > 0.25) { topView = false; refreshUI(); }
      }
    }
    function onUp(e) {
      delete pointers[e.pointerId];
      if (Object.keys(pointers).length) return;
      dragging = false; pinchD = 0;
      if (moved <= 8 && Date.now() - downT < 600) tapAt(e.clientX, e.clientY);
    }
    function onWheel(e) { e.preventDefault(); cam.gDist = clamp(cam.gDist * Math.pow(1.0015, e.deltaY), 3, 160); }
    function tapAt(x, y) {
      if (!renderer) return;
      var rect = canvas.getBoundingClientRect(), best = -1, bd = 60;
      objs.forEach(function (o, i) {
        planetWorld(i, projV); projV.project(camera);
        if (projV.z > 1) return;
        var sx = rect.left + (projV.x + 1) / 2 * rect.width, sy = rect.top + (1 - projV.y) / 2 * rect.height, d = Math.hypot(sx - x, sy - y);
        if (d < bd) { bd = d; best = i; }
      });
      if (best >= 0) selectPlanet(best, true);
      else {
        // tap on the star?
        projV.set(0, 0, 0).project(camera);
        var sx = rect.left + (projV.x + 1) / 2 * rect.width, sy = rect.top + (1 - projV.y) / 2 * rect.height;
        if (Math.hypot(sx - x, sy - y) < 70) { setTab('star'); speak(STAR_LINES[STAR_IDS.indexOf(sys.star)]); }
      }
    }
    function selectPlanet(i, fromTap) {
      if (i !== sel) naming = false;
      sel = i;
      if (i >= 0) { cam.gDist = Math.max(5, Math.min(cam.gDist, 9 + planetScale(sys.planets[i].d) * 6)); hook('sfx', 'blip'); }
      renderInfo(); refreshUI();
      if (fromTap && lastTab !== 'planets') setTab('planets');
      var card = root.querySelector('.sm-card[data-i="' + i + '"]'); if (card && card.scrollIntoView) { try { card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* ignore */ } }
    }

    /* --- the info card for the chosen planet --- */
    function renderInfo() {
      var p = sys.planets[sel];
      if (!p) { infoEl.hidden = true; infoEl.innerHTML = ''; return; }
      var w = WARMTH[warmth(sys, SLOTS[p.slot])], f = planetFacts(sys, p);
      var h = '<button class="sm-x" data-act="unsel" aria-label="Close">✕</button><h3>' + esc(p.d.name) + '</h3>';
      h += '<span class="sm-badge ' + w.cls + '">' + w.emoji + ' ' + w.label + '</span><span class="sm-badge">🗓️ ' + yearText(yearDays(sys, SLOTS[p.slot])) + ' a year</span>';
      if (naming) {
        h += '<div class="sm-label" style="margin-top:8px">Planet name</div>';
        h += '<input class="sm-namein sm-rn" data-rn="planet" type="text" maxlength="18" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Planet name" value="' + esc(p.d.name) + '">';
        if (p.d.moons) {
          h += '<div class="sm-label">' + (p.d.moons === 1 ? 'Moon name' : 'Moon names') + '</div>';
          for (var m = 0; m < p.d.moons; m++) h += '<input class="sm-namein sm-rn" data-rn="moon" data-m="' + m + '" type="text" maxlength="14" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Moon ' + (m + 1) + ' name" value="' + esc(p.d.moonNames[m]) + '" style="margin-bottom:8px">';
        } else h += '<p class="sm-tip">This planet has no moons yet. Add some with 🎨 Design!</p>';
        h += '<div style="height:8px"></div>';
      } else if (!compact || showFacts) h += '<ul>' + f.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
      else h += '<div style="height:8px"></div>';
      h += '<div class="sm-row">' + (naming ? '<button class="sm-btn sm-hot" data-act="names">✅ Done naming</button>' :
        '<button class="sm-btn sm-hot" data-act="design" data-i="' + sel + '">🎨 Design</button><button class="sm-btn" data-act="names">✏️ Names</button>');
      if (naming) { h += '</div>'; infoEl.innerHTML = h; infoEl.hidden = false; return; }
      if (typeof opts.onVisit === 'function') h += '<button class="sm-btn" data-act="visit" data-i="' + sel + '">🚀 Land</button>';
      h += '<button class="sm-btn" data-act="read" data-i="' + sel + '">🔊 Read</button>';
      if (compact) h += '<button class="sm-btn" data-act="facts">' + (showFacts ? '➖ Less' : 'ℹ️ Facts') + '</button>';
      h += '</div>';
      infoEl.innerHTML = h; infoEl.hidden = false;
    }

    /* --- panel --- */
    function setTab(t) {
      lastTab = t;
      $$('.sm-tab[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === t)); });
      $$('.sm-sec').forEach(function (s) { s.hidden = s.getAttribute('data-sec') !== t; });
      bodyEl.scrollTop = 0;
      refreshUI();
    }
    var starIconsDone = false, delArm = -1, delTimer = 0;
    function refreshUI() {
      if (closed) return;
      $('.sm-title').textContent = sys.name;
      $$('[data-speed]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-speed') === speedId)); });
      $('[data-act="top"]').setAttribute('aria-pressed', String(topView));
      // star
      if (!starIconsDone) { starIconsDone = true; $$('[data-star]').forEach(function (b) { starIcon(b.querySelector('canvas'), STARS[b.getAttribute('data-star')]); }); }
      $$('[data-star]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-star') === sys.star)); });
      var S = starOf(sys), z = zoneAU(sys);
      $('.sm-starfact').textContent = S.fact;
      var zt = function (au) { return au < 0.1 ? au.toFixed(2) : au < 1 ? au.toFixed(1) : (Math.round(au * 10) / 10).toString(); };
      $('.sm-zonetip').textContent = 'The Goldilocks zone for this star is from ' + zt(z[0]) + ' to ' + zt(z[1]) + ' times the Earth to Sun distance. Planets there could have liquid water.';
      // planets
      var list = '';
      sys.planets.forEach(function (p, i) {
        var au = SLOTS[p.slot], w = WARMTH[warmth(sys, au)], min = S.minSlot;
        list += '<div class="sm-card' + (i === sel ? ' sm-sel' : '') + '" data-i="' + i + '" role="button" tabindex="0" aria-label="' + esc(p.d.name) + '"><canvas width="112" height="112"></canvas>';
        list += '<div class="sm-cname">' + esc(p.d.name) + '</div><div class="sm-cmeta"><span class="sm-badge ' + w.cls + '">' + w.emoji + ' ' + w.label + '</span> ' + yearText(yearDays(sys, au)) + ' a year</div>';
        list += '<div class="sm-row"><button class="sm-btn" data-act="in" data-i="' + i + '"' + (p.slot <= min ? ' disabled' : '') + ' aria-label="Move closer to the star">⬅️ Closer</button>';
        list += '<button class="sm-btn" data-act="out" data-i="' + i + '"' + (p.slot >= SLOTS.length - 1 ? ' disabled' : '') + ' aria-label="Move further from the star">Further ➡️</button>';
        list += '<button class="sm-btn sm-hot" data-act="design" data-i="' + i + '">🎨 Design</button>';
        list += '<button class="sm-btn sm-del' + (delArm === i ? ' sm-arm' : '') + '" data-act="del" data-i="' + i + '" aria-label="Remove this planet">' + (delArm === i ? 'Sure? 🗑️' : '🗑️') + '</button></div></div>';
      });
      list += '<button class="sm-btn sm-hot sm-add" data-act="add"' + (sys.planets.length >= MAX_PLANETS ? ' disabled' : '') + '>➕ Add a planet</button>';
      if (!sys.planets.length) list = '<p class="sm-tip" style="font-size:18px">Your star is lonely! Tap the button to add your first planet.</p>' + list;
      $('.sm-list').innerHTML = list;
      $$('.sm-card canvas').forEach(function (cv, i) { if (sys.planets[i]) ballIcon(cv, sys.planets[i].d); });
      $('.sm-pcount').textContent = sys.planets.length + ' of ' + MAX_PLANETS;
      // extras
      $$('[data-toggle]').forEach(function (b) {
        var k = b.getAttribute('data-toggle'), on = k === 'belt' ? sys.belt.on : k === 'comet' ? sys.comet : sys.show[k];
        b.setAttribute('aria-pressed', String(!!on)); b.querySelector('i').textContent = on ? 'On' : 'Off';
      });
      $('.sm-beltctl').hidden = !sys.belt.on;
      if (sys.belt.on) {
        var icy = warmth(sys, SLOTS[sys.belt.slot]) >= 3;
        $('.sm-beltinfo').textContent = icy ? 'Icy, like the Kuiper belt' : 'Rocky, like the asteroid belt';
        $('[data-act="beltin"]').disabled = sys.belt.slot <= S.minSlot;
        $('[data-act="beltout"]').disabled = sys.belt.slot >= SLOTS.length - 1;
      }
      // name
      $$('.sm-namein[data-name]').forEach(function (inp) { var k = inp.getAttribute('data-name'); if (document.activeElement !== inp) inp.value = sys[k]; });
      $('[data-act="myname"]').textContent = cleanText(captain + "'s Solar System", MAX_NAME);
      $$('.sm-lbl.sm-star').forEach(function (l) { l.textContent = '⭐ ' + sys.starName; });
    }
    var starLbl = document.createElement('button'); starLbl.className = 'sm-lbl sm-star'; starLbl.setAttribute('data-act', 'starlbl'); labelsEl.appendChild(starLbl);
    function placeStarLabel() {
      if (!renderer || !lastW) return;
      projV.set(0, 0, 0).addScaledVector(upV, -(starOf(sys).size * clamp(cam.dist / 28, 1, 1.7) + 0.4)).project(camera);
      starLbl.style.display = sys.show.names && projV.z < 1 ? '' : 'none';
      starLbl.style.transform = 'translate(' + Math.round((projV.x + 1) / 2 * lastW) + 'px,' + Math.round((1 - projV.y) / 2 * lastH + 4) + 'px) translate(-50%,0)';
    }

    /* --- what each change says --- */
    function reactTo(i) {
      var p = sys.planets[i]; if (!p) return;
      var w = warmth(sys, SLOTS[p.slot]), t = p.d.type;
      if (t === 'ice' && w <= 1) return speak(ZONE_LINES.melt, { once: true, force: true });
      if (t === 'lava' && w >= 3) return speak(ZONE_LINES.freeze, { once: true, force: true });
      if (t === 'gas' && w <= 1) return speak(ZONE_LINES.hotgas, { once: true, force: true });
      if ((t === 'ocean' || t === 'jungle') && w === 2) return speak(ZONE_LINES.alive, { once: true, force: true });
      if (t === 'ocean' && w >= 3) return speak(ZONE_LINES.frozenocean, { once: true, force: true });
      if (w === 2) return speak(ZONE_LINES.goldilocks, { once: true, force: true });
      if (p.slot >= SLOTS.length - 2) return speak(ZONE_LINES.farout, { once: true });
      return false;
    }
    function move(i, dir) {
      var p = sys.planets[i]; if (!p) return;
      var to = p.slot + dir, min = starOf(sys).minSlot;
      if (to < min || to >= SLOTS.length) return;
      var other = -1; sys.planets.forEach(function (q, k) { if (k !== i && q.slot === to) other = k; });
      if (other >= 0) sys.planets[other].slot = p.slot; // swap places
      p.slot = to;
      var keep = p;
      changed(); // normalize re-sorts by distance
      sel = sys.planets.indexOf(keep) >= 0 ? sys.planets.indexOf(keep) : sys.planets.findIndex(function (q) { return q.slot === to; });
      syncPlanets(); hook('sfx', 'blip'); renderInfo(); refreshUI();
      reactTo(sel);
    }
    function addPlanet() {
      if (sys.planets.length >= MAX_PLANETS) { speak(FULL_LINE, { force: true }); return; }
      var near = sys.planets.length ? sys.planets[sys.planets.length - 1].slot + 2 : 6;
      var slot = freeSlot(sys, near); if (slot < 0) return;
      var d = randomPlanet(captain);
      sys.planets.push({ d: d, slot: slot, a0: Math.random() * TAU });
      changed();
      var idx = -1; sys.planets.forEach(function (q, k) { if (q.slot === slot) idx = k; });
      syncPlanets(); hook('sfx', 'happy');
      selectPlanet(idx, false);
      cam.gDist = Math.max(cam.gDist, 12);
      if (sys.planets.length === 1) speak(FIRST_ADD_LINE, { force: true });
      else if (sys.planets.length === MAX_PLANETS) speak(FULL_LINE, { force: true });
      else if (!reactTo(idx)) speak(pick(ADD_LINES), { gap: 9000 });
    }
    function removePlanet(i) {
      if (delArm !== i) { delArm = i; refreshUI(); clearTimeout(delTimer); delTimer = setTimeout(function () { delArm = -1; if (!closed) refreshUI(); }, 3000); return; }
      delArm = -1; clearTimeout(delTimer);
      sys.planets.splice(i, 1); changed(true);
      sel = -1; syncPlanets(); renderInfo(); refreshUI(); hook('sfx', 'whoosh', 0.5);
      speak(REMOVE_LINE, { once: true });
    }
    function designPlanet(i) {
      var p = sys.planets[i]; if (!p) return;
      editing = true;
      try {
        PMk().open({
          design: p.d, captainName: captain,
          onSave: function (d) { var q = sys.planets[i]; if (q) { q.d = d; changed(); syncPlanets(); renderInfo(); refreshUI(); later(function () { reactTo(i); }, 2500); } },
          onClose: function () { editing = false; lastT = performance.now(); }
        });
      } catch (e) { console.error(e); editing = false; }
    }
    function visitPlanet(i) {
      var p = sys.planets[i]; if (!p || typeof opts.onVisit !== 'function') return;
      speak(VISIT_LINE, { force: true });
      visiting = true;
      var au = SLOTS[p.slot], S = starOf(sys), wi = warmth(sys, au), t = p.d.type;
      var temp = t === 'lava' || t === 'gas' || wi === 2 ? null :
        ['over 400 °C, scorching!', 'about 100 °C, too hot!', null, 'about -60 °C, brrr!', 'about -200 °C, freezing!'][wi];
      later(function () {
        try {
          opts.onVisit(p.d, { au: au, temp: temp, warmth: WARMTH[wi].label, starSize: S.size / 1.6, twin: sys.star === 'twin', star: sys.star },
            function () { visiting = false; lastT = performance.now(); });
        } catch (e) { console.error(e); visiting = false; }
      }, 900);
    }
    function readPlanet(i) {
      var p = sys.planets[i]; if (!p) return;
      hook('speak', planetFacts(sys, p).join(' '), 'narrator');
    }
    function setStar(id) {
      if (id === sys.star) { speak(STAR_LINES[STAR_IDS.indexOf(id)], { force: true }); return; }
      sys.star = id;
      var min = STARS[id].minSlot;
      sys.planets.forEach(function (p) { if (p.slot < min) p.slot = min; }); // normalize spreads them out
      if (sys.belt.slot < min) sys.belt.slot = min;
      changed(); buildStar(); syncPlanets(); buildBelt(); renderInfo(); refreshUI();
      hook('sfx', 'whoosh', 0.6);
      speak(STAR_LINES[STAR_IDS.indexOf(id)], { force: true });
    }
    // Surprise replaces the whole system, so it needs 3 taps in a row, and can be undone for a little while.
    var surpriseTaps = 0, surpriseTimer = 0, undoSys = null, undoTimer = 0;
    function surpriseLabel(icon, text, armed) {
      var b = $('[data-act="surprise"]'); if (!b) return;
      b.querySelector('b').textContent = icon; b.querySelector('span').textContent = text;
      b.style.outline = armed ? '4px solid #fff' : '';
    }
    function surpriseTap() {
      if (undoSys) { undo(); return; }
      surpriseTaps++;
      clearTimeout(surpriseTimer);
      if (surpriseTaps < 3) {
        var left = 3 - surpriseTaps;
        surpriseLabel('⚠️', 'Tap ' + left + ' more', true);
        toast('Careful! This swaps your whole solar system for a new one. Tap ' + left + (left === 1 ? ' more time' : ' more times') + ' to do it.');
        hook('sfx', 'blip');
        surpriseTimer = setTimeout(function () { surpriseTaps = 0; if (!closed) surpriseLabel('🎲', 'Surprise!', false); }, 2500);
        return;
      }
      surpriseTaps = 0;
      surprise();
    }
    function undo() {
      if (!undoSys) return;
      var awarded = sys.awarded;
      sys = undoSys; undoSys = null; clearTimeout(undoTimer);
      sys.awarded = Math.max(sys.awarded, awarded);
      sel = -1; changed(true); buildStar(); syncPlanets(); buildBelt(); buildComet(); renderInfo(); refreshUI();
      cam.gDist = fitDist(); hook('sfx', 'whoosh', 0.6);
      surpriseLabel('🎲', 'Surprise!', false);
      toast('Phew! Your solar system is back.');
    }
    function surprise() {
      undoSys = JSON.parse(JSON.stringify(sys));
      clearTimeout(undoTimer);
      undoTimer = setTimeout(function () { undoSys = null; if (!closed) surpriseLabel('🎲', 'Surprise!', false); }, 30000);
      var awarded = sys.awarded;
      sys = surpriseSystem(captain, null);
      sys.awarded = awarded; // stars already won stay won
      sel = -1; changed(); buildStar(); syncPlanets(); buildBelt(); buildComet(); renderInfo(); refreshUI();
      cam.gDist = fitDist(); hook('sfx', 'happy');
      speak(pick(SURPRISE_LINES), { force: true });
      surpriseLabel('↩️', 'Undo', false);
      later(function () { toast('Oops? Tap Undo to get your old solar system back.'); }, 1500);
    }
    function toggle(k) {
      if (k === 'belt') { sys.belt.on = !sys.belt.on; changed(true); buildBelt(); if (sys.belt.on) speak(BELT_LINE, { once: true, force: true }); }
      else if (k === 'comet') { sys.comet = !sys.comet; changed(true); buildComet(); if (sys.comet) speak(COMET_LINE, { once: true, force: true }); }
      else {
        sys.show[k] = !sys.show[k]; changed(true); applyShow();
        if (k === 'zone' && sys.show.zone) speak(ZONE_SHOW_LINE, { once: true, force: true });
        if (k === 'earth' && sys.show.earth) speak(EARTH_LINE, { once: true, force: true });
      }
      hook('sfx', 'blip'); refreshUI();
    }
    function moveBelt(dir) {
      var to = sys.belt.slot + dir; if (to < starOf(sys).minSlot || to >= SLOTS.length) return;
      sys.belt.slot = to; changed(true); buildBelt(); refreshUI(); hook('sfx', 'blip');
    }

    function onClick(e) {
      var b = e.target.closest('button,[data-i].sm-card'); if (!b || !root.contains(b)) return;
      var act = b.getAttribute('data-act'), i = +b.getAttribute('data-i');
      if (b.hasAttribute('data-tab')) { setTab(b.getAttribute('data-tab')); hook('sfx', 'blip'); return; }
      if (b.hasAttribute('data-speed')) {
        speedId = b.getAttribute('data-speed'); hook('sfx', 'blip'); refreshUI();
        if (speedId === 'fast') speak(FAST_LINE, { once: true }); return;
      }
      if (b.hasAttribute('data-star')) { setStar(b.getAttribute('data-star')); return; }
      if (b.hasAttribute('data-toggle')) { toggle(b.getAttribute('data-toggle')); return; }
      if (b.hasAttribute('data-pick')) { selectPlanet(+b.getAttribute('data-pick'), true); return; }
      switch (act) {
        case 'top':
          topView = !topView; cam.gPhi = topView ? 0.02 : 1.02; cam.gDist = fitDist(); hook('sfx', 'whoosh', 0.5); refreshUI();
          if (topView) speak(TOP_LINE, { once: true });
          return;
        case 'all': seeAll(); hook('sfx', 'whoosh', 0.5); return;
        case 'unsel': sel = -1; renderInfo(); refreshUI(); cam.gDist = fitDist(); return;
        case 'surprise': surpriseTap(); return;
        case 'add': addPlanet(); return;
        case 'in': move(i, -1); return;
        case 'out': move(i, 1); return;
        case 'design': designPlanet(i); return;
        case 'del': removePlanet(i); return;
        case 'visit': visitPlanet(i); return;
        case 'read': readPlanet(i); return;
        case 'facts': showFacts = !showFacts; renderInfo(); return;
        case 'names':
          naming = !naming; renderInfo(); refreshUI();
          if (naming) { var fi = infoEl.querySelector('.sm-rn'); if (fi) try { fi.focus(); } catch (err) { /* ignore */ } }
          return;
        case 'beltin': moveBelt(-1); return;
        case 'beltout': moveBelt(1); return;
        case 'starlbl': setTab('star'); return;
        case 'sillyname': sys.name = sillySystemName(); changed(true); refreshUI(); hook('sfx', 'blip'); speak(pick(NAME_LINES), { gap: 12000 }); return;
        case 'myname': sys.name = cleanText(captain + "'s Solar System", MAX_NAME); changed(true); refreshUI(); return;
        case 'starname': sys.starName = pick(STAR_NAMES.filter(function (n) { return n !== sys.starName; })); changed(true); refreshUI(); hook('sfx', 'blip'); return;
      }
      if (b.classList.contains('sm-card')) { selectPlanet(i, false); return; }
      if (b.classList.contains('sm-done')) { close(); }
    }
    function onInput(e) {
      var inp = e.target; if (!inp.classList || !inp.classList.contains('sm-namein')) return;
      if (inp.classList.contains('sm-rn')) { renameFrom(inp); return; }
      var k = inp.getAttribute('data-name'), v = cleanInput(inp.value, k === 'name' ? MAX_NAME : 14);
      if (v !== inp.value) inp.value = v;
      if (cleanText(v, 30)) { sys[k] = cleanText(v, 30); changed(true); $('.sm-title').textContent = sys.name; $$('.sm-lbl.sm-star').forEach(function (l) { l.textContent = '⭐ ' + sys.starName; }); }
    }
    // Typing a name for a planet or one of its moons (only the names change, nothing else)
    function renameFrom(inp) {
      var p = sys.planets[sel]; if (!p) return;
      var moon = inp.getAttribute('data-rn') === 'moon', max = moon ? 14 : 18, v = cleanInput(inp.value, max);
      if (v !== inp.value) inp.value = v;
      var name = cleanText(v, max); if (!name) return; // an empty box keeps the old name
      if (moon) { var m = +inp.getAttribute('data-m'); if (!(m >= 0 && m < p.d.moons)) return; p.d.moonNames[m] = name; }
      else p.d.name = name;
      changed(true);
      var h3 = infoEl.querySelector('h3'); if (h3) h3.textContent = sys.planets[sel].d.name;
      var o = objs[sel]; if (o && o.lbl) o.lbl.textContent = sys.planets[sel].d.name;
      var card = root.querySelector('.sm-card[data-i="' + sel + '"] .sm-cname'); if (card) card.textContent = sys.planets[sel].d.name;
    }
    function onKey(e) {
      if (editing || visiting) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('sm-namein')) e.target.blur();
      else if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('sm-card')) { e.preventDefault(); selectPlanet(+e.target.getAttribute('data-i'), false); }
    }
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('focusout', function (e) { if (e.target.classList && e.target.classList.contains('sm-namein')) refreshUI(); });
    document.addEventListener('keydown', onKey);
    if (renderer) {
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerup', onUp);
      canvas.addEventListener('pointercancel', onUp);
      canvas.addEventListener('wheel', onWheel, { passive: false });
    }

    function close() {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      clearTimeout(toastTimer); clearTimeout(sayTimer); clearTimeout(delTimer); clearTimeout(surpriseTimer); clearTimeout(undoTimer);
      timers.forEach(clearTimeout); timers = [];
      root.removeEventListener('click', onClick);
      root.removeEventListener('input', onInput);
      document.removeEventListener('keydown', onKey);
      try { changed(true); } catch (e) { /* ignore */ }
      if (renderer) {
        objs.forEach(freeObj); objs = [];
        if (comet) disposeObj(comet.g);
        disposeObj(beltPts); disposeObj(zoneMesh); disposeObj(earthLine); disposeObj(starGroup); disposeObj(bg);
        if (dotTex) dotTex.dispose();
        renderer.renderLists.dispose(); renderer.dispose();
        try { renderer.forceContextLoss(); } catch (e) { /* ignore */ }
        renderer = null;
      }
      if (root.parentNode) root.parentNode.removeChild(root);
      if (style.parentNode) style.parentNode.removeChild(style);
      if (active === handle) active = null;
      try { if (typeof opts.onClose === 'function') opts.onClose(); } catch (e) { console.error('SystemMaker onClose failed', e); }
    }
    var handle = { close: close, system: function () { return JSON.parse(JSON.stringify(sys)); } };
    active = handle;

    buildStar(); syncPlanets(); buildBelt(); buildComet();
    setTab(lastTab === 'name' ? 'planets' : lastTab);
    if (!sys.planets.length) setTab('planets');
    refreshUI();
    if (renderer) { lastT = performance.now(); loop(); }
    later(function () { speak(OPEN_LINES[hadSystem ? 1 : 0], { force: true }); }, 500);
    if (!hadSystem && sys.planets.length) later(function () { toast('🪐 Your own planet is already here!'); }, 1800);
    return handle;
  }

  window.SystemMaker = {
    open: open,
    normalize: normalize,
    defaultSystem: defaultSystem,
    surpriseSystem: surpriseSystem,
    facts: planetFacts,
    warmth: warmth,
    SLOTS: SLOTS.slice(),
    STARS: STARS,
    // every fixed spoken line, for the voice recorder
    LINES: [].concat(OPEN_LINES, [FIRST_ADD_LINE], ADD_LINES, [FULL_LINE, REMOVE_LINE], SURPRISE_LINES, STAR_LINES,
      Object.keys(ZONE_LINES).map(function (k) { return ZONE_LINES[k]; }),
      [BELT_LINE, COMET_LINE, ZONE_SHOW_LINE, EARTH_LINE, TOP_LINE, FAST_LINE, VISIT_LINE], NAME_LINES, STAR_REWARD_LINES)
  };
})();
