const DATA = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(window.SUKOON), c => c.charCodeAt(0))));
const AUDIO = new Set(window.SUKOON_AUDIO || []);
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const app = $('#app');
const ORDER = DATA.ch.flatMap(c => c.p);
const ROLE = { a: { n: 'المُستمع', r: 'بيت سالم', d: 'البيت الغربي، في الليل. فيه اللوحات والأجهزة والأبواب المقفلة.' }, b: { n: 'الأرشيفي', r: 'بيت نورة', d: 'البيت الشرقي، والرمل يدخله. فيه الدفاتر والجداول ومفاتيح الشفرات.' } };
const ROOMS = DATA.rooms, ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];
const MAP = [[2, 2], [1, 2], [0, 2], [0, 1], [1, 1], [1, 3], [2, 1], [3, 2], [4, 2], [1, 0], [3, 1], [2, 3]]; // مكان كل غرفة في البيت
const HINT_AT = [4, 10]; // دقائق

function toast(t) { const e = document.createElement('div'); e.textContent = t; const T = $('#toasts'); T.append(e); while (T.childElementCount > 2) T.firstChild.remove(); setTimeout(() => e.remove(), 4200); }
function norm(s) {
  const m = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ة': 'ه', 'ى': 'ي', 'ؤ': 'و', 'ئ': 'ي' };
  return String(s).replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱةىؤئ]/g, c => m[c]).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^ء-ي0-9]/g, '');
}
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

/* ---------- الحفظ ---------- */
const Store = {
  all() { try { return JSON.parse(localStorage.getItem('sukoon:rooms')) || {}; } catch { return {}; } },
  put(code, role, state) { const a = this.all(); a[code] = { role, state, t: Date.now() }; try { localStorage.setItem('sukoon:rooms', JSON.stringify(a)); } catch { toast('المتصفح يمنع الحفظ. انسخ رمز الحفظ قبل أن تخرج.'); } },
  del(code) { const a = this.all(); delete a[code]; try { localStorage.setItem('sukoon:rooms', JSON.stringify(a)); } catch {} }
};
const empty = () => ({ solved: {}, w: {}, open: {}, hints: {}, fails: {}, seen: {}, mem: {}, kn: {}, chat: [], t0: Date.now() });
let room = null, role = 'a', S = empty(), view = { ch: 0, p: null }, mate = null, net = { connected: false, peers: [] }, clock = 0, refresh = [], drawer = '', unread = 0, saveT, sendT;

const stamp = () => clock = Math.max(Date.now(), clock + 1);
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
function merge(r) {
  r = obj(r); let ch = false;
  for (const p of ORDER) {
    const a = S.solved[p], b = obj(r.solved)[p];
    if (b && (!a || +b.t < +a.t)) { if (!a) { ch = true; setTimeout(() => onSolved(p, b), 0); } S.solved[p] = { t: +b.t || 0, a: String(b.a ?? '').slice(0, 60), by: b.by === 'b' ? 'b' : 'a' }; }
    const o = +obj(r.open)[p]; if (o && (!S.open[p] || o < S.open[p])) S.open[p] = o;
    const h = Math.min(2, +obj(r.hints)[p] || 0); if (h > (S.hints[p] || 0)) { S.hints[p] = h; ch = true; }
    const f = obj(r.fails)[p]; if (f && +f.t > +(S.fails[p]?.t || 0)) { S.fails[p] = { n: +f.n || 0, t: +f.t, u: +f.u || 0 }; ch = true; }
  }
  for (const k in obj(r.w)) { const b = r.w[k]; if (b && /^[pq]\d+[ab]?$/.test(k) && +b.t > +(S.w[k]?.t || 0)) { S.w[k] = { t: +b.t, v: b.v }; clock = Math.max(clock, +b.t); ch = true; } }
  for (const k in obj(r.seen)) if (/^[ab]:[pq]\d+$/.test(k) && !S.seen[k]) S.seen[k] = 1;
  for (const k in obj(r.mem)) if (/^[ab]\d+$/.test(k) && !S.mem[k]) { S.mem[k] = 1; ch = true; }
  for (const k of ['a', 'b']) S.kn[k] = Math.max(S.kn[k] || 0, +obj(r.kn)[k] || 0);
  if (Array.isArray(r.chat)) for (const m of r.chat) if (m && !S.chat.some(x => x.i === m.i)) { S.chat.push({ i: String(m.i), r: m.r === 'b' ? 'b' : 'a', x: String(m.x).slice(0, 500), t: +m.t || 0 }); if (m.r !== role && drawer !== 'chat') { unread++; Sound.fx('msg'); } ch = true; }
  S.chat.sort((a, b) => a.t - b.t); S.chat = S.chat.slice(-80);
  if (+r.t0 && r.t0 < S.t0) S.t0 = +r.t0;
  return ch;
}
function commit() { // احفظ هنا وأرسل للطرف الآخر
  clearTimeout(saveT); saveT = setTimeout(save, 200);
  if (!sendT) sendT = setTimeout(() => { sendT = null; Net.state(S); }, 90);
  update();
}
const save = () => room && Store.put(room, role, S);
addEventListener('pagehide', save);

