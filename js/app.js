const DATA = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(window.SUKOON), c => c.charCodeAt(0))));
const AUDIO = new Set(window.SUKOON_AUDIO || []);
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const app = $('#app');
const ORDER = DATA.ch.flatMap(c => c.p);
const ROLE = { a: { n: 'المُستمع', r: 'غرفة الإرسال', d: 'عندك المذياع واللوحة والأشرطة. تسمع وترى ما لا يراه زميلك.' }, b: { n: 'الأرشيفي', r: 'الأرشيف تحت الأرض', d: 'عندك الملفات والجداول ومفاتيح الشفرات. بدونك لا معنى لأي شيء.' } };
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
const empty = () => ({ solved: {}, w: {}, open: {}, hints: {}, fails: {}, chat: [], t0: Date.now() });
let room = null, role = 'a', S = empty(), view = { ch: 0, p: null }, net = { connected: false, peers: [] }, clock = 0, refresh = [], drawer = '', unread = 0, saveT, sendT;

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
  for (const k in obj(r.w)) { const b = r.w[k]; if (b && /^p\d+[ab]?$/.test(k) && +b.t > +(S.w[k]?.t || 0)) { S.w[k] = { t: +b.t, v: b.v }; clock = Math.max(clock, +b.t); ch = true; } }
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
  unread = 0; drawer = ''; document.body.dataset.role = role; history.replaceState(null, '', location.pathname + location.search);
  view.ch = firstOpen(); view.p = null; save(); renderGame();
  Net.join(code, role, {
    join: () => Net.state(S),
    status: s => { const was = net.peers.length; net = s; if (!was && s.peers.length) toast('زميلك دخل الغرفة.'); if (was && !s.peers.length) toast('زميلك خرج أو انقطع اتصاله.'); drawStatus(); },
    state: s => { if (merge(s)) { save(); } update(); },
    miss: () => { Sound.fx('bad'); toast('زميلك جرّب جوابًا خاطئًا.'); }
  }).catch(() => toast('تعذّر فتح الغرفة. تأكد أن الموقع مفتوح عبر https.'));
}
function leave() { save(); Net.leave(); Sound.stopVoice(); Sound.stopMorse(); room = null; net = { connected: false, peers: [] }; delete document.body.dataset.role; home(); }
const chDone = i => DATA.ch[i].p.every(p => S.solved[p]);
const firstOpen = () => { const i = DATA.ch.findIndex((_, i) => !chDone(i)); return i < 0 ? DATA.ch.length - 1 : i; };
const isOpen = p => { const c = DATA.ch.findIndex(c => c.p.includes(p)); return c <= firstOpen() && (p !== 'p24' || (S.solved.p22 && S.solved.p23)); };

