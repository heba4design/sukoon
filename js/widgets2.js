// أدوات ألغاز النصف الثاني من البيتين
(() => {
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const btn = (txt, cls, fn) => { const b = h('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; };
  const pic = (el, cls, w, hh, body, label) => { const v = h('div', 'mapview ' + cls); v.innerHTML = `<svg viewBox="0 0 ${w} ${hh}" role="img" aria-label="${label}">${body}</svg>`; el.append(v); return v; };
  const tx = (x, y, t, c = 'lt') => `<text x="${x}" y="${y}" class="${c}">${t}</text>`;
  const none = () => {}, W = Widgets;

  W.seq = (el, d, api) => {
    const col = { 'أخضر': '#5f8a4c', 'أحمر': '#b3321f', 'بني': '#8a5430', 'أسود': '#1a1412', 'أصفر': '#e2b23a', 'أبيض': '#f1ece0' };
    const g = h('div', 'jarsrow'), out = h('p', 'big'), cur = () => api.get() || [];
    const bs = d.seq.map((j, i) => { const b = btn('', 'jar', () => { const v = cur(); if (!v.includes(i) && !api.done()) { Sound.fx('click'); api.set([...v, i]); } }); const s = h('span', 'fill'); s.style.background = col[j.c]; b.append(s, h('b', '', j.n), h('small', '', j.c)); g.append(b); return b; });
    const r = h('div', 'row'), go = btn('اطبخ', 'primary', () => cur().length === 6 ? api.submit(cur().map(i => i + 1).join('')) : toast('لازم تدخل المرطبانات الستة.'));
    r.append(go, btn('أفرغ القدر', '', () => api.set([]))); el.append(g, out, r);
    return () => { const v = cur(); bs.forEach((b, i) => b.disabled = v.includes(i)); out.textContent = v.length ? 'في القدر: ' + v.map(i => d.seq[i].n).join('، ثم ') : 'القدر فارغ.'; go.disabled = api.done(); };
  };

  const J0 = [12, 0, 0], JN = ['الكبيرة', 'الوسطى', 'الصغيرة'];
  W.jugsA = (el, d, api) => {
    const g = h('div', 'pours'), n = h('p', 'muted');
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) g.append(btn(`من ${JN[a]} إلى ${JN[b]}`, '', () => {
      if (api.done()) return; const s = api.get() || { v: J0, n: 0 }, v = [...s.v], q = Math.min(v[a], d.jugs.cap[b] - v[b]); v[a] -= q; v[b] += q; Sound.fx('click'); api.set({ v, n: s.n + 1 });
      if (v.every((x, i) => x === d.jugs.goal[i])) api.solve('انقسم الماء');
    }));
    el.append(g, n, btn('أعد الماء إلى الكبيرة', '', () => { if (!api.done()) api.set({ v: J0, n: 0 }); }));
    return () => n.textContent = 'عدد الصبّات: ' + arNum((api.get() || { n: 0 }).n);
  };
  W.jugsB = (el, d, api) => {
    const v = pic(el, '', 420, 250, '', 'مستوى الماء في الجرار');
    return () => { const s = (api.get() || { v: J0 }).v; let b = ''; s.forEach((q, i) => { const c = d.jugs.cap[i], x = 30 + i * 135, H = c * 14, y = 200; b += `<rect x="${x}" y="${y - H}" width="90" height="${H}" class="tile"/><rect x="${x}" y="${y - q * 14}" width="90" height="${q * 14}" class="water"/>`; for (let k = 1; k < c; k++) b += `<path d="M${x} ${y - k * 14}h${k % 5 ? 10 : 22}" class="tick"/>`; b += tx(x + 45, y - H - 8, `${arNum(q)} من ${arNum(c)}`) + tx(x + 45, 226, JN[i], 'ax'); }); v.firstChild.innerHTML = b; };
  };

  W.plates = (el, d) => {
    let b = ''; d.plates.forEach((r, y) => { b += `<rect x="30" y="${8 + y * 66}" width="360" height="58" class="tile"/>` + tx(14, 44 + y * 66, arNum(y + 1), 'ax'); r.forEach((c, x) => { const X = 68 + x * 71, Y = 37 + y * 66; b += c ? `<circle cx="${X}" cy="${Y}" r="23" class="plate"/><circle cx="${X}" cy="${Y}" r="14" class="ring"/>` : `<path d="M${X - 10} ${Y + 18}h20" class="tick"/>`; }); });
    pic(el, '', 400, 340, b, 'رف الصحون'); return none;
  };
  W.stones = (el, d) => {
    let b = '<circle cx="220" cy="220" r="205" class="floor"/><circle cx="220" cy="220" r="180" class="ringline"/><circle cx="220" cy="220" r="100" class="ringline"/>';
    b += '<g class="palmtop">' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M220 220q20 -16 48 -2q-26 8 -48 2z" transform="rotate(${a} 220 220)"/>`).join('') + '</g><circle cx="220" cy="220" r="8" class="goal"/>';
    for (const [k, far, c] of d.stones) { const a = k * Math.PI / 4, r = far ? 180 : 100, x = 220 + r * Math.sin(a), y = 220 - r * Math.cos(a); b += `<circle cx="${x}" cy="${y}" r="21" class="well"/>` + tx(x, y + 7, c); }
    b += tx(220, 448, 'الشمال في الأعلى، والشرق على اليمين', 'ax'); pic(el, '', 440, 455, b, 'حجارة حول النخلة'); return none;
  };
  W.fence = el => {
    let b = [30, 90, 150].map(y => `<path d="M10 ${y}h480" class="wall"/>`).join(''), p = ''; for (let i = 0; i < 13; i++) { const x = 25 + i * 37, y = [30, 90, 150, 90][i % 4]; p += (i ? 'L' : 'M') + x + ' ' + y; b += `<circle cx="${x}" cy="${y}" r="9" class="mark"/>`; }
    pic(el, '', 500, 180, `<path d="${p}" class="have"/>` + b, 'خط متعرج على ثلاث خشبات'); return none;
  };
  W.ropes = (el, d) => {
    const { n, r } = d.ropes, X = i => 35 + i * 62; let b = ''; const H = 50 + r.length * 26 + 20;
    for (let i = 0; i < n; i++) b += `<path d="M${X(i)} 34V${H}" class="rope"/>` + tx(X(i), 22, arNum(i + 1));
    r.forEach((x, y) => b += `<path d="M${X(x)} ${58 + y * 26}H${X(x + 1)}" class="rung"/>`); pic(el, '', 445, H + 10, b, 'حبال وعوارض'); return none;
  };

  W.stars = (el, d, api) => {
    const k = 'sukoon:st:' + api.room; let L = [], sel = null; try { L = JSON.parse(localStorage.getItem(k)) || []; } catch {}
    const s = h('div', 'scroll'), v = pic(s, 'sky', 700, 400, '', 'سماء ونجوم'); el.append(s);
    const draw = () => {
      v.firstChild.innerHTML = L.map(e => { const [a, b] = e.split('-').map(i => d.stars[i]); return `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" class="join"/>`; }).join('') + d.stars.map(([x, y, n], i) => `<g data-s="${i}" class="star${sel === i ? ' on' : ''}" tabindex="0" role="button" aria-label="نجمة ${n}"><circle cx="${x}" cy="${y}" r="19" fill="transparent"/><circle cx="${x}" cy="${y}" r="5"/><text x="${x + 15}" y="${y - 7}">${arNum(n)}</text></g>`).join('');
    };
    const pick = e => { if (e.type === 'keydown' && e.key !== 'Enter') return; const g = e.target.closest('[data-s]'); if (!g) return; const i = +g.dataset.s; if (sel === null) sel = i; else { if (sel !== i) { const c = [sel, i].sort((a, b) => a - b).join('-'); L = L.includes(c) ? L.filter(x => x !== c) : [...L, c]; try { localStorage.setItem(k, JSON.stringify(L)); } catch {} } sel = null; } Sound.fx('click'); draw(); };
    v.onclick = pick; v.onkeydown = pick; el.append(btn('امسح الخطوط', '', () => { L = []; sel = null; try { localStorage.removeItem(k); } catch {} draw(); })); draw(); return none;
  };

  const M0 = { c: 0, t: [] };
  const judge = (code, g) => { const a = g.filter((x, i) => code[i] === x).length; return [a, g.filter(x => code.includes(x)).length - a]; };
  W.mindA = (el, d, api) => {
    const t = h('div'); el.append(t);
    return () => { const s = api.get() || M0; t.innerHTML = ''; if (!s.t.length) t.append(h('p', 'muted', s.c ? 'تغيّر السر. ننتظر إشارة جديدة.' : 'ننتظر أول إشارة.')); s.t.forEach((g, i) => { const [a, b] = judge(d.mind.codes[s.c % d.mind.codes.length], g); t.append(h('p', 'sig', `الإشارة ${arNum(i + 1)}: ${arNum(a)} في مكانه، ${arNum(b)} في غير مكانه`)); }); };
  };
  W.mindB = (el, d, api) => {
    let g = []; const keys = h('div', 'keys'), now = h('p', 'big'), log = h('div'), r = h('div', 'row');
    d.mind.s.forEach((n, i) => keys.append(btn(n, 'key', () => { if (g.includes(i)) g = g.filter(x => x !== i); else if (g.length < 4) g.push(i); Sound.fx('click'); draw(); })));
    r.append(btn('أرسل الإشارة', 'primary', () => {
      if (api.done()) return; if (g.length < 4) return toast('اختر أربعة رموز.'); const s = api.get() || M0, win = judge(d.mind.codes[s.c % d.mind.codes.length], g)[0] === 4;
      let n = { c: s.c, t: [...s.t, g] }; if (!win && n.t.length >= 8) { n = { c: s.c + 1, t: [] }; toast('ثماني إشارات خاطئة. تغيّر السر.'); Sound.fx('bad'); }
      g = []; api.set(n); if (win) api.solve('وصلت الإشارة'); draw();
    }), btn('امسح', '', () => { g = []; draw(); })); el.append(keys, now, r, log);
    const nm = x => x.map(i => d.mind.s[i]).join('، '), draw = () => { now.textContent = g.length ? nm(g) : 'اختر أربعة رموز بالترتيب'; const s = api.get() || M0; log.innerHTML = ''; s.t.forEach((x, i) => log.append(h('p', 'sig', `${arNum(i + 1)}: ${nm(x)}`))); }; return draw;
  };

  const g6 = f => { let b = ''; for (let i = 0; i < 6; i++) b += tx(52 + i * 50, 18, arNum(i + 1), 'ax') + tx(12, 57 + i * 50, arNum(i + 1), 'ax'); for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) b += f(x, y, 27 + x * 50, 27 + y * 50); return b; };
  W.grid9 = (el, d) => { pic(el, '', 335, 335, g6((x, y, X, Y) => `<rect x="${X}" y="${Y}" width="50" height="50" class="tile"/>` + tx(X + 25, Y + 33, d.grid9[y][x])), 'حجر الحروف'); return none; };
  W.grille = (el, d) => {
    let t = 0; const v = pic(el, '', 335, 335, '', 'غطاء مثقوب'), n = h('p', 'muted');
    const draw = () => { let H = d.holes; for (let i = 0; i < t; i++) H = H.map(([x, y]) => [5 - y, x]); const s = new Set(H.map(String)); v.firstChild.innerHTML = g6((x, y, X, Y) => `<rect x="${X}" y="${Y}" width="50" height="50" class="brass"/>` + (s.has(x + ',' + y) ? `<circle cx="${X + 25}" cy="${Y + 25}" r="18" class="hole"/>` : '')); n.textContent = 'الوضع ' + arNum(t + 1) + ' من ٤'; };
    el.append(btn('أدِر ربع دورة', 'primary', () => { t = (t + 1) % 4; Sound.fx('click'); draw(); }), n); draw(); return none;
  };

  const twin = s => (el, d) => {
    const T = d.twin; let b = ''; for (let y = 0; y < 5; y++) { b += tx(392, 62 + y * 76, arNum(y + 1), 'ax'); for (let x = 0; x < 5; x++) { const i = y * 5 + x, X = 4 + (4 - x) * 76, Y = 20 + y * 76, [k, f] = T[s][i]; b += `<rect x="${X}" y="${Y}" width="72" height="72" rx="4" class="drawer"/>` + Art.icon(k, X + (s === 'a' ? 28 : 36), Y + (s === 'a' ? 42 : 36), f, s === 'a' ? 1 : 1.2) + (s === 'a' ? tx(X + 60, Y + 24, T.l[i]) : ''); } }
    pic(el, 'house-x', 405, 405, b, 'خزانة الأدراج'); return none;
  };
  W.twinA = twin('a'); W.twinB = twin('b');

  const Z0 = { p: 0, s: 0 };
  W.safeA = (el, d, api) => {
    const v = pic(el, '', 300, 300, '', 'قرص الخزنة'), st = h('p', 'muted'), r = h('div', 'row ltr'), cur = () => api.get() || Z0, mv = k => { if (api.done()) return; const s = cur(); Sound.fx('click'); api.set({ ...s, p: (s.p + k + 60) % 60 }); };
    [['−٥', -5], ['−١', -1], ['+١', 1], ['+٥', 5]].forEach(([t, k]) => r.append(btn(t, '', () => mv(k))));
    const go = btn('ثبّت', 'primary', () => { const s = cur(); if (s.p === d.safe[s.s][0]) { if (s.s === 3) api.solve('انفتحت الخزنة'); else { Sound.fx('ok'); api.set({ ...s, s: s.s + 1 }); toast('تكّة. الرقم التالي.'); } } else { api.set({ ...s, s: 0 }); api.fail('رجعت الأقفال كلها.'); } });
    el.append(r, go, st);
    return () => { const s = cur(); let b = '<circle cx="150" cy="150" r="140" class="tile"/>'; for (let i = 0; i < 60; i++) b += `<path d="M150 ${i % 5 ? 24 : 18}v${i % 5 ? 8 : 16}" transform="rotate(${i * 6} 150 150)" class="tick"/>` + (i % 10 ? '' : tx(150 + 103 * Math.sin(i * Math.PI / 30), 156 - 103 * Math.cos(i * Math.PI / 30), arNum(i), 'ax')); b += `<circle cx="150" cy="150" r="76" class="knobface"/><path d="M150 138V82" class="have" transform="rotate(${s.p * 6} 150 150)"/>` + tx(150, 164, arNum(s.p), 'lt huge'); v.firstChild.innerHTML = b; st.textContent = 'الرقم ' + arNum(s.s + 1) + ' من ٤'; go.disabled = api.done(); };
  };
  W.safeB = (el, d, api) => {
    const v = pic(el, '', 340, 200, '', 'مؤشر السماعة'), st = h('p', 'muted'); el.append(st); let was = -1;
    return () => { const s = api.get() || Z0, [a, f] = d.safe[s.s], near = (q, m) => { const k = Math.abs(s.p - q), z = Math.min(k, 60 - k); return m * Math.max(0, 1 - z / 5); }, L = Math.max(.04, near(a, .74), near(f, 1)), ang = -70 + 140 * L; let b = '<path d="M20 180a150 150 0 0 1 300 0z" class="tile"/>'; for (let i = 0; i <= 10; i++) b += `<path d="M170 40v${i % 5 ? 10 : 18}" transform="rotate(${-70 + i * 14} 170 180)" class="tick"/>`; b += `<path d="M170 180V52" class="have" transform="rotate(${ang} 170 180)"/><circle cx="170" cy="180" r="12" class="goal"/>`; v.firstChild.innerHTML = b; st.textContent = `الدقّة: ${arNum(Math.round(L * 100))} من ١٠٠ — الرقم ${arNum(s.s + 1)} من ٤`; if (was !== s.p && was >= 0 && L > .5) Sound.fx('click'); was = s.p; };
  };
})();
