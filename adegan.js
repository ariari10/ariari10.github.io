/* Adegan 3D: untaian filamen berisi objek proyek, dan monogram A yang tercetak seiring scroll.
   WebGL murni, tanpa pustaka luar. Satuan dunia = piksel CSS. */
(() => {
const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot, PI } = Math;
const jepit = (x, a, b) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const tenang = matchMedia('(prefers-reduced-motion:reduce)');
const hex = h => [1, 3, 5].map(i => (parseInt(h.substr(i, 2), 16) / 255) ** 2.2);

/* ---------- bentuk ---------- */
class Bentuk {
  constructor() { this.v = []; }
  tri(a, b, c) { this.v.push(...a, ...b, ...c); return this; }
  quad(a, b, c, d) { return this.tri(a, b, c).tri(a, c, d); }
  geser(x, y, z) { for (let i = 0; i < this.v.length; i += 8) { this.v[i] += x; this.v[i + 1] += y; this.v[i + 2] += z; } return this; }
  putarY(a) { return this.putar(0, 2, a); }
  putarX(a) { return this.putar(1, 2, a); }
  putar(p, q, a) { const c = cos(a), s = sin(a), v = this.v;
    for (let i = 0; i < v.length; i += 8) for (const o of [i, i + 3]) { const x = v[o + p], y = v[o + q]; v[o + p] = x * c - y * s; v[o + q] = x * s + y * c; } return this; }
  gabung(b) { for (const x of b.v) this.v.push(x); return this; }
}
const norm = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
const silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* permukaan parametrik f(u,v) → titik; normal dihitung numerik */
function permukaan(f, nu, nv, balik = 1) {
  const b = new Bentuk(), g = [], e = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = jepit(j / nv, .0005, .9995), p = f(u, v), a = f(u + e, v), c = f(u, v + e);
    const n = norm(silang(a.map((x, k) => x - p[k]), c.map((x, k) => x - p[k]))).map(x => x * balik);
    g.push([...p, ...n, u, v]);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; b.quad(g[k], g[k + 1], g[k + nu + 2], g[k + nu + 1]); }
  return b;
}
const bola = (r, n = 40) => permukaan((u, v) => [r * sin(v * PI) * cos(u * TAU), r * cos(v * PI), r * sin(v * PI) * sin(u * TAU)], n, n >> 1, 1);
const cincin = (R, r, n = 48, m = 12) => permukaan((u, v) => { const a = u * TAU, b = v * TAU; return [(R + r * cos(b)) * cos(a), (R + r * cos(b)) * sin(a), r * sin(b)]; }, n, m, 1);
/* garis luar 2D (berlawanan jarum jam) → lempeng dengan tepi miring */
function lempeng(o, t, bv = .03, halus = true, pusat) {
  const n = o.length, N = o.map((_, i) => { const a = o[(i + n - 1) % n], b = o[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const b = new Bentuk(), xs = o.map(p => p[0]), ys = o.map(p => p[1]), x0 = min(...xs), y0 = min(...ys), w = max(...xs) - x0, h = max(...ys) - y0;
  const P = (i, inset, z, nz) => { const [x, y] = o[i], [a, c] = N[i], k = Math.sqrt(1 - nz * nz), X = x - a * inset, Y = y - c * inset; return [X, Y, z, a * k, c * k, nz, (X - x0) / w, (Y - y0) / h]; };
  const cx = pusat ? pusat[0] : x0 + w / 2, cy = pusat ? pusat[1] : y0 + h / 2, H = t / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n;
    if (halus) b.quad(P(i, 0, -H + bv, 0), P(j, 0, -H + bv, 0), P(j, 0, H - bv, 0), P(i, 0, H - bv, 0));
    else { const l = hypot(o[j][0] - o[i][0], o[j][1] - o[i][1]), a = (o[j][1] - o[i][1]) / l, c = -(o[j][0] - o[i][0]) / l, q = (k, z) => [o[k][0], o[k][1], z, a, c, 0, 0, 0]; b.quad(q(i, -H), q(j, -H), q(j, H), q(i, H)); }
    for (const s of [1, -1]) {
      if (halus) b.quad(P(i, 0, s * (H - bv), 0), P(j, 0, s * (H - bv), 0), P(j, bv, s * H, s * .9), P(i, bv, s * H, s * .9));
      const d = halus ? bv : 0, A = P(i, d, s * H, s), B = P(j, d, s * H, s); A[3] = A[4] = B[3] = B[4] = 0;
      b.tri([cx, cy, s * H, 0, 0, s, (cx - x0) / w, (cy - y0) / h], A, B);
    } }
  return b;
}
const kotakBulat = (w, h, r, m = 8) => { const o = []; for (let c = 0; c < 4; c++) for (let i = 0; i <= m; i++) { const a = (c + i / m) * PI / 2; o.push([[1, -1, -1, 1][c] * (w / 2 - r) + r * cos(a), [1, 1, -1, -1][c] * (h / 2 - r) + r * sin(a)]); } return o; };
const balok = (w, h, d, r = .02) => lempeng(kotakBulat(w, h, max(r, .004), r > .03 ? 8 : 4), d, min(r, .02));

/* ---------- penggambar ---------- */
const VS = `attribute vec3 p,n;attribute vec2 u;uniform mat3 R;uniform vec3 T,V;uniform float S;varying vec3 o,N,W,O;varying vec2 q;
void main(){vec3 w=R*p*S;w=vec3(T.x+w.x,T.y-w.y,T.z+w.z);W=vec3(w.x-V.x*.5,V.y*.5-w.y,w.z-V.z);o=p;O=n;N=R*n;q=u;float k=V.z-w.z;
gl_Position=vec4((w.x*2./V.x-1.)*V.z,(1.-w.y*2./V.y)*V.z,(-w.z/3600.)*k,k);}`;
const FS = `#extension GL_OES_standard_derivatives:enable
precision highp float;varying vec3 o,N,W,O;varying vec2 q;uniform mat3 R;uniform vec3 C,B;uniform float L,G,M,X,K,A,Z,Q;uniform sampler2D t;
vec3 langit(vec3 r,float k){vec3 c=mix(B*.22,B*1.1+.1,smoothstep(-.8,.9,r.y));
c+=vec3(1.,.97,.92)*2.6*smoothstep(.62-k*.5,.8+k*.3,dot(r,normalize(vec3(-.35,.8,.5))))*(1.-k*.55);
c+=vec3(.85,.92,1.)*1.5*smoothstep(.07+k*.5,.0,abs(r.x-.72))*smoothstep(-.7,.1,r.y)*(1.-k*.7);
c+=vec3(1.)*.5*smoothstep(.05+k*.4,.0,abs(r.x+.86))*(1.-k*.7);return c;}
void main(){if(o.y>K)discard;vec3 E=normalize(-W),n=normalize(N),b=C;
if(Z>0.){float d=dot(n,E);if(d<0.)discard;float f=pow(1.-d,2.6);vec3 i=.5+.5*cos(6.283*(vec3(0.,.33,.67)+f*1.3+n.y*.4+n.x*.2)),r=reflect(-E,n);float s=smoothstep(.8,.93,dot(r,normalize(vec3(-.4,.75,.55))))+.35*smoothstep(.9,.97,dot(r,normalize(vec3(.55,-.6,.6))));gl_FragColor=vec4(mix(vec3(1.),i,.65)*f*.95+s+.035,min(1.,f*.35+s*.6))*Z;return;}
float kv=1.;if(Q>0.){vec2 a=abs(q-.5)*vec2(Q,1.)*2.;float r=.13*min(Q,1.);vec2 d=max(a-vec2(Q,1.)+r,0.);float l=length(d)-r,w=fwidth(l);kv=1.-smoothstep(-w,w*.3,l);if(kv<.02)discard;}float bl=1.;if(dot(n,E)<0.){bl=X>.9?.3:1.;if(K<50.){float g=L>0.?step(.5,fract((o.x+o.z)*9.)):.2;gl_FragColor=vec4(pow(C*(1.05+.35*g),vec3(1./2.2)),1.);return;}n=-n;}
if(X>.5){vec4 s=texture2D(t,vec2(q.x,1.-q.y));if(X<1.5||abs(O.z)>.95)b=pow(s.rgb,vec3(2.2))*bl;}
float ao=1.;
if(L>0.){float a=abs(O.y)>.93?(o.x+o.z)*.7:o.y,f=a/L,w=fwidth(f),d=fract(f)*2.-1.,h=(1.-smoothstep(.25,.75,w));
n=normalize(n+R*(abs(O.y)>.93?vec3(.7,0.,.7):vec3(0.,1.,0.))*d*abs(d)*.62*h);ao=1.-.34*pow(abs(d),5.)*h;}
vec3 l=normalize(vec3(-.45,.75,.6));float D=max(0.,dot(n,l)*.8+.2),F=pow(1.-max(0.,dot(n,E)),5.);
vec3 dif=b*(vec3(1.,.97,.93)*D*1.05+(B*.5+.28)*(.55+.45*n.y)+.12),r=reflect(-E,n),e=langit(r,G);
vec3 c=mix(dif+e*(.045+.5*F)*(1.-G*.6),b*e*1.15+e*F*.4,M)*ao;
c=c*(1.+c*.12)/(1.+c*.42);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.)*A*kv;}`;
class Panggung {
  constructor(cv) {
    const g = this.g = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!g || !g.getExtension('OES_standard_derivatives')) throw 0;
    this.cv = cv; const P = this.P = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) { console.error(g.getShaderInfoLog(h)); throw 0; } g.attachShader(P, h); }
    ['p', 'n', 'u'].forEach((a, i) => g.bindAttribLocation(P, i, a)); g.linkProgram(P); g.useProgram(P);
    this.U = {}; for (const u of ['R', 'T', 'V', 'S', 'C', 'B', 'L', 'G', 'M', 'X', 'K', 'A', 'Z', 'Q', 't']) this.U[u] = g.getUniformLocation(P, u);
    g.enable(g.DEPTH_TEST); [0, 1, 2].forEach(i => g.enableVertexAttribArray(i)); g.uniform1f(this.U.A, 1);
  }
  jala(b, dinamis) { const g = this.g, m = { b: g.createBuffer(), n: 0 }; if (b) this.isi(m, new Float32Array(b.v || b)); return m; }
  isi(m, a) { const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, m.b); g.bufferData(g.ARRAY_BUFFER, a, g.DYNAMIC_DRAW); m.n = a.length / 8; }
  tekstur(src, jadi) { const g = this.g, t = g.createTexture(), pasang = s => { g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, s); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); }; pasang(src); return t; }
  perbarui(t, s) { const g = this.g; g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, s); g.generateMipmap(g.TEXTURE_2D); }
  kaca(y) { const g = this.g; if (y) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); } else { g.disable(g.BLEND); g.depthMask(true); } }
  mulai(w, h, latar) { const g = this.g, d = min(devicePixelRatio || 1, 2), W = Math.round(w * d), H = Math.round(h * d); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.uniform3f(this.U.V, w, h, 1500); g.uniform3fv(this.U.B, latar); }
  gambar(m, a, R, T, S, K = 99) { if (!m.n) return; const g = this.g, U = this.U; g.bindBuffer(g.ARRAY_BUFFER, m.b); g.vertexAttribPointer(0, 3, g.FLOAT, false, 32, 0); g.vertexAttribPointer(1, 3, g.FLOAT, false, 32, 12); g.vertexAttribPointer(2, 2, g.FLOAT, false, 32, 24);
    g.uniformMatrix3fv(U.R, false, R); g.uniform3fv(U.T, T); g.uniform1f(U.S, S); g.uniform3fv(U.C, a.c); g.uniform1f(U.L, a.l || 0); g.uniform1f(U.G, a.g ?? .5); g.uniform1f(U.M, a.m || 0); g.uniform1f(U.X, a.t ? (a.rata ? +a.rata : 2) : 0); g.uniform1f(U.K, K); g.uniform1f(U.Z, a.z || 0); g.uniform1f(U.Q, a.sudut || 0); if (a.t) g.bindTexture(g.TEXTURE_2D, a.t); g.drawArrays(g.TRIANGLES, 0, m.n); }
}
/* yaw (y) dulu, lalu pitch (x), lalu roll (z); disimpan per kolom */
function rotasi(x, y, z) { const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z);
  return [e * c - f * b * d, f * c + e * b * d, -a * d, -f * a, e * a, b, e * d + f * b * c, f * d - e * b * c, a * c]; }
/* pipa sepanjang titik 2D layar (y ke bawah); keluaran langsung satuan piksel */
function pipa(pts, r, sisi = 8) { const v = [], n = pts.length, R = [];
  for (let i = 0; i < n; i++) { const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)) || 1, tx = (b[0] - a[0]) / l, ty = -(b[1] - a[1]) / l, k = hypot(tx, ty) || 1, nx = -ty / k, ny = tx / k, q = [];
    for (let s = 0; s <= sisi; s++) { const w = s / sisi * TAU, X = nx * cos(w), Y = ny * cos(w), Z = sin(w); q.push([pts[i][0] + X * r, -pts[i][1] + Y * r, (pts[i][2] || 0) + Z * r, X, Y, Z, 0, 0]); } R.push(q); }
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < sisi; s++) { const a = R[i][s], b = R[i][s + 1], c = R[i + 1][s + 1], d = R[i + 1][s]; v.push(...a, ...b, ...c, ...a, ...c, ...d); }
  return v; }