/* ---------- الصفحة الأولى ---------- */
const ART = `<svg class="art" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071a20"/><stop offset=".62" stop-color="#12444b"/><stop offset="1" stop-color="#c9674c"/></linearGradient>
<linearGradient id="d1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d4a3d"/><stop offset="1" stop-color="#4a2a30"/></linearGradient>
<linearGradient id="d2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4d2c32"/><stop offset="1" stop-color="#1c1a22"/></linearGradient></defs>
<rect width="1200" height="700" fill="url(#sky)"/>
${Array.from({ length: 70 }, (_, i) => `<circle cx="${(i * 197) % 1200}" cy="${(i * 83) % 380}" r="${i % 7 ? 1 : 2}" fill="#f4e3c8" opacity="${0.3 + (i % 5) / 8}"/>`).join('')}
<path d="M560 70a62 62 0 1 0 48 96a56 56 0 0 1-48-96z" fill="#f4e3c8"/>
<path d="M0 520C200 430 360 470 560 520S940 600 1200 470V700H0z" fill="url(#d1)"/>
<g transform="translate(-600 0)"><g stroke="#100f14" stroke-width="5" fill="none"><path d="M884 500L920 130L956 500M890 440h60M896 380h48M901 320h38M907 260h26M912 200h16M890 440l54-60M950 440l-54-60M896 380l43-60M944 380l-43-60M901 320l32-60M939 320l-32-60"/></g>
<g fill="none" stroke="#ff6b4a" stroke-width="4" stroke-linecap="round" class="waves"><path d="M896 108a34 34 0 0 1 0-44M944 108a34 34 0 0 0 0-44"/><path d="M874 124a62 62 0 0 1 0-76M966 124a62 62 0 0 0 0-76"/><path d="M852 140a90 90 0 0 1 0-108M988 140a90 90 0 0 0 0-108"/></g><circle cx="920" cy="122" r="9" fill="#ff6b4a"/>
<path d="M770 520v-74h150v74z" fill="#17161d"/><path d="M760 448h170l-14-18H774z" fill="#26222b"/><rect x="796" y="468" width="26" height="24" fill="#ffc27a"/><rect x="872" y="470" width="24" height="50" fill="#0b0b10"/></g>
<path d="M0 600C260 500 480 640 700 590S1060 520 1200 590V700H0z" fill="url(#d2)"/></svg>`;
function home(pre) {
  const rooms = Object.entries(Store.all()).sort((a, b) => b[1].t - a[1].t);
  app.innerHTML = `<section class="home">${ART}<div class="hero"><h1>سكون</h1><p>محطة إذاعة في الصحراء سكتت من سنين. الليلة اشتغلت.</p><p>لعبة ألغاز صعبة لشخصين. كل واحد يرى شاشة مختلفة، ولا ينحل أي لغز إلا إذا تكلّمتم.</p></div>
  <div class="panel" id="panel"></div></section>`;
  const panel = $('#panel');
  const start = () => {
    panel.innerHTML = `<div class="row"><button class="primary" id="new">غرفة جديدة</button><button id="joinb">عندي رمز غرفة</button><button id="imp">عندي رمز حفظ</button></div>
    ${rooms.length ? `<h2>كمّلوا من حيث وقفتم</h2><ul class="saves">${rooms.map(([c, r]) => { const n = Object.keys(r.state?.solved || {}).length; return `<li><button data-c="${esc(c)}"><b dir="ltr">${esc(c)}</b><span>${ROLE[r.role === 'b' ? 'b' : 'a'].n}</span><span>${arNum(n)} من ${arNum(ORDER.length)} لغز</span></button><button class="x" data-x="${esc(c)}" aria-label="احذف حفظ الغرفة ${esc(c)}">حذف</button></li>`; }).join('')}</ul>` : '<p class="muted">٨ فصول و٢٤ لغزًا. يُحفظ تقدّمكم تلقائيًا. افتحوا مكالمة صوتية أو استعملوا محادثة اللعبة، وجهّزوا ورقة وقلمًا.</p>'}`;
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
  <button id="b-map">الفصول</button><button id="b-notes">الدفتر</button><button id="b-chat">المحادثة <i id="unread" hidden></i></button><button id="b-save">الغرفة والحفظ</button><button id="b-mute"></button></nav></header>
  <div class="stage"><div id="main"></div></div><aside id="drawer" hidden></aside></div>`;
  $('#exit').onclick = leave;
  for (const k of ['map', 'notes', 'chat', 'save']) $('#b-' + k).onclick = () => openDrawer(drawer === k ? '' : k);
  const mu = $('#b-mute'), mt = () => mu.textContent = Sound.muted ? 'شغّل الجو' : 'اكتم الجو'; mt(); mu.onclick = () => { Sound.toggle(); mt(); };
  drawStatus(); renderChapter();
}
function drawStatus() {
  const e = $('#status'); if (!e) return; const clash = net.peers.some(p => p.role === role), on = net.peers.length;
  e.className = clash ? 'bad' : on ? 'on' : '';
  e.textContent = clash ? 'أنتما في الدور نفسه' : on ? 'زميلك معك' : net.connected ? 'ننتظر زميلك' : 'جارٍ الاتصال…';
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

function renderChapter() {
  const c = DATA.ch[view.ch], m = $('#main'); if (!m) return; Sound.stopVoice(); Sound.stopMorse(); refresh = [];
  if (!view.p || !c.p.includes(view.p) || !isOpen(view.p)) view.p = c.p.find(p => !S.solved[p] && isOpen(p)) || c.p[0];
  const all = view.ch === DATA.ch.length - 1 && chDone(view.ch);
  m.innerHTML = `<div class="chead"><p>الفصل ${['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن'][view.ch]} من ثمانية — أنت ${ROLE[role].n}، في ${ROLE[role].r}</p><h1>${c.t}</h1><p>${c.s}</p>${c.v ? (c.vr === role ? `<div id="cv"></div>` : '<p class="muted">عند زميلك شريط عن هذا الفصل. اطلب منه أن يحكي لك ما فيه.</p>') : ''}</div>
  ${all ? '<div id="end"></div>' : ''}<div class="tabs" role="tablist"></div><article id="pz"></article>`;
  if (c.v && c.vr === role) voiceBox($('#cv'), c.v);
  if (all) ending($('#end'));
  drawTabs(); renderPuzzle();
}
function drawTabs() {
  const t = $('.tabs'); if (!t) return; t.innerHTML = '';
  DATA.ch[view.ch].p.forEach(p => { const b = document.createElement('button'); b.type = 'button'; b.role = 'tab'; b.setAttribute('aria-selected', p === view.p); b.className = S.solved[p] ? 'done' : ''; b.disabled = !isOpen(p); b.textContent = (S.solved[p] ? '✓ ' : '') + DATA.p[p].title; b.onclick = () => { view.p = p; drawTabs(); renderPuzzle(); }; t.append(b); });
}
function renderPuzzle() {
  const p = DATA.p[view.p], id = p.id, el = $('#pz'); Sound.stopVoice(); Sound.stopMorse(); refresh = [];
  const typed = p.h && id !== 'p1';
  el.innerHTML = `<div class="body"><h2>${p.title}</h2>${p[role]}</div><div class="ans"><p>${p.ask}</p>${typed ? '<form><label for="ans">الجواب</label><div class="row"><input id="ans" autocomplete="off" maxlength="60"><button class="primary">جرّب</button></div></form>' : ''}<p class="state" aria-live="polite"></p><div class="hints"></div><button id="next" class="primary" hidden>الفصل التالي</button></div>`;
  el.querySelectorAll('[data-voice]').forEach(v => voiceBox(v, v.dataset.voice));
  const api = {
    role, room, done: () => !!S.solved[id], online: () => net.peers.some(x => x.role !== role),
    get: () => S.w[id]?.v, set: v => { if (S.solved[id]) return; S.w[id] = { v, t: stamp() }; commit(); },
    solve: a => solve(id, a), submit: a => attempt(id, a), fail: t => { toast(t); miss(id); },
    mark: n => { S.w[id + role] = { v: n, t: stamp() }; commit(); }, marked: r => S.w[id + r]?.v
  };
  el.querySelectorAll('[data-w]').forEach(w => { w.classList.add('widget'); refresh.push(Widgets[w.dataset.w](w, p.w, api)); });
  $('form', el)?.addEventListener('submit', e => { e.preventDefault(); attempt(id, $('#ans').value); });
  $('#next').onclick = () => { view = { ch: view.ch + 1, p: null }; renderChapter(); scrollTo(0, 0); };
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
  if (i === DATA.ch.length - 1 && chDone(i)) { view = { ch: i, p: 'p24' }; renderChapter(); scrollTo(0, 0); } else if (chDone(i) && i < DATA.ch.length - 1) toast('انتهى الفصل. انفتح باب جديد.');
  update();
}
function update() {
  if (!room || !$('#pz')) return; drawTabs(); refresh.forEach(f => f());
  const id = view.p, p = DATA.p[id], s = S.solved[id], st = $('.state'), left = lockLeft(id), f = S.fails[id];
  const inp = $('#ans'); if (inp) { inp.disabled = !!s; $('form button').disabled = !!s || !!left; if (s && inp.value !== s.a) inp.value = s.a; }
  st.className = 'state' + (s ? ' ok' : ''); st.textContent = s ? 'انحلّ. ' + (inp ? '' : s.a) : left ? `مقفول ${arNum(left)} ثانية` : f?.n ? `محاولات خاطئة: ${arNum(f.n)}` : '';
  $('#next').hidden = !(chDone(view.ch) && view.ch < DATA.ch.length - 1);
  const h = $('.hints'), n = S.hints[id] || 0, min = (Date.now() - S.open[id]) / 60000, key = [id, n, !!s, n < 2 ? Math.max(0, Math.ceil(HINT_AT[n] - min)) : 0].join();
  if (h.dataset.k !== key) {
    h.dataset.k = key; h.innerHTML = ''; p.hints.slice(0, n).forEach(t => { const q = document.createElement('p'); q.textContent = 'تلميح: ' + t; h.append(q); });
    if (!s && n < 2) { const w = Math.ceil(HINT_AT[n] - min), b = document.createElement('button'); b.type = 'button'; b.disabled = w > 0; b.textContent = w > 0 ? `تلميح بعد ${arNum(w)} د` : n ? 'افتحوا التلميح الثاني' : 'افتحوا تلميحًا'; b.onclick = () => { S.hints[id] = n + 1; commit(); }; h.append(b); }
  }
  const u = $('#unread'); u.hidden = !unread; u.textContent = arNum(unread);
  if (drawer === 'chat') drawChat(); if (drawer === 'map') openDrawer('map', true);
}
setInterval(() => { if (room && !document.body.classList.contains('still')) update(); }, 1000);

/* ---------- الأدراج ---------- */
function openDrawer(k, keep) {
  const d = $('#drawer'); drawer = k; d.hidden = !k; if (!k) return; const x = '<button class="close">إغلاق</button>';
  if (k === 'map') {
    const key = Object.keys(S.solved).length + '/' + view.ch; if (keep && d.dataset.k === key) return; d.dataset.k = key;
    d.innerHTML = `${x}<h2>الفصول</h2><ol class="chs">${DATA.ch.map((c, i) => `<li><button data-i="${i}" ${i > firstOpen() ? 'disabled' : ''} ${i === view.ch ? 'aria-current="true"' : ''}><b>${i > firstOpen() ? 'مقفل' : c.t}</b><span>${c.p.map(p => S.solved[p] ? '●' : '○').join(' ')}</span></button></li>`).join('')}</ol>`;
    d.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { view = { ch: +b.dataset.i, p: null }; openDrawer(''); renderChapter(); scrollTo(0, 0); });
  } else if (k === 'notes') {
    const done = ORDER.filter(p => S.solved[p]); d.innerHTML = `${x}<h2>دفتر الأجوبة</h2>${done.length ? `<dl>${done.map(p => `<dt>${DATA.p[p].title}</dt><dd>${esc(S.solved[p].a)}</dd>`).join('')}</dl>` : '<p class="muted">كل جواب تحلّونه ينكتب هنا. ستحتاجونه لاحقًا.</p>'}<label for="mynotes"><b>ملاحظاتي</b> <small>(لا يراها زميلك)</small></label><textarea id="mynotes" rows="9"></textarea>`;
    const nk = 'sukoon:n:' + room, t = $('#mynotes'); try { t.value = localStorage.getItem(nk) || ''; } catch {} t.oninput = () => { try { localStorage.setItem(nk, t.value); } catch {} };
  } else if (k === 'chat') {
    unread = 0; d.innerHTML = `${x}<h2>المحادثة</h2><div id="log"></div><form id="cf"><label for="cm" class="sr">رسالتك</label><input id="cm" maxlength="500" autocomplete="off" placeholder="اكتب لزميلك"><button class="primary">أرسل</button></form>`;
    $('#cf').onsubmit = e => { e.preventDefault(); const t = $('#cm').value.trim(); if (!t) return; S.chat.push({ i: Math.random().toString(36).slice(2), r: role, x: t, t: stamp() }); S.chat = S.chat.slice(-80); $('#cm').value = ''; commit(); };
    drawChat(); $('#cm').focus();
  } else {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify({ c: room, r: role, s: { solved: S.solved, hints: S.hints, open: S.open, t0: S.t0 } }))));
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
  const last = Math.max(...Object.values(S.solved).map(x => x.t)), d = Math.max(0, last - S.t0), hrs = Math.floor(d / 36e5), days = Math.floor(hrs / 24);
  el.innerHTML = `<h2>طلع الفجر</h2><div id="ev"></div><p>سكتّم حين تكلّم كل من قبلكم. المحطة رجعت صامتة.</p><ul><li>من أول لغز إلى آخر لغز: ${days ? arNum(days) + ' يوم و' : ''}${arNum(hrs % 24)} ساعة و${arNum(Math.floor(d / 6e4) % 60)} دقيقة</li><li>تلميحات: ${arNum(Object.values(S.hints).reduce((a, b) => a + b, 0))}</li><li>محاولات خاطئة: ${arNum(Object.values(S.fails).reduce((a, b) => a + b.n, 0))}</li></ul>`;
  voiceBox($('#ev'), 'v10');
}

/* ---------- البداية ---------- */
function boot() {
  const q = new URLSearchParams(location.hash.slice(1)), c = fixCode(q.get('r') || '');
  home(c ? { code: c, role: q.get('o') === 'a' ? 'a' : 'b' } : null);
}
addEventListener('hashchange', () => { if (location.hash.includes('r=')) { if (room) leave(); boot(); } });
boot();