/* ---------- الغرفة ---------- */
const newCode = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(10)); const s = [...r].map(x => A[x % A.length]).join(''); return s.slice(0, 5) + '-' + s.slice(5); };
const fixCode = s => { s = String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 10 ? s.slice(0, 5) + '-' + s.slice(5) : ''; };
const link = () => location.href.split('#')[0] + `#r=${room}&o=${role === 'a' ? 'b' : 'a'}`;

function enter(code, r, state) {
  room = code; role = r; const old = Store.all()[code]?.state;
  S = empty(); if (old) { S.t0 = old.t0 || S.t0; merge(old); } if (state) merge(state);
  unread = 0; drawer = ''; mate = null; document.body.dataset.role = role; history.replaceState(null, '', location.pathname + location.search);
  view.ch = firstOpen(); view.p = null; save(); renderGame();
  Net.join(code, role, {
    join: () => { Net.state(S); Net.event('at', view.ch); },
    at: i => { mate = ROOMS[i] ? i : null; drawStatus(); if (drawer === 'map') openDrawer('map'); },
    knock: () => { Sound.fx('knock'); document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); toast('طرقٌ على الجدار…'); },
    status: s => { const was = net.peers.length; net = s; if (!was && s.peers.length) toast('زميلك دخل الغرفة.'); if (was && !s.peers.length) toast('زميلك خرج أو انقطع اتصاله.'); drawStatus(); },
    state: s => { if (merge(s)) { save(); } update(); },
    miss: () => { Sound.fx('bad'); toast('زميلك جرّب جوابًا خاطئًا.'); }
  }).catch(() => toast('تعذّر فتح الغرفة. تأكد أن الموقع مفتوح عبر https.'));
}
function leave() { save(); Net.leave(); Sound.stopVoice(); Sound.stopMorse(); room = null; document.body.classList.remove('open'); net = { connected: false, peers: [] }; delete document.body.dataset.role; home(); }
const chDone = i => DATA.ch[i].p.every(p => S.solved[p]);
const firstOpen = () => { const i = DATA.ch.findIndex((_, i) => !chDone(i)); return i < 0 ? DATA.ch.length - 1 : i; };
const isOpen = p => { const c = DATA.ch.findIndex(c => c.p.includes(p)); return c <= firstOpen() && (p !== 'p24' || (S.solved.p22 && S.solved.p23)); };