function kurva(p, m) { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)];
  for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } o.push(p[p.length - 1]); return o; }
const IDENTITAS = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const FILAMEN = hex('#ff6424');
const LANGIT = hex('#8ccdf4');
const latar = () => hex(getComputedStyle(document.documentElement).getPropertyValue('--latar').trim());

/* ---------- objek proyek: y ke atas, puncak di sekitar y = 1 ---------- */
const OBJEK = {
  vas(p) { const T = [.33, .45, .565, .6, .52, .36, .255, .27, .36], jari = y => { const f = jepit(y, 0, 1) * 8, i = min(7, f | 0), t = f - i, P = k => T[jepit(k, 0, 8)], a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
    const lebar = (u, y) => jari(y) * (1 + .05 * cos((u * 11 + y * .7) * TAU));
    const luar = permukaan((u, v) => { const y = v * 1.9 - .95, r = lebar(u, (y + .95) / 1.9); return [r * cos(u * TAU), y, -r * sin(u * TAU)]; }, 132, 60, 1);
    const dalam = permukaan((u, v) => { const y = v * 1.9 - .95, r = jari((y + .95) / 1.9) * .84; return [r * cos(u * TAU), y, r * sin(u * TAU)]; }, 90, 12, 1);
    const bibir = permukaan((u, v) => { const r = lerp(lebar(u, 1), jari(1) * .84, v); return [r * cos(u * TAU), .95, r * sin(u * TAU)]; }, 90, 1, -1);
    return { z: 1.42, puncak: .95, putar: .35, isi: [[luar.gabung(bibir), { c: hex('#e9e0b8'), l: .05, g: .55 }], [dalam, { c: hex('#8f8a6c'), g: 1 }]] }; },
  pin() { const b = lempeng(kotakBulat(1.6, 1.6, .16), .24, .05), putih = lempeng(kotakBulat(1.38, 1.38, .06), .03, .01).geser(0, 0, .125), logam = new Bentuk();
    for (let i = 0; i < 6; i++) { const x = -.5 + i * .2; if (i === 1 || i === 2 || i === 4) logam.gabung(balok(.1, 1.1, .05, .01).geser(x, 0, .14)); else for (let k = 0; k < 4; k++) logam.gabung(lempeng([[-.06, -.1], [.06, -.1], [.06, .1]], .05, 0, false).geser(x, -.42 + k * .28, .14)); }
    return { z: .95, puncak: .8, isi: [[b, { c: hex('#d9dde3'), m: 1, g: .22 }], [putih, { c: hex('#f7f8fa'), g: .3 }], [logam, { c: hex('#9aa3b0'), m: 1, g: .3 }]] }; },
  bola() { const jahit = new Bentuk(), kulit = bola(.92, 64); for (const d of [-.07, 0, .07]) jahit.gabung(cincin(.918 * Math.sqrt(1 - d * d), .014, 72, 6).geser(0, 0, d));
    for (let i = 0; i < 64; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / 64 * TAU; jahit.gabung(balok(.02, .02, .1, .008).geser(0, .93, s * .115).putar(0, 1, a)); }
    jahit.putar(0, 1, .2).putarY(.75).putar(0, 1, .4); return { z: .92, puncak: .92, isi: [[kulit, { c: hex('#f6f7f2'), g: .3 }], [jahit, { c: hex('#0c8a4b'), g: .5 }]] }; },
  kartu(p) { const o = kotakBulat(1.3, 1.8, .12), b = lempeng(o, .07, .015), foto = { c: hex('#1c3fd0'), g: .22 };
    const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const s = min(im.width, im.height * 1.3 / 1.8); c.getContext('2d').drawImage(im, (im.width - s) / 2, 0, s, s * 1.8 / 1.3, 0, 0, 512, 512); foto.t = p.tekstur(c); foto.c = [1, 1, 1]; bangun(); }; im.src = '/img/ari-maulana-potret.jpg';
    return { z: 1.22, puncak: .9, goyang: .42, isi: [[b, foto], [cincin(.1, .028, 24, 8).geser(0, .93, 0), { c: hex('#d9dde3'), m: 1, g: .2 }]] }; },
  kapal(p) { return { z: 1.5, puncak: .2, isi: [], muat: isi => muatKapal(p, 'kapal-mini', () => bangun(), isi, true) }; },
  katalog(p) { const isi = [], n = 4, nm = ['artha-payday', 'artha-inlite', 'artha-sericite', 'artha-kirin'], w = .52; let x = -n * w * .5 * cos(.62), z = 0; for (let i = 0; i < n; i++) { const a = i % 2 ? .62 : -.62; isi.push([balok(w, 1.1, .025, .006).putarY(a).geser(x + w / 2 * cos(a), 0, z + w / 2 * sin(a) + .15), foto(p, nm[i], 256, 512, () => bangun())]); x += w * cos(a); z += w * sin(a); }
    return { z: 1.02, puncak: .55, isi }; },
  obrolan() { const o = kotakBulat(1.75, 1.25, .4, 12), i = o.findIndex(p => p[1] < -.62 && p[0] > -.3); o.splice(i, 0, [-.52, -.62], [-.62, -.92], [-.2, -.625]);
    const hati = []; for (let k = 0; k < 48; k++) { const t = -k / 48 * TAU; hati.push([.026 * 16 * sin(t) ** 3, .026 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) + .05]); }
    return { z: .95, puncak: .62, isi: [[lempeng(o, .42, .1), { c: hex('#ffc93d'), l: .04, g: .5 }], [lempeng(hati, .22, .06).geser(0, 0, .22), { c: hex('#ff3f5e'), g: .25 }]] }; },
};
let bangun = () => {};

/* ---------- untaian ---------- */
function untaian() {
  const kotak = document.getElementById('untai'), cv = kotak && kotak.querySelector('canvas'); if (!cv) return;
  let P; try { P = new Panggung(cv); } catch (e) { return; }
  kotak.classList.add('hidup');
  const li = [...kotak.querySelectorAll('li')], O = li.map((el, i) => { const a = el.firstElementChild, d = OBJEK[a.dataset.o](P), isi = d.isi.map(([b, m]) => [P.jala(b), m]); if (d.muat) d.muat(isi); return { ...d, a, el, i, isi, x: 0, y: 0, px: 0, py: 0, yaw: 0, vy: 0 }; });
  const G = gelembung(P, innerWidth < 760 ? 9 : 16), tali = [], mTali = P.jala(), pendek = O.map(() => P.jala()); let W, H, u, latarK, tampak = true, jalan = 0, tarik = null, kur = { x: -999, y: -999, v: 0 }, t0 = 0, diam = 0;
  function tata() {
    const r = kotak.getBoundingClientRect(); W = r.width; H = r.height; tali.length = 0; const dua = W < 760, baris = dua ? [O.slice(0, 4), O.slice(4)] : [O];
    u = dua ? min(W / 8.6, H / 11) : min(W / 17.5, H / 6.6, 96);
    baris.forEach((os, b) => { const n = os.length, N = n * 5 + 1, y0 = dua ? 78 + b * u * 5 : H * .1, y1 = y0 + (b ? 24 : -16), x0 = -50, x1 = W + 50, rapat = dua ? 1.018 : 1.03, ps = [];
      for (let k = 0; k < N; k++) { const t = k / (N - 1); ps.push({ x: lerp(x0, x1, t), y: lerp(y0, y1, t) - (tenang.matches ? 0 : 90 + 260 * sin(t * PI)), tetap: !k || k === N - 1, y1: lerp(y0, y1, t) }); }
      for (const p of ps) { p.px = p.x; p.py = p.y; if (p.tetap) p.y = p.py = p.y1; }
      const T = { ps, d: (x1 - x0) * rapat / (N - 1) }; tali.push(T);
      os.forEach((o, j) => { const tx = dua ? (j + .5) / n * W : lerp(.075, .925, j / (n - 1)) * W; o.tali = T; o.k = jepit(Math.round((tx - x0) / (x1 - x0) * (N - 1)), 1, N - 2); o.s = u * o.z; o.panjang = u * (dua ? [.55, .8, .5, .35, .5, .7, .5][o.i] : [.7, 1.3, .7, .5, .8, 1.25, .7][o.i]); o.L = o.panjang + o.s * o.puncak; const q = ps[o.k]; o.x = o.px = q.x; o.y = o.py = q.y + o.L; o.yaw = o.dasar = [.5, .3, .38, 0, -.42, .3, -.5][o.i]; }); });
    latarK = LANGIT; G.ukur(W, H);
  }
  function langkah() {
    for (const { ps } of tali) for (const p of ps) if (!p.tetap) { const vx = (p.x - p.px) * .975, vy = (p.y - p.py) * .975; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + .35; }
    for (const o of O) { if (o === tarik) { o.px = o.x; o.py = o.y; o.x = lerp(o.x, kur.x - o.gx, .35); o.y = lerp(o.y, kur.y - o.gy, .35); continue; } const vx = (o.x - o.px) * .982, vy = (o.y - o.py) * .982; o.px = o.x; o.py = o.y; o.x += vx; o.y += vy + .5; }
    for (let k = 0; k < 26; k++) {
      for (const { ps, d } of tali) for (let i = 1; i < ps.length; i++) { const a = ps[i - 1], b = ps[i], x = b.x - a.x, y = b.y - a.y, l = hypot(x, y) || 1, e = (l - d) / l, wa = a.tetap ? 0 : 1, wb = b.tetap ? 0 : 1, s = wa + wb || 1; a.x += x * e * wa / s; a.y += y * e * wa / s; b.x -= x * e * wb / s; b.y -= y * e * wb / s; }
      for (const o of O) { const q = o.tali.ps[o.k], x = o.x - q.x, y = o.y - q.y, l = hypot(x, y) || 1, e = (l - o.L) / l, w = o === tarik ? 0 : .82, z = o === tarik ? .5 : .18; q.x += x * e * z; q.y += y * e * z; o.x -= x * e * w; o.y -= y * e * w; }
    }
    if (tarik) { const o = tarik, q = o.tali.ps[o.k], x = o.x - q.x, y = o.y - q.y, l = hypot(x, y); if (l > o.L * 1.25) { o.x = q.x + x / l * o.L * 1.25; o.y = q.y + y / l * o.L * 1.25; } }
  }
  function lukis(t) {
    P.mulai(W, H, latarK); const v = []; for (const T of tali) for (const x of pipa(kurva(T.ps.map(p => [p.x, p.y]), 4), u * .062, 10)) v.push(x); P.isi(mTali, new Float32Array(v)); const m = { c: FILAMEN, g: .28 }; P.gambar(mTali, m, IDENTITAS, [0, 0, 0], 1);
    for (const o of O) {
      const q = o.tali.ps[o.k], x = o.x - q.x, y = o.y - q.y, l = hypot(x, y) || 1, nx = x / l, ny = y / l, miring = Math.atan2(x, y);
      const ax = o.x - nx * o.s * o.puncak, ay = o.y - ny * o.s * o.puncak, r = u * .13, pt = [];
      for (let i = 0; i <= 14; i++) { const w = -PI / 2 - i / 14 * TAU * .97; pt.push([q.x + cos(w + PI) * r, q.y + sin(w + PI) * r, u * .05 * cos(w * .5)]); }
      pt.push([q.x + nx * r * 1.5, q.y + ny * r * 1.5, 0], [ax + nx * u * .1, ay + ny * u * .1, 0]); P.isi(pendek[o.i], new Float32Array(pipa(pt, u * .032, 7))); P.gambar(pendek[o.i], m, IDENTITAS, [0, 0, 0], 1);
      const g = tenang.matches ? 0 : sin(t * .0007 + o.i * 1.7) * (o.putar ? 0 : .2), R = rotasi(.16, o.yaw + g, miring); for (const [j, a] of o.isi) P.gambar(j, a, R, [o.x, o.y, 0], o.s);
      const w = o.s * 1.9; o.a.style.cssText = `width:${w}px;height:${w}px;transform:translate(${o.x - w / 2}px,${o.y - w / 2}px)`;
    }
    G.gambar(t, kur.x, kur.y, !tenang.matches);
  }
  function bingkai(t) { jalan = 0; if (!tali.length) return; const dt = min(40, t - (t0 || t)); t0 = t; diam += dt; for (sisa = min(sisa + dt, 50); sisa >= 8; sisa -= 8) langkah();
    for (const o of O) { if (tarik !== o) { const dx = kur.x - o.x, dy = kur.y - o.y; if (hypot(dx, dy) < o.s * 1.3) { o.vy += kur.v * .0009; o.px -= kur.v * .012; } } o.vy *= .955; if (o.putar && !tenang.matches) o.yaw += o.putar * dt / 1000; else if (!o.putar) o.yaw += (o.dasar - o.yaw) * .025; o.yaw += o.vy; }
    kur.v *= .8; lukis(t); if (tampak && !document.hidden && (!tenang.matches || diam < 2500)) minta(); else t0 = 0; }
  let sisa = 0; const minta = () => { jalan ||= requestAnimationFrame(bingkai); }, bangunkan = () => { diam = 0; minta(); };
  bangun = () => bangunkan();
  const mulai = () => { tata(); if (tenang.matches) for (let i = 0; i < 700; i++) langkah(); bangunkan(); };
  let lw = 0, lh = 0; new ResizeObserver(() => { const r = kotak.getBoundingClientRect(); if (abs(r.width - lw) > 1 || abs(r.height - lh) > 90) { lw = r.width; lh = r.height; mulai(); } }).observe(kotak);
  new IntersectionObserver(e => { tampak = e[0].isIntersecting; if (tampak) bangunkan(); }).observe(kotak); document.addEventListener('visibilitychange', bangunkan);
  const pos = e => { const r = kotak.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  kotak.addEventListener('pointermove', e => { const [x, y] = pos(e); if (kur.x > -900) kur.v = jepit(x - kur.x, -60, 60); kur.x = x; kur.y = y; if (!tenang.matches && e.pointerType === 'mouse') kotak.parentNode.style.setProperty('--geser', (x / W - .5).toFixed(3)); if (tarik) { tarik.jauh += abs(e.movementX) + abs(e.movementY); } bangunkan(); });
  kotak.addEventListener('pointerdown', e => { if (!e.target.closest('a')) { G.pecah(...pos(e)); bangunkan(); } }); kotak.addEventListener('pointerleave', () => { kur.x = kur.y = -999; });
  for (const o of O) { o.a.draggable = false;
    o.a.addEventListener('pointerdown', e => { if (e.button) return; const [x, y] = pos(e); kur.x = x; kur.y = y; o.gx = x - o.x; o.gy = y - o.y; o.jauh = 0; o.y0 = o.y; tarik = o; o.a.setPointerCapture(e.pointerId); kotak.classList.add('tarik'); bangunkan(); });
    const lepas = e => { if (tarik === o) { tarik = null; if (e.type === 'pointerup' && o.y - o.y0 > u * .75) { const j = o.jauh; o.jauh = 0; setTimeout(() => { o.jauh = 0; o.a.click(); }, 160); o.jauh = j; } } kotak.classList.remove('tarik'); bangunkan(); }; o.a.addEventListener('pointerup', lepas); o.a.addEventListener('pointercancel', lepas);
    o.a.addEventListener('click', e => { if (o.jauh > 8 && e.detail) e.preventDefault(); o.jauh = 0; });
    o.a.addEventListener('focus', () => { o.vy += .09; bangunkan(); }); }
}


/* ---------- gelembung kaca, dari motif gelembung di portfolio ---------- */
function gelembung(P, n, benih = 1) {
  const j = P.jala(bola(1, 32)), a = []; let W = 0, H = 0; const acak = i => { const x = sin(i * 127.1 + benih * 311.7) * 43758.5; return x - Math.floor(x); };
  const lahir = (b, i, awal) => { b.x = acak(i) * W; b.r = (.18 + acak(i + 40) ** 2 * .82) * min(W, H) * .075; b.y = awal ? acak(i + 80) * H : H + b.r * 2; b.z = acak(i + 9) * 260 - 190; b.v = .16 + acak(i + 21) * .3; b.vx = 0; b.k = awal ? 1 : 0; b.mati = 0; };
  return { ukur(w, h) { if (abs(w - W) < 2 && abs(h - H) < 90) return; W = w; H = h; for (let i = 0; i < n; i++) lahir(a[i] ||= {}, i, true); },
    pecah(x, y) { const b = a.find(b => !b.mati && hypot(b.x - x, b.y - y) < b.r * 1.15); if (b) b.mati = 1; return !!b; },
    gambar(t, kx, ky, gerak) { P.kaca(true); a.forEach((b, i) => { if (gerak) { const dx = b.x - kx, dy = b.y - ky, d = hypot(dx, dy) || 1; if (d < 170) { b.vx += dx / d * .07; b.y += dy / d * .8; } b.vx *= .97; b.x += b.vx + sin(t * .0005 + i * 2) * .16; b.y -= b.v; b.k = min(1, b.k + .02); if (b.mati) { b.mati += .16; if (b.mati > 2) lahir(b, i + (t | 0) % 97, false); } if (b.y < -b.r * 2) lahir(b, i, false); }
      P.gambar(j, { c: [1, 1, 1], z: b.mati ? max(.01, 2 - b.mati) : 1 }, IDENTITAS, [b.x, b.y, b.z], b.r * b.k * (b.mati ? .9 + b.mati * .25 : 1)); }); P.kaca(false); } };
}
/* gambar untuk tekstur, dipasang begitu selesai dimuat */
function foto(P, nama, w, h, siap) { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,1)'; x.fillRect(0, 0, 4, 4); const m = { c: [1, 1, 1], g: .95, rata: 1, t: P.tekstur(c) }, im = new Image(); let kedua = false;
  im.onload = () => { c.width = w; c.height = h; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); P.g.deleteTexture(m.t); m.t = P.tekstur(c); siap(); }; im.onerror = () => { if (!kedua) { kedua = true; im.src = `/img/${nama}.jpg`; } }; im.src = `/img/${nama}-${w > 512 ? 1200 : 480}.avif`; return m; }
