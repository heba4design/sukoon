// الغرف نفسها: الجدران والأرضيات والأسقف والأبواب، ثم «الخَبز» الذي يحوّلها إلى خامات بارزة لمحرك الإضاءة
(() => {
  const { R, P, O, E, N, G, setBake } = Art._;
  const W = 1200, H = 675, rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), to = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return to(x.map((v, i) => v + (y[i] - v) * k)); };

  /* ---- الألوان: لكل غرفة جدارها ---- */
  const BASE = {
    a: { wood: '#8a5136', wood2: '#54301f', floor: '#6b4a3c', floor2: '#3b2822', metal: '#a9b8b2', metal2: '#5b6d69', cloth: '#b8402f', cloth2: '#7c2620', paper: '#efe0bd', glow: '#ffc879', ink: '#10181b', sky: '#0c2c40', dune: '#6d4440', palm: '#5c8a50', palm2: '#33603b', gyp: '#cdc3aa', brass: '#c99a4b' },
    b: { wood: '#8f5430', wood2: '#57301a', floor: '#a0704a', floor2: '#6b452c', metal: '#b3a18a', metal2: '#6d5d4c', cloth: '#96293f', cloth2: '#631a2b', paper: '#f7ecd2', glow: '#ffd48e', ink: '#24140d', sky: '#5d2c49', dune: '#d3a068', palm: '#86883f', palm2: '#5d5f2c', gyp: '#f1e2c4', brass: '#c88f43' }
  };
  const WALL = {
    a: ['#2d6f74', '#7d3136', '#2d5a70', '#434a80', '#47664a', '#4a6468', '#2f6f90', '#2b7a6a', '#3d7276', '#305c69', '#722e2e', '#3b5358'],
    b: ['#d2a06c', '#bf6a49', '#d6b177', '#c38085', '#a8a06c', '#aa815c', '#ab89ab', '#dbae7a', '#cd9963', '#be8a64', '#b55f42', '#7c5842']
  };
  const pal = (role, i) => { const w = WALL[role][i]; return { awall: '#2d6f74', agyp: '#cdc3aa', bwall: '#d2a06c', bgyp: '#f1e2c4', ...BASE[role], wall: w, wall2: mix(w, '#05090c', .42), wallhi: mix(w, '#ffffff', .2) }; };

  /* ---- زخرفة جصّ نجدية ---- */
  const tri = (x, y, w, h, up = 1) => up ? `M${x} ${y + h}l${w / 2} ${-h} ${w / 2} ${h}z` : `M${x} ${y}l${w / 2} ${h} ${w / 2} ${-h}z`;
  const rows = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const frieze = (x, y, w, u = 48) => { const n = Math.round(w / u); return R(x, y, w, 62, 'gyp') + P(`M${x} ${y + 3}h${w}M${x} ${y + 58}h${w}`, 0, 'wall2', 2, 'opacity=".55"') +
    P(rows(n, i => tri(x + i * u + 4, y + 9, u - 8, 24, 1)), 'wall2') + P(rows(n, i => tri(x + i * u + 15, y + 19, u - 30, 13, 1)), 'gyp') + rows(n, i => O(x + i * u + u / 2, y + 46, 5, 'wall2') + P(tri(x + i * u - 7, y + 40, 14, 12, 0), 'wall2')) + P(rows(n * 2, i => tri(x + i * u / 2, y + 62, u / 2, 12, 0)), 'gyp'); };
  const dado = (x, y, w) => R(x, y, w, 68, 'wall2') + R(x, y, w, 7, 'gyp') + R(x, y + 56, w, 12, 'wood2') + R(x, y + 56, w, 3, 'wood') + rows(Math.round(w / 40), i => P(`M${x + i * 40 + 20} ${y + 13}l15 18 -15 18 -15 -18z`, i % 2 ? 'cloth' : 'brass') + P(`M${x + i * 40 + 20} ${y + 21}l8 10 -8 10 -8 -10z`, 'wall2') + P(`M${x + i * 40} ${y + 20}v22`, 0, 'gyp', 2, 'opacity=".6"'));

  // إحداثيات المنظور: الجدار الجانبي والأرضية
  const sw = (u, v, r) => { const x = 120 - 120 * u, y = 70 * (1 - u) + v * (405 + 270 * u); return `${r ? W - x : x} ${y.toFixed(1)}`; };
  const fl = (u, v) => `${(120 - 120 * v + u * (960 + 240 * v)).toFixed(1)} ${(475 + 200 * v).toFixed(1)}`;
  const quad = (a, b, d, e, f, x) => P(`M${a}L${b}L${d}L${e}z`, f, 0, 0, x);
  const side = r => { const q = (u0, v0, u1, v1, f, x) => quad(sw(u0, v0, r), sw(u1, v0, r), sw(u1, v1, r), sw(u0, v1, r), f, x);
    return q(0, 0, 1, 1, 'wall') + q(0, 0, 1, 1, '#000', 'opacity=".16"') + q(0, .02, 1, .17, 'gyp') + rows(7, i => { const u = k => Math.pow(k / 7, 1.25), a = u(i), b = u(i + 1), m = (a + b) / 2; return P(`M${sw(a + .012, .12, r)}L${sw(m, .045, r)}L${sw(b - .012, .12, r)}z`, 'wall2') + P(`M${sw(a, .17, r)}L${sw(m, .2, r)}L${sw(b, .17, r)}z`, 'gyp'); }) +
      q(0, .835, 1, 1, 'wall2') + q(0, .835, 1, .852, 'gyp') + q(0, .97, 1, 1, 'wood2') + rows(6, i => { const u = k => Math.pow(k / 6, 1.25), a = u(i), b = u(i + 1), m = (a + b) / 2; return P(`M${sw(m, .862, r)}L${sw(b - .01, .91, r)}L${sw(m, .96, r)}L${sw(a + .01, .91, r)}z`, i % 2 ? 'cloth' : 'brass'); }); };
  const beams = () => P('M0 0h1200l-120 70h-960z', '#0a0706') + rows(26, i => { const a = i * 47, b = 120 + i * 37.5; return P(`M${a} 0L${b} 70h3L${a + 5} 0z`, 'wood', 0, 0, 'opacity=".35"'); }) +
    rows(12, i => { const x = -20 + i * 106, f = k => 120 + k * .8; return P(`M${x} 0h54L${f(x + 54)} 70H${f(x)}z`, 'wood') + P(`M${x + 34} 0h20L${f(x + 54)} 70H${f(x + 36)}z`, 'wood2', 0, 0, 'opacity=".8"') + E(f(x + 27), 68, 21, 11, 'wood2') + E(f(x + 27), 68, 15, 7.5, 'wood') + E(f(x + 27), 68, 8, 4, '', 'stroke="#3a1f12" stroke-width="1.5"'); }) + P('M120 78h960', 0, '#000', 14, 'opacity=".35"');
  const planks = () => P('M0 675l120 -200h960l120 200z', 'floor2') + rows(15, i => { const cuts = [0, .12 + rnd(i) * .2, .42 + rnd(i + 40) * .25, 1]; return rows(3, j => { const u0 = i / 15 + .0012, u1 = (i + 1) / 15 - .0012, v0 = cuts[j] + .004, v1 = cuts[j + 1], k = rnd(i * 7 + j); return quad(fl(u0, v0), fl(u1, v0), fl(u1, v1), fl(u0, v1), 'floor') + quad(fl(u0, v0), fl(u1, v0), fl(u1, v1), fl(u0, v1), k > .5 ? '#000' : 'wood', `opacity="${(Math.abs(k - .5) * .7).toFixed(2)}"`); }); });
  const tiles = () => P('M0 675l120 -200h960l120 200z', 'floor2') + rows(7, r => { const e = k => Math.pow(k / 7, 1.35), v0 = e(r) + .004, v1 = e(r + 1); return rows(12, i => quad(fl(i / 12 + .001, v0), fl((i + 1) / 12 - .001, v0), fl((i + 1) / 12 - .001, v1), fl(i / 12 + .001, v1), (i + r) % 2 ? 'gyp' : 'cloth2') + ((i + r) % 2 ? P(`M${fl((i + .5) / 12, v0 + (v1 - v0) * .2)}L${fl((i + .8) / 12, (v0 + v1) / 2)}L${fl((i + .5) / 12, v0 + (v1 - v0) * .8)}L${fl((i + .2) / 12, (v0 + v1) / 2)}z`, 'wall') : '')); });
  const cracks = i => P(`M${240 + rnd(i) * 500} 150q24 30 10 60l22 34 -6 20M${720 + rnd(i + 3) * 260} 160q-18 24 2 52l-12 30`, 0, '#000', 1.6, 'opacity=".35"');
  const shelfHole = (x, y) => P(`M${x} ${y}v-62a26 30 0 0 1 52 0v62z`, 'wall2') + P(`M${x - 7} ${y}v-62a33 37 0 0 1 66 0v62h-7v-62a26 30 0 0 0 -52 0v62z`, 'gyp') + R(x - 10, y, 72, 7, 'gyp');
  const star = (x, y, r, f) => P(`M${rows(16, i => { const a = i * Math.PI / 8, q = i % 2 ? r * .74 : r; return (i ? 'L' : '') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); })}z`, f);
  const stars = (n, h) => rows(n, i => O(rnd(i) * W, rnd(i + 900) * h, rnd(i + 333) > .93 ? 2 : .6 + rnd(i + 71) * .7, '#fff', `opacity="${(.25 + rnd(i + 5) * .7).toFixed(2)}"`));
  const moon = (x, y, r) => O(x, y, r, '#f7e8c6') + rows(6, i => O(x - r * .45 + rnd(i) * r * .9, y - r * .5 + rnd(i + 9) * r, r * (.08 + rnd(i + 4) * .12), '#b79d78', 'opacity=".4"')) + P(`M${x} ${y - r}a${r} ${r} 0 0 1 0 ${2 * r}a${r * 1.25} ${r * 1.25} 0 0 0 0 ${-2 * r}z`, '#7a6250', 0, 0, 'opacity=".45"');
  const sky = h => R(0, 0, W, h, 'url(#sky)') + `<rect width="${W}" height="${h}" filter="url(#neb)" opacity=".5"/>`;
  const mudwall = (y, h) => R(0, y, W, h, 'wall') + P(rows(30, i => `M${i * 40} ${y + 1}v-18l8 0v-12l12 -14 12 14v12h8v18z`), 'wall') + R(0, y + 10, W, 8, 'gyp') + P(rows(50, i => tri(i * 24, y + 24, 24, 13, 0)), 'gyp') + rows(3, g => P(rows(6, i => tri(260 + g * 280 + i * 22, y + 62, 18, 20, 1)), '#0a0f12')) ;
  const stones = (f, x0, y0, nx, ny, w, h, dim) => rows(ny, r => rows(nx, i => { const k = r * 31 + i, j = rnd(k) * 14; return R(x0 + i * w - r % 2 * w / 2 + 2, y0 + r * h + 2, w - 4 - j * .2, h - 4, f, 7) + R(x0 + i * w - r % 2 * w / 2 + 2, y0 + r * h + 2, w - 4, h - 4, rnd(k + 5) > .5 ? '#000' : '#fff', 7, `opacity="${(rnd(k + 8) * (dim || .16)).toFixed(2)}"`); }));

  const inner = (i, wall, floor) => `<g filter="url(#plaster)">${R(0, 0, W, H, 'wall')}${wall}${side(0)}${side(1)}</g><g filter="url(#${floor === tiles ? 'glaze' : 'grain'})">${floor()}</g><g filter="url(#grain)">${beams()}</g>` + P('M120 70v405M1080 70v405', 0, '#000', 18, 'opacity=".16"') + P('M112 478h976', 0, '#000', 22, 'opacity=".25"');
  const SH = {
    mud: i => inner(i, cracks(i) + frieze(120, 82, 960) + dado(120, 407, 960) + ([1, 4].includes(i) ? shelfHole(140, 300) : '') + ([3, 6].includes(i) ? shelfHole(1010, 400 - 110) : ''), planks),
    tile: i => inner(i, frieze(120, 82, 960) + R(120, 208, 960, 267, 'gyp') + rows(6, r => rows(21, k => star(143 + k * 46, 233 + r * 46, 22, (k + r) % 3 ? 'wall' : 'cloth') + O(143 + k * 46, 233 + r * 46, 8, (k + r) % 3 ? 'gyp' : 'brass'))) + R(120, 200, 960, 9, 'brass'), tiles),
    sealed: i => inner(i, rows(60, k => `<text x="${150 + k % 12 * 80}" y="${190 + Math.floor(k / 12) * 50}" font-size="27" font-family="Aref Ruqaa,Amiri,serif" text-anchor="middle" fill="#12060a" fill-opacity="${(.55 + rnd(k) * .4).toFixed(2)}" transform="rotate(${k * 37 % 14 - 7} ${150 + k % 12 * 80} ${190 + Math.floor(k / 12) * 50})">${['اسكت', 'لا تجب', 'ثمانية', 'يسمع', 'اثنان'][k % 5]}</text>`) + frieze(120, 82, 960) + R(120, 462, 960, 13, 'wood2'), planks),
    cellar: i => `<g filter="url(#rock)">${R(0, 0, W, H, '#0b0d0e')}${stones('wall', 110, 40, 14, 10, 74, 45)}${P('M0 0l120 60v415l-120 200z', 'wall2')}${P('M1200 0l-120 60v415l120 200z', 'wall2')}${rows(8, r => P(`M0 ${r * 84}L120 ${60 + r * 52}`, 0, '#000', 4, 'opacity=".6"') + P(`M1200 ${r * 84}L1080 ${60 + r * 52}`, 0, '#000', 4, 'opacity=".6"'))}${[300, 600, 900].map(x => P(`M${x - 138} 478v-200a138 138 0 0 1 276 0v200h-40v-196a98 98 0 0 0 -196 0v196z`, 'wallhi') + rows(13, k => { const a = Math.PI * k / 12; return P(`M${x - 98 * Math.cos(a)} ${282 - 98 * Math.sin(a)}L${x - 137 * Math.cos(a)} ${280 - 137 * Math.sin(a)}`, 0, '#000', 3.5, 'opacity=".5"'); })).join('')}${P('M0 0h1200v34q-600 70 -1200 0z', '#060708')}</g><g filter="url(#dirt)">${P('M0 675l120 -200h960l120 200z', 'floor2')}${rows(40, k => { const v = rnd(k), y = 482 + v * 180; return E(60 + rnd(k + 50) * 1080, y, 14 + v * 34, 4 + v * 9, rnd(k + 9) > .5 ? 'floor' : 'wall2', 'opacity=".55"'); })}</g>` + P('M112 478h976', 0, '#000', 26, 'opacity=".4"'),
    court: i => sky(300) + stars(150, 250) + moon(960, 100, 46) + P('M0 250q200 -60 420 -14t400 -20 380 10v200h-1200z', '#000', 0, 0, 'opacity=".35"') + `<g filter="url(#plaster)">${mudwall(240, 250)}${dado(0, 422, 1200)}${shelfHole(700, 400)}</g><g filter="url(#dirt)">${P('M0 488h1200v187h-1200z', 'dune')}${rows(9, k => P(`M0 ${505 + k * 20}q300 ${-18 + k * 3} 600 0t600 ${-6}`, 0, k % 2 ? '#fff' : '#000', 3 + k * .5, 'opacity=".1"'))}${rows(50, k => { const y = 500 + rnd(k) * 170; return E(rnd(k + 20) * 1200, y, 3 + rnd(k + 6) * 7, 2 + rnd(k + 6) * 3, 'floor2', 'opacity=".6"'); })}</g>` + P('M0 490h1200', 0, '#000', 18, 'opacity=".3"'),
    roof: i => sky(440) + `<path d="M0 60Q620 260 1200 110v80Q600 330 0 170z" fill="#fff" opacity=".1" filter="url(#blur)"/>` + stars(380, 420) + moon(190, 110, 52) + P('M0 390q250 -70 520 -16t680 -30v200h-1200z', '#1a1420') + P('M0 412q350 -40 640 -6t560 -20v90h-1200z', '#0d0b12') + `<g transform="translate(830 384) scale(1.15)">${R(-46, -62, 92, 62, '#0a0a0e')}${P(rows(6, k => tri(-46 + k * 15.4, -78, 15.4, 17, 1)), '#0a0a0e')}${R(-28, -40, 14, 17, 'glow')}${R(14, -40, 14, 17, 'glow')}</g>` + `<g filter="url(#plaster)">${mudwall(424, 70)}</g><g filter="url(#dirt)">${P('M0 490h1200v185h-1200z', 'floor')}${rows(6, k => P(`M0 ${498 + k * k * 5.4}h1200`, 0, '#000', 3, 'opacity=".35"') + rows(9, j => P(`M${(j + (k % 2) * .5) * 150} ${498 + k * k * 5.4}v${(2 * k + 1) * 5.4}`, 0, '#000', 2.5, 'opacity=".3"')))}</g>` + P('M0 492h1200', 0, '#000', 16, 'opacity=".4"'),
    pit: i => `<g filter="url(#rock)">${R(0, 0, W, H, '#05080a')}${stones('wall', -40, -6, 16, 9, 84, 60, .4)}</g><g filter="url(#dirt)">${P('M0 675v-165q600 -70 1200 0v165z', 'floor2')}</g>` + E(600, 592, 440, 60, '#06202a', 'opacity=".85"') + E(600, 592, 330, 42, 'glow', 'opacity=".12"') + P('M330 590q260 -26 540 4M400 612q200 12 420 -4', 0, '#fff', 2, 'opacity=".18"'),
    home: () => sky(700) + stars(420, 360) + moon(640, 120, 44) + P('M0 440q160 -70 330 -24t360 -26 510 30v250h-1200z', '#6b3b40') + P('M0 490q240 -70 520 -16t680 -30v226h-1200z', '#4a2832')
  };

  /* ---- الأبواب ---- */
  const exit = (k, ok, sh) => {
    const flat = sh === 'court' || sh === 'pit';
    if (k === 'l' || k === 'r') {
      const r = k === 'r', f = flat ? (u, v) => `${r ? 1162 - u * 124 : 38 + u * 124} ${268 + v * 226}` : (u, v) => { const x = 14 + u * 92, t = 232 + u * 48, b = 652 - u * 122; return `${(r ? W - x : x).toFixed(1)} ${(t + v * (b - t)).toFixed(1)}`; };
      const q = (a, b, c, d, m, e) => quad(f(a, b), f(c, b), f(c, d), f(a, d), m, e);
      let s = q(-.04, -.03, 1.04, 1, 'gyp') + q(.02, 0, .98, 1, 'wood2') + q(.1, .03, .9, 1, '#020303');
      if (ok) { s += q(.12, .05, .88, 1, 'doorglow') + q(.1, .03, .26, 1, 'wood') + q(.24, .03, .27, 1, '#000', 'opacity=".5"'); }
      else { s += q(.1, .03, .9, 1, 'wood') + rows(4, i => q(.1 + i * .2 + .19, .03, .1 + i * .2 + .2, 1, '#000', 'opacity=".5"')) + [.1, .45, .8].map(v => q(.1, v, .9, v + .075, 'wood2') + rows(6, i => { const p = f(.17 + i * .132, v + .037).split(' '); return O(+p[0], +p[1], 2.6, 'brass'); })).join('') + [.2, .56].map(v => rows(3, i => P(`M${f(.14 + i * .25, v + .18)}L${f(.255 + i * .25, v + .03)}L${f(.37 + i * .25, v + .18)}z`, i % 2 ? 'cloth' : 'brass'))).join(''); const p = f(.78, .6).split(' '); s += O(+p[0], +p[1], 8, '', 'stroke="#c99a4b" stroke-width="3.5"'); }
      return s + q(-.04, -.03, 1.04, .0, 'gyp');
    }
    if (k === 'u') return P('M512 -4h176l-14 62h-148z', 'wood2') + P('M530 0h140l-11 50h-118z', ok ? 'doorglow' : '#020303') + (ok ? '' : P('M530 0h140l-11 50h-118z', 'wood') + P('M540 12h120M544 30h112', 0, 'wood2', 5)) + P('M560 0l4 92M640 0l-4 92', 0, 'wood', 9) + rows(4, i => P(`M${562 + i} ${14 + i * 23}h${76 - i * 2}`, 0, 'wood', 8));
    return P('M486 678l22 -58h184l22 58z', 'wood2') + P('M506 678l17 -48h154l17 48z', '#020303') + (ok ? P('M512 678l15 -42h146l15 42z', 'doorglow') + rows(3, i => P(`M${534 - i * 8} ${644 + i * 12}h${132 + i * 16}`, 0, 'wood', 6)) : P('M506 678l17 -48h154l17 48z', 'wood') + P('M548 632l-10 46M600 632v46M652 632l10 46', 0, 'wood2', 4) + O(600, 652, 9, '', 'stroke="#c99a4b" stroke-width="4"'));
  };
  /* ---- بيوت الشاشة الأولى ---- */
  G.casa = k => { const w = k + 'wall', g = k + 'gyp', q = (x, y, ww, hh, n) => R(x, y, ww, hh, w) + P(rows(n, i => { const u = ww / n, a = x + i * u; return `M${a} ${y + 1}v-9h${u * .2}v-8l${u * .3} -11 ${u * .3} 11v8h${u * .2}v9z`; }), w) + R(x, y + 12, ww, 5, g) + P(rows(n * 2, i => tri(x + i * ww / n / 2, y + 17, ww / n / 2, 8, 0)), g);
    const win = (x, y, a, b) => R(x - 5, y - 5, a + 10, b + 10, g) + R(x, y, a, b, 'glow') + P(`M${x + a / 2} ${y}v${b}M${x} ${y + b / 2}h${a}`, 0, 'wood2', 3);
    return R(-190, 0, 400, 20, '#120b12') + q(-70, -262, 120, 262, 5) + q(-180, -160, 150, 160, 6) + q(30, -196, 160, 196, 6) + P('M-30 -160v160h14v-160zM50 -262v66h-12v-66z', '#000', 0, 0, 'opacity=".3"') + win(-150, -104, 26, 36) + win(-100, -104, 26, 36) + win(120, -140, 34, 44) + P('M131 -96v-22q0 -12 6 -12t6 12v22z', '#1a0d08') + O(137, -113, 5.5, '#1a0d08') + P(rows(4, i => tri(-52 + i * 22, -206, 16, 18, 1)), '#120b12') + P(rows(5, i => tri(62 + i * 22, -70, 16, 17, 1)), '#120b12') + win(-22, -160, 22, 30) + P('M-14 0v-74a29 31 0 0 1 58 0v74z', g) + R(-7, -70, 44, 70, 'wood2') + R(-3, -66, 36, 66, 'wood') + P(rows(3, i => tri(-1 + i * 11, -52, 10, 13, 1) + tri(-1 + i * 11, -24, 10, 13, 1)), 'brass') + P('M15 -66v66', 0, 'wood2', 2) + R(-26, 0, 82, 7, g); };
  const LB = { l: [64, 448, 0], r: [1136, 448, 0], u: [600, 112, '▲ '], d: [600, 654, '▼ '] };

  /* ---- الخَبز ---- */
  const bakeDefs = (p, w, h) => {
    const lin = (id, st, x2 = .3) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="1">${st.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`, rad = (id, st) => `<radialGradient id="${id}" cx=".36" cy=".3" r=".8">${st.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
    const g = Object.entries(p).map(([k, c]) => {
      const L = a => mix(c, '#fff3dc', a), D = a => mix(c, '#07060a', a);
      const st = k.startsWith('metal') || k === 'brass' ? [[0, L(.5)], [.18, L(.12)], [.42, D(.3)], [.6, L(.3)], [1, D(.45)]] : k === 'glow' ? [[0, '#fff2cf'], [.5, c], [1, mix(c, '#c4561c', .35)]] : /^(wall|floor|gyp)/.test(k) ? [[0, L(.06)], [1, D(.1)]] : [[0, L(.2)], [.4, c], [1, D(.38)]];
      return lin('m-' + k, st) + rad('o-' + k, k === 'glow' ? [[0, '#fffbe9'], [.5, c], [1, mix(c, '#b4481c', .5)]] : [[0, L(.45)], [.45, c], [1, D(.55)]]);
    }).join('');
    // ضوء مائل على بروز الخامة + حبيبات
    const tex = (id, bf, oct, amt, sc, spec) => `<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${bf}" numOctaves="${oct}" seed="7" result="n"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${-amt} ${-amt * .6} 0 0 ${amt * .95}" result="g"/><feComposite in="g" in2="SourceAlpha" operator="in" result="gi"/><feMerge result="t"><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge><feColorMatrix in="t" type="luminanceToAlpha"/><feGaussianBlur stdDeviation=".8" result="l"/><feDiffuseLighting in="l" surfaceScale="${sc}" diffuseConstant="1.16" lighting-color="#fff" result="d"><feDistantLight azimuth="245" elevation="58"/></feDiffuseLighting><feComposite in="t" in2="d" operator="arithmetic" k1="1.02" k2=".04" result="s"/>${spec ? `<feSpecularLighting in="l" surfaceScale="${sc}" specularConstant="${spec}" specularExponent="24" lighting-color="#fff3d8" result="q"><feDistantLight azimuth="245" elevation="50"/></feSpecularLighting><feComposite in="s" in2="q" operator="arithmetic" k2="1" k3="1" result="s"/>` : ''}<feComposite in="s" in2="SourceAlpha" operator="in"/></filter>`;
    return `<defs>${g}${lin('sky', [[0, mix(p.sky, '#000008', .65)], [.55, p.sky], [1, mix(p.sky, '#d9784a', .6)]], 0)}${lin('doorglow', [[0, '#140a05'], [.55, '#3d1d0b'], [1, '#b5672a']], 0)}
    ${tex('plaster', '.02 .026', 6, .62, 3.2)}${tex('grain', '.016 .22', 4, 1.15, 2.6, .12)}${tex('glaze', '.05', 3, .4, 3, .4)}${tex('rock', '.06', 5, .8, 4.4)}${tex('dirt', '.06 .11', 5, 1.1, 4)}${tex('item', '.5 .62', 3, .34, 2.9, .24)}
    <filter id="neb" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".004 .008" numOctaves="5" seed="3"/><feColorMatrix values="0 0 0 0 .62  0 0 0 0 .5  0 0 0 0 .66  1.6 0 0 0 -.72"/></filter><filter id="blur" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="22"/></filter></defs>`;
  };
  const flat = (s, col) => s.replace(/<text[^>]*>[^<]*<\/text>/g, '').replace(/<(rect|path|circle|ellipse)[^>]*\sopacity="[^"]*"[^>]*\/?>/g, '').replace(/ filter="[^"]*"/g, '').replace(/(fill|stroke)="(?!none)([^"]+)"/g, (_, a, v) => `${a}="${/-glow|^#ff[a-e]/.test(v) ? col(1) : col(0)}"`);
  const rgb = (a, b, c) => `rgb(${a},${b},${c})`;
  const LIGHT = { casa: [-120, -80, 300, 1, .66, .3, .95, 1],  lamp: [0, -62, 470, 1, .7, .36, 1.25, 1], stove: [0, -24, 330, 1, .42, .14, 1.2, 2], scope: [-20, -70, 200, .3, 1, .72, .5, 1], bulbs: [0, -70, 230, 1, .74, .35, .6, 0], signal: [0, -112, 420, 1, .74, .36, 1.2, 1], radio: [48, -76, 130, 1, .66, .3, .5, 1], window: [10, -100, 300, .42, .62, 1, .75, 0], antenna: [0, -334, 200, 1, .25, .16, .7, 1], seals: [0, -158, 150, 1, .7, .35, .45, 1], runes: [0, -82, 190, 1, .7, .35, .5, 1], telescope: [0, -90, 1, 0, 0, 0, 0, 0] };

  Art.bake = (sc, role, room, exits, w = 1920) => {
    const h = w * 9 / 16, p = pal(role, room), lights = [], lamp = sc.it.find(t => t.k === 'lamp' || t.k === 'signal' || t.k === 'stove') || { x: 600, y: 120, s: 1 };
    setBake(true); let A = '', D = '';
    try {
      A = SH[sc.sh](room); const sunny = ['court', 'roof', 'home'].includes(sc.sh);
      D = `<rect width="${W}" height="${H}" fill="rgb(0,${sunny ? 10 : 76},0)"/>` + (sunny || sc.sh === 'pit' || sc.sh === 'tile' || true ? '<rect y="475" width="1200" height="200" fill="url(#dz)"/>' : '') + (sunny || sc.sh === 'pit' ? (sc.sh === 'court' ? '<rect y="210" width="1200" height="270" fill="rgb(0,70,0)"/>' : '') : '<path d="M0 0l120 70v405l-120 200z" fill="url(#dl)"/><path d="M1200 0l-120 70v405l120 200z" fill="url(#dr)"/><path d="M0 0h1200l-120 70h-960z" fill="url(#dc)"/>');
      const put = (g, id, d, sx, sy) => { A += `<g filter="url(#item)">${g}</g>`; D += flat(g, e => rgb(id * 10, d, e ? 255 : 0)); };
      const ex = d => exits.forEach(([k, ok], i) => (k === 'd') === d && put(exit(k, ok, sc.sh), 20 + i, k === 'u' ? 130 : 210)); ex(false);
      sc.it.forEach((t, i) => {
        const s = t.s || 1, g = `<g transform="translate(${t.x} ${t.y}) scale(${s})">${G[t.k](t.o)}</g>`, floor = t.y > 478, d = Math.round(Math.max(80, Math.min(250, 76 + (t.y - 475) * .85)));
        const dx = Math.max(-26, Math.min(26, (t.x - lamp.x) * .05)), dy = floor ? 6 : 12; // الظل يبتعد عن الفانوس
        A += `<g transform="translate(${dx.toFixed(1)} ${dy})" filter="url(#shade)" opacity="${t.k === 'lamp' ? 0 : floor ? .42 : .55}">${G[t.k](t.o).length ? g.replace(/fill="(?!none)[^"]*"/g, 'fill="#000"').replace(/stroke="(?!none)[^"]*"/g, 'stroke="#000"') : ''}</g>`;
        put(g, i + 1, d); const L = LIGHT[t.k]; if (L && L[6]) lights.push([t.x + L[0] * s, t.y + L[1] * s, L[2], L[3], L[4], L[5], L[6], L[7]]);
      });
      ex(true);
    } finally { setBake(false); }
    if (sc.sh === 'court') lights.unshift([960, 100, 1150, .5, .62, .95, .95, 0]); if (sc.sh === 'roof') lights.unshift([190, 110, 1250, .5, .62, .95, 1, 0]); if (sc.sh === 'home') lights.unshift([620, 130, 1200, .5, .62, .95, .9, 0]); if (sc.sh === 'pit') lights.unshift([600, 10, 620, .6, .72, .9, .9, 0]);
    const col = s => s.replace(/var\(--([a-z0-9]+)\)/g, (_, k) => p[k] || '#000'), open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="${w}" height="${h}">`;
    return { w, h, lights: lights.sort((a, b) => b[6] - a[6]).slice(0, 8), k: sc.sh === 'home' ? .5 : role === 'a' ? .86 : .6, amb: sc.sh === 'home' ? [.1, .15, .22] : role === 'a' ? [.17, .25, .32] : [.25, .18, .17], sh: sc.sh,
      art: col(open + bakeDefs(p, w, h) + `<defs><filter id="shade" x="-10%" y="-10%" width="125%" height="125%"><feGaussianBlur stdDeviation="7"/></filter></defs>` + A + '</svg>'),
      map: open + `<defs><linearGradient id="dz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(0,76,0)"/><stop offset="1" stop-color="rgb(0,255,0)"/></linearGradient><linearGradient id="dl"><stop offset="0" stop-color="rgb(0,255,0)"/><stop offset="1" stop-color="rgb(0,76,0)"/></linearGradient><linearGradient id="dr"><stop offset="0" stop-color="rgb(0,76,0)"/><stop offset="1" stop-color="rgb(0,255,0)"/></linearGradient><linearGradient id="dc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(0,255,0)"/><stop offset="1" stop-color="rgb(0,76,0)"/></linearGradient></defs><g shape-rendering="crispEdges">${D}</g></svg>` };
  };
  Art.bakeHome = w => Art.bake({ sh: 'home', it: [{ k: 'antenna', x: 400, y: 560, s: 1.05 }, { k: 'casa', x: 180, y: 560, s: 1, o: 'a' }, { k: 'casa', x: 640, y: 556, s: .92, o: 'b' }, { k: 'palm', x: 395, y: 640, s: .5 }, { k: 'sand', x: 320, y: 668, s: 1.7 }, { k: 'sand', x: 860, y: 676, s: 2 }] }, 'a', 0, [], w);
  Art.exit = (k, ok, sh) => exit(k, ok, sh).replace(/url\(#doorglow\)|var\(--doorglow\)/g, '#8a4416');
  Art.exitLabel = (k, t, sh) => { const [x, y, a] = LB[k], s = (a || '') + t, w = s.length * 9.5 + 30, q = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x)), yy = (sh === 'court' || sh === 'pit') && y === 448 ? 395 : y; return `<g class="lb"><rect x="${q - w / 2}" y="${yy - 21}" width="${w}" height="31" rx="3"/><text x="${q}" y="${yy}">${s}</text></g>`; };
  Art.wallVars = (role, i) => { const p = pal(role, i); return Object.entries(p).map(([k, v]) => `--${k}:${v}`).join(';'); };
  Art.shell = (sh, i) => `<g>${SH[sh](i).replace(/ filter="[^"]*"/g, '').replace(/url\(#sky\)/g, '#0c2230')}</g>`;
})();
