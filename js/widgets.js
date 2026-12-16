// الأدوات التفاعلية. كل أداة ترسم نفسها في el وتُرجع دالة تحديث تُستدعى عند تغيّر الحالة.
// api: {get(), set(v), solve(), submit(ans), fail(), done(), role, online()}
const arNum = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const Widgets = (() => {
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const btn = (txt, cls, fn) => { const b = h('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; };
  const svg = (w, hh, body, label) => `<svg viewBox="0 0 ${w} ${hh}" role="img" aria-label="${label}">${body}</svg>`;
  const W = {};

  W.switches = (el, d, api) => {
    const box = h('div', 'switches'); el.append(box);
    const bs = d.switches.map((s, i) => {
      const b = btn('', 'breaker', () => { const v = cur(); v[i] = v[i] ? 0 : 1; api.set(v); });
      b.innerHTML = `<i>${arNum(i + 1)}</i><span class="lever"></span><b>${s.n}</b><small>سلك ${s.c}</small>`; b.dataset.wire = s.c; box.append(b); return b;
    });
    const cur = () => [...(api.get() || [0, 0, 0, 0, 0, 0])];
    const go = btn('شغّل اللوحة', 'primary', () => api.submit(cur().join(''))); el.append(go);
    return () => { cur().forEach((x, i) => { bs[i].classList.toggle('on', !!x); bs[i].setAttribute('aria-pressed', !!x); }); go.disabled = api.done(); };
  };

  function mazeSvg(m, n, walls, st, label) {
    const c = 30, o = 22; let b = `<rect x="${o}" y="${o}" width="${n * c}" height="${n * c}" class="floor"/>`;
    for (let i = 0; i < n; i++) b += `<text x="${o + i * c + c / 2}" y="14" class="ax">${arNum(i + 1)}</text><text x="11" y="${o + i * c + c / 2 + 4}" class="ax">${arNum(i + 1)}</text>`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b += `<circle cx="${o + x * c + c / 2}" cy="${o + y * c + c / 2}" r="1.6" class="dot"/>`;
    for (const [x, y] of m.marks) b += `<circle cx="${o + x * c + c / 2}" cy="${o + y * c + c / 2}" r="9" class="mark"/>`;
    if (walls) {
      const op = new Set(m.open);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (x < n - 1 && !op.has(`${x},${y}|${x + 1},${y}`)) b += `<path d="M${o + (x + 1) * c} ${o + y * c}v${c}" class="wall"/>`;
        if (y < n - 1 && !op.has(`${x},${y}|${x},${y + 1}`)) b += `<path d="M${o + x * c} ${o + (y + 1) * c}h${c}" class="wall"/>`;
      }
    }
    b += `<rect x="${o}" y="${o}" width="${n * c}" height="${n * c}" class="frame"/>`;
    if (st) b += `<rect x="${o + st.goal[0] * c + 7}" y="${o + st.goal[1] * c + 7}" width="16" height="16" class="goal"/><circle cx="${o + st.x * c + c / 2}" cy="${o + st.y * c + c / 2}" r="7" class="me"/>`;
    return svg(o + n * c + 6, o + n * c + 6, b, label);
  }
  W.mazeA = (el, d) => {
    const g = h('div', 'maps'); el.append(g);
    d.maze.maps.forEach((m, i) => { const f = h('figure'); f.innerHTML = mazeSvg(m, d.maze.n, true, null, 'خريطة ' + (i + 1)) + `<figcaption>الخريطة ${'أبجد'[i]}</figcaption>`; g.append(f); });
    return () => {};
  };
  W.mazeB = (el, d, api) => {
    const z = d.maze, m = z.maps[z.real], op = new Set(m.open), view = h('div', 'mazeview'), pad = h('div', 'dpad');
    const cur = () => api.get() || { x: z.start[0], y: z.start[1], k: 0 };
    const mv = (dx, dy) => {
      if (api.done()) return;
      const p = cur(), x = p.x + dx, y = p.y + dy; if (x < 0 || y < 0 || x >= z.n || y >= z.n) return;
      const a = dx + dy > 0 ? `${p.x},${p.y}|${x},${y}` : `${x},${y}|${p.x},${p.y}`;
      if (!op.has(a)) { Sound.fx('bad'); api.set({ x: z.start[0], y: z.start[1], k: p.k + 1 }); toast('اصطدمت بجدار. رجعت إلى البداية.'); return; }
      Sound.fx('click'); api.set({ x, y, k: p.k }); if (x === z.goal[0] && y === z.goal[1]) api.solve('وصلنا');
    };
    const D = [['فوق', '▲', 0, -1, 'u'], ['يسار', '◀', -1, 0, 'l'], ['يمين', '▶', 1, 0, 'r'], ['تحت', '▼', 0, 1, 'd']];
    for (const [n, s, x, y, c] of D) { const b = btn(s, c, () => mv(x, y)); b.setAttribute('aria-label', n); pad.append(b); }
    const info = h('p', 'muted'); el.append(view, pad, info);
    const kd = e => { if (!el.isConnected) return removeEventListener('keydown', kd); if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const q = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (q) { e.preventDefault(); mv(...q); } };
    addEventListener('keydown', kd);
    return () => { const p = cur(); view.innerHTML = mazeSvg(m, z.n, false, { x: p.x, y: p.y, goal: z.goal }, 'الممر'); info.textContent = 'أنت الدائرة، والمخرج هو المربع. عدد الاصطدامات: ' + arNum(p.k); };
  };

  W.wells = (el, d) => {
    const w = d.wells, c = 34, o = 24, n = w.n; let b = `<rect x="${o}" y="${o}" width="${n * c}" height="${n * c}" class="floor"/>`;
    for (let i = 0; i <= n; i++) b += `<path d="M${o + i * c} ${o}v${n * c}M${o} ${o + i * c}h${n * c}" class="grid"/>`;
    b += `<text x="${o + w.start[0] * c + c / 2}" y="${o + w.start[1] * c + c / 2 + 8}" class="start">◎</text>`;
    for (const [x, y, t] of w.pts) b += `<circle cx="${o + x * c + c / 2}" cy="${o + y * c + c / 2}" r="13" class="well"/><text x="${o + x * c + c / 2}" y="${o + y * c + c / 2 + 6}" class="lt">${t}</text>`;
    b += `<text x="${o + n * c / 2}" y="16" class="ax">شمال</text>`;
    const v = h('div', 'mapview'); v.innerHTML = svg(o + n * c + 8, o + n * c + 8, b, 'خريطة الآبار'); el.append(v); return () => {};
  };
  W.floor = (el, d) => {
    const { g, s } = d.floor, c = 40, o = 24, n = g.length; let b = '';
    g.forEach((r, y) => r.forEach((t, x) => { const st = x === s[0] && y === s[1]; b += `<rect x="${o + x * c}" y="${o + y * c}" width="${c}" height="${c}" class="tile${st ? ' door' : ''}"/><text x="${o + x * c + c / 2}" y="${o + y * c + c / 2 + 7}" class="lt">${st ? '✕' : t}</text>`; }));
    b += `<text x="${o + n * c / 2}" y="16" class="ax">شمال</text>`;
    const v = h('div', 'mapview'); v.innerHTML = svg(o + n * c + 8, o + n * c + 8, b, 'مخطط القبو'); el.append(v); return () => {};
  };
  W.clocks = (el, d) => {
    const g = h('div', 'clocks');
    for (const k of d.clocks) {
      const a = k.m % 60 * 6, H = k.m / 2; let t = '';
      for (let i = 0; i < 12; i++) t += `<path d="M50 8v${i % 3 ? 5 : 10}" transform="rotate(${i * 30} 50 50)" class="tick"/>`;
      const f = h('figure'); f.innerHTML = svg(100, 100, `<circle cx="50" cy="50" r="46" class="face"/>${t}<path d="M50 54V27" class="hh" transform="rotate(${H} 50 50)"/><path d="M50 56V14" class="mm" transform="rotate(${a} 50 50)"/><circle cx="50" cy="50" r="3.5" class="pin"/>`, 'ساعة ' + k.n) + `<figcaption>${k.n}</figcaption>`; g.append(f);
    }
    el.append(g); return () => {};
  };

  W.morse = (el, d) => {
    const r = h('div', 'row'); let on = false;
    const lamp = h('span', 'lamp');
    const play = u => { on = true; lamp.classList.add('on'); Sound.playMorse(d.morse, u, off); };
    const off = () => { on = false; lamp.classList.remove('on'); };
    r.append(lamp, btn('شغّل البث', 'primary', () => play(0.16)), btn('بطيء', '', () => play(0.3)), btn('وقّف', '', () => { Sound.stopMorse(); off(); }));
    el.append(r); return () => {};
  };

  W.substA = (el, d, api) => {
    const box = h('div', 'cipher'), cells = [], count = {};
    for (const w of d.subst.c.split(' ')) { const s = h('span', 'word'); for (const c of w) { count[c] = (count[c] || 0) + 1; const k = h('span', 'ch'), p = h('b', '', '·'), q = h('i', '', c); k.append(p, q); s.append(k); cells.push([p, c]); } box.append(s); }
    const f = h('p', 'freq'); f.append('تكرار الحروف المكتوبة: ');
    Object.entries(count).sort((a, b) => b[1] - a[1]).forEach(([c, n]) => f.append(h('span', '', c + ' ' + arNum(n))));
    el.append(box, f);
    return () => { const m = api.get() || {}; for (const [p, c] of cells) { p.textContent = m[c] || '·'; p.classList.toggle('set', !!m[c]); } };
  };
  W.substB = (el, d, api) => {
    const g = h('div', 'subst'), sel = {};
    for (const c of d.subst.ab) {
      const l = h('label'), s = h('select'); s.id = 'sub-' + d.subst.ab.indexOf(c); s.append(new Option('؟', '')); for (const x of d.subst.ab) s.append(new Option(x, x));
      s.onchange = () => { const m = { ...(api.get() || {}) }; if (s.value) m[c] = s.value; else delete m[c]; api.set(m); };
      l.append(h('b', '', c), s); g.append(l); sel[c] = s;
    }
    el.append(g, btn('امسح الكل', '', () => api.set({})));
    return () => { const m = api.get() || {}, n = {}; Object.values(m).forEach(x => n[x] = (n[x] || 0) + 1); for (const c in sel) { if (sel[c].value !== (m[c] || '')) sel[c].value = m[c] || ''; sel[c].classList.toggle('dup', !!m[c] && n[m[c]] > 1); } };
  };

  const wave = d => ({ c: 1 + Math.floor(d[0] / 3), a: 1 + (d[0] + d[1]) % 6, p: (d[0] + 2 * d[1] + d[2]) % 12 });
  const W0 = { d: [0, 0, 0], s: 0 };
  W.waveA = (el, d, api) => {
    const cur = () => api.get() || W0, g = h('div', 'dials'), outs = [];
    for (let i = 0; i < 3; i++) {
      const l = h('div', 'dial'), r = h('input'), k = h('div', 'knob'), o = h('output'); r.type = 'range'; r.min = 0; r.max = 23; r.id = 'dial' + i; r.setAttribute('aria-label', 'القرص ' + (i + 1));
      const step = x => { const v = cur(), e = [...v.d]; e[i] = Math.max(0, Math.min(23, x)); api.set({ ...v, d: e }); };
      r.oninput = () => step(+r.value); k.append(h('span'));
      const rr = h('div', 'row'); rr.append(btn('−', '', () => step(cur().d[i] - 1)), o, btn('+', '', () => step(cur().d[i] + 1)));
      l.append(k, rr, r); g.append(l); outs.push([r, k, o]);
    }
    const st = h('p', 'muted');
    const go = btn('ثبّت الموجة', 'primary', () => {
      const v = cur(), a = wave(v.d), b = wave(d.wave.t[v.s]);
      if (a.c === b.c && a.a === b.a && a.p === b.p) { if (v.s === 2) api.solve('الموجة ثابتة'); else { Sound.fx('ok'); api.set({ ...v, s: v.s + 1 }); toast('تطابقت. الموجة التالية.'); } }
      else { api.set({ ...v, s: 0 }); api.fail('لم تتطابق. رجعتم إلى الموجة الأولى.'); }
    });
    el.append(g, go, st);
    return () => { const v = cur(); outs.forEach(([r, k, o], i) => { r.value = v.d[i]; o.textContent = arNum(v.d[i]); k.firstChild.style.transform = `rotate(${v.d[i] * 12 - 138}deg)`; }); st.textContent = 'الموجة ' + arNum(v.s + 1) + ' من ٣'; go.disabled = api.done(); };
  };
  W.waveB = (el, d, api) => {
    const v = h('div', 'scope'), st = h('p', 'muted'); el.append(v, st);
    const path = w => { let s = ''; for (let i = 0; i <= 480; i += 2) s += (i ? 'L' : 'M') + (i + 10) + ' ' + (130 - w.a * 18 * Math.sin(2 * Math.PI * (w.c * i / 480 - w.p / 12))).toFixed(1); return s; };
    let g = ''; for (let i = -6; i <= 6; i++) g += `<path d="M10 ${130 + i * 18}h480" class="${i ? 'grid' : 'mid'}"/>`; for (let i = 0; i <= 12; i++) g += `<path d="M${10 + i * 40} 22v216" class="grid"/>`;
    return () => { const c = api.get() || W0; v.innerHTML = svg(500, 260, g + `<path d="${path(wave(d.wave.t[c.s]))}" class="want"/><path d="${path(wave(c.d))}" class="have"/>`, 'موجتان'); st.textContent = 'الموجة ' + arNum(c.s + 1) + ' من ٣'; };
  };

  const bits = (d, v) => v.reduce((a, x, i) => x ? a ^ d.lights.m[i] : a, 0);
  W.lightsA = (el, d, api) => {
    const g = h('div', 'keys'), cur = () => [...(api.get() || Array(9).fill(0))];
    d.lights.names.forEach((n, i) => g.append(btn(n, 'key', () => { if (api.done()) return; const v = cur(); v[i] ^= 1; Sound.fx('click'); api.set(v); if (bits(d, v) === d.lights.t) api.solve('اشتعلت الأنوار'); })));
    el.append(g, h('p', 'muted', 'الأزرار لا تبيّن لك هل هي مضغوطة. اكتب ما تضغطه.'), btn('صفّر كل شيء', '', () => { if (!api.done()) api.set(Array(9).fill(0)); })); return () => {};
  };
  W.lightsB = (el, d, api) => {
    const r = h('div', 'lightsrow'), mk = t => { const f = h('figure'), g = h('div', 'bulbs'); for (let i = 0; i < 9; i++) g.append(h('span')); f.append(g, h('figcaption', '', t)); r.append(f); return [...g.children]; };
    const now = mk('المصابيح الآن'), want = mk('الشكل المطلوب'); el.append(r); want.forEach((b, i) => b.classList.toggle('on', d.lights.t >> i & 1));
    return () => { const x = bits(d, api.get() || Array(9).fill(0)); now.forEach((b, i) => b.classList.toggle('on', x >> i & 1)); };
  };

  const ov = side => (el, d, api) => {
    const g = h('div', 'glass'), k = 'sukoon:ov:' + api.room; let m = {}; try { m = JSON.parse(localStorage.getItem(k)) || {}; } catch {}
    d.ov[side].forEach((row, y) => { g.append(h('i', 'rn', arNum(y + 1))); row.forEach((c, x) => { const id = y * 13 + x, b = btn('', 'cell' + (c ? ' lit' : ''), () => { m[id] = !m[id]; b.classList.toggle('tag', m[id]); try { localStorage.setItem(k, JSON.stringify(m)); } catch {} }); b.classList.toggle('tag', !!m[id]); b.setAttribute('aria-label', `صف ${y + 1} عمود ${x + 1} ${c ? 'مضيء' : 'مظلم'}`); g.append(b); }); });
    const s = h('div', 'scroll'); s.append(g); el.append(s, h('p', 'muted', 'الترقيم من اليسار. الصفوف مرقّمة، وفي كل صف ١٣ مربعًا. التعليم يظهر لك وحدك.')); return () => {};
  };
  W.ovA = ov('a'); W.ovB = ov('b');

  // الخاتمة: لا يلمس أيٌّ منهما شيئًا حتى ينتهي البث
  const HOLD = 55;
  W.silence = (el, d, api) => {
    const msg = h('p', 'big'), bar = h('div', 'hold'), fill = h('span'); bar.append(fill);
    const lure = btn('أجِب', 'lure', () => {}), go = btn('شغّل البث الأخير', 'primary', () => {
      if (!api.online()) return toast('لازم تكونان متصلين معًا.');
      const v = api.get() || { n: 0, x: 0 }; api.set({ n: v.n + 1, x: v.x });
    });
    el.append(msg, bar, lure, go);
    let last = (api.get() || { n: 0 }).n, run = 0, timer = null, lock = null; // lock يمنع انطفاء شاشة الجوال أثناء الصمت
    const stop = () => { clearInterval(timer); timer = null; run = 0; lock?.release().catch(() => {}); lock = null; Sound.stopVoice(); Sound.hush(false); document.body.classList.remove('still'); };
    const brk = () => { if (!run || Date.now() < run + 4000) return; const v = api.get(); stop(); api.set({ n: v.n, x: v.n }); };
    const evs = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    evs.forEach(e => addEventListener(e, brk, { capture: true, passive: true }));
    const start = n => {
      run = Date.now(); navigator.wakeLock?.request('screen').then(l => run ? lock = l : l.release()).catch(() => {}); document.body.classList.add('still'); Sound.hush(true); let spoke = false;
      const lines = DATA.vo.v09.split(/(?<=[.؟!])\s+/), has = AUDIO.has('v09');
      timer = setInterval(() => {
        if (!el.isConnected) { stop(); evs.forEach(e => removeEventListener(e, brk, { capture: true })); return; }
        const t = (Date.now() - run) / 1000 - 4;
        if (t < 0) { msg.textContent = 'يبدأ بعد ' + arNum(Math.ceil(-t)); return; }
        if (!spoke) { spoke = true; if (has) Sound.playVoice('v09'); }
        fill.style.width = Math.min(100, t / HOLD * 100) + '%';
        msg.textContent = has ? '…' : lines[Math.min(lines.length - 1, Math.floor(t / HOLD * lines.length))];
        if (t >= HOLD) { stop(); api.mark(n); msg.textContent = 'سكت. ننتظر زميلك…'; draw(); }
      }, 150);
    };
    const draw = () => {
      const v = api.get() || { n: 0, x: 0 };
      if (api.done()) { stop(); msg.textContent = 'انتهى البث.'; go.hidden = lure.hidden = true; return; }
      if (v.n > last) { last = v.n; stop(); start(v.n); }
      if (run && v.x >= v.n) stop();
      go.hidden = !!run; lure.hidden = !run;
      if (!run) { fill.style.width = 0; if (v.n && v.x === v.n) msg.textContent = 'أحدكما لم يلتزم. سمعكم.'; else if (!v.n) msg.textContent = 'البث جاهز.'; }
      if (v.n && v.x < v.n && api.marked('a') === v.n && api.marked('b') === v.n) api.solve('سكون');
    };
    return draw;
  };
  return W;
})();