/* ---------- الصفحة الأولى ---------- */
const ART = Art.home();
function home(pre) {
  const rooms = Object.entries(Store.all()).sort((a, b) => b[1].t - a[1].t);
  app.innerHTML = `<section class="home"><div class="art">${ART}<div class="veil"></div></div><div class="hero"><h1>سكون</h1><p>بيتان توأمان في الصحراء، بينهما سلك مدفون. اختفى أهلهما في ليلة واحدة.</p><p>لعبة استكشاف وألغاز صعبة لشخصين. كل واحد في بيت، ولا ينفتح باب إلا إذا تكلّمتم.</p></div>
  <div class="panel" id="panel"></div></section>`;
  Gfx.dark(0); const ab = $('.home .art'); Gfx.mount(ab, 'home', w => Art.bakeHome(w)); ab.parentElement.onpointermove = e => Gfx.mouse(e.clientX / innerWidth, e.clientY / innerHeight);
  const panel = $('#panel');
  const start = () => {
    panel.innerHTML = `<div class="row"><button class="primary" id="new">غرفة جديدة</button><button id="joinb">عندي رمز غرفة</button><button id="imp">عندي رمز حفظ</button></div>
    ${rooms.length ? `<h2>كمّلوا من حيث وقفتم</h2><ul class="saves">${rooms.map(([c, r]) => { const n = Object.keys(r.state?.solved || {}).length; return `<li><button data-c="${esc(c)}"><b dir="ltr">${esc(c)}</b><span>${ROLE[r.role === 'b' ? 'b' : 'a'].n}</span><span>${arNum(n)} من ${arNum(ORDER.length)} لغز</span></button><button class="x" data-x="${esc(c)}" aria-label="احذف حفظ الغرفة ${esc(c)}">حذف</button></li>`; }).join('')}</ul>` : '<p class="muted">بيتان، و٢٤ غرفة، و٣٦ لغزًا. يُحفظ تقدّمكم تلقائيًا. افتحوا مكالمة صوتية أو استعملوا محادثة اللعبة، وجهّزوا ورقة وقلمًا.</p>'}`;
    $('#new').onclick = () => pick(newCode(), null); $('#joinb').onclick = join; $('#imp').onclick = imp;
    panel.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { Sound.boot(); const r = Store.all()[b.dataset.c]; enter(b.dataset.c, r.role === 'b' ? 'b' : 'a'); });
    panel.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (b.dataset.sure) { Store.del(b.dataset.x); home(); } else { b.dataset.sure = 1; b.textContent = 'متأكد؟'; } });
  };
  const pick = (code, sug) => {
    panel.innerHTML = `<h2>${sug ? 'دورك في هذه الغرفة' : 'اختر دورك'}</h2><div class="roles">${['a', 'b'].map(r => `<button data-r="${r}" class="role ${r}${sug === r ? ' sug' : ''}"><b>${ROLE[r].n}</b><i>${ROLE[r].r}</i><span>${ROLE[r].d}</span>${sug === r ? '<em>هذا مكانك</em>' : ''}</button>`).join('')}</div><button id="back">رجوع</button>`;
    panel.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { Sound.boot(); enter(code, b.dataset.r); }); $('#back').onclick = start;
  };
  const join = () => {
    panel.innerHTML = `<h2>ادخل غرفة زميلك</h2><form id="jf"><label for="code">رمز الغرفة</label><div class="row"><input id="code" dir="ltr" autocomplete="off" placeholder="ABCDE-23456" maxlength="14"><button class="primary">ادخل</button><button type="button" id="back">رجوع</button></div></form>`;
    $('#code').focus(); $('#back').onclick = start; $('#jf').onsubmit = e => { e.preventDefault(); const c = fixCode($('#code').value); c ? pick(c, null) : toast('الرمز عشرة أحرف وأرقام.'); };
  };
  const imp = () => {
    panel.innerHTML = `<h2>رجّع تقدّمك</h2><form id="jf"><label for="sv">ألصق رمز الحفظ</label><textarea id="sv" dir="ltr" rows="4"></textarea><div class="row"><button class="primary">رجّع</button><button type="button" id="back">رجوع</button></div></form>`;
    $('#back').onclick = start; $('#jf').onsubmit = e => { e.preventDefault(); try { const o = JSON.parse(decodeURIComponent(escape(atob($('#sv').value.trim())))); const c = fixCode(o.c); if (!c) throw 0; Sound.boot(); enter(c, o.r === 'b' ? 'b' : 'a', o.s); } catch { toast('رمز الحفظ غير صحيح أو ناقص.'); } };
  };
  if (pre) { const mine = Store.all()[pre.code]; pick(pre.code, mine ? (mine.role === 'b' ? 'b' : 'a') : pre.role); } else start();
}

/* ---------- اللعب ---------- */
function renderGame() {
  app.innerHTML = `<div class="game"><header><button id="exit" class="logo" title="الخروج إلى البداية">سكون</button><div id="status"></div><nav>
  <button id="b-map">خريطة البيتين</button><button id="b-knock">اطرق الجدار</button><button id="b-notes">الدفتر</button><button id="b-chat">المحادثة <i id="unread" hidden></i></button><button id="b-save">الغرفة والحفظ</button><button id="b-mute"></button></nav></header>
  <div class="stage"><div id="main"></div></div><aside id="drawer" hidden></aside></div>`;
  $('#exit').onclick = leave;
  for (const k of ['map', 'notes', 'chat', 'save']) $('#b-' + k).onclick = () => openDrawer(drawer === k ? '' : k);
  $('#b-knock').onclick = () => { Sound.fx('knock'); S.kn[role] = (S.kn[role] || 0) + 1; Net.event('knock', 0); commit(); };
  const mu = $('#b-mute'), mt = () => mu.textContent = Sound.muted ? 'شغّل الجو' : 'اكتم الجو'; mt(); mu.onclick = () => { Sound.toggle(); mt(); };
  drawStatus(); renderChapter();
}
function drawStatus() {
  const e = $('#status'); if (!e) return; const clash = net.peers.some(p => p.role === role), on = net.peers.length;
  e.className = clash ? 'bad' : on ? 'on' : '';
  e.textContent = clash ? 'أنتما في الدور نفسه' : on ? (mate === null ? 'زميلك معك' : 'زميلك في ' + ROOMS[mate].n) : net.connected ? 'ننتظر زميلك' : 'جارٍ الاتصال…';
  let w = $('#wait'); const main = $('#main'); if (!main) return;
  if (clash || (!on && !Object.keys(S.solved).length)) {
    if (!w) { w = document.createElement('div'); w.id = 'wait'; main.before(w); }
    if (w.dataset.k !== String(clash)) {
      w.dataset.k = clash;
      w.innerHTML = clash ? '<p>اخترتما الدور نفسه، ولازم تكون الشاشتان مختلفتين.</p><button id="swap">بدّل دوري</button>' : `<p>أرسل لزميلك الرابط، أو اقرأ له الرمز: <b dir="ltr">${room}</b></p><button class="primary" id="cp">انسخ الرابط</button>`;
      $('#swap')?.addEventListener('click', () => { const r = role === 'a' ? 'b' : 'a', c = room; save(); Net.leave(); net = { connected: false, peers: [] }; enter(c, r); });
      $('#cp')?.addEventListener('click', () => copy(link(), 'انتسخ الرابط.'));
    }
  } else w?.remove();
}
async function copy(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch { toast('ما قدرنا ننسخ. حدّد النص وانسخه بيدك.'); } }

