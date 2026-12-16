// الغرفة المشتركة: رسائل مشفّرة بين الجهازين عبر خوادم MQTT عامة.
// كل شيء يُشفَّر بمفتاح مشتق من رمز الغرفة، فالخادم لا يرى المحتوى.
const Net = (() => {
  const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const enc = new TextEncoder(), dec = new TextDecoder();
  const me = Math.random().toString(36).slice(2, 10);
  let clients = [], key = null, topic = '', role = '', seen = [], peers = {}, cb = {}, beat = null, seq = 0;

  const b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s); };
  const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

  async function seal(o) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(o))));
    return b64(iv) + '.' + b64(c);
  }
  async function open(s) {
    const [i, c] = s.split('.');
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(i) }, key, un(c))));
  }
  async function send(kind, data, retain) {
    if (!key) return;
    const mine = key, t = topic;
    const msg = await seal({ id: me + ':' + (++seq), from: me, role, kind, data });
    if (mine !== key) return;
    for (const c of clients) if (c.connected) c.publish(t + (retain ? '/s/' + role : '/e'), msg, { qos: retain ? 1 : 0, retain: !!retain });
  }
  async function receive(buf) {
    const k = key; let m;
    try { m = await open(buf.toString()); } catch { return; }
    if (k !== key || m.from === me || seen.includes(m.id)) return;
    seen.push(m.id); if (seen.length > 400) seen.splice(0, 200);
    if (m.kind === 'bye') { delete peers[m.from]; status(); return; }
    if (m.kind === 'hi') {
      const isNew = !peers[m.from];
      peers[m.from] = { role: m.role, t: Date.now() };
      if (isNew) { cb.join?.(); hello(); }
      status(); return;
    }
    cb[m.kind]?.(m.data, m.role);
  }
  const hello = () => send('hi', 0);
  function live() {
    const now = Date.now();
    for (const p in peers) if (now - peers[p].t > 16000) delete peers[p];
    return Object.values(peers);
  }
  function status() { cb.status?.({ connected: clients.some(c => c.connected), peers: live() }); }

  async function join(code, r, handlers) {
    leave(); role = r; cb = handlers;
    const raw = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey', 'deriveBits']);
    const salt = enc.encode('sukoon-room-v1');
    topic = 'sukoon1/' + hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('sukoon-topic-v1'), iterations: 150000, hash: 'SHA-256' }, raw, 128));
    key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    for (const url of BROKERS) {
      const c = mqtt.connect(url, { clientId: 'skn' + me + Math.random().toString(36).slice(2, 6), keepalive: 25, reconnectPeriod: 4000, connectTimeout: 12000, clean: true });
      c.on('connect', () => { c.subscribe([topic + '/e', topic + '/s/+'], { qos: 1 }, () => { hello(); cb.join?.(); }); status(); });
      c.on('message', (_, p) => receive(p));
      c.on('close', status); c.on('error', () => {});
      clients.push(c);
    }
    beat = setInterval(() => { hello(); status(); }, 5000);
  }
  function setRole(r) { role = r; hello(); }
  function leave() {
    if (key) send('bye', 0);
    clearInterval(beat); const old = clients; clients = []; peers = {}; seen = []; cb = {};
    const k = key; key = null; setTimeout(() => old.forEach(c => c.end(true)), k ? 300 : 0);
  }
  addEventListener('pagehide', () => send('bye', 0));
  return { join, leave, setRole, event: (k, d) => send(k, d), state: s => send('state', s, true), peers: live };
})();