/* kapal SRC: simpul int16, uv uint16, indeks uint16, normal int8. Haluan ke -z, atau ke kanan bila samping */
const BAGIAN_KAPAL = { 'kapal-mini': [[0, 0, 9000], [1, 9000, 480], [2, 9480, 1041], [3, 10521, 16761]], kapal: [[0, 0, 45000], [1, 45000, 1500], [2, 46500, 4500], [3, 51000, 21108], [4, 72108, 900], [5, 73008, 900]] };
const BAHAN_KAPAL = [{ c: [1, 1, 1], g: .3, rata: .7 }, { c: hex('#25232b'), g: .05 }, { c: hex('#9aa3ab'), m: 1, g: .3 }, { c: hex('#221e28'), g: .45 }, { c: hex('#d0241c'), g: .4 }, { c: hex('#d9fffb'), g: .3 }];
function muatKapal(P, nama, siap, isi = [], samping = false) {
  const badan = { ...BAHAN_KAPAL[0], c: hex('#5f5f63') }, im = new Image();
  im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); badan.t = P.tekstur(c); badan.c = [1, 1, 1]; siap(); }; im.src = `/kapal/${nama}.webp`;
  fetch(`/kapal/${nama}.bin`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => { const [n, m] = new Uint32Array(b, 0, 2), p = new Int16Array(b, 8, n * 3), u = new Uint16Array(b, 8 + n * 6, n * 2), k = new Uint16Array(b, 8 + n * 10, m), q = new Int8Array(b, 8 + n * 10 + m * 2, n * 3);
    for (const [g, a, l] of BAGIAN_KAPAL[nama]) { const v = new Float32Array(l * 8); for (let i = 0; i < l; i++) { const j = k[a + i], x = [p[j * 3] / 32767, p[j * 3 + 1] / 32767, p[j * 3 + 2] / 32767], y = [q[j * 3] / 127, q[j * 3 + 1] / 127, q[j * 3 + 2] / 127]; v.set(samping ? [-x[2], x[1], x[0], -y[2], y[1], y[0]] : [...x, ...y], i * 8); v[i * 8 + 6] = u[j * 2] / 65535; v[i * 8 + 7] = u[j * 2 + 1] / 65535; } isi.push([P.jala(v), g ? BAHAN_KAPAL[g] : badan]); } siap(); }).catch(e => console.error('kapal', e));
  return isi;
}
const spw = (x, e) => Math.sign(x) * abs(x) ** e;