function voiceBox(el, id) {
  el.className = 'tape'; const real = AUDIO.has(id);
  el.innerHTML = `<button type="button" class="play" aria-label="شغّل شريط ${DATA.who[id]}"><span></span></button><div><b>شريط: ${DATA.who[id]}</b><div class="bars">${Array.from({ length: 34 }, (_, i) => `<i style="height:${20 + Math.abs(Math.sin(i * 1.7 + id.charCodeAt(2)) * 80)}%"></i>`).join('')}</div>${real ? '' : '<small>التسجيل الصوتي لم يُركّب بعد. هذا نص مؤقت:</small><p class="script"></p>'}</div>`;
  if (!real) { $('.script', el).textContent = DATA.vo[id]; $('.play', el).disabled = true; return; }
  let on = false; const set = v => { on = v; el.classList.toggle('on', v); };
  $('.play', el).onclick = () => { if (on) { Sound.stopVoice(); set(false); return; } document.querySelectorAll('.tape.on').forEach(t => t.classList.remove('on')); set(true); Sound.playVoice(id, ok => { set(false); if (!ok) toast('تعذّر تشغيل الشريط.'); }); };
}

function goRoom(i) {
  if (i > firstOpen() || !ROOMS[i]) { Sound.fx('bad'); return toast('الباب مقفل. لم تُحلّ ألغاز الغرفة التي قبله بعد.'); }
  openDrawer(''); view = { ch: i, p: null }; Sound.fx('door'); Net.event('at', i); renderChapter(); scrollTo(0, 0);
}
const exitsOf = i => { // أبواب الغرفة حسب مكانها في البيت
  const [x, y] = MAP[i], at = (a, b) => MAP.findIndex(m => m[0] === a && m[1] === b);
  return [['l', at(x - 1, y)], ['r', at(x + 1, y)], ['u', at(x, y - 1)], ['d', at(x, y + 1)]].filter(e => e[1] >= 0).map(([k, n]) => [k, n <= firstOpen(), n]);
};
const exits = (ex, sh) => ex.map(([k, ok, n], i) => { const t = ok ? ROOMS[n].n : 'مقفل'; return `<g class="exit${ok ? '' : ' locked'}" data-go="${n}" data-h="${20 + i}" tabindex="0" role="button" aria-label="باب إلى ${t}"><g class="ar">${Art.exit(k, ok, sh)}</g>${Art.exitLabel(k, t, sh)}</g>`; }).join('');
const hot = (t, i, g) => {
  if (!t.p && !t.n) return g; const n = t.p ? DATA.p[t.p].title : t.n;
  return `<g class="hot${t.p && S.solved[t.p] ? ' done' : ''}${t.m && !S.mem[role + view.ch] ? ' secret' : ''}" data-i="${i}" data-h="${i + 1}" tabindex="0" role="button" aria-label="${n}"><title>${t.m ? '' : t.p && !S.seen[role + ':' + t.p] ? 'تفحّص' : n}</title>${g}</g>`;
};
function renderChapter() {
  const i = view.ch, c = DATA.ch[i], sc = ROOMS[i][role], m = $('#main'); if (!m) return; Sound.stopVoice(); Sound.stopMorse(); refresh = []; document.body.classList.remove('open');
  const want = view.p; view.p = null; const all = i === DATA.ch.length - 1 && chDone(i);
  const ex = exitsOf(i), w = $('#wait'), card = all ? '<div id="end"></div>' : `<p class="lead">${c.s}</p>${c.vr === role ? '<div id="cv"></div>' : '<p class="muted">في هذه الغرفة شريط عند زميلك. اطلب منه أن يحكي لك ما فيه.</p>'}`;
  m.innerHTML = `<div class="scenebox"><div class="scene house-${role}" style="${Art.wallVars(role, i)}"><svg viewBox="0 0 1200 675" aria-label="${ROOMS[i].n}"><g class="art">${Art.scene(sc, hot, i)}</g>${exits(ex, sc.sh)}</svg><div class="dark"></div><div class="veil"></div></div></div>
  <div class="hud"><div class="where"><h1>${ROOMS[i].n}</h1><p>${ROLE[role].r} · الفصل ${ORD[i]} · ${c.t}</p></div><p id="say" aria-live="polite"></p><div class="side"><div class="tabs"></div></div></div>
  <div id="card" hidden><div class="ct"><p class="kick">${ROLE[role].r} · الفصل ${ORD[i]}</p><h2>${ROOMS[i].n}</h2><p class="sub">${c.t}</p><i class="orn"></i>${card}<button class="primary" id="cin">ادخل الغرفة</button></div></div><div id="over" hidden><article id="pz"></article></div>`;
  if (!all && c.vr === role) voiceBox($('#cv'), c.v); if (all) ending($('#end'));
  const cd = $('#card'), key = 'sukoon:card:' + room + role + i, openCard = v => { cd.hidden = !v; if (!v) { Sound.stopVoice(); try { localStorage.setItem(key, 1); } catch {} } }; $('#cin').onclick = () => openCard(false);
  const wh = $('.where'); wh.tabIndex = 0; wh.setAttribute('role', 'button'); wh.setAttribute('aria-label', 'قصة الغرفة'); wh.onclick = () => openCard(true); wh.onkeydown = e => { if (e.key === 'Enter') openCard(true); };
  let seen = 0; try { seen = localStorage.getItem(key); } catch {} openCard(!want && (all || !seen)); if (!seen && cd.hidden) try { localStorage.setItem(key, 1); } catch {}
  const box = $('.scene'), act = e => {
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; const g = e.target.closest('[data-i],[data-go]'); if (!g) return; e.preventDefault();
    if (g.dataset.go) return goRoom(+g.dataset.go); const t = sc.it[+g.dataset.i]; Sound.fx('click');
    if (t.p) { if (!isOpen(t.p)) return say('مغلق. لم يحن وقته بعد: حلّوا بقية ألغاز هذه الغرفة.'); return openPz(t.p); }
    if (t.m) { const k = role + i; if (!S.mem[k]) { S.mem[k] = 1; Sound.fx('msg'); toast('وجدت ذكرى مخفية.'); commit(); } g.classList.remove('secret'); }
    say(t.t, t.n, t.m);
  };
  box.onclick = act; box.onkeydown = act;
  const hov = e => Gfx.hover(+(e.target.closest?.('[data-h]')?.dataset.h || 0)); box.onpointerover = hov; box.onfocusin = hov; box.onpointerleave = box.onfocusout = () => Gfx.hover(0);
  box.onpointerdown = box.onpointermove = e => { const r = box.getBoundingClientRect(); Gfx.mouse((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); box.style.setProperty('--mx', e.clientX - r.left + 'px'); box.style.setProperty('--my', e.clientY - r.top + 'px'); };
  const sb = $('.scenebox'); sb.scrollLeft = (sb.scrollWidth - sb.clientWidth) / 2 * (getComputedStyle(sb).direction === 'rtl' ? -1 : 1);
  say('ابحث في الغرفة. اضغط على أي شيء تشكّ فيه.'); Gfx.mount(box, role + i + ex.map(e => +e[1]).join(''), w => Art.bake(sc, role, i, ex, w)).then(ok => { if (!ok && box.isConnected) box.classList.add('flat'); }); drawTabs(); drawDark(); if (want && isOpen(want)) openPz(want);
}
function say(t, n, m) { const s = $('#say'); s.textContent = ''; if (n) { const b = document.createElement('b'); b.textContent = n + ': '; s.append(b); } s.append(t); s.className = m ? 'mem' : ''; }
function drawDark() { const d = $('.dark'); if (!d) return; const k = view.ch === 0 && !S.solved.p1 ? 2 : view.ch === 5 || view.ch === 11 ? 1 : 0; d.className = 'dark' + ['', ' on', ' on deep'][k]; Gfx.dark([0, .6, 1][k]); }
function openPz(p) { view.p = p; if (!S.seen[role + ':' + p]) { S.seen[role + ':' + p] = 1; setTimeout(commit, 0); } const o = $('#over'); o.hidden = false; o.scrollTop = 0; document.body.classList.add('open'); renderPuzzle(); }
function closePz() { Sound.stopVoice(); Sound.stopMorse(); view.p = null; refresh = []; $('#pz').innerHTML = ''; $('#over').hidden = true; document.body.classList.remove('open'); if (chDone(view.ch) && $('.scene [data-go="' + (view.ch + 1) + '"].locked')) renderChapter(); else update(); }
addEventListener('keydown', e => { if (e.key === 'Escape' && room) { if (view.p) closePz(); else $('#cin')?.click(); } });
function drawTabs() {
  const t = $('.tabs'); if (!t) return; const ps = DATA.ch[view.ch].p, key = ps.map(p => [!!S.solved[p], S.seen[role + ':' + p], isOpen(p)]).join() + view.ch; if (t.dataset.k === key) return; t.dataset.k = key; t.innerHTML = '';
  ps.forEach(p => { const f = S.seen[role + ':' + p] || S.solved[p], b = document.createElement('button'); b.type = 'button'; b.className = S.solved[p] ? 'done' : ''; b.disabled = !f || !isOpen(p); b.textContent = S.solved[p] ? '✓ ' + DATA.p[p].title : f ? DATA.p[p].title : 'غرض لم تجده بعد'; b.onclick = () => openPz(p); t.append(b); });
  document.querySelectorAll('.scene .hot').forEach(g => { const q = ROOMS[view.ch][role].it[+g.dataset.i]; if (q.p) g.classList.toggle('done', !!S.solved[q.p]); });
  if (chDone(view.ch) && view.ch < ROOMS.length - 1) { const b = document.createElement('button'); b.className = 'primary'; b.textContent = 'إلى ' + ROOMS[view.ch + 1].n; b.onclick = () => goRoom(view.ch + 1); t.append(b); if (!view.p && $('.scene [data-go="' + (view.ch + 1) + '"].locked')) setTimeout(() => view.p || renderChapter(), 0); }
}
function renderPuzzle() {
  const p = DATA.p[view.p], id = p.id, el = $('#pz'); Sound.stopVoice(); Sound.stopMorse(); refresh = [];
  const typed = p.h && id !== 'p1';
  el.innerHTML = `<button id="shut">رجوع إلى الغرفة</button><div class="body"><h2>${p.title}</h2>${p[role]}</div><div class="ans"><p>${p.ask}</p>${typed ? '<form><label for="ans">الجواب</label><div class="row"><input id="ans" autocomplete="off" maxlength="60"><button class="primary">جرّب</button></div></form>' : ''}<p class="state" aria-live="polite"></p><div class="hints"></div><button id="next" class="primary" hidden>انفتح باب: ادخل الغرفة التالية</button></div>`;
  el.querySelectorAll('[data-voice]').forEach(v => voiceBox(v, v.dataset.voice));
  const api = {
    role, room, done: () => !!S.solved[id], online: () => net.peers.some(x => x.role !== role),
    get: () => S.w[id]?.v, set: v => { if (S.solved[id]) return; S.w[id] = { v, t: stamp() }; commit(); },
    solve: a => solve(id, a), submit: a => attempt(id, a), fail: t => { toast(t); miss(id); },
    mark: n => { S.w[id + role] = { v: n, t: stamp() }; commit(); }, marked: r => S.w[id + r]?.v
  };
  el.querySelectorAll('[data-w]').forEach(w => { w.classList.add('widget'); refresh.push(Widgets[w.dataset.w](w, p.w, api)); });
  $('form', el)?.addEventListener('submit', e => { e.preventDefault(); attempt(id, $('#ans').value); });
  $('#next').onclick = () => goRoom(view.ch + 1);
  $('#shut').onclick = closePz;
  if (!S.open[id]) { S.open[id] = Date.now(); commit(); } else update();
}
const lockLeft = id => { const f = S.fails[id]; return f ? Math.max(0, Math.min(30, Math.ceil((f.u - Date.now()) / 1000))) : 0; };
function miss(id) { const f = S.fails[id] || { n: 0 }; const n = f.n + 1; S.fails[id] = { n, t: stamp(), u: n % 3 ? 0 : Date.now() + 30000 }; Sound.fx('bad'); Net.event('miss', 0); commit(); }
async function attempt(id, a) {
  if (S.solved[id] || lockLeft(id)) return; const n = norm(a); if (!n) return;
  if (DATA.p[id].h.includes(await sha(`sukoon|${id}|${n}`))) solve(id, id === 'p1' ? 'عادت الكهرباء' : String(a).trim()); else { miss(id); toast('مو هذا الجواب.'); }
}
function solve(id, a) { if (S.solved[id]) return; S.solved[id] = { t: Date.now(), a: String(a).slice(0, 60), by: role }; commit(); onSolved(id); }
function onSolved(id) {
  Sound.fx('ok'); toast('انحلّ: ' + DATA.p[id].title); const i = DATA.ch.findIndex(c => c.p.includes(id));
  if (i === DATA.ch.length - 1 && chDone(i)) { view = { ch: i, p: null }; renderChapter(); scrollTo(0, 0); } else if (chDone(i) && i < DATA.ch.length - 1) toast('سُمع صوت قفل. انفتح باب: ' + ROOMS[i + 1].n + '.');
  update();
}
function update() {
  if (!room || !$('#pz')) return; drawTabs(); drawDark(); if (drawer === 'chat') drawChat(); const un = $('#unread'); un.hidden = !unread; un.textContent = arNum(unread); if (!view.p) return; refresh.forEach(f => f()); if (!view.p || !$('.state')) return;
  const id = view.p, p = DATA.p[id], s = S.solved[id], st = $('.state'), left = lockLeft(id), f = S.fails[id];
  const inp = $('#ans'); if (inp) { inp.disabled = !!s; $('#pz form button').disabled = !!s || !!left; if (s && inp.value !== s.a) inp.value = s.a; }
  st.className = 'state' + (s ? ' ok' : ''); st.textContent = s ? 'انحلّ. ' + (inp ? '' : s.a) : left ? `مقفول ${arNum(left)} ثانية` : f?.n ? `محاولات خاطئة: ${arNum(f.n)}` : '';
  $('#next').hidden = !(chDone(view.ch) && view.ch < DATA.ch.length - 1);
  const h = $('.hints'), n = S.hints[id] || 0, min = (Date.now() - S.open[id]) / 60000, key = [id, n, !!s, n < 2 ? Math.max(0, Math.ceil(HINT_AT[n] - min)) : 0].join();
  if (h.dataset.k !== key) {
    h.dataset.k = key; h.innerHTML = ''; p.hints.slice(0, n).forEach(t => { const q = document.createElement('p'); q.textContent = 'تلميح: ' + t; h.append(q); });
    if (!s && n < 2) { const w = Math.ceil(HINT_AT[n] - min), b = document.createElement('button'); b.type = 'button'; b.disabled = w > 0; b.textContent = w > 0 ? `تلميح بعد ${arNum(w)} د` : n ? 'افتحوا التلميح الثاني' : 'افتحوا تلميحًا'; b.onclick = () => { S.hints[id] = n + 1; commit(); }; h.append(b); }
  }
}
setInterval(() => { if (room && !document.body.classList.contains('still')) update(); }, 1000);

/* ---------- الأدراج ---------- */
function memories() {
  const mine = ROOMS.map((r, i) => S.mem[role + i] ? `<details><summary>${r.n}</summary><p class="script">${r[role].it.find(x => x.m).t}</p></details>` : '').join(''), o = role === 'a' ? 'b' : 'a', n = Object.keys(S.mem).filter(k => k[0] === o).length;
  return `<h2>الذكريات</h2><p class="muted">في كل غرفة ذكرى مخفية. وجدت ${arNum(Object.keys(S.mem).length - n)} من ١٢، وزميلك ${arNum(n)} من ١٢.</p>${mine}`;
}
function openDrawer(k, keep) {
  const d = $('#drawer'); drawer = k; d.hidden = !k; if (!k) return; const x = '<button class="close">إغلاق</button>';
  if (k === 'map') {
    const st = i => i > firstOpen() ? 'shut' : chDone(i) ? 'fin' : 'go', lb = i => DATA.ch[i].p.map(p => S.solved[p] ? '●' : '○').join(' '), other = role === 'a' ? 'b' : 'a', nm = ROOMS.map(r => r.n);
    d.innerHTML = `${x}<h2>بيتك: ${ROLE[role].r}</h2>${Art.house(role, nm, st, view.ch, lb)}<h2>البيت الآخر: ${ROLE[other].r}</h2><div class="dim">${Art.house(other, nm, i => i > firstOpen() ? 'shut' : 'go', mate, i => mate === i ? 'زميلك هنا' : '')}</div><p class="muted">اضغط غرفة مفتوحة في بيتك لتذهب إليها مباشرة.</p>`;
    const go = e => { const g = e.target.closest('.hs [data-room]'); if (g && !g.closest('.dim') && (e.type === 'click' || e.key === 'Enter')) goRoom(+g.dataset.room); }; d.onclick = go; d.onkeydown = go;
  } else if (k === 'notes') {
    const done = ORDER.filter(p => S.solved[p]); d.innerHTML = `${x}<h2>دفتر الأجوبة</h2>${done.length ? `<dl>${done.map(p => `<dt>${DATA.p[p].title}</dt><dd>${esc(S.solved[p].a)}</dd>`).join('')}</dl>` : '<p class="muted">كل جواب تحلّونه ينكتب هنا. ستحتاجونه لاحقًا.</p>'}${memories()}<label for="mynotes"><b>ملاحظاتي</b> <small>(لا يراها زميلك)</small></label><textarea id="mynotes" rows="9"></textarea>`;
    const nk = 'sukoon:n:' + room, t = $('#mynotes'); try { t.value = localStorage.getItem(nk) || ''; } catch {} t.oninput = () => { try { localStorage.setItem(nk, t.value); } catch {} };
  } else if (k === 'chat') {
    unread = 0; d.innerHTML = `${x}<h2>المحادثة</h2><div id="log"></div><form id="cf"><label for="cm" class="sr">رسالتك</label><input id="cm" maxlength="500" autocomplete="off" placeholder="اكتب لزميلك"><button class="primary">أرسل</button></form>`;
    $('#cf').onsubmit = e => { e.preventDefault(); const t = $('#cm').value.trim(); if (!t) return; S.chat.push({ i: Math.random().toString(36).slice(2), r: role, x: t, t: stamp() }); S.chat = S.chat.slice(-80); $('#cm').value = ''; commit(); };
    drawChat(); $('#cm').focus();
  } else {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify({ c: room, r: role, s: { solved: S.solved, hints: S.hints, open: S.open, seen: S.seen, mem: S.mem, kn: S.kn, t0: S.t0 } }))));
    d.innerHTML = `${x}<h2>الغرفة والحفظ</h2><p>رمز الغرفة: <b dir="ltr" class="code">${room}</b></p><button class="primary" id="cl">انسخ رابط زميلك</button><p>التقدّم محفوظ في جهازك وجهاز زميلك. للرجوع، افتحا الموقع من المتصفح نفسه واختارا الغرفة من «كمّلوا من حيث وقفتم».</p><p>لو بتغيّر جهازك أو تمسح المتصفح، انسخ رمز الحفظ:</p><textarea readonly dir="ltr" rows="4" id="svc" aria-label="رمز الحفظ"></textarea><button id="cs">انسخ رمز الحفظ</button>`;
    $('#svc').value = code; $('#cl').onclick = () => copy(link(), 'انتسخ الرابط.'); $('#cs').onclick = () => copy(code, 'انتسخ رمز الحفظ.');
  }
  $('.close', d).onclick = () => openDrawer(''); const u = $('#unread'); if (u) u.hidden = !unread;
}
function drawChat() {
  const l = $('#log'); if (!l || l.childElementCount === S.chat.length && l.dataset.l === S.chat.at(-1)?.i) return; l.innerHTML = '';
  S.chat.forEach(m => { const e = document.createElement('p'); e.className = m.r === role ? 'me' : ''; e.textContent = m.x; l.append(e); }); l.dataset.l = S.chat.at(-1)?.i; l.scrollTop = l.scrollHeight;
}
function ending(el) {
  el.innerHTML = '<h2>سكت المذياع</h2><div id="ev"></div><p>الباب مفتوح. على العتبة دفتر لم يكن هنا من قبل.</p><button class="primary" id="rep">افتح الدفتر</button>'; voiceBox($('#ev'), 'v10'); $('#rep').onclick = report;
}
function report() {
  const F = DATA.fin, sum = o => Object.values(o).reduce((a, b) => a + (+b || 0), 0), L = [], add = (t, c = '') => L.push([t, c]), cnt = (k, n) => n && add(F[k].replace('{n}', arNum(n)));
  add(F.first); cnt('walk', +S.w.p4?.v?.k); cnt('fails', sum(Object.fromEntries(Object.entries(S.fails).map(([k, f]) => [k, f.n])))); cnt('knock', sum(S.kn)); cnt('mem', Object.keys(S.mem).length);
  const ch = S.chat.filter(m => m.x.length > 1); if (ch.length) { add(F.chat); [...new Set([0, ch.length >> 1, ch.length - 1])].forEach(i => add(`«${ch[i].x.slice(0, 120)}» — من ${ROLE[ch[i].r].r}`, 'quo')); } else add(F.nochat);
  F.rest.forEach(t => add(t)); add(F.last[role], 'last'); add(F.end, 'bye'); if (Object.keys(S.mem).length >= 24) add(DATA.secret, 'sec');
  const o = document.createElement('div'); o.id = 'report'; o.innerHTML = `<div class="pg"><h1>${F.head}</h1></div>`; document.body.append(o); Sound.stopVoice(); Sound.hush(true);
  const pg = $('.pg', o); let i = 0; const shut = () => { o.remove(); Sound.hush(false); }, next = () => {
    if (!o.isConnected) return; if (i >= L.length) { if ($('button', pg)) return; const b = document.createElement('button'); b.textContent = 'أغلق الدفتر'; b.onclick = shut; pg.append(b); b.scrollIntoView({ block: 'end' }); return; }
    const [t, c] = L[i++]; if (c === 'last') { const d = document.createElement('div'); d.innerHTML = Art.finale(role); pg.append(d); Sound.fx('knock'); }
    const p = document.createElement('p'); p.className = c; p.textContent = t; pg.append(p); p.scrollIntoView({ block: 'center', behavior: 'smooth' }); timer = setTimeout(next, 1400 + t.length * 48);
  }; let timer = setTimeout(next, 1500);
  o.onclick = e => { if (e.target.tagName !== 'BUTTON') { clearTimeout(timer); next(); } };
}

/* ---------- البداية ---------- */
function boot() {
  const q = new URLSearchParams(location.hash.slice(1)), c = fixCode(q.get('r') || '');
  home(c ? { code: c, role: q.get('o') === 'a' ? 'a' : 'b' } : null);
}
addEventListener('hashchange', () => { if (location.hash.includes('r=')) { if (room) leave(); boot(); } });
boot();
