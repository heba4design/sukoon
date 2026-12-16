// محرك الإضاءة (WebGL). إذا ما اشتغل في جهازٍ ما، تبقى الغرفة مرسومة بالـSVG العادي.
const Gfx = (() => {
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;
uniform sampler2D A,D;uniform float T,hot,dark,pw,fade;uniform vec2 M,px;uniform vec3 amb;uniform vec4 L[8];uniform vec4 C[8];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float lu(vec2 u){return dot(texture2D(A,u).rgb,vec3(.3,.59,.11));}
float id(vec2 u){return floor(texture2D(D,u).r*25.5+.5);}
void main(){
 vec2 u=vec2(v.x,1.-v.y);float d0=texture2D(D,u).g;u+=(M-.5)*vec2(.011,.007)*(d0-.45);u=(u-.5)*.988+.5;
 vec4 m=texture2D(D,u);float z=m.g,me=id(u);vec3 a=texture2D(A,u).rgb;a*=a;
 float s=lu(u);vec3 n=normalize(vec3(s-lu(u+vec2(px.x*1.6,0.)),s-lu(u+vec2(0.,px.y*1.6)),.22));
 vec2 w=u*vec2(1200.,675.);vec3 P=vec3(w,z*260.);
 vec3 c=amb*mix(1.,.16,dark);vec3 air=vec3(0.);float lampK=dark>.9?0.:mix(1.,.5,dark);
 float fog=.55+.9*ns(w*.006+vec2(T*.05,-T*.03))*ns(w*.013-vec2(T*.04,0.));
 for(int i=0;i<8;i++){if(C[i].a<=0.)continue;
  float fl=1.-L[i].w*.09*(ns(vec2(T*(2.+L[i].w*2.),float(i)*9.))+.5*ns(vec2(T*9.,float(i)*5.)));
  vec3 q=vec3(L[i].xy,150.)-P;float r=length(q*vec3(1.,1.,.8))/L[i].z;float at=1./(1.+7.*r*r)*smoothstep(2.6,.6,r);
  float df=.34+.66*max(dot(n,normalize(q)),0.);c+=C[i].rgb*C[i].a*at*df*fl*3.1*lampK;
  float b=length(w-L[i].xy)/L[i].z;air+=C[i].rgb*C[i].a*fl*(.11*exp(-b*b*5.)+.3*exp(-b*b*70.))*fog*lampK;}
 vec2 mw=M*vec2(1200.,675.);vec3 q=vec3(mw,190.)-P;float r=length(q)/(dark>.5?330.:360.);
 float tp=(dark>.5?3.6:.5)/(1.+6.*r*r*r)*smoothstep(1.7,.2,r);c+=vec3(1.,.84,.6)*tp*(.25+.75*max(dot(n,normalize(q)),0.));
 vec3 o=a*c;
 o+=a*m.b*vec3(1.5,1.1,.7)*lampK;
 o+=air;
 float ds=0.;for(int k=0;k<3;k++){float f=float(k);vec2 g=w/(46.+f*30.)+vec2(T*(.06+.03*f)+sin(T*.2+f)*.4,-T*(.05+.04*f));vec2 ce=floor(g);vec2 o2=vec2(h(ce+f*7.),h(ce+f*13.+3.));float rr=length(fract(g)-.2-.6*o2);ds+=smoothstep(.05,.0,rr)*step(.62,h(ce+f*3.))*(.5+.5*sin(T*.8+o2.x*30.));}
 o+=ds*(air*3.+tp*vec3(.05,.04,.028)+.01);
 if(hot>.5){if(abs(me-hot)<.5){o=o*(1.5+.15*sin(T*4.))+a*vec3(.3,.2,.08);}
  else{float e=0.;for(int k=0;k<12;k++){float g=float(k)*.5236;vec2 q2=vec2(cos(g),sin(g))*px;if(abs(id(u+q2*3.)-hot)<.5)e+=.14;if(abs(id(u+q2*8.)-hot)<.5)e+=.045;}o+=vec3(1.,.72,.34)*min(e,1.)*.9;}}
 float vg=length((v-.5)*vec2(1.15,1.));o*=1.-smoothstep(.38,.86,vg)*.78;
 o*=1.12;o=(o*(2.51*o+.03))/(o*(2.43*o+.59)+.14);
 o=pow(clamp(o,0.,1.),vec3(.4545));o=mix(o,o*o*(3.-2.*o),.22);float y=dot(o,vec3(.3,.59,.11));o=mix(vec3(y),o,1.1);o+=mix(vec3(-.008,.0,.014),vec3(.014,.004,-.01),y);
 o+=(h(v*900.+fract(T)*7.)-.5)*.026;gl_FragColor=vec4(o*fade,1.);}`;
  let cv, gl, pr, U, tA, tD, cur = null, tok = 0, raf = 0, mx = .5, my = .45, tx = .5, ty = .45, hot = 0, dark = 0, q = 1, slow = 0, last = 0, born = 0;
  const cache = new Map(), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function init() {
    if (gl !== undefined) return !!gl; gl = null;
    try {
      cv = document.createElement('canvas'); cv.className = 'gl'; cv.setAttribute('aria-hidden', 'true'); const g = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) return false;
      const s = (t, c) => { const x = g.createShader(t); g.shaderSource(x, c); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; };
      pr = g.createProgram(); g.attachShader(pr, s(g.VERTEX_SHADER, VS)); g.attachShader(pr, s(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw Error('link'); g.useProgram(pr);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'p'); const l = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
      U = n => U[n] || (U[n] = g.getUniformLocation(pr, n));
      const tex = (u, f) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + u); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, f], [g.TEXTURE_MAG_FILTER, f]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; };
      tA = tex(0, g.LINEAR); tD = tex(1, g.NEAREST); g.uniform1i(U('A'), 0); g.uniform1i(U('D'), 1); gl = g;
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; cv.parentElement?.classList.remove('gl-on'); cv.remove(); });
    } catch (e) { console.warn('gfx', e); gl = null; }
    return !!gl;
  }
  const load = async (svg, w, h) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); return c; };
  const clean = c => { const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i] % 10 || a[i] && a[i] !== a[i + 4]) a[i] = 0; g.putImageData(d, 0, 0); return c; }; // حواف الأغراض المخلوطة
  async function mount(box, key, bake) {
    const t = ++tok; cur = null; hot = 0; if (!init()) return false;
    try {
      let b = cache.get(key); if (!b) { b = bake(Math.min(1920, Math.max(1280, Math.round(Math.max(box.clientWidth, 640) * Math.min(devicePixelRatio || 1, 2))))); const [x, y] = await Promise.all([load(b.art, b.w, b.h), load(b.map, b.w, b.h).then(clean)]); b = { x, y, w: b.w, h: b.h, lights: b.lights.map(l => l.map((v, i) => i === 6 ? v * b.k : v)), amb: b.amb }; cache.set(key, b); if (cache.size > 5) cache.delete(cache.keys().next().value); }
      if (t !== tok || !gl || !box.isConnected) return false;
      [[0, b.x], [1, b.y]].forEach(([u, c]) => { gl.activeTexture(gl.TEXTURE0 + u); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
      const P = new Float32Array(32), C = new Float32Array(32); b.lights.forEach((l, i) => { P.set([l[0], l[1], l[2], l[7]], i * 4); C.set([l[3], l[4], l[5], l[6]], i * 4); });
      gl.uniform4fv(U('L'), P); gl.uniform4fv(U('C'), C); gl.uniform3fv(U('amb'), b.amb); gl.uniform2f(U('px'), 1 / b.w, 1 / b.h);
      cur = box; born = performance.now(); box.prepend(cv); box.classList.add('gl-on'); draw(born); if (!raf) raf = requestAnimationFrame(loop); return true;
    } catch (e) { console.warn('gfx', e); return false; }
  }
  function draw(now) {
    const r = Math.min(devicePixelRatio || 1, 1.6) * q, w = Math.max(2, Math.min(1920, Math.round(cv.clientWidth * r))), h = Math.round(w * 9 / 16); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    mx += (tx - mx) * .12; my += (ty - my) * .12; gl.viewport(0, 0, w, h);
    gl.uniform1f(U('T'), calm ? 3 : now / 1000 % 900); gl.uniform1f(U('hot'), hot); gl.uniform1f(U('dark'), dark); gl.uniform1f(U('fade'), 1); gl.uniform2f(U('M'), mx, my); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    raf = 0; if (!cur || !gl) return; if (!cur.isConnected) { cur = null; return; }
    const dt = now - last; last = now; if (dt > 45 && dt < 400) slow++; else slow = Math.max(0, slow - .25); if (slow > 24 && q > .45) { q *= .75; slow = 0; } // يخفّف الدقة على الأجهزة الضعيفة
    if (!document.body.classList.contains('open')) draw(now); raf = requestAnimationFrame(loop);
  }
  return { mount, stop: () => { tok++; cur = null; }, mouse: (x, y) => { tx = x; ty = y; }, hover: i => hot = i, dark: d => dark = d, get on() { return !!cur; }, frame: () => cur && draw(performance.now()) };
})();