/* ---------- adegan per klien. s = { W, H, x, y, mx, my, vy, yaw, tekan } ---------- */
const ADEGAN = {
  /* poster melingkar seperti tribun, diputar dengan geseran atau pukulan bola */
  cincin(P, s, siap) {
    const d = s.cv.dataset, nm = d.gambar.split(' '), n = nm.length, rs = +d.rasio, busur = TAU / n / 1.07, hh = busur / rs / 2;
    const k = nm.map((g, i) => { const a0 = i / n * TAU - busur / 2; return [P.jala(permukaan((u, v) => { const a = a0 + u * busur; return [sin(a), (v * 2 - 1) * hh, cos(a)]; }, 14, 1, 1)), Object.assign(foto(P, g, rs > 1 ? 1024 : 512, rs > 1 ? 1024 : 512, siap), { sudut: rs })]; });
    let pukul = 0, by = 0, bv = 0, bx = 0; const B = d.bola ? OBJEK.bola().isi.map(([b, m]) => [P.jala(b), m]) : []; const KP = d.kapal ? muatKapal(P, 'kapal', siap) : []; s.vy = tenang.matches ? 0 : .03;
    return { geser(dx) { s.yaw += dx * .0022; s.vy = dx * .0022; }, ketuk() { s.vy += d.bola ? .075 : .04; bv = -15; pukul = 1; },
      gambar(t, gerak) { const { W, H } = s, hp = W < 760, h = min(H * (hp ? .3 : .42), W * (hp ? .62 : .34) / (rs > 1 ? 1.25 : 1)), S = h / 2 / hh; if (gerak) { if (!s.tekan) { s.yaw += s.vy; s.vy += ((tenang.matches ? 0 : .0011) - s.vy) * .025; } bv += .9; by = min(0, by + bv); if (by === 0) bv = bv > 3 ? -bv * .5 : 0; bx += s.vy * 3 + .004; }
        const R = rotasi(.085 + s.my * .05, s.yaw, s.mx * -.012), T = [W * .5, H * (hp ? .29 : .4), -S * .97]; for (const [j, m] of k) P.gambar(j, m, R, T, S);
        if (KP.length) { const Q = rotasi(.24 + s.my * .08, s.yaw * 1.6 + 2.2, 0), S2 = min(W * (hp ? .36 : .155), H * .28); for (const [j, m] of KP) P.gambar(j, m, Q, [W * (hp ? .5 : .735), H * (hp ? .5 : .74) + sin(t * .0012) * 5, 160], S2); }
        const r = min(H * .085, 64); if (B.length) { const Q = rotasi(.3, bx, .4 + by * .01); for (const [j, m] of B) P.gambar(j, m, Q, [W * (hp ? .83 : .82), H * (hp ? .47 : .7) + by, 130], r); } } };
  },
  /* logo SHPS sebagai lapisan batu yang bisa dipisah */
  strata(P, s) {
    const q = Math.SQRT1_2, D = [['#b08080', -109, 106, 94], ['#c9a06e', -12, 103, 48], ['#8a4726', -107, 105, 0], ['#90907f', -108, 104, -47], ['#6c662a', -107, -33, -94]], seg = [[-98, 53, 1], [-52, 53, 1], [7, -99, -1], [53, -100, -1], [98, -98, -1]];
    const b = D.map(([c, a, z, v], i) => { const o = [], n = 14; for (let k = 0; k <= n; k++) o.push([lerp(a, z, k / n), v - 13 + sin(k * 2.3 + i) * 1.3]); for (let k = n; k >= 0; k--) o.push([lerp(a, z, k / n), v + 13 + sin(k * 1.9 + i * 3) * 1.3]);
      return { j: P.jala(lempeng(o.map(([u, w]) => [(u + w) * q / 110, (w - u) * q / 110]), .4, .025)), m: { c: hex(c), l: .058, g: .85 }, z: (2 - i) * .34, v: (2 - i) * .13, w: 0 }; });
    seg.forEach(([u, v, h], i) => { const X = (u + v) * q / 110, Y = (v - u) * q / 110; b.push({ j: P.jala(lempeng(h > 0 ? [[X - .15, Y - .07], [X + .15, Y - .07], [X, Y + .08]] : [[X - .15, Y + .07], [X, Y - .08], [X + .15, Y + .07]], .4, .012)), m: { c: hex('#d08a26'), l: .058, g: .7 }, z: h > 0 ? 1.05 : -1.05, v: h * .16, w: i * .02 }); });
    let e = tenang.matches ? 0 : 3.2; return { gambar(t, gerak) { const { W, H } = s, hp = W < 760, S = min(W * (hp ? .27 : .16), H * (hp ? .16 : .235)), x = W * (hp ? .5 : .7), y = H * (hp ? .29 : .4), dekat = hypot(s.x - x, s.y - y) < S * 1.35 || s.tekan;
      if (gerak) { e += ((dekat ? 1.15 : 0) - e) * .055; if (!s.tekan) { s.yaw += s.vy; s.vy *= .95; s.yaw += (0 - s.yaw) * .02; } }
      const R = rotasi(.14 + s.my * .2, s.yaw - .38 + s.mx * .35, 0); for (const p of b) { const o = [p.v * e * q, p.v * e * q + sin(t * .0006 + p.z * 3) * .012, p.z * e]; P.gambar(p.j, p.m, R, tempat(R, o, S, x, y), S); } } };
  },
  /* katalog promo yang bisa dilipat */
  lipat(P, s, siap) {
    const nm = s.cv.dataset.gambar.split(' '), j = P.jala(balok(1, 1, .02, .05)), pn = nm.map(g => foto(P, g, 512, 512, siap)); let a = tenang.matches ? .95 : 1.5, tj = .95;
    return { geser(dx) { tj = jepit(tj - dx * .004, .12, 1.48); }, ketuk() { tj = tj > .6 ? .3 : 1.15; }, gambar(t, gerak) { const { W, H } = s, hp = W < 760, S = min(W * (hp ? .235 : .145), H * (hp ? .2 : .32)), n = pn.length; if (gerak) a += (tj - a) * .09; const y0 = -.1 + s.mx * .28, px = .16 + s.my * .16, th = a + (tenang.matches ? 0 : sin(t * .0009) * .035);
        const R = rotasi(px, y0, -.05), ps = []; let x = 0, z = 0; for (let i = 0; i < n; i++) { const w = i % 2 ? th : -th, cx = cos(w), cz = -sin(w); ps.push([x + cx / 2, z + cz / 2, w]); x += cx; z += cz; }
        const X = W * (hp ? .5 : lerp(.56, .68, jepit(a / .95, 0, 1))), Y = H * (hp ? .28 : .37); ps.forEach(([px1, pz, w], i) => P.gambar(j, pn[i], rotasi(px, y0 + w, -.05), tempat(R, [px1 - x / 2, 0, pz], S, X, Y), S)); } };
  },
  /* es krim yang bisa digigit */
  es(P, s) {
    const badan = (k, e1, e2) => permukaan((u, v) => { const f = u * TAU, r = max(1e-4, sin(v * PI)) ** e1; return [.56 * k * r * spw(cos(f), e2), (1.02 + (k - 1) * .5) * spw(cos(v * PI), e1), .3 * k * r * spw(sin(f), e2)]; }, 72, 48, 1), kacang = new Bentuk();
    for (let i = 0; i < 90; i++) { const u = (i * .618) % 1, v = .1 + .8 * ((i * .7548) % 1), f = u * TAU, r = sin(v * PI) ** .5; kacang.gabung(balok(.05, .035, .035, .012).putar(0, 1, i).putarY(-f).geser(.565 * r * spw(cos(f), .62), 1.02 * spw(cos(v * PI), .5), .305 * r * spw(sin(f), .62))); }
    const jl = P.jala(badan(1, .5, .62)), jd = P.jala(badan(.89, .5, .62)), jk = P.jala(kacang), jt = P.jala(balok(.2, .95, .07, .09).geser(0, -1.3, 0));
    const o = []; for (let i = 0; i < 80; i++) { const f = i / 80 * TAU, r = .7 + .3 * cos(f * 5); o.push([r * cos(f), r * sin(f)]); } const bunga = P.jala(lempeng(o, .22, .07)), pusat = P.jala(permukaan((u, v) => [.3 * sin(v * PI) * cos(u * TAU), .3 * cos(v * PI), .14 + .13 * sin(v * PI) * sin(u * TAU)], 24, 12, 1));
    const rasa = ['#b9db86', '#cfe06a', '#a98bc9'], tk = [9, .52, .12, -.3, -.72]; let g = 0, r = 0, K = 1.1, goyang = 0; const letak = [[-1.5, .75, -.6, .34, '#fffbea'], [1.45, .9, -.3, .27, '#ff9fc6'], [1.3, -.75, .5, .36, '#fffbea'], [-1.25, -.7, .35, .24, '#ffe04a'], [-2.1, .05, -1, .2, '#ff9fc6'], [2.1, .1, -1, .22, '#ffe04a']];
    return { ketuk() { g++; goyang = 1; if (g >= tk.length) { g = 0; r = (r + 1) % 3; K = 1.1; } }, geser(dx) { s.yaw += dx * .01; s.vy = dx * .01; }, gambar(t, gerak) { const { W, H } = s, hp = W < 760, S = min(W * (hp ? .2 : .13), H * (hp ? .145 : .24)), x = W * (hp ? .5 : .7), y = H * (hp ? .26 : .37);
      if (gerak) { K += (min(1.1, tk[g]) - K) * .28; goyang *= .9; if (!s.tekan) { s.yaw += s.vy; s.vy += ((tenang.matches ? 0 : .006) - s.vy) * .04; } } const R = rotasi(.42 + s.my * .2, s.yaw + .4, -.2 + s.mx * .12 + sin(t * .03) * goyang * .06), T = [x, y, 0], k = g ? K : 99, C = { c: hex(rasa[r]), g: .7 };
      P.gambar(jl, { c: hex('#4a2214'), g: .22 }, R, T, S, k); if (g) P.gambar(jd, C, R, T, S, k); P.gambar(jk, { c: hex('#c98f4c'), g: .6 }, R, T, S, k); P.gambar(jt, { c: hex('#dcb27a'), l: .03, g: .8 }, R, T, S);
      letak.forEach(([a, b, c, q, w], i) => { const gx = s.mx * c * -30, A = rotasi(.2 + s.my * .3, sin(t * .0006 + i) * .5 + s.mx * .4, (tenang.matches ? 0 : t * .00025) * (i % 2 ? 1 : -1) + i), Q = [x + a * S * (hp ? .95 : 1.25) + gx, y - b * S * 1.2 + sin(t * .0009 + i * 2) * 7, c * 120]; P.gambar(bunga, { c: hex(w), g: .5 }, A, Q, S * q); P.gambar(pusat, { c: hex(i % 3 ? '#ff8a1e' : '#ffc928'), g: .4 }, A, Q, S * q); }); } };
  },
  /* kaus bernoda: nodanya benar-benar bisa digosok */
  kaus(P, s) {
    const o = [[.24, .8], [.12, .7], [0, .67], [-.12, .7], [-.24, .8], [-.5, .74], [-1.02, .32], [-.8, .02], [-.52, .1], [-.53, -.3], [-.55, -.85], [-.2, -.88], [.2, -.88], [.55, -.85], [.53, -.3], [.52, .1], [.8, .02], [1.02, .32], [.5, .74]], hal = []; o.forEach((p, i) => { const b = o[(i + 1) % o.length]; for (let k = 0; k < 4; k++) hal.push([lerp(p[0], b[0], k / 4), lerp(p[1], b[1], k / 4)]); });
    const j = P.jala(lempeng(hal, .16, .045, true, [0, .36])), c = document.createElement('canvas'), n = document.createElement('canvas'); c.width = c.height = n.width = n.height = 512; const x = c.getContext('2d'), y = n.getContext('2d', { willReadFrequently: true }), U = X => (X + 1.02) / 2.04 * 512, Vv = Y => (.8 - Y) / 1.68 * 512; let kotor = true, sisa = 1, selesai = 0, gel = 0, hitung = 0, lama = null;
    const noda = () => { gel++; y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, 512, 512); const w = ['#9a6d45', '#b4534a', '#7f8c45', '#d19a48']; for (let i = 0; i < 4; i++) { const a = sin(i * 9.1 + gel * 3.7), b = sin(i * 5.3 + gel * 7.9), X = U(a * .34), Y = Vv(-.1 + b * .5); y.fillStyle = w[(i + gel) % 4]; for (let k = 0; k < 11; k++) { const f = k * 2.4, r = 9 + 17 * abs(sin(k * 3.1 + i)); y.beginPath(); y.ellipse(X + cos(f) * r * 1.15, Y + sin(f) * r, r, r * .85, f, 0, TAU); y.fill(); } } y.globalAlpha = 1; sisa = 1; kotor = true; }; noda();
    const lukis = () => { x.fillStyle = '#fdfdff'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#d5dcec'; x.lineWidth = 7; x.beginPath(); x.moveTo(U(-.25), Vv(.8)); x.quadraticCurveTo(U(0), Vv(.52), U(.25), Vv(.8)); x.stroke(); x.lineWidth = 3; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(U(k * .5), Vv(.74)); x.quadraticCurveTo(U(k * .42), Vv(.4), U(k * .52), Vv(.08)); x.stroke(); x.beginPath(); x.moveTo(U(k * .97), Vv(.27)); x.lineTo(U(k * .76), Vv(-.02)); x.stroke(); } x.beginPath(); x.moveTo(U(-.55), Vv(-.79)); x.lineTo(U(.55), Vv(-.79)); x.stroke(); x.drawImage(n, 0, 0); };
    lukis(); const m = { c: [1, 1, 1], g: .9, rata: 1, t: P.tekstur(c) }, B = gelembung(P, 14, 5); let X = 0, Y = 0, S = 1, yw = 0;
    return { gosok(px, py) { const u = ((px - X) / S / cos(yw) + 1.02) / 2.04 * 512, v = (.8 - (Y - py) / S / .98) / 1.68 * 512; y.globalCompositeOperation = 'destination-out'; y.lineCap = 'round'; y.lineWidth = 58; y.beginPath(); y.moveTo(...(lama || [u, v])); y.lineTo(u, v + .1); y.stroke(); lama = [u, v]; kotor = true;
        if (++hitung % 8 === 0 && !selesai) { const d = y.getImageData(0, 0, 512, 512).data; let q = 0; for (let i = 3; i < d.length; i += 64) if (d[i] > 90) q++; if (sisa === 1) sisa = max(q, 1); if (q < 45) selesai = performance.now(); } }, lepas() { lama = null; }, ketuk(px, py) { B.pecah(px, py); },
      gambar(t, gerak) { const { W, H } = s, hp = W < 760; S = min(W * (hp ? .36 : .2), H * (hp ? .22 : .36)); X = W * (hp ? .5 : .7); Y = H * (hp ? .28 : .38); if (selesai && performance.now() - selesai > 2600) { selesai = 0; noda(); } if (kotor) { lukis(); P.perbarui(m.t, c); kotor = false; }
        yw = s.mx * .25 - .12; const p = selesai ? sin(min(1, (performance.now() - selesai) / 900) * PI) * .12 : 0; P.gambar(j, m, rotasi(.1 + s.my * .12, yw + (selesai ? sin((performance.now() - selesai) / 2600 * PI) ** 2 * .5 : 0), sin(t * .0008) * .03), [X, Y, 0], S * (1 + p)); B.ukur(W, H); B.gambar(t, s.x, s.y, gerak); } };
  },
  /* roll-on: tutup terangkat, bola berputar, varian berganti */
  botol(P, s) {
    const putar = (r, y0, y1, nv = 40) => permukaan((u, v) => { const R = r(v, u); return [R * cos(u * TAU), lerp(y0, y1, v), -R * sin(u * TAU)]; }, 72, nv, 1), pil = (v, a, b) => { const k = min(v / a, 1), l = min((1 - v) / b, 1); return Math.sqrt(max(0, 1 - (1 - k) ** 2)) * Math.sqrt(max(0, 1 - (1 - l) ** 2)); };
    const badan = P.jala(putar(v => .46 * (.8 + .2 * pil(v, .12, .2)) * (v < .02 ? v / .02 : 1) * (1 - .1 * sin(v * PI)) * (v > .985 ? (1 - v) / .015 * .3 + .7 : 1), -1.05, .22)), pita = P.jala(putar(() => .437, -.72, -.12, 8)), leher = P.jala(putar(v => v > .98 ? .2 : .32, .2, .36, 12)), tutup = P.jala(putar((v, u) => .43 * (v < .01 ? .96 : 1) * (.02 + .98 * Math.sqrt(max(0, 1 - max(0, (v - .72) / .28) ** 2.4))) + (v < .7 ? .008 * cos(u * TAU * 36) : 0), .24, 1.02)), rol = P.jala(bola(.29, 48)), alur = P.jala(cincin(.291, .008, 48, 6));
    const vr = [['#10131c', '#17409e', '#2f7bff'], ['#f7f8fc', '#ff8fb8', '#ff3f86'], ['#10131c', '#14532d', '#3ccf6a'], ['#f7f8fc', '#ffb27a', '#ff7a2e'], ['#10131c', '#5a2413', '#e0562a'], ['#f7f8fc', '#c9a5ff', '#8a3ff0']]; let i = 0, buka = 0, w = -1, campur = vr[0].map(hex);
    return { ketuk() { if (w < 0) w = 0; s.vy += .12; }, geser(dx) { s.yaw += dx * .012; s.vy = dx * .012; }, gambar(t, gerak) { const { W, H } = s, hp = W < 760, S = min(W * (hp ? .22 : .16), H * (hp ? .15 : .245)), x = W * (hp ? .5 : .7), y = H * (hp ? .3 : .42); if (gerak) { if (w >= 0) { w += .012; if (w > .42 && w < .44) i = (i + 1) % vr.length; if (w > 1) w = -1; } buka += ((w > 0 && w < .72 ? 1 : 0) - buka) * .1; if (!s.tekan) { s.yaw += s.vy; s.vy += ((tenang.matches ? 0 : .005) - s.vy) * .05; } campur = campur.map((c, k) => c.map((q, z) => q + (hex(vr[i][k])[z] - q) * .09)); }
      const R = rotasi(.2 + s.my * .22, s.yaw, .16 + s.mx * -.14), T = [x, y, 0], a = tempat(R, [buka * .28, buka * .62, 0], S, x, y); P.gambar(badan, { c: campur[0], g: .18 }, R, T, S); P.gambar(pita, { c: campur[1], g: .3 }, R, T, S); P.gambar(leher, { c: [.8, .83, .88], g: .3 }, R, T, S);
      const Q = tempat(R, [0, .42, 0], S, x, y), G = rotasi(t * .002 * buka, s.yaw * 2, .5); P.gambar(rol, { c: [.86, .89, .94], g: .08 }, G, Q, S); P.gambar(alur, { c: campur[2], g: .3 }, G, Q, S); P.gambar(tutup, { c: campur[2], g: .2 }, rotasi(.2 + s.my * .22, s.yaw, .16 + s.mx * -.14 - buka * .5), a, S); } };
  },
};
const tempat = (R, o, S, x, y) => [x + (R[0] * o[0] + R[3] * o[1] + R[6] * o[2]) * S, y - (R[1] * o[0] + R[4] * o[1] + R[7] * o[2]) * S, (R[2] * o[0] + R[5] * o[1] + R[8] * o[2]) * S];
function pentas(cv) {
  const wadah = cv.parentElement, s = { cv, W: 1, H: 1, x: -999, y: -999, mx: 0, my: 0, tx: 0, ty: 0, yaw: 0, vy: 0, tekan: false }, dasar = hex(cv.dataset.dasar); let P, A, raf = 0, tampak = false, diam = 0, t0 = 0, mati = false;
  const tertutup = () => { const n = wadah.nextElementSibling; return n && n.classList.contains('klien') && n.getBoundingClientRect().top < 30; };
  const mulai = () => { try { P = new Panggung(cv); A = ADEGAN[cv.dataset.adegan](P, s, bangunkan); wadah.classList.add('hidup'); } catch (e) { console.error(e); mati = true; cv.remove(); } };
  function bingkai(t) { raf = 0; if (!A || mati) return; const r = cv.getBoundingClientRect(); s.W = cv.clientWidth; s.H = cv.clientHeight; const dt = min(40, t - (t0 || t)); t0 = t; diam += dt; s.mx += (s.tx - s.mx) * .07; s.my += (s.ty - s.my) * .07; P.mulai(s.W, s.H, dasar); sisa = min(sisa + dt, 50); let g = false; while (sisa >= 16) { g = true; sisa -= 16.6; } A.gambar(t, g || dt === 0); if (tampak && !document.hidden && !tertutup() && (!tenang.matches || diam < 1800)) raf = requestAnimationFrame(bingkai); else t0 = 0; }
  let sisa = 0; const minta = () => { raf ||= requestAnimationFrame(bingkai); }, bangunkan = () => { diam = 0; if (tampak) minta(); };
  new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !A && !mati) mulai(); tampak = v; bangunkan(); }, { rootMargin: '250px' }).observe(cv);
  addEventListener('scroll', () => { if (tampak) minta(); }, { passive: true }); document.addEventListener('visibilitychange', bangunkan);
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let x0 = 0, jauh = 0;
  wadah.addEventListener('pointermove', e => { const [x, y] = pos(e); s.x = x; s.y = y; s.tx = jepit(x / (cv.clientWidth || 1) * 2 - 1, -1, 1); s.ty = jepit(y / (cv.clientHeight || 1) * 2 - 1, -1, 1); if (A && A.gosok && (e.pointerType === 'mouse' || s.tekan)) A.gosok(x, y); if (s.tekan) { const dx = x - x0; x0 = x; jauh += abs(dx); if (A) { if (A.geser) A.geser(dx); else { s.yaw += dx * .008; s.vy = dx * .008; } } } bangunkan(); });
  wadah.addEventListener('pointerleave', () => { s.tx = s.ty = 0; s.x = s.y = -999; A && A.lepas && A.lepas(); bangunkan(); });
  cv.addEventListener('pointerdown', e => { if (e.button) return; const [x, y] = pos(e); x0 = x; s.x = x; s.y = y; jauh = 0; s.tekan = true; cv.setPointerCapture(e.pointerId); wadah.classList.add('tarik'); bangunkan(); });
  const lepas = e => { if (!s.tekan) return; s.tekan = false; wadah.classList.remove('tarik'); if (e.type === 'pointerup' && jauh < 6 && A && A.ketuk) A.ketuk(...pos(e)); if (A && A.lepas) A.lepas(); if (e.pointerType !== 'mouse') { s.x = s.y = -999; } bangunkan(); };
  cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas);
}

