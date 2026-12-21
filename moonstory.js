/* Harper's Space Adventure: "How the Moon Was Made", told by Leo with the family chiming in.
   Registers itself with story.js: window.Story.open({ story: 'moon' }).
   Everything is procedural; no network. */
(function () {
  'use strict';
  if (!window.Story || !window.Story.register) return;
  var K = window.Story.kit;
  var rnd = K.rnd, gauss = K.gauss, clamp01 = K.clamp01, ease = K.ease, easeOut = K.easeOut, pick = K.pick;
  var setCol = K.setCol, canvasTex = K.canvasTex, circle = K.circle, ell = K.ell, rrect = K.rrect, blobs = K.blobs, craters = K.craters;
  var PAINT = K.PAINT, mkPoints = K.mkPoints, glow = K.glow, texSprite = K.texSprite, texPlane = K.texPlane, backdrop = K.backdrop;
  var planet = K.planet, makeSun = K.makeSun, orbitLine = K.orbitLine;

  /* ------------------------------------------------------------------ */
  /* The story                                                           */
  /* ------------------------------------------------------------------ */
  var ERAS = ['Tonight', 'The big crash', 'Baby Moon', 'Ever since'];
  var CHAPTERS = [
    { title: 'Look Up!', when: 'Tonight', era: 0, scene: 'garden',
      text: 'Hi Captain Harper, it’s Leo! Look up at the Moon tonight. It has been shining in our sky for about four and a half billion years. But where did it come from? Snuggle up with Joules and Maggie, because this is the story of how our Moon was made.',
      crew: [['oda', 'I love the Moon!'], ['maggie', 'Woof!']],
      cam: [0, 1, 16], look: [0, 2.5, 0], bg: 0x0a0830, stars: 0, sun: 0 },
    { title: 'A World With No Moon', when: 'About 4.5 billion years ago', era: 1, scene: 'youngearth',
      text: 'Long, long ago, Earth was a brand new planet. It was so hot that much of it was glowing, melted rock called magma. And there was no Moon at all! Imagine a night sky with no Moon. It would have been very dark.',
      crew: ['harper', 'No Moon at all? That’s spooky!'],
      cam: [0, 1.5, 15], look: [0, 0, 0], bg: 0x0d0b2e, stars: 1, sun: 0.6 },
    { title: 'Meet Theia', when: 'About 4.5 billion years ago', era: 1, scene: 'neighbours',
      text: 'But Earth was not alone. Another young planet, about the size of Mars, was zooming around the Sun on a path very close to Earth’s. Scientists call it Theia, after a goddess in old Greek stories. She was the mother of Selene, the goddess of the Moon.',
      crew: ['mum', 'What a beautiful name.'],
      cam: [0, 15, 19], look: [0, -1, 0], bg: 0x0d0b2e, stars: 1, sun: 1.4 },
    { title: 'The Biggest Crash Ever', when: 'About 4.5 billion years ago', era: 1, scene: 'crash',
      text: 'Most scientists think that one day, Theia smashed into the young Earth! It hit at an angle, like a giant side swipe, going many times faster than a speeding bullet. It was the biggest crash in Earth’s whole history.',
      crew: [['dad', 'Hold on to your helmets!'], ['joules', 'Woof woof!']],
      cam: [0, 2.5, 17], look: [0, 0, 0], bg: 0x0d0b2e, stars: 1, sun: 0 },
    { title: 'Splash!', when: 'Minutes after the crash', era: 1, scene: 'splash',
      text: 'The crash was so powerful that huge amounts of rock melted, and some even turned into hot rock gas. A giant splash of glowing rock flew out into space. Theia’s heavy iron middle sank down into Earth’s core, and some scientists think pieces of Theia may still be buried deep inside our planet today.',
      crew: ['harper', 'So part of Theia is under our feet?'],
      cam: [0, 2, 16], look: [0, 0, 0], bg: 0x0d0b2e, stars: 1, sun: 0 },
    { title: 'A Ring of Glowing Rock', when: 'Hours after the crash', era: 1, scene: 'ring',
      text: 'Earth’s gravity caught the splash, and it spread out into a huge, spinning ring of hot rock around the Earth. It was a bit like Saturn’s rings, but made of red-hot rock instead of ice.',
      crew: ['oda', 'Like Saturn!'],
      cam: [0, 7, 17], look: [0, 0, 0], bg: 0x0d0b2e, stars: 1, sun: 0 },
    { title: 'The Moon Clumps Together', when: 'Hours to years after', era: 2, scene: 'clump',
      text: 'Bit by bit, pieces of the ring bumped together and stuck, growing bigger and bigger, until they made one big round ball: our Moon! Many computer models say this took months or years, but one newer model says the Moon might have formed in just a few hours.',
      crew: ['harper', 'Hello, baby Moon!'],
      cam: [0, 6, 18], look: [0, 0, 0], bg: 0x0d0b2e, stars: 1, sun: 0 },
    { title: 'A Giant Moon in the Sky', when: 'About 4.5 billion years ago', era: 2, scene: 'bigmoon',
      text: 'The new Moon was much, much closer to Earth than it is today, so it would have looked enormous in the sky. Earth was spinning much faster too, so a whole day and night lasted only a few hours.',
      crew: ['dad', 'Bedtime every few hours? Yes please!'],
      cam: [0, 1.5, 15], look: [0.5, 0, 0], bg: 0x0d0b2e, stars: 1, sun: 0 },
    { title: 'An Ocean of Lava', when: 'The Moon’s first years', era: 2, scene: 'magma',
      text: 'At first, the Moon was covered in an ocean of melted rock. As it slowly cooled, light rocks floated up to the top, a bit like bubbles in a bath, and hardened into the Moon’s bright, pale highlands.',
      crew: ['mum', 'Like the froth on my hot chocolate!'],
      cam: [0, 0.5, 12], look: [0, 0, 0], bg: 0x0d0b2e, stars: 1, sun: 0 },
    { title: 'Craters and Dark Seas', when: '4 to 3 billion years ago', era: 2, scene: 'maria',
      text: 'Space rocks crashed into the Moon and made thousands of craters. Later, lava oozed up from inside and filled the biggest craters, cooling into dark, smooth rock. People long ago thought these dark patches were seas, so they are called maria, which means seas. Some people see a face in them, and some see a rabbit!',
      crew: ['oda', 'I can see the rabbit!'],
      cam: [0, 0.5, 12], look: [0, 0, 0], bg: 0x0d0b2e, stars: 1, sun: 0 },
    { title: 'The Moon Drifts Away', when: 'Every year, even now', era: 3, scene: 'drift',
      text: 'Ever since it was born, the Moon has been slowly drifting away from Earth, and it still is! Every year it moves nearly four centimetres farther away, about as fast as your fingernails grow. The Moon’s pull makes our ocean tides, and it always shows us the same face.',
      crew: ['harper', 'Bye bye, Moon! Very, very slowly.'],
      cam: [0, 5, 19], look: [0, 0, 0], bg: 0x0d0b2e, stars: 1, sun: 0 },
    { title: 'How Do We Know?', when: '1969 to today', era: 3, scene: 'clues',
      text: 'Apollo astronauts brought back 382 kilograms of Moon rock. Scientists found that Moon rocks have almost the same chemical fingerprints as Earth rocks, a big clue that the Moon was made from the same stuff as Earth. Scientists are still working out the details, and that is part of the fun of science!',
      crew: ['dad', 'We’re science detectives!'],
      cam: [0, 1.2, 12], look: [0, 1, 0], bg: 0x05041a, stars: 1, sun: 0 },
    { title: 'Our Moon Tonight', when: 'Tonight', era: 3, scene: 'tonight',
      text: 'So next time you see the Moon, remember: it was born from a giant crash between the baby Earth and Theia. Today it lights up our nights, pulls on our tides and helps keep Earth’s seasons steady. Sweet dreams, Captain Harper!',
      crew: [['oda', 'Night night, Moon!'], ['joules', 'Woof!']],
      cam: [0, 1, 16], look: [0, 2.5, 0], bg: 0x0a0830, stars: 0, sun: 0 }
  ];

  var QUIZ = [
    { q: 'What do scientists call the planet that crashed into the young Earth?', a: ['Theia', 'Pluto', 'Selene'],
      why: 'Theia was about the size of Mars. It is named after the mother of Selene, the Moon goddess in old Greek stories.' },
    { q: 'What did the crash make around the Earth first?', a: ['A ring of hot rock', 'A ring of ice', 'A big rain cloud'],
      why: 'The splash of hot rock spread into a spinning ring, and the ring clumped together into the Moon.' },
    { q: 'What are the dark patches on the Moon called?', a: ['Maria, which means seas', 'Lakes of water', 'Cloud shadows'],
      why: 'People long ago thought they were seas, but they are old lava that cooled into dark, smooth rock.' },
    { q: 'Which way is the Moon slowly moving?', a: ['Away from Earth', 'Closer to Earth', 'It never moves'],
      why: 'The Moon drifts nearly four centimetres farther away every year, about as fast as your fingernails grow.' },
    { q: 'What big clue did the Apollo Moon rocks give scientists?', a: ['They are almost the same as Earth rocks', 'They are made of cheese', 'They are full of water'],
      why: 'Moon rocks and Earth rocks have almost the same chemical fingerprints, so the Moon was made from the same stuff as Earth.' }
  ];

  /* ------------------------------------------------------------------ */
  /* Textures                                                            */
  /* ------------------------------------------------------------------ */
  // Near side faces +z on a three.js sphere when its centre is at u = 0.25.
  var MARIA = [ // [u, v, rx, ry] in texture fractions, roughly like the real near side
    [0.205, 0.36, 0.045, 0.1], [0.185, 0.5, 0.05, 0.16], [0.235, 0.6, 0.03, 0.08], [0.27, 0.36, 0.028, 0.06],
    [0.285, 0.47, 0.032, 0.07], [0.315, 0.41, 0.018, 0.045], [0.26, 0.66, 0.025, 0.06], [0.215, 0.27, 0.035, 0.05]];
  function paintMaria(x, w, h, col, alpha) {
    x.globalAlpha = alpha; x.fillStyle = col;
    MARIA.forEach(function (m) {
      for (var k = 0; k < 5; k++) { ell(x, m[0] * w + gauss() * m[2] * w * 0.25, m[1] * h + gauss() * m[3] * h * 0.25, m[2] * w * rnd(0.55, 0.9), m[3] * h * rnd(0.55, 0.9), rnd(-0.5, 0.5)); x.fill(); }
    });
    x.globalAlpha = 1;
  }
  function moonFace() {
    return canvasTex(512, 256, function (x, w, h) {
      x.fillStyle = '#cfccd8'; x.fillRect(0, 0, w, h);
      blobs(x, w, h, '#bdb9c9', 30, 8, 26, 0.6);
      paintMaria(x, w, h, '#8f8ba0', 0.9);
      craters(x, w, h, 90, '#b3afc0', '#e4e1ec', 7);
      x.fillStyle = '#f2f0f7'; circle(x, 0.24 * w, 0.8 * h, 4); x.fill(); // Tycho
    });
  }
  function hotMoonTex() {
    return canvasTex(256, 128, function (x, w, h) {
      x.fillStyle = '#a3402a'; x.fillRect(0, 0, w, h);
      blobs(x, w, h, '#5a2418', 22, 6, 16, 0.85);
      blobs(x, w, h, '#ff8a3a', 34, 2, 6, 0.9);
      blobs(x, w, h, '#ffd166', 20, 1, 3, 1);
    });
  }
  function label(text, color) {
    var tex = canvasTex(256, 72, function (x) {
      x.font = '800 38px "Baloo 2", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      var tw = Math.min(240, x.measureText(text).width + 34);
      x.fillStyle = 'rgba(20,15,58,.82)'; rrect(x, 128 - tw / 2, 8, tw, 56, 28); x.fill();
      x.strokeStyle = color; x.lineWidth = 4; x.stroke();
      x.fillStyle = color; x.fillText(text, 128, 38);
    });
    return texSprite(tex, 3.2, 0.9);
  }
  function starfield(S, n, z, spread) {
    var St = mkPoints(S, n, 0.3, true, 1), tw = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      St.pos[i * 3] = rnd(-spread, spread); St.pos[i * 3 + 1] = rnd(-4, spread * 0.6); St.pos[i * 3 + 2] = z; tw[i] = Math.random() * 6.28;
      setCol(St.col, i, pick([0xffffff, 0xffe3c2, 0xbfd8ff]), rnd(0.5, 1));
    }
    St.dirty(true);
    St.twinkle = function (t) { for (var i = 0; i < n; i += 5) { var v = 0.55 + 0.45 * Math.sin(t * 2.3 + tw[i]); St.col[i * 3] = St.col[i * 3 + 1] = St.col[i * 3 + 2] = v; } St.geo.attributes.color.needsUpdate = true; };
    return St;
  }

  /* Back garden at night: hills, our house, the family on a blanket and the two springer spaniels */
  function gardenTex() {
    return canvasTex(1024, 512, function (x, w, h) {
      var far = '#231a58', near = '#140f3a', rim = 'rgba(214,224,255,.85)';
      // far hills
      x.fillStyle = far; x.beginPath(); x.moveTo(0, 250);
      x.quadraticCurveTo(200, 190, 420, 236); x.quadraticCurveTo(640, 280, 820, 214); x.quadraticCurveTo(940, 176, 1024, 206); x.lineTo(1024, 512); x.lineTo(0, 512); x.fill();
      // house on the left
      x.save(); x.translate(720, 0);
      x.fillStyle = '#1a1446'; x.fillRect(60, 170, 190, 120);
      x.beginPath(); x.moveTo(44, 176); x.lineTo(155, 96); x.lineTo(266, 176); x.closePath(); x.fill();
      x.fillRect(200, 104, 22, 50);
      x.fillStyle = '#ffd98a'; [[86, 196], [190, 196], [190, 240]].forEach(function (p) { x.fillRect(p[0], p[1], 34, 28); });
      x.fillStyle = '#ffb84a'; x.fillRect(100, 236, 30, 54);
      x.restore();
      // tree on the left
      x.fillStyle = '#1a1446'; x.fillRect(130, 170, 18, 120);
      [[139, 148, 54], [100, 180, 40], [178, 182, 40]].forEach(function (c) { circle(x, c[0], c[1], c[2]); x.fill(); });
      // near lawn
      x.fillStyle = near; x.beginPath(); x.moveTo(0, 330); x.quadraticCurveTo(300, 280, 520, 300); x.quadraticCurveTo(780, 320, 1024, 290); x.lineTo(1024, 512); x.lineTo(0, 512); x.fill();
      // blanket
      x.fillStyle = '#ff6fa8'; x.beginPath(); x.moveTo(330, 420); x.lineTo(720, 420); x.lineTo(760, 470); x.lineTo(300, 470); x.closePath(); x.fill();
      x.strokeStyle = '#ffd166'; x.lineWidth = 5; x.setLineDash([14, 10]); x.stroke(); x.setLineDash([]);
      var body = '#0d0a2a';
      // people, seen from behind, looking up at the Moon (top right)
      function person(cx, base, s, hair) {
        x.save(); x.translate(cx, base); x.scale(s, s); x.fillStyle = body;
        x.beginPath(); x.moveTo(-44, 0); x.quadraticCurveTo(-50, -70, -30, -96); x.quadraticCurveTo(0, -112, 30, -96); x.quadraticCurveTo(50, -70, 44, 0); x.closePath(); x.fill();
        circle(x, 4, -130, 30); x.fill();
        if (hair === 'long') { x.beginPath(); x.moveTo(-26, -140); x.quadraticCurveTo(-34, -96, -22, -88); x.lineTo(30, -88); x.quadraticCurveTo(40, -100, 32, -140); x.fill(); }
        if (hair === 'bun') { circle(x, 4, -166, 13); x.fill(); }
        if (hair === 'pony') { x.beginPath(); x.moveTo(-14, -150); x.quadraticCurveTo(-44, -130, -34, -96); x.quadraticCurveTo(-26, -128, -4, -140); x.fill(); }
        x.strokeStyle = rim; x.lineWidth = 5; x.lineCap = 'round';
        x.beginPath(); x.arc(4, -130, 30, -1.6, -0.1); x.stroke();
        x.beginPath(); x.moveTo(30, -96); x.quadraticCurveTo(50, -70, 44, -10); x.stroke();
        x.restore();
      }
      function spaniel(cx, base, s, flip) {
        x.save(); x.translate(cx, base); x.scale(flip ? -s : s, s);
        x.fillStyle = body;
        ell(x, 0, -40, 34, 42); x.fill();                       // body, sitting
        ell(x, 10, -96, 24, 22); x.fill();                      // head
        ell(x, 28, -88, 16, 11, 0.3); x.fill();                 // muzzle
        x.fillStyle = '#3a2340'; ell(x, -6, -80, 10, 24, 0.25); x.fill(); // floppy ear
        x.fillStyle = body; x.beginPath(); x.moveTo(-30, -14); x.quadraticCurveTo(-58, -20, -56, -44); x.lineWidth = 9; x.strokeStyle = body; x.stroke();
        x.strokeStyle = rim; x.lineWidth = 4; x.lineCap = 'round';
        x.beginPath(); x.arc(10, -96, 24, -1.7, -0.3); x.stroke();
        x.beginPath(); x.arc(0, -40, 34, -1.2, 0.2); x.stroke();
        x.restore();
      }
      person(420, 440, 1.2, 'short');   // Dad
      person(520, 446, 1.05, 'long');   // Mum
      person(610, 448, 0.86, 'pony');   // Harper
      person(688, 452, 0.7, 'bun');     // Oda
      spaniel(350, 452, 0.9, true);     // Joules
      spaniel(780, 456, 0.82, false);   // Maggie
    });
  }

  /* ------------------------------------------------------------------ */
  /* Scenes. Each returns { group, update(t, dt) }                       */
  /* ------------------------------------------------------------------ */
  function bGarden(S, tonight) {
    var g = new THREE.Group();
    g.add(backdrop([[0, '#07061f'], [0.55, '#181352'], [1, '#33287a']], -40, 320, 200, 8));
    var St = starfield(S, 900, -38, 70); g.add(St.obj);
    var moon = planet(2.6, moonFace()); moon.rotation.y = 0; g.add(moon);
    moon.material.emissive = new THREE.Color(0xffffff); moon.material.emissiveMap = moon.material.map; moon.material.emissiveIntensity = 0.75;
    var halo = glow(S, 0xfff2c0, 14, 0.35); g.add(halo);
    var ground = texPlane(gardenTex(), 30, 15); ground.position.set(0, 2.6, 0.5); g.add(ground);
    var shoot = glow(S, 0xffffff, 0.9, 0); g.add(shoot);
    var NF = 14, F = mkPoints(S, NF, 0.22, true, 1), fph = new Float32Array(NF); // a few garden fireflies
    for (var i = 0; i < NF; i++) { fph[i] = Math.random() * 6.28; setCol(F.col, i, 0xfff3a0, 1); }
    g.add(F.obj);
    return { group: g, update: function (t) {
      St.twinkle(t);
      var rise = tonight ? 1 : easeOut(t / 10);
      moon.position.set(9, 9 + rise * 6, -30); halo.position.copy(moon.position); moon.rotation.y = 0.05;
      halo.material.userData.base = 0.25 + 0.1 * rise;
      for (var i = 0; i < NF; i++) {
        F.pos[i * 3] = -12 + (i / NF) * 24 + Math.sin(t * 0.4 + fph[i]) * 1.2; F.pos[i * 3 + 1] = 0.5 + Math.sin(t * 0.7 + fph[i] * 2) * 0.8; F.pos[i * 3 + 2] = 1.5;
        setCol(F.col, i, 0xfff3a0, 0.3 + 0.7 * Math.max(0, Math.sin(t * 1.8 + fph[i] * 3)));
      }
      F.dirty(true);
      var su = (t % 8) - 5;
      if (tonight && su > 0 && su < 1) { shoot.position.set(-4 - su * 14, 14 - su * 5, -36); shoot.material.userData.base = Math.sin(su * Math.PI); }
      else shoot.material.userData.base = 0;
    } };
  }

  function bYoungEarth(S) {
    var g = new THREE.Group();
    var earth = planet(2.8, PAINT.earthLava(), { emissive: 0.6 }); g.add(earth);
    var eg = glow(S, 0xff6a3a, 10, 0.45); g.add(eg);
    var sun = makeSun(S, 0.9); sun.position.set(-24, 7, -34); g.add(sun);
    var NV = 60, V = mkPoints(S, NV, 0.22, true, 1), life = new Float32Array(NV), dir = [];
    for (var i = 0; i < NV; i++) { life[i] = Math.random() * 2; dir.push(new THREE.Vector3(gauss(), gauss() * 0.6 + 0.6, Math.abs(gauss()) + 0.6).normalize()); }
    g.add(V.obj);
    var q = label('No Moon yet!', '#ffd166'); q.position.set(6.2, 3.2, 0); g.add(q);
    return { group: g, update: function (t, dt) {
      earth.rotation.y = t * 0.18; sun.userData.tick(t);
      eg.material.userData.base = 0.4 + 0.08 * Math.sin(t * 2);
      for (var i = 0; i < NV; i++) {   // little sparks from volcanoes
        life[i] += dt; if (life[i] > 2) { life[i] = 0; dir[i].set(gauss(), gauss() * 0.6 + 0.6, Math.abs(gauss()) + 0.6).normalize(); }
        var r = 2.85 + life[i] * 0.5;
        V.pos[i * 3] = dir[i].x * r; V.pos[i * 3 + 1] = dir[i].y * r; V.pos[i * 3 + 2] = dir[i].z * r;
        setCol(V.col, i, i % 2 ? 0xffd166 : 0xff7a45, Math.max(0, 1 - life[i] / 2));
      }
      V.dirty(true);
      q.position.y = 3.2 + Math.sin(t * 1.5) * 0.15;
      q.material.userData.base = ease((t - 2) / 1.5);
    } };
  }

  function bNeighbours(S) {
    var g = new THREE.Group();
    var sun = makeSun(S, 1.7); g.add(sun);
    var RE = 9, RT = 10.4;
    g.add(orbitLine(RE, 0.35, 0x8fd0ff), orbitLine(RT, 0.35, 0xd9a07a));
    var earth = planet(0.75, PAINT.earthLava(), { emissive: 0.45 }); g.add(earth);
    var theia = planet(0.5, PAINT.theia()); g.add(theia);
    var le = label('Earth', '#8fd0ff'), lt = label('Theia', '#ffb784'); g.add(le, lt);
    return { group: g, update: function (t) {
      sun.userData.tick(t);
      var ae = 0.9 + t * 0.12, at = 0.1 + t * 0.155; // Theia slowly catches up
      earth.position.set(Math.cos(ae) * RE, 0, Math.sin(ae) * RE); earth.rotation.y = t;
      theia.position.set(Math.cos(at) * RT, 0, Math.sin(at) * RT); theia.rotation.y = t * 0.8;
      le.position.copy(earth.position).add(new THREE.Vector3(0, 1.5, 0));
      lt.position.copy(theia.position).add(new THREE.Vector3(0, 1.3, 0));
    } };
  }

  function burst(S, N, size) {
    var P = mkPoints(S, N, size, true, 0), v = [];
    for (var i = 0; i < N; i++) { v.push(new THREE.Vector3()); setCol(P.col, i, pick([0xffb347, 0xff7a45, 0xffe3c2, 0xffffff, 0xd9a07a])); }
    P.dirty(true); P.v = v; return P;
  }

  function bCrash(S) {
    var g = new THREE.Group();
    var earth = planet(2.4, PAINT.earthLava(), { emissive: 0.5 }); g.add(earth);
    var eg = glow(S, 0xff6a3a, 9, 0.4); g.add(eg);
    var theia = planet(1.3, PAINT.theia()); g.add(theia);
    var IMP = 4.2, start = new THREE.Vector3(-15, 5, -3), hit = new THREE.Vector3(-2.6, 1.6, 0.6);
    var contact = hit.clone().normalize().multiplyScalar(2.4);
    var flash = glow(S, 0xfff3d0, 1, 0); flash.position.copy(contact); g.add(flash);
    var wave = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    wave.position.copy(contact); wave.lookAt(contact.clone().multiplyScalar(2)); g.add(wave);
    var N = 900, P = burst(S, N, 0.3); g.add(P.obj);
    var tangent = new THREE.Vector3(1, -0.25, 0.1).normalize(), normal = contact.clone().normalize();
    for (var i = 0; i < N; i++) P.v[i].copy(normal).multiplyScalar(rnd(1.5, 5)).addScaledVector(tangent, rnd(0, 5)).add(new THREE.Vector3(gauss(), gauss(), gauss()).multiplyScalar(1.1));
    return { group: g, update: function (t) {
      earth.rotation.y = t * 0.2;
      var a = clamp01(t / IMP);
      if (t < IMP) { theia.visible = true; theia.position.lerpVectors(start, hit, a * a * (1.4 - 0.4 * a)); theia.rotation.y = t; theia.scale.setScalar(1); }
      else { var sh = 1 - clamp01((t - IMP) / 0.8); theia.position.lerp(contact, 0.08); theia.scale.set(Math.max(0.001, sh), Math.max(0.001, sh * 0.7), Math.max(0.001, sh)); theia.visible = sh > 0.01; }
      var u = t - IMP;
      var fs = u < 0 ? 0.01 : 2 + u * 10; flash.scale.set(fs, fs, 1);
      flash.material.userData.base = u < 0 ? 0 : u < 0.25 ? u * 4 : Math.max(0, 1 - (u - 0.25) / 2.2);
      var ws = u < 0 ? 0.01 : 1 + u * 7; wave.scale.set(ws, ws, ws); wave.material.userData.base = u < 0 ? 0 : Math.max(0, 0.8 - u * 0.4);
      earth.material.emissiveIntensity = 0.5 + (u > 0 ? 0.5 * Math.max(0, 1 - u / 6) : 0);
      if (u > 0) {
        var k = Math.min(u, 6);
        for (var i = 0; i < N; i++) {
          var o = i * 3, vv = P.v[i];
          P.pos[o] = contact.x + vv.x * k * (1 - k * 0.04); P.pos[o + 1] = contact.y + vv.y * k * (1 - k * 0.04); P.pos[o + 2] = contact.z + vv.z * k * (1 - k * 0.04);
        }
        P.dirty(); P.mat.userData.base = Math.min(1, u * 4) * (1 - 0.5 * ease((u - 4) / 3));
      } else P.mat.userData.base = 0;
      eg.material.userData.base = 0.4 + (u > 0 ? 0.4 * Math.max(0, 1 - u / 5) : 0);
    } };
  }

  function bSplash(S) {
    var g = new THREE.Group();
    // see-through Earth, so we can watch Theia's iron core sink to the middle
    var shell = new THREE.Mesh(new THREE.SphereGeometry(2.6, 40, 28), new THREE.MeshStandardMaterial({ map: PAINT.earthLava(), emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.6, transparent: true, opacity: 0.55, depthWrite: false, roughness: 1 }));
    shell.material.emissiveMap = shell.material.map; g.add(shell);
    var core = new THREE.Mesh(new THREE.SphereGeometry(1.05, 28, 18), new THREE.MeshBasicMaterial({ color: 0xffc04a })); g.add(core);
    var tcore = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff7a2a })); g.add(tcore);
    var cg = glow(S, 0xffb347, 4, 0.6); g.add(cg);
    var eg = glow(S, 0xff6a3a, 10, 0.5); g.add(eg);
    var lc = label('Earth’s core', '#ffd166'), lt = label('Theia’s core', '#ffb784'); g.add(lc, lt);
    var N = 1400, P = burst(S, N, 0.28); g.add(P.obj);
    var seed = [];
    for (var i = 0; i < N; i++) seed.push({ a0: rnd(-0.5, 0.5), sp: rnd(0.25, 0.6), r: rnd(3.2, 8.5), y: gauss() * 0.35, d: rnd(0, 3) });
    var tStart = new THREE.Vector3(-2.2, 1.3, 0.3);
    return { group: g, update: function (t) {
      shell.rotation.y = t * 0.15;
      var k = ease(t / 7);
      tcore.position.lerpVectors(tStart, new THREE.Vector3(0.75, 0, 0.1), k);
      var m = ease((t - 7) / 2); tcore.scale.setScalar(Math.max(0.001, 1 - m)); core.scale.setScalar(1 + 0.12 * m);
      lt.position.copy(tcore.position).add(new THREE.Vector3(-1.2, 1, 1.5)); lt.material.userData.base = 1 - m;
      lc.position.set(0.3, -1.6, 2.8); lc.material.userData.base = ease((t - 1) / 1.5);
      cg.material.userData.base = 0.5 + 0.1 * Math.sin(t * 3);
      for (var i = 0; i < N; i++) {   // the splash arcs out and starts to curve round the Earth
        var s = seed[i], u = Math.max(0, t - s.d * 0.4), o = i * 3;
        var r = 2.6 + (s.r - 2.6) * easeOut(u / 3), a = Math.PI * 0.85 + s.a0 + u * s.sp * 0.6;
        P.pos[o] = Math.cos(a) * r; P.pos[o + 1] = s.y * (r - 2.4) + 1.2 * Math.exp(-u); P.pos[o + 2] = Math.sin(a) * r * 0.6;
      }
      P.dirty(); P.mat.userData.base = Math.min(1, t * 2);
    } };
  }

  function bRing(S) {
    var g = new THREE.Group();
    var earth = planet(2.3, PAINT.earthLava(), { emissive: 0.55 }); g.add(earth);
    var eg = glow(S, 0xff6a3a, 8.5, 0.45); g.add(eg);
    var N = 2600, P = burst(S, N, 0.24); g.add(P.obj);
    var R = new Float32Array(N), A = new Float32Array(N), Y = new Float32Array(N);
    for (var i = 0; i < N; i++) { R[i] = 3.3 + Math.pow(Math.random(), 0.8) * 5.5; A[i] = Math.random() * 6.283; Y[i] = gauss() * 0.12; }
    var tilt = 0.25;
    return { group: g, update: function (t) {
      earth.rotation.y = t * 0.6;
      for (var i = 0; i < N; i++) {
        var w = 2.2 / Math.pow(R[i], 1.5), a = A[i] + t * w, o = i * 3;   // inner rock goes round faster
        var x = Math.cos(a) * R[i], z = Math.sin(a) * R[i];
        P.pos[o] = x; P.pos[o + 1] = Y[i] + z * Math.sin(tilt); P.pos[o + 2] = z * Math.cos(tilt);
      }
      P.dirty(); P.mat.userData.base = 0.95;
    } };
  }

  function bClump(S) {
    var g = new THREE.Group();
    var earth = planet(2.3, PAINT.earthLava(), { emissive: 0.45 }); g.add(earth);
    var eg = glow(S, 0xff6a3a, 8, 0.4); g.add(eg);
    var N = 2200, P = burst(S, N, 0.24); g.add(P.obj);
    var NS = 7, seeds = [];
    for (var s = 0; s < NS; s++) seeds.push({ a: s / NS * 6.283 + rnd(-0.3, 0.3), r: rnd(5.6, 7.2), m: planet(0.18, hotMoonTex(), { emissive: 0.6 }) });
    seeds.forEach(function (sd) { sd.m.scale.setScalar(0.001); g.add(sd.m); });
    var moon = planet(0.95, hotMoonTex(), { emissive: 0.5 }); moon.scale.setScalar(0.001); g.add(moon);
    var mg = glow(S, 0xff9a4a, 3.5, 0); g.add(mg);
    var R = new Float32Array(N), A = new Float32Array(N), Y = new Float32Array(N), SD = new Uint8Array(N);
    for (var i = 0; i < N; i++) { R[i] = 3.4 + Math.random() * 5.2; A[i] = Math.random() * 6.283; Y[i] = gauss() * 0.12; SD[i] = Math.floor(Math.random() * NS); }
    var tilt = 0.25, MR = 6.4, tmp = new THREE.Vector3();
    function place(r, a, y, out) { var x = Math.cos(a) * r, z = Math.sin(a) * r; out.set(x, y + z * Math.sin(tilt), z * Math.cos(tilt)); return out; }
    var gather = 5, merge = 10;
    return { group: g, update: function (t) {
      earth.rotation.y = t * 0.6;
      var k1 = ease(t / gather), k2 = ease((t - gather) / (merge - gather));
      var moonA = 0.6 + t * 0.12;
      seeds.forEach(function (sd) {
        var a = sd.a + t * 2.2 / Math.pow(sd.r, 1.5);
        // seeds spiral together into one Moon
        var da = ((moonA - a) % 6.283 + 9.425) % 6.283 - 3.1416;
        sd.cur = place(sd.r + (MR - sd.r) * k2, a + da * k2, 0, sd.cur || new THREE.Vector3());
        sd.m.position.copy(sd.cur); sd.m.scale.setScalar(Math.max(0.001, (0.6 + 2.6 * k1) * (1 - k2)));
      });
      for (var i = 0; i < N; i++) {
        var a = A[i] + t * 2.2 / Math.pow(R[i], 1.5), o = i * 3;
        place(R[i], a, Y[i], tmp);
        tmp.lerp(seeds[SD[i]].cur, k1 * 0.97);
        P.pos[o] = tmp.x; P.pos[o + 1] = tmp.y; P.pos[o + 2] = tmp.z;
      }
      P.dirty(); P.mat.userData.base = 1 - 0.9 * k1;
      place(MR, moonA, 0, moon.position); mg.position.copy(moon.position);
      moon.scale.setScalar(Math.max(0.001, easeOut((t - gather - 2) / 3))); moon.rotation.y = t * 0.3;
      mg.material.userData.base = 0.5 * easeOut((t - gather - 2) / 3);
    } };
  }

  function bBigMoon(S) {
    var g = new THREE.Group();
    var earth = planet(2.6, PAINT.earthLava(), { emissive: 0.3 }); earth.position.set(-3.2, -0.6, 0); g.add(earth);
    var eg = glow(S, 0xff6a3a, 8, 0.3); eg.position.copy(earth.position); g.add(eg);
    var moon = planet(1.6, hotMoonTex(), { emissive: 0.3 }); g.add(moon);
    var lbl = label('So close!', '#ffd166'); g.add(lbl);
    var day = label('1 day = a few hours', '#8fd0ff'); day.scale.set(4.2, 1.18, 1); day.position.set(-3.2, 3.4, 0.5); g.add(day);
    return { group: g, update: function (t) {
      earth.rotation.y = t * 2.4;   // a fast spinning young Earth
      var a = -0.35 + t * 0.06;
      moon.position.set(earth.position.x + Math.cos(a) * 6.2, 0.6 + Math.sin(t * 0.3) * 0.1, Math.sin(a) * 2.5);
      moon.rotation.y = t * 0.06;
      lbl.position.copy(moon.position).add(new THREE.Vector3(0, 2.3, 0)); lbl.material.userData.base = ease((t - 1.5) / 1.5);
      day.material.userData.base = ease((t - 3.5) / 1.5);
    } };
  }

  function bMagma(S) {
    var g = new THREE.Group();
    var R = 3.2;
    var lava = planet(R, hotMoonTex(), { emissive: 0.9 }); g.add(lava);
    var hg = glow(S, 0xff7a3a, R * 3.6, 0.45); g.add(hg);
    var crustTex = canvasTex(512, 256, function () {}), cx = crustTex.image.getContext('2d');
    var crust = new THREE.Mesh(new THREE.SphereGeometry(R + 0.02, 48, 32), new THREE.MeshStandardMaterial({ map: crustTex, transparent: true, roughness: 1 }));
    g.add(crust);
    var drawn = 0;
    return { group: g, update: function (t) {
      lava.rotation.y = crust.rotation.y = t * 0.1;
      var k = ease(t / 11), want = Math.floor(k * 170);
      while (drawn < want) {   // pale rafts of rock bob up and join together
        var u = Math.random() * 512, v = 20 + Math.random() * 216, r = rnd(6, 20) * (0.6 + drawn / 170);
        cx.fillStyle = pick(['#e9e6f0', '#d9d5e3', '#cfcadb']);
        for (var j = -1; j <= 1; j++) { ell(cx, u + j * 512, v, r, r * 0.7, rnd(-0.5, 0.5)); cx.fill(); }
        drawn++; crustTex.needsUpdate = true;
      }
      lava.material.emissiveIntensity = 0.9 - 0.55 * k; hg.material.userData.base = 0.45 * (1 - 0.7 * k);
    } };
  }

  function bMaria(S) {
    var g = new THREE.Group();
    var R = 3.2;
    var baseTex = canvasTex(512, 256, function (x, w, h) {
      x.fillStyle = '#d6d3df'; x.fillRect(0, 0, w, h);
      blobs(x, w, h, '#c4c0d0', 30, 8, 24, 0.6);
      craters(x, w, h, 40, '#bdb9ca', '#ebe8f2', 6);
    });
    var bx = baseTex.image.getContext('2d');
    var moon = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 36), new THREE.MeshStandardMaterial({ map: baseTex, roughness: 1 })); g.add(moon);
    var mariaTex = canvasTex(512, 256, function (x, w, h) { paintMaria(x, w, h, '#545070', 1); });
    var maria = new THREE.Mesh(new THREE.SphereGeometry(R + 0.01, 56, 36), new THREE.MeshStandardMaterial({ map: mariaTex, transparent: true, opacity: 0, roughness: 1, depthWrite: false }));
    g.add(maria);
    var lavaGlow = glow(S, 0xff7a3a, 7, 0); lavaGlow.position.set(-0.6, 0.2, 3.3); g.add(lavaGlow);
    var NM = 6, TR = 10, P = mkPoints(S, NM * TR, 0.45, true, 1), mets = [];
    for (var i = 0; i < NM; i++) { var fl = glow(S, 0xffe3c2, 0.01, 0); g.add(fl); mets.push({ on: false, s: new THREE.Vector3(), e: new THREE.Vector3(), t0: 0, dur: 1, flash: fl, ft: -9 }); }
    g.add(P.obj);
    var next = 0.3, cur = new THREE.Vector3();
    function dent(p) {   // paint a crater where a rock hit (sphere uv)
      var th = Math.acos(Math.max(-1, Math.min(1, p.y / R))), ph = Math.atan2(p.z, -p.x); if (ph < 0) ph += Math.PI * 2;
      var x = ph / (Math.PI * 2) * 512, y = th / Math.PI * 256, r = rnd(3, 9);
      bx.fillStyle = '#aaa6b9'; circle(bx, x, y, r); bx.fill(); bx.strokeStyle = '#f2f0f7'; bx.lineWidth = Math.max(1, r * 0.3); circle(bx, x + r * 0.15, y + r * 0.15, r); bx.stroke();
      baseTex.needsUpdate = true;
    }
    return { group: g, update: function (t) {
      var bombard = t < 7;
      if (bombard && t > next) {
        var m = mets.find(function (q) { return !q.on; });
        if (m) {
          var d = new THREE.Vector3(rnd(-0.8, 0.8), rnd(-0.7, 0.7), rnd(0.4, 1)).normalize();
          m.e.copy(d).multiplyScalar(R); var sa = Math.random() * Math.PI * 2;
          m.s.set(Math.cos(sa) * 12, Math.sin(sa) * 7, rnd(2, 6)); m.t0 = t; m.dur = rnd(0.7, 1.1); m.on = true;
        }
        next = t + rnd(0.2, 0.5);
      }
      mets.forEach(function (m, mi) {
        var u = m.on ? (t - m.t0) / m.dur : 0;
        if (m.on && u >= 1) { m.on = false; m.ft = t; m.flash.position.copy(m.e).multiplyScalar(1.02); dent(m.e); }
        for (var j = 0; j < TR; j++) {
          var ix = mi * TR + j;
          if (m.on) { var uu = Math.max(0, u - j * 0.015); cur.lerpVectors(m.s, m.e, uu * uu); P.pos[ix * 3] = cur.x; P.pos[ix * 3 + 1] = cur.y; P.pos[ix * 3 + 2] = cur.z; setCol(P.col, ix, 0xffc070, (1 - j / TR) * (uu > 0 ? 1 : 0)); }
          else setCol(P.col, ix, 0, 0);
        }
        var fa = t - m.ft; m.flash.scale.set(0.3 + fa * 2.5, 0.3 + fa * 2.5, 1); m.flash.material.userData.base = fa < 0 ? 0 : Math.max(0, 1 - fa / 0.6);
      });
      P.dirty(true);
      var f = ease((t - 7) / 4);   // lava floods the big basins
      maria.material.userData.base = f;
      lavaGlow.material.userData.base = 0.5 * Math.sin(Math.PI * clamp01((t - 7) / 4));
      moon.rotation.y = maria.rotation.y = Math.sin(t * 0.15) * 0.15;
    } };
  }

  function bDrift(S) {
    var g = new THREE.Group();
    var EP = new THREE.Vector3(-4.5, -0.5, 0);
    var earth = planet(2, PAINT.earthToday()); earth.position.copy(EP); g.add(earth);
    var clouds = new THREE.Mesh(new THREE.SphereGeometry(2.07, 32, 20), new THREE.MeshStandardMaterial({ map: PAINT.clouds(), transparent: true, opacity: 0.75, depthWrite: false })); earth.add(clouds);
    var tide = new THREE.Mesh(new THREE.SphereGeometry(2.12, 32, 20), new THREE.MeshStandardMaterial({ color: 0x5fb8ff, transparent: true, opacity: 0.32, depthWrite: false }));
    tide.position.copy(EP); g.add(tide);
    var eg = glow(S, 0x8fd0ff, 6.5, 0.45); eg.position.copy(EP); g.add(eg);
    var moon = planet(0.6, moonFace()); g.add(moon);
    var lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    var line = new THREE.Line(lineGeo, new THREE.LineDashedMaterial({ color: 0xffd166, dashSize: 0.35, gapSize: 0.25, transparent: true, opacity: 0.8 }));
    g.add(line);
    var lbl = label('~4 cm a year', '#ffd166'); g.add(lbl);
    return { group: g, update: function (t) {
      earth.rotation.y = t * 0.5;
      var a = -0.6 + t * 0.16, d = 6 + 4.5 * ease(t / 14);
      moon.position.set(EP.x + Math.cos(a) * d, EP.y + Math.sin(a) * d * 0.1, Math.sin(a) * d * 0.45);
      var dx = EP.x - moon.position.x, dz = EP.z - moon.position.z;
      moon.rotation.y = Math.atan2(dx, dz);   // same face always towards Earth
      tide.rotation.y = -Math.atan2(moon.position.z - EP.z, moon.position.x - EP.x);
      tide.scale.set(1.08, 0.96, 0.96);       // the oceans bulge towards the Moon
      var pa = lineGeo.attributes.position.array;
      pa[0] = EP.x; pa[1] = EP.y; pa[2] = EP.z; pa[3] = moon.position.x; pa[4] = moon.position.y; pa[5] = moon.position.z;
      lineGeo.attributes.position.needsUpdate = true; line.computeLineDistances();
      lbl.position.lerpVectors(EP, moon.position, 0.55).add(new THREE.Vector3(0, 1.4, 0));
      lbl.material.userData.base = ease((t - 2) / 1.5);
    } };
  }

  window.Story.register('moon', {
    title: 'How the Moon Was Made', chapters: CHAPTERS, eras: ERAS, quiz: QUIZ,
    endLine: 'The End.', endBanner: 'The End!', finishLabel: 'Take the Moon quiz',
    build: {
      garden: function (S) { return bGarden(S, false); }, tonight: function (S) { return bGarden(S, true); },
      youngearth: bYoungEarth, neighbours: bNeighbours, crash: bCrash, splash: bSplash, ring: bRing, clump: bClump,
      bigmoon: bBigMoon, magma: bMagma, maria: bMaria, drift: bDrift, clues: K.BUILD.moon
    },
    prize: { hook: 'moonStoryComplete', button: 'Take the Moon quiz',
      line: 'Brilliant, Captain Harper! You heard the whole story of how the Moon was made. Here are three stars. Now try the Moon quiz to win even more!',
      html: '<div class="st-prize-big">🌙</div><h3>You heard the whole Moon story!</h3><div class="st-prize-stars">+3 ⭐</div><p>Now try the <b>Moon quiz</b> to win up to 5 more stars!</p>' }
  });
})();