/* ================= arena: lima karya, lima permainan, satu kanvas ================= */
/* vas yang bisa dibentuk. r = 9 jari-jari dari bawah ke atas, motif 0..3 */
const VAS_AWAL = [.33, .45, .565, .6, .52, .36, .255, .27, .36], WARNA_VAS = ['#e9e0b8', '#7d8450', '#a5673f', '#4b3428', '#ff6424'];
const jariVas = (r, y) => { const f = jepit(y, 0, 1) * 8, i = min(7, f | 0), t = f - i, P = k => r[jepit(k, 0, 8)], a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); return max(.1, .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)); };
const MOTIF = [() => 1, (u, y) => 1 + .06 * cos((u * 11 + y * .8) * TAU), (u, y) => 1 + .045 * cos(u * 22 * TAU) * cos(y * 11 * TAU), (u, y) => 1 + .075 * abs(sin((u * 4 + y * .5) * TAU)) - .03];
function dataVas(r, motif) {
  const nu = 120, nv = 56, f = MOTIF[motif] || MOTIF[0], g = [], susun = (jari, arah) => { const p = [], out = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, y = j / nv, R = jari(u, y); p.push(R * cos(u * TAU), y * 1.9 - .95, -R * sin(u * TAU)); }
    const at = (i, j) => { const k = (jepit(j, 0, nv) * (nu + 1) + (i + nu) % nu) * 3; return [p[k], p[k + 1], p[k + 2]]; }, n = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1); n.push(...norm(silang([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]])).map(x => x * arah)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; for (const q of [k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1]) out.push(p[q * 3], p[q * 3 + 1], p[q * 3 + 2], n[q * 3], n[q * 3 + 1], n[q * 3 + 2], 0, 0); } return out; };
  const L = (u, y) => jariVas(r, y) * f(u, y), D = (u, y) => jariVas(r, y) * .87, luar = susun(L, 1), dalam = susun(D, -1);
  for (let i = 0; i < nu; i++) { const u = i / nu, w = (i + 1) / nu, q = (u, R, y, n) => [R * cos(u * TAU), y, -R * sin(u * TAU), 0, n, 0, 0, 0], a = q(u, L(u, 1), .95, 1), b = q(w, L(w, 1), .95, 1), c = q(w, D(w, 1), .95, 1), d = q(u, D(u, 1), .95, 1); luar.push(...a, ...b, ...c, ...a, ...c, ...d, ...q(u, L(u, 0), -.95, -1), ...q(w, L(w, 0), -.95, -1), 0, -.95, 0, 0, -1, 0, 0, 0); }
  return [new Float32Array(luar), new Float32Array(dalam)];
}
let vasSaya = null; try { const v = JSON.parse(localStorage.vas || 'null'); if (v && v.r && v.r.length === 9 && v.r.every(x => x > .1 && x < 1)) vasSaya = v; } catch (e) {}
const kabarVas = new Set(), simpanVas = v => { vasSaya = v; try { localStorage.vas = JSON.stringify(v); } catch (e) {} kabarVas.forEach(f => f()); };
const isiTeks = (s, o = {}) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const luwes = x => 1 - (1 - jepit(x, 0, 1)) ** 3;

const MAIN = {
  /* satu over: enam bola. Ketuk saat bola sampai di garis putih. */
  cricket(P, s, ui, d) {
    const nm = d.gambar.split(' '), n = nm.length, papan = P.jala(balok(.8, 1, .012, .05)), foto_ = nm.map(g => foto(P, g, 512, 512, ui.bangun)), BL = OBJEK.bola().isi.map(([b, m]) => [P.jala(b), m]);
    const jalur = P.jala(balok(.34, .012, 1.7, .003)), garis = P.jala(balok(.5, .006, .026, .002)), bilah = P.jala(balok(.17, .66, .06, .02).geser(0, -.66, 0)), gagang = P.jala(balok(.05, .4, .05, .015).geser(0, -.16, 0)), tiang = P.jala(balok(.036, .62, .036, .012).geser(0, .31, 0)), palang = P.jala(balok(.12, .022, .03, .008));
    let mode = 'siap', p = 0, T = 1.2, jeda = 0, b = [0, 0, 0], v = [0, 0, 0], lari = 0, gawang = 0, bola_ = 0, ayun = 9, sudah = false, roboh = 0, putar = .3, laju = .1, gul = 0, lane = 0, hasil = 0, terbaik = 0; try { terbaik = +localStorage.over || 0; } catch (e) {}
    const papanSkor = () => ui.skor(`${lari}/${gawang}`), lempar = () => { bola_++; mode = 'lempar'; p = 0; T = 1.05 + Math.random() * .4; lane = (Math.random() - .5) * 120; sudah = false; roboh = 0; ui.aba(isiTeks(ui.t.bola, { n: bola_ })); papanSkor(); };
    const usai = () => { mode = 'usai'; const baru = lari > terbaik; if (baru) { terbaik = lari; try { localStorage.over = lari; } catch (e) {} } ui.aba(isiTeks(baru ? ui.t.rekor : ui.t.usai, { s: lari, b: terbaik })); ui.selesai(); };
    ui.aba(ui.t.mulai); ui.skor('');
    const pukul = () => { if (mode === 'siap' || mode === 'usai') { lari = gawang = bola_ = 0; lempar(); return; } if (mode !== 'lempar' || sudah || p < .45) return; sudah = true; ayun = 0; const e = abs(p - .86); hasil = e < .05 ? 6 : e < .095 ? 4 : e < .15 ? 1 + (Math.random() * 2 | 0) : 0; };
    return { turun: pukul, tombol: pukul, gambar(t, dt) { const { W, H, hp, cx, cy, U } = s, G = cy + U * (hp ? 1.02 : .9), z = hp ? .72 : 1, R = hp ? 520 : 760, h = hp ? 265 : 400; ayun += dt;
      const Y = q => q < .62 ? lerp(G - 230 * z, G - 18 * z, (q / .62) ** 1.7) : G - (18 + 85 * sin((q - .62) / .38 * PI / 2)) * z;
      if (mode === 'lempar') { p += dt / T; b = [cx + lane * (1 - p) * z, Y(p), lerp(-620, 250, p)]; gul += dt * 14;
        if (sudah && hasil && p > .86) { lari += hasil; mode = 'terbang'; jeda = hasil > 3 ? 1.5 : 1; laju += hasil * .55; const k = hasil === 6 ? [500, -1050, -1250] : hasil === 4 ? [750, -260, -1500] : [420, -160, -560]; v = [k[0] * (Math.random() - .5) * 1.6, k[1], k[2]]; ui.ledak(hasil === 6 ? ui.t.enam : hasil === 4 ? ui.t.empat : '+' + hasil); papanSkor(); }
        else if (p >= 1) { gawang++; mode = 'jatuh'; jeda = 1.25; roboh = .001; v = [30, -120, 260]; ui.ledak(ui.t.keluar); papanSkor(); } }
      else if (mode === 'terbang' || mode === 'jatuh') { v[1] += 1500 * dt; for (let i = 0; i < 3; i++) b[i] += v[i] * dt; if (b[1] > G - 16 * z) { b[1] = G - 16 * z; v[1] *= -.45; v[0] *= .8; } gul += dt * 9; jeda -= dt; if (roboh) roboh += dt; if (jeda < 0) bola_ >= 6 ? usai() : lempar(); }
      else b = [cx + 85 * z, G - 19 * z, 150];
      laju += ((tenang.matches ? 0 : .09) - laju) * min(1, dt * 1.1); putar += laju * dt;
      for (let i = 0; i < n; i++) { let a = (i / n * TAU + putar) % TAU; if (a > PI) a -= TAU; const px = W / 2 + (cx + R * sin(a) - W / 2) * 1500 / (1500 + R * cos(a)), e = min(jepit((cos(a) - .5) / .12, 0, 1), hp ? 1 : jepit((px - W * .43) / (W * .045), 0, 1)); if (e <= 0) continue; P.gambar(papan, foto_[i], rotasi(0, -a, 0), [cx + R * sin(a) - s.mx * 26, cy - U * .22, -R * cos(a)], h * e); }
      const S = 620 * z; P.gambar(jalur, { c: hex('#c8b06a'), g: 1 }, IDENTITAS, [cx, G, -150], S); P.gambar(garis, { c: [1, 1, 1], g: .8 }, IDENTITAS, [cx, G - 6 * z, 165], S);
      for (let i = -1; i < 2; i++) { const r = roboh * 3; P.gambar(tiang, { c: hex('#f0d9a4'), g: .4 }, rotasi(-min(1.3, r * (1 + i * .2)), 0, -i * min(.7, r * .7)), [cx + (i * 20 + i * roboh * 90) * z, G, 285 + roboh * 60], 250 * z); }
      if (roboh < .9) for (const i of [-.5, .5]) P.gambar(palang, { c: hex('#f0d9a4'), g: .4 }, rotasi(roboh * 9, 0, roboh * 7 * i), [cx + i * 22 * z + i * roboh * 260, G - 158 * z - roboh * 300 + roboh * roboh * 700, 285 + roboh * 200], 200 * z);
      const w = ayun < .16 ? lerp(-1, 1.5, luwes(ayun / .16)) : ayun < .6 ? lerp(1.5, -1, luwes((ayun - .16) / .44)) : mode === 'lempar' ? -1 : -.35, Q = rotasi(-.15, .35, w), TT = [cx - (30 - s.mx * 10) * z, G - 262 * z, 195]; P.gambar(bilah, { c: hex('#ecd19a'), g: .45 }, Q, TT, 255 * z); P.gambar(gagang, { c: hex('#0c8a4b'), g: .6 }, Q, TT, 255 * z);
      const X = rotasi(-gul, .4, .5); for (const [j, m] of BL) P.gambar(j, m, X, b, 21 * z); } };
  },
  /* susun logo SHPS dari tujuh keping */
  shps(P, s, ui) {
    const q = Math.SQRT1_2, D = [['#b08080', -109, 106, 94], ['#c9a06e', -12, 103, 48], ['#8a4726', -107, 105, 0], ['#90907f', -108, 104, -47], ['#6c662a', -107, -33, -94]];
    const segi = (l, h) => { const g = new Bentuk(); for (const [u, v] of l) { const X = (u + v) * q / 110, Y = (v - u) * q / 110; g.gabung(lempeng(h > 0 ? [[-.15, -.07], [.15, -.07], [0, .08]] : [[-.15, .07], [0, -.08], [.15, .07]], .3, .012).geser(X, Y, 0)); } return g; };
    const b = D.map(([c, a, z, v], i) => { const o = [], n = 14; for (let k = 0; k <= n; k++) o.push([lerp(a, z, k / n), v - 13 + sin(k * 2.3 + i) * 1.3]); for (let k = n; k >= 0; k--) o.push([lerp(a, z, k / n), v + 13 + sin(k * 1.9 + i * 3) * 1.3]);
      return { j: P.jala(lempeng(o.map(([u, w]) => [(u + w) * q / 110, (w - u) * q / 110]), .3, .025)), c, kena: (u, w) => u > a - 14 && u < z + 14 && abs(w - v) < 24, ux: (a + z) / 2, uv: v }; });
    b.push({ j: P.jala(segi([[-98, 53], [-52, 53]], 1)), c: '#d99230', kena: (u, w) => u > -125 && u < -25 && abs(w - 53) < 27, ux: -75, uv: 53 }, { j: P.jala(segi([[7, -99], [53, -100], [98, -98]], -1)), c: '#d99230', kena: (u, w) => u > -20 && u < 125 && abs(w + 99) < 27, ux: 53, uv: -99 });
    for (const k of b) { const h = hex(k.c); k.m = { c: h, l: .058, g: .8 }; k.b = { c: h.map(x => x * .1 + .05), g: 1 }; k.p = [(k.ux + k.uv) * q / 110, (k.uv - k.ux) * q / 110]; k.x = k.y = k.tx = k.ty = 0; k.z = 0; k.pas = true; }
    let pegang = null, gx = 0, gy = 0, X = 0, Y = 0, S = 1, rayakan = 9, urut = [...b], mulai = 0; const lok = (x, y) => [(x - X) / S, (Y - y) / S];
    const acak = () => { const n = b.length, m = Math.random() * TAU; [...b].sort(() => Math.random() - .5).forEach((k, i) => { const a = m + i / n * TAU, r = s.hp ? .78 : 1.2; k.tx = cos(a) * r - k.p[0]; k.ty = sin(a) * (s.hp ? .62 : .66) - k.p[1]; k.pas = false; }); mulai = 0; ui.aba(isiTeks(ui.t.mulai, { n })); ui.skor(''); };
    const cek = () => { const n = b.filter(k => !k.pas).length; if (n) ui.aba(isiTeks(ui.t.sisa, { n })); else { rayakan = 0; ui.aba(ui.t.usai); ui.selesai(); } };
    const atas = (x, y) => { const [a, c] = lok(x, y); return [...urut].reverse().find(k => { if (k.pas) return false; const dx = a - k.x, dy = c - k.y; return k.kena((dx - dy) * 110 / (2 * q), (dx + dy) * 110 / (2 * q)); }); };
    let siap = false; return { tombol(n) { if (n === 'acak' || b.every(k => k.pas)) acak(); else { b.forEach(k => { k.tx = k.ty = 0; k.pas = true; }); cek(); } },
      turun(x, y) { const k = atas(x, y); if (!k) { if (b.every(k => k.pas) && rayakan > 1.5 && hypot(x - X, y - Y) < S * 1.2) acak(); return false; } pegang = k; urut = urut.filter(o => o !== k).concat(k); const [a, c] = lok(x, y); gx = a - k.x; gy = c - k.y; return true; },
      gerak(x, y) { if (pegang) { const [a, c] = lok(x, y); pegang.tx = a - gx; pegang.ty = c - gy; } }, naik() { const k = pegang; pegang = null; if (!k) return; if (hypot(k.tx, k.ty) < .27) { k.tx = k.ty = 0; k.pas = true; ui.ledak(''); cek(); } },
      kursor: (x, y) => pegang ? 'grabbing' : atas(x, y) ? 'grab' : '',
      gambar(t, dt) { const { cx, cy, U } = s; X = cx; Y = cy; S = U * (s.hp ? .72 : .74); if (!siap) { siap = true; acak(); } rayakan += dt; const g = rayakan < 2.4 ? sin(jepit(rayakan / 2.4, 0, 1) * PI) : 0, R = rotasi(-s.my * .1 + g * .25, s.mx * .16 + (rayakan < 2.4 ? luwes(rayakan / 2.4) * TAU : 0), 0);
        for (const k of b) if (!k.pas) P.gambar(k.j, k.b, R, tempat(R, [0, 0, -.32], S, X, Y), S * .995);
        b.forEach((k, i) => { const e = min(1, dt * 13); k.x += (k.tx - k.x) * e; k.y += (k.ty - k.y) * e; k.z += ((k === pegang ? .7 : k.pas ? 0 : .3) - k.z) * e; const m = k.pas || tenang.matches ? 0 : sin(t * .0011 + i * 1.7) * .02; P.gambar(k.j, k.m, R, tempat(R, [k.x, k.y + m, k.z + (3 - i) * .28 * g], S, X, Y), S); }); } };
  },
  /* bentuk vas dengan menarik dindingnya */
  klingo(P, s, ui) {
    let v = vasSaya ? { ...vasSaya, r: [...vasSaya.r] } : { r: [...VAS_AWAL], m: 1, w: 0 }, kotor = true, cetak = tenang.matches ? 1 : 0, yaw = 0, pegang = false, ubah = 0, X = 0, Y = 0, S = 1, id = -1, gx = 0; const a = P.jala(), d = P.jala(), tatakan = P.jala(balok(2.1, .05, 1.5, .02));
    const putar = f => permukaan((u, k) => { const [r, y] = f(k); return [r * cos(u * TAU), y, -r * sin(u * TAU)]; }, 24, 12, 1), ujung = P.jala(putar(k => [lerp(.018, .13, min(1, k * 2)), k * .3])), badan = P.jala(putar(k => [k > .97 ? 0 : .15, .16 + k * .26]));
    const tentuk = (x, y) => { const h = jepit((Y - y) / S / 1.9 + .5, 0, 1) * 8, r = jepit(abs(x - X) / S / 1.02 + gx, .15, .82); for (let i = 0; i < 9; i++) { const k = Math.exp(-((i - h) ** 2) / 1.5); v.r[i] = lerp(v.r[i], r, k * .45); } kotor = true; ubah++; };
    const simpan = () => { simpanVas({ r: v.r.map(x => +x.toFixed(3)), m: v.m, w: v.w }); ui.selesai(); }; ui.aba(ui.t.mulai); ui.skor('');
    return { tombol(n) { if (n === 'motif') v.m = (v.m + 1) % 4; else if (n === 'unduh') { const c = document.createElement('canvas'), k = s.cv.width / s.W, w = S * 2.3 * k; c.width = c.height = 1080; const g = c.getContext('2d'); g.fillStyle = '#4b5033'; g.fillRect(0, 0, 1080, 1080); ui.lukisUlang(); g.drawImage(s.cv, (X - S * 1.15) * k, (Y - S * 1.12) * k, w, w, 0, 0, 1080, 1080); const l = document.createElement('a'); l.download = 'vas-saya.png'; l.href = c.toDataURL('image/png'); l.click(); ui.aba(ui.t.unduh); return; } else if (n === 'acak') { let r = .3 + Math.random() * .25; v.r = v.r.map(() => r = jepit(r + (Math.random() - .5) * .34, .18, .74)); cetak = tenang.matches ? 1 : 0; } else v.w = +n; kotor = true; simpan(); ui.aba(ui.t.usai); },
      turun(x, y) { if (abs(x - X) > S || abs(y - Y) > S * 1.05) return false; pegang = true; cetak = 1; const h = jepit((Y - y) / S / 1.9 + .5, 0, 1); gx = jariVas(v.r, h) - abs(x - X) / S / 1.02; return true; }, gerak(x, y) { if (pegang) tentuk(x, y); }, naik() { if (pegang && ubah) { simpan(); ui.aba(ui.t.usai); } pegang = false; ubah = 0; },
      kursor: (x, y) => abs(x - X) < S && abs(y - Y) < S * 1.05 ? 'ew-resize' : '', warna: () => v.w,
      gambar(t, dt) { const { cx, cy, U, hp } = s; X = cx; Y = cy; S = U * (hp ? .9 : 1.02); if (kotor) { const [l, k] = dataVas(v.r, v.m); P.isi(a, l); P.isi(d, k); kotor = false; } if (cetak < 1) cetak = min(1, cetak + dt / 2.6); if (!pegang && !tenang.matches) yaw += dt * .35; const y = cetak < 1 ? -.95 + 1.9 * cetak : 99, R = rotasi(.2, yaw, 0), c = hex(WARNA_VAS[v.w] || WARNA_VAS[0]), T = [X, Y, 0];
        P.gambar(tatakan, { c: hex('#c9a26c'), g: .35 }, rotasi(.2, -.35, 0), tempat(rotasi(.2, 0, 0), [0, -.985, 0], S, X, Y), S); P.gambar(a, { c, l: .045, g: .5 }, R, T, S, y); P.gambar(d, { c: c.map(x => x * .42), g: 1 }, R, T, S, min(y, 90));
        if (cetak < 1) { const f = cetak * 170, r = jariVas(v.r, cetak), K = rotasi(.2, 0, 0), Q = tempat(K, [r * cos(f), y + .01, r * sin(f)], S, X, Y); P.gambar(ujung, { c: hex('#d9a441'), m: 1, g: .25 }, K, Q, S * .9); P.gambar(badan, { c: hex('#dfe3ea'), m: 1, g: .3 }, K, Q, S * .9); } } };
  },
  /* cari barang di promo asli */
  artha(P, s, ui, d) {
    const nm = d.gambar.split(' '), j = P.jala(balok(1, 1, .03, .07)), k = nm.map((g, i) => ({ g, m: foto(P, g, 512, 512, ui.bangun), i, z: 0, sp: 0, gy: 0, ok: false, hx: 0, hy: 0 })); let urut = [], n = 0, t0 = 0, main = false, S = 1, arah = -1;
    const mulai = () => { urut = [...k].sort(() => Math.random() - .5).slice(0, 5); n = 0; main = true; t0 = 0; k.forEach(o => { o.ok = false; }); tanya(); }, tanya = () => { ui.aba(isiTeks(ui.t.cari, { x: ui.t.barang[urut[n].g] })); ui.skor(`${n}/5`); };
    const di = (x, y) => k.findIndex(o => abs(x - o.hx) < S * .5 && abs(y - o.hy) < S * .5);
    mulai(); return { turun(x, y) { const i = di(x, y); if (!main) { if (i >= 0) mulai(); return; } if (i < 0) return; t0 ||= performance.now(); if (k[i] === urut[n]) { k[i].sp = 1; n++; ui.ledak(ui.t.ketemu); if (n === 5) { main = false; const q = ((performance.now() - t0) / 1000).toFixed(1); ui.skor('5/5'); ui.aba(isiTeks(ui.t.usai, { s: document.documentElement.lang === 'id' ? q.replace('.', ',') : q })); ui.selesai(); } else tanya(); } else k[i].gy = 1; },
      kursor: (x, y) => di(x, y) >= 0 ? 'pointer' : '', gambar(t, dt) { const { cx, cy, U, hp, W } = s; S = hp ? min(W * .295, U * .92) : U * .88; const g = S * 1.08; arah = di(s.x, s.y); k.forEach((o, i) => { const a = i % 3 - 1, b = (i / 3 | 0) - .5; o.hx = cx + a * g; o.hy = cy + b * g; o.z += ((arah === i ? 150 : 0) - o.z) * min(1, dt * 10); o.sp = max(0, o.sp - dt * 1.3); o.gy = max(0, o.gy - dt * 2.4); const w = tenang.matches ? 0 : sin(t * .0008 + i) * .03;
        P.gambar(j, o.m, rotasi(s.my * .12, -a * .16 + s.mx * .14 + w + (1 - (1 - o.sp) ** 3) * -TAU, sin(o.gy * 22) * o.gy * .13), [o.hx - (o.hx - W / 2) * o.z / 1500, o.hy - (o.hy - s.H / 2) * o.z / 1500, o.z - abs(a) * -20], S); }); } };
  },
  /* satu musim E1: kemudikan kapal SRC lewat lima kota, poster berdiri di pinggir lintasan */
  src(P, s, ui, d) {
    const nm = d.gambar.split(' '), kota = [...new Set(nm.map(g => g.split('-')[1]))], J = 1500, per = 3, N = kota.length * per, awal = 1500, kapal = muatKapal(P, 'kapal', ui.bangun);
    const AIR = { como: ['#1c93ac', '#b5eef2'], dubrovnik: ['#1c84b8', '#b4e2fb'], monaco: ['#1b96b6', '#b6ecf5'], luanda: ['#17a093', '#b4f0dc'], miami: ['#1fa0bf', '#c0f0f8'] };
    const papan = P.jala(balok(.8, 1, .014, .05)), tiang = P.jala(balok(.03, .3, .03, .01).geser(0, -.65, 0)), pos = []; kota.forEach((k, c) => { const g = nm.filter(x => x.split('-')[1] === k); g.forEach((x, i) => pos.push({ m: foto(P, x, 512, 512, ui.bangun), j: awal + (c * per - .6 + (i + .5) / g.length * per) * J, sisi: pos.length % 2 ? -1 : 1 })); });
    const riak = new Bentuk(); for (let i = 0; i < 32; i++) { const q = k => { const f = k / 32 * TAU, r = abs(sin(f)); return [cos(f), 0, sin(f) * r * .5, 0, 1, 0, 0, 0]; }; riak.tri([0, 0, 0, 0, 1, 0, 0, 0], q(i), q(i + 1)); } const jr = P.jala(riak), jb = P.jala(permukaan((u, v) => [cos(u * TAU) * v, 0, -sin(u * TAU) * v], 40, 1, 1));
    const bin = []; for (let i = 0; i < 64; i++) { const f = i / 64 * TAU, r = .27 / (abs(cos(f) * sin(f)) ** .7 + .27); bin.push([r * cos(f) * .86, r * sin(f)]); } const bintang = P.jala(lempeng(bin, .2, .05)), pel = P.jala(permukaan((u, v) => { const r = v < .5 ? .42 * Math.sqrt(v * 2) : .42 * (1 - (v - .5) * 1.75); return [r * cos(u * TAU), v * 1.2 - .1, -r * sin(u * TAU)]; }, 20, 12, 1)), butir = P.jala(bola(1, 10));
    const acak = i => { const x = sin(i * 91.7) * 43758.5; return x - Math.floor(x); }; let mode = 'siap', jarak = 0, laju = 0, bx = 0, vx = 0, tx = 0, yaw = 2.5, skor = 0, kini = -1, lx = -999, hidup = 0, guncang = 0, terbaik = 0, warna = AIR[kota[0]].map(hex), G = 0, garisAir = 0; try { terbaik = +localStorage.musim || 0; } catch (e) {}
    const gb = Array.from({ length: N }, () => ({ x: 0, a: 0 })), semprot = Array.from({ length: 30 }, () => ({ u: 1, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0 }));
    const mulai = () => { let q = 0; gb.forEach(g => { let x; do x = Math.random() * 1.24 - .62; while (abs(x - q) < .28); g.x = q = x; g.a = 0; }); mode = 'main'; jarak = 0; laju = 500; skor = 0; kini = -1; tx = 0; ui.skor(`0/${N}`); };
    const usai = () => { mode = 'usai'; const baru = skor > terbaik; if (baru) { terbaik = skor; try { localStorage.musim = skor; } catch (e) {} } ui.aba(isiTeks(skor === N ? ui.t.penuh : baru ? ui.t.rekor : ui.t.usai, { s: skor, n: N, b: terbaik })); ui.selesai(); };
    const belok = a => { if (mode !== 'main') { mulai(); return; } tx = jepit(tx + a * .34, -.85, .85); lx = s.x; };
    addEventListener('keydown', e => { const a = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!a || mode !== 'main' || performance.now() - hidup > 200 || e.target.closest('[role=tablist]')) return; e.preventDefault(); belok(a); });
    ui.aba(ui.t.mulai); ui.skor('');
    return { tombol(n) { if (n === 'mulai') mulai(); else belok(n === 'kiri' ? -1 : 1); }, turun(x, y) { if (mode !== 'main') { mulai(); return false; } lx = -999; return y > garisAir; }, kursor: () => mode === 'main' ? 'ew-resize' : 'pointer',
      gambar(t, dt) { const { W, H, hp, cx, cy, U } = s, main = mode === 'main'; hidup = performance.now(); G = cy + U * (hp ? .74 : .76); const hz = garisLangit(s), kx = (cx - W / 2) / 1500, ky = (hz - H / 2) / 1500; garisAir = hz + (G - hz) * .3;
        const di = (x, h, z) => [W / 2 + kx * (1500 - z) + x, H / 2 + ky * (1500 - z) + G - hz - h, z], bayang = (w, a, b) => { const c = cos(w), d = sin(w); return [(c + kx * d) * a, -ky * d * a, -d * a, 0, 1, .75, (d - kx * c) * b, ky * c * b, c * b]; }, lantai = (a, b) => [a, 0, 0, 0, 1, .75, -kx * b, ky * b, b];
        if (main) { if (s.x > -900 && s.x !== lx) { lx = s.x; tx = jepit((s.x - cx) / U, -.85, .85); } laju += ((tenang.matches ? 800 : 1000 + jarak * .018) * (guncang > 0 ? .6 : 1) - laju) * min(1, dt * 1.6); jarak += laju * dt; } else { laju += (0 - laju) * min(1, dt * 1.5); jarak += laju * dt; if (mode === 'siap') tx = 0; }
        guncang = max(0, guncang - dt); const v0 = bx; bx += (tx - bx) * min(1, dt * 6); vx += ((bx - v0) / max(dt, .004) - vx) * min(1, dt * 9);
        const c = jepit(Math.floor((jarak - awal + J * .9) / (J * per)), 0, kota.length - 1); if (main && c !== kini) { kini = c; s.cv.parentElement.dataset.kota = kota[c]; ui.ledak(ui.t.nama[kota[c]]); ui.aba(isiTeks(ui.t.kota, { x: ui.t.nama[kota[c]] })); } const tw = AIR[kota[c]]; warna = warna.map((w, i) => { const h = hex(tw[i]); return w.map((q, k) => q + (h[k] - q) * min(1, dt * 1.8)); });
        
        const lap = 4500, mr = { c: warna[1].map((q, i) => lerp(warna[0][i], q, .55)), g: 1 }; for (let i = 0; i < 46; i++) { const z = -3400 + (acak(i) * lap + jarak) % lap, T = di((acak(i + 20) - .5) * U * 11, 1.5, z), k = 1500 / (1500 - z), l = U * (.12 + acak(i + 50) * .3); if (hp ? H / 2 + (T[1] - H / 2) * k > cy + U * 1.05 : W / 2 + (T[0] - l - W / 2) * k < W * .35) continue; P.gambar(jr, mr, lantai(l, 26 + acak(i + 90) * 26), T, 1); }
        for (const p of pos) { const z = jarak - p.j; if (z < -3400 || z > 1000) continue; const h = U * (hp ? .92 : 1.2), T = di(p.sisi * U * (hp ? 1.12 : 1.5), h * .68, z), px = W / 2 + (T[0] - W / 2) * 1500 / (1500 - z), e = luwes((z + 3400) / 500) * (hp ? 1 : jepit((px - W * .42) / (W * .05), 0, 1)); if (e <= .12) continue; const Q = rotasi(0, -p.sisi * .2, 0), TT = di(p.sisi * U * (hp ? 1.12 : 1.5), h * .68 * e, z); P.gambar(papan, p.m, Q, TT, h * e); P.gambar(tiang, { c: [.8, .84, .86], g: .5 }, Q, TT, h * e); }
        gb.forEach((g, i) => { const z = jarak - (awal + i * J); if (mode === 'siap' || z < -3400 || z > 900) return; if (main && !g.a && z >= 0) { if (abs(g.x - bx) < .42) { g.a = .001; skor++; ui.skor(`${skor}/${N}`); } else { g.a = -1; guncang = .5; } } if (g.a > 0) g.a += dt; const e = luwes((z + 3400) / 400), naik = sin(t * .003 + i) * 5;
          for (const k of [-1, 1]) P.gambar(pel, { c: g.a > 0 ? hex('#7df0dc') : FILAMEN, g: .35 }, rotasi(sin(t * .002 + i + k) * .12, 0, sin(t * .0024 + i * k) * .12), di((g.x + k * .5) * U, naik, z), U * .2 * e);
          if (g.a <= 0 || g.a < .5) P.gambar(bintang, { c: hex('#ffd338'), g: .25, m: .35 }, rotasi(.1, sin(t * .0022 + i) * .6 + max(0, g.a) * 16, 0), di(g.x * U, U * (.3 + max(0, g.a) * 1.6) + naik, z), U * .32 * e * (g.a > 0 ? 1 - g.a * 2 : 1)); });
        if (main && jarak > awal + (N - 1) * J + 500) usai();
        if (main) { yaw -= Math.round(yaw / TAU) * TAU; yaw += (0 - yaw) * min(1, dt * 4.5); } else if (!tenang.matches) yaw += dt * .4; const cepat = jepit(laju / 1300, 0, 1.2), S = U * lerp(hp ? .88 : .92, .74, min(1, cepat)), mir = jepit(vx, -2, 2), hb = S * (.17 + cepat * .06) + sin(t * .004) * 3 * (1 - cepat * .4) + (guncang > 0 ? sin(t * .07) * 7 * guncang : 0), R = rotasi(Math.atan(-ky) + .12 - cepat * .05, yaw - mir * .2, -mir * .24), T = di(bx * U, hb, 0);
        P.gambar(jb, { c: warna[0].map(q => q * .3), g: 1 }, bayang(yaw - mir * .2, S * .3, S * .92), di(bx * U, 6, 0), 1);
        if (cepat > .15) for (const k of [-1, 1]) P.gambar(jr, { c: warna[0].map(q => lerp(q, .8, .5)), g: 1 }, lantai(S * .05, S * (hp ? 1.1 : 1.9) * cepat), di(bx * U + k * S * .2 - mir * 12, 8, S * (hp ? 1.05 : 1.5)), 1);
        for (const [j, m] of kapal) P.gambar(j, m, R, T, S);
        if (cepat > .2) semprot.forEach((q, i) => { q.u += dt * 1.9; if (q.u >= 1) { const k = i % 2 ? 1 : -1; q.u = q.u > 1.4 ? acak(i + t) : 0; q.x = bx * U + k * S * (.12 + Math.random() * .2); q.z = S * (.35 + Math.random() * .5); q.a = k * (30 + Math.random() * 130) - mir * 60; q.b = 90 + Math.random() * 170; } const w = q.u, h = q.b * w - 260 * w * w; if (h > -4) P.gambar(butir, { c: [.9, 1, .99], g: 1 }, IDENTITAS, di(q.x + q.a * w, h + 4, q.z + laju * w * .45), S * .022 * (1 - w * .6) * cepat); });
      } };
  },
};
/* garis air permainan kapal; laut dan langitnya digambar CSS lewat --hz */
const garisLangit = s => s.cy - s.U * (s.hp ? .42 : .4);
function arena() {
  const w = document.getElementById('work'), cv = w && w.querySelector('canvas'); if (!cv || !w.classList.contains('arena')) return; let P; try { P = new Panggung(cv); } catch (e) { cv.remove(); return; }
  const T = JSON.parse(document.getElementById('teks').textContent), babak = [...w.querySelectorAll('.babak')], tab = [...w.querySelectorAll('[role=tab]')], alas = [...w.querySelectorAll('.alas')], ledak = w.querySelector('.ledak'), A = {};
  const s = { cv, W: 1, H: 1, x: -999, y: -999, mx: 0, my: 0, tx: 0, ty: 0, hp: false, cx: 0, cy: 0, U: 1 }; let kini = null, aktif = null, raf = 0, t0 = 0, tampak = false, tekan = false, jauh = 0, sx = 0, sy = 0, dasar = [0, 0, 0], diam = 0, ganti = 0, blok = false; w.classList.add('hidup');
  const minta = () => { raf ||= requestAnimationFrame(bingkai); }, bangunkan = () => { diam = 0; if (tampak) minta(); };
  const ukur = () => { s.W = cv.clientWidth || 1; s.H = cv.clientHeight || 1; s.hp = matchMedia('(max-width:960px)').matches; if (s.hp) { s.cx = s.W / 2; const b = kini && document.getElementById('main-' + kini), a = 74, z = b ? b.offsetTop - 6 : s.H * .55; s.cy = (a + z) / 2; s.U = min(s.W * .46, (z - a) * .47); } else { s.cx = s.W * .665; s.cy = s.H * .47; s.U = min(s.W * .205, s.H * .33); } w.style.setProperty('--hz', garisLangit(s).toFixed(1) + 'px'); };
  const lukis = (t, dt) => { P.mulai(s.W, s.H, dasar); aktif.gambar(t, dt); };
  function bingkai(t) { raf = 0; if (!aktif) return; const dt = min(.04, (t - (t0 || t)) / 1000); t0 = t; diam += dt; s.mx += (s.tx - s.mx) * min(1, dt * 5); s.my += (s.ty - s.my) * min(1, dt * 5); lukis(t, dt); if (tampak && !document.hidden && (!tenang.matches || diam < 4)) minta(); else t0 = 0; }
  const ui = k => { const b = document.getElementById('main-' + k), aba = b.querySelector('.aba'), skor = b.querySelector('.skor'); return { t: T[k], bangun: bangunkan, lukisUlang: () => lukis(performance.now(), 0), aba: x => { if (aba.textContent !== x) aba.textContent = x; }, skor: x => { skor.textContent = x; }, ledak: x => { if (!x) return; ledak.textContent = x; ledak.style.left = s.cx + 'px'; ledak.style.top = s.cy - s.U * .5 + 'px'; ledak.getAnimations().forEach(a => a.cancel()); ledak.animate(tenang.matches ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.4) rotate(-6deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.08) rotate(-3deg)', offset: .22 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-3deg)', offset: .65 }, { opacity: 0, transform: 'translate(-50%,-90%) scale(1) rotate(-3deg)' }], { duration: 1000, easing: 'ease-out' }); }, selesai: () => { const q = tab.find(x => x.dataset.m === k); if (!q.classList.contains('sudah')) { q.classList.add('sudah'); q.setAttribute('aria-label', q.textContent + ', ' + T.selesai); } } }; };
  const pilih = (k, asal) => { if (k === kini) return; const lama = kini, b = document.getElementById('main-' + k); if (!b) return; kini = k; babak.forEach(x => x.hidden = x !== b); tab.forEach(x => { const y = x.dataset.m === k; x.setAttribute('aria-selected', y); x.tabIndex = y ? 0 : -1; if (y && lama) x.parentElement.scrollTo({ left: x.offsetLeft - x.parentElement.clientWidth / 2 + x.offsetWidth / 2, behavior: tenang.matches ? 'auto' : 'smooth' }); });
    const n = ++ganti, [bawah, atas] = alas, r = w.getBoundingClientRect(), o = asal ? asal.getBoundingClientRect() : null, x = o ? o.left + o.width / 2 - r.left : r.width / 2, y = o ? jepit(o.top + o.height / 2 - r.top, 0, r.height) : r.height; w.dataset.kini = k; bawah.className = 'alas k-' + (lama || k); atas.className = 'alas k-' + k; atas.getAnimations().forEach(a => a.cancel());
    const masuk = () => { if (n !== ganti) return; dasar = hex(b.dataset.dasar); ukur(); aktif = A[k] ||= MAIN[k](P, s, ui(k), b.dataset); cv.style.cursor = ''; cv.animate(tenang.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.86) translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); t0 = 0; bangunkan(); };
    if (lama && !tenang.matches) { atas.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${hypot(max(x, r.width - x), max(y, r.height - y)) + 20}px at ${x}px ${y}px)` }], { duration: 750, easing: 'cubic-bezier(.5,0,.2,1)' }); cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, fill: 'none' }).onfinish = masuk; } else masuk(); };
  tab.forEach((x, i) => { x.onclick = () => pilih(x.dataset.m, x); x.onkeydown = e => { const g = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!g) return; e.preventDefault(); const y = tab[(i + g + tab.length) % tab.length]; y.focus(); pilih(y.dataset.m, y); }; });
  w.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (aktif && aktif.tombol) aktif.tombol(b.dataset.t); if (b.getAttribute('aria-pressed')) b.parentElement.querySelectorAll('[aria-pressed]').forEach(x => x.setAttribute('aria-pressed', x === b)); bangunkan(); });
  if (vasSaya) w.querySelectorAll('.warna [data-t]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.t === vasSaya.w));
  document.querySelectorAll('a[data-m]').forEach(a => a.addEventListener('click', e => { if (e.defaultPrevented || e.metaKey || e.ctrlKey) return; e.preventDefault(); w.scrollIntoView({ behavior: tenang.matches ? 'auto' : 'smooth' }); pilih(a.dataset.m); const t = tab.find(x => x.dataset.m === a.dataset.m); if (!e.detail && document.activeElement === a) t.focus({ preventScroll: true }); }));
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointermove', e => { const [x, y] = pos(e); s.x = x; s.y = y; s.tx = jepit(x / s.W * 2 - 1, -1, 1); s.ty = jepit(y / s.H * 2 - 1, -1, 1); if (!aktif) return; if (tekan) { jauh = max(jauh, hypot(x - sx, y - sy)); aktif.gerak && aktif.gerak(x, y); } cv.style.cursor = aktif.kursor ? aktif.kursor(x, y) : 'pointer'; bangunkan(); });
  cv.addEventListener('pointerleave', () => { s.tx = s.ty = 0; s.x = s.y = -999; bangunkan(); });
  cv.addEventListener('pointerdown', e => { if (e.button || !aktif) return; const [x, y] = pos(e); sx = x; sy = y; s.x = x; s.y = y; jauh = 0; tekan = true; try { cv.setPointerCapture(e.pointerId); } catch (_) {} blok = aktif.turun ? aktif.turun(x, y) === true : false; bangunkan(); });
  const lepas = e => { if (!tekan) return; tekan = false; blok = false; const [x, y] = pos(e); aktif && aktif.naik && aktif.naik(x, y, e.type === 'pointerup' && jauh < 6); if (e.pointerType !== 'mouse') s.x = s.y = -999; bangunkan(); }; cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas);
  cv.addEventListener('touchstart', e => { }, { passive: true }); cv.addEventListener('touchmove', e => { if (blok && e.cancelable) e.preventDefault(); }, { passive: false });
  new ResizeObserver(() => { ukur(); bangunkan(); }).observe(w); document.addEventListener('visibilitychange', bangunkan);
  new IntersectionObserver(e => { tampak = e[e.length - 1].isIntersecting; if (tampak && !kini) pilih(tab[0].dataset.m); bangunkan(); }, { rootMargin: '200px' }).observe(w);
}

/* ---------- monogram A, tercetak sesuai posisi scroll ---------- */
function monogram() {
  const cv = document.getElementById('cetak'); if (!cv) return; let P; try { P = new Panggung(cv); } catch (e) { cv.remove(); return; }
  const lu = y => .62 - .42 * y, da = y => .335 - .42 * y, D = .2, ap = .335 / .42, A = new Bentuk();
  const sisi = (p, q, balik) => { const l = hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l * balik, -(q[0] - p[0]) / l * balik, 0]; A.quad([...p, -D, ...n, 0, 0], [...q, -D, ...n, 0, 0], [...q, D, ...n, 0, 0], [...p, D, ...n, 0, 0]); };
  const muka = (a, b, c, d) => { for (const s of [1, -1]) A.quad(...[a, b, c, d].map(p => [...p, D * s, 0, 0, s, 0, 0])); };
  const datar = (x0, x1, y, s) => A.quad(...[[x0, -D], [x1, -D], [x1, D], [x0, D]].map(p => [p[0], y, p[1], 0, s, 0, 0, 0]));
  const b0 = .2, b1 = .42;
  for (const s of [1, -1]) { sisi([lu(0) * s, 0], [lu(1) * s, 1], s); sisi([da(0) * s, 0], [da(b0) * s, b0], -s); sisi([da(b1) * s, b1], [0, ap], -s); datar(da(0) * s, lu(0) * s, 0, -1);
    muka([da(0) * s, 0], [lu(0) * s, 0], [lu(b0) * s, b0], [da(b0) * s, b0]); muka([da(b1) * s, b1], [lu(b1) * s, b1], [lu(ap) * s, ap], [0, ap]); }
  muka([-lu(b0), b0], [lu(b0), b0], [lu(b1), b1], [-lu(b1), b1]); muka([-lu(ap), ap], [lu(ap), ap], [lu(1), 1], [-lu(1), 1]); datar(-da(b0), da(b0), b0, -1); datar(-da(b1), da(b1), b1, 1); datar(-lu(1), lu(1), 1, 1); A.geser(0, -.5, 0);
  const jA = P.jala(A), alas = P.jala(balok(1.7, .035, 1, .012).geser(0, -.52, 0)), putar = f => permukaan((u, v) => { const [r, y] = f(v); return [r * cos(u * TAU), y, -r * sin(u * TAU)]; }, 24, 12, 1);
  const ujung = P.jala(putar(v => [lerp(.018, .13, min(1, v * 2)), v * .3])), badan = P.jala(putar(v => [v > .97 ? 0 : .15, .16 + v * .26]));
  const vl = P.jala(), vd = P.jala(); let V = null; const muatVas = () => { V = vasSaya; if (V) { const [a, b] = dataVas(V.r, V.m); P.isi(vl, a); P.isi(vd, b); } const k = document.getElementById('vas-anda'); if (k) k.hidden = !V; }; muatVas(); kabarVas.add(() => { muatVas(); minta(); });
  let tuju = 0, kini = -1, R = 0, lk, laju = 0, ukur = 0, akhir = false; const kontak = document.getElementById('contact');
  const hitung = () => { const e = document.documentElement; tuju = jepit(scrollY / max(1, e.scrollHeight - innerHeight - 40), 0, 1); akhir = !!kontak && kontak.getBoundingClientRect().top < innerHeight * .45; cv.classList.toggle('besar', akhir); cv.classList.toggle('ada', scrollY > innerHeight * .6); minta(); };
  function bingkai(t) { R = 0; const l = kini; kini = kini < 0 || tenang.matches ? tuju : lerp(kini, tuju, .12); laju = kini - l; const w = cv.clientWidth, S = w * .5, y = -.5 + kini, rot = rotasi(.34, tenang.matches ? -.5 : -.5 + kini * TAU, 0), T = [w / 2, w * .56, 0]; P.mulai(w, w, lk ||= latar());
    P.gambar(alas, { c: hex('#2b86a8'), g: .3 }, rot, T, S); if (kini > .004) { if (V) { const c = hex(WARNA_VAS[V.w] || WARNA_VAS[0]), k = y / .526; P.gambar(vl, { c, l: .06, g: .5 }, rot, T, S * .526, k); P.gambar(vd, { c: c.map(x => x * .42), g: 1 }, rot, T, S * .526, k); } else P.gambar(jA, { c: FILAMEN, l: .034, g: .42 }, rot, T, S, y); }
    const naik = kini > .985 ? (kini - .985) * 30 : 0, g = (naik ? 0 : sin(kini * 260) * .8) * (V ? jariVas(V.r, kini) * .6 : lu(kini)), q = [g, y + .012 + naik, 0], X = rot[0] * q[0] + rot[3] * q[1], Y = rot[1] * q[0] + rot[4] * q[1], Z = rot[2] * q[0] + rot[5] * q[1], TT = [T[0] + X * S, T[1] - Y * S, Z * S];
    if (naik < .4) { P.gambar(ujung, { c: hex('#d9a441'), m: 1, g: .25 }, rot, TT, S); P.gambar(badan, { c: hex('#dfe3ea'), m: 1, g: .3 }, rot, TT, S); }
    if (abs(tuju - kini) > .0004) minta(); }
  const minta = () => { R ||= requestAnimationFrame(bingkai); }; addEventListener('scroll', hitung, { passive: true }); addEventListener('resize', hitung); new ResizeObserver(minta).observe(cv); const lama = bangun; bangun = () => { lama(); lk = null; minta(); }; hitung();
}

/* ---------- halaman ---------- */
const akar = document.documentElement, saklar = document.getElementById('lampu');
untaian(); arena(); monogram(); { const c = document.getElementById('cetak'), t = [...document.querySelectorAll('.arena, .langsung')], ada = new Set(); if (c && t.length) { const o = new IntersectionObserver(e => { e.forEach(x => ada[x.isIntersecting ? 'add' : 'delete'](x.target)); c.classList.toggle('sembunyi', ada.size > 0); }, { rootMargin: '-45% 0px -10% 0px' }); t.forEach(x => o.observe(x)); } } document.querySelectorAll('canvas[data-adegan]').forEach(pentas);
if (saklar) { const terap = () => { const t = akar.dataset.lampu === 'terang'; saklar.setAttribute('aria-checked', t); bangun(); }; terap();
  saklar.onclick = () => { const t = akar.dataset.lampu === 'terang' ? 'biru' : 'terang'; akar.dataset.lampu = t; try { localStorage.lampu = t; } catch (e) {} terap(); }; }
const kotakBesar = document.getElementById('besar');
if (kotakBesar) { const t = [...document.querySelectorAll('.galeri button')], im = kotakBesar.querySelector('img'), kt = kotakBesar.querySelector('p'); let i = 0;
  const isi = n => { i = (n + t.length) % t.length; const g = t[i].querySelector('img'); im.src = t[i].dataset.besar; im.alt = g.alt; kt.textContent = g.alt; };
  t.forEach((b, n) => b.onclick = () => { isi(n); kotakBesar.showModal(); }); kotakBesar.onclick = e => { const a = e.target.closest('[data-a]'); if (a && a.dataset.a !== '0') isi(i + +a.dataset.a); else if (a || e.target === kotakBesar) kotakBesar.close(); };
  kotakBesar.onkeydown = e => { if (e.key === 'ArrowRight') isi(i + 1); if (e.key === 'ArrowLeft') isi(i - 1); }; }
const jam = document.querySelectorAll('[data-jam]');
if (jam.length) { const f = z => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: z }).format(), isi = () => jam.forEach(e => e.textContent = f(e.dataset.jam || undefined)); isi(); setInterval(isi, 15000); }
/* bento: kursor di atas petak membolak-balik karyanya; di layar sentuh digeser, di keyboard dengan panah */
document.querySelectorAll('.petak .isi').forEach(isi => { const p = isi.parentElement, l = [...isi.children], t = [...p.querySelectorAll('.titik i')], a = p.querySelector('h3 a'), n = l.length, kipas = p.classList.contains('kipas'); let k = 0, x0 = 0, y0 = 0, k0 = 0, seret = false, turun = false;
  const ke = i => { k = (i % n + n) % n; l.forEach((e, j) => { let d = (j - k + n) % n; if (d > n / 2) d -= n; e.style.setProperty('--p', d); e.classList.toggle('kini', !d); e.classList.toggle('jauh', kipas && abs(d) > 2); }); t.forEach((e, j) => e.classList.toggle('kini', j === k)); }, siap = () => p.classList.add('siap'); ke(0);
  p.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { siap(); const r = isi.getBoundingClientRect(), i = jepit(Math.floor((e.clientX - r.left) / r.width * n), 0, n - 1); if (i !== k) ke(i); } else if (turun) { const dx = e.clientX - x0; if (abs(dx) > 10) { seret = true; siap(); ke(k0 - Math.round(dx / 46)); } } });
  p.addEventListener('pointerdown', e => { seret = false; turun = e.pointerType !== 'mouse'; x0 = e.clientX; k0 = k; }); for (const j of ['pointerup', 'pointercancel']) p.addEventListener(j, () => { turun = false; });
  p.addEventListener('click', e => { if (seret) { e.preventDefault(); e.stopPropagation(); seret = false; } }, true);
  a.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); siap(); ke(k + d); } }); });
})();
