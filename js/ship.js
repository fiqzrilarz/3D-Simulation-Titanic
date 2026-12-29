// RMS Titanic, geometri prosedur. Unit: meter.
// Paksi: +x haluan, +y atas (0 = garis air 34 kaki 7 inci), +z starboard. x=0 di tengah kapal.
const T = 10.54, FT = .3048;
const DK = { boat: 17.68, A: 14.78, B: 12.04, C: 9.3, D: 6.1, E: 3.35, F: .76, G: -1.68, O: -4.11, TT: -8.94 };
// Sekatan kedap air A-P: dikira dari panjang petak dalam laporan British (kaki)
const BK_FT = [46, 45, 51, 51, 54, 57, 57, 57, 60, 35, 69, 57, 63, 54, 57];
const BK = []; { let x = 134.53; for (const f of BK_FT) { x -= f * FT; BK.push(x) } }
const BK_N = 'ABCDEFGHJKLMNOP'.split('');
const COMP = ['Forepeak', 'Ruang kargo 1', 'Ruang kargo 2', 'Ruang kargo 3', 'Bilik dandang 6', 'Bilik dandang 5', 'Bilik dandang 4', 'Bilik dandang 3', 'Bilik dandang 2', 'Bilik dandang 1', 'Enjin salingan', 'Enjin turbin', 'Dinamo', 'Terowong aci 1', 'Terowong aci 2', 'Afterpeak'];
const FUN_X = [58.6, 22.6, -12.9, -48.1];
// Enam bukaan mengikut tinjauan sonar bangkai 1996 [x0,x1,y]
const DAMAGE = [[124, 125.6, -2], [113.9, 118.9, -1.7], [102.4, 107.6, -4.2], [82.8, 94.4, -6], [66, 70.8, -7], [57.3, 65.4, -7]];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
function curve(pts) { // Hermite monoton
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i == 0 ? d[0] : i == n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  }
}
// Pecahan separuh lebar mengikut jarak dari hujung
const bowW = curve([[0, 0], [.5, .016], [6, .085], [14, .21], [28, .47], [43, .71], [58, .88], [75, .975], [95, 1]]);
const bowD = curve([[0, 0], [.4, .025], [3, .13], [7, .26], [14, .43], [28, .69], [43, .86], [58, .955], [75, 1]]);
const strW = curve([[0, 0], [.4, .022], [5, .11], [10, .24], [20, .47], [35, .75], [50, .9], [70, .985], [90, 1]]);
const strD = curve([[0, 0], [.4, .13], [1.5, .26], [4, .42], [9, .6], [18, .78], [32, .93], [48, 1]]);
const bowEnd = curve([[-T, 116.5], [-10, 121.5], [-9, 126], [-7, 129.8], [-4, 132.4], [0, 133.7], [6, 134.1], [15, 134.6]]);
const sternEnd = y => y < 7.8 ? -125.5 : -125.5 - 9 * Math.pow(clamp((y - 7.8) / 4.2, 0, 1), .75);
function hb(x, y) { // separuh lebar badan kapal
  const db = bowEnd(y) - x, ds = x - sternEnd(y); if (db < 0 || ds < 0) return 0;
  const w = bowW(db) * strW(ds);
  if (y >= 0) return 14.09 * lerp(w, bowD(db) * strD(ds), Math.pow(clamp(y / 9.3, 0, 1), x > 0 ? 1.25 : 2.1));
  const n = lerp(x > 0 ? 1.3 : .85, 7, w * w * w), h = clamp((y + T) / T, 0, 1);
  return 14.09 * w * Math.pow(1 - Math.pow(1 - h, n), 1 / n);
}
const sheer = x => x > 5 ? 3.5 * Math.pow((x - 5) / 129.5, 2) : x < -5 ? 1.5 * Math.pow((-x - 5) / 129.5, 2) : 0;
const warp = (x, y) => y + sheer(x) * clamp(y / 9.3, 0, 1);

const lin = h => new THREE.Color(h).convertSRGBToLinear();
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

class Bag { // kumpul banyak geometri menjadi satu mesh
  constructor(noWarp) { this.p = []; this.n = []; this.c = []; this.u = []; this.nw = noWarp }
  add(g, col, m) {
    if (m) g.applyMatrix4(m); if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = lin(col);
    for (let i = 0; i < p.count; i++) {
      this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i));
      this.c.push(c.r, c.g, c.b); this.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0)
    } g.dispose(); return this
  }
  box(x0, x1, y0, y1, z0, z1, col) {
    const n = Math.max(1, Math.round((x1 - x0) / 6));
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, n, 1, 1); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return this.add(g, col)
  }
  tube(a, b, r0, r1, col, seg = 8) { // silinder dari a ke b
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const g = new THREE.CylinderGeometry(r1, r0, L, seg); g.translate(0, L / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); return this.add(g, col)
  }
  quad(a, b, c, d, col) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return this.add(g, col)
  }
  geo() {
    const g = new THREE.BufferGeometry(), p = this.p;
    if (!this.nw) for (let i = 0; i < p.length; i += 3) p[i + 1] = warp(p[i], p[i + 1]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); return g
  }
}
const COL = { white: '#eeeae0', cream: '#d9d0bb', buff: '#c8894a', mast: '#a9753f', black: '#15171b', grey: '#77797a', dark: '#2b2c2e', wood: '#7d5530', teak: '#5c3b20', brass: '#b88b3c', bronze: '#a9803f', roof: '#cfcbc0', steel: '#5a5d60', red: '#7b2d21' };

// ---------- badan kapal ----------
function shell(x0, x1, ys, nu, ends) {
  const P = [], R = [], I = [];
  for (const s of [1, -1]) {
    const base = P.length / 3;
    for (const y of ys) for (let i = 0; i <= nu; i++) {
      const a = Math.max(x0, sternEnd(y)), b = Math.min(x1, bowEnd(y)); let u = i / nu; if (ends) u = lerp(u, .5 - .5 * Math.cos(Math.PI * u), .75);
      const x = lerp(a, b, u); P.push(x, warp(x, y), s * hb(clamp(x, sternEnd(y) + 1e-4, bowEnd(y) - 1e-4), y)); R.push(x, y)
    }
    const W = nu + 1;
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * W + i, b = a + 1, c = a + W, d = c + 1; s > 0 ? I.push(a, b, d, a, d, c) : I.push(a, d, b, a, c, d)
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('ref', new THREE.Float32BufferAttribute(R, 2)); g.setIndex(I); g.computeVertexNormals(); return g
}
const YS = [-T, -10.52, -10.45, -10.3, -10.05, -9.7, -9.2, -8.5, -7.6, -6.5, -5.2, -3.8, -2.4, -1, 0, 1, 2, 3, 4, 5, 6, 7, 7.8, 8, 8.3, 8.7, 9.3];

function deck(bag, x0, x1, y, col, half, up = true) { // plat dek mengikut bentuk badan
  const n = Math.max(2, Math.round((x1 - x0) / 3)), P = [], U = [];
  const w = x => (half ? half : Math.max(0, hb(clamp(x, sternEnd(y) + .01, bowEnd(y) - .01), y) - .06));
  for (let i = 0; i < n; i++) {
    const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), wa = w(a), wb = w(b);
    P.push(a, y, wa, b, y, wb, b, y, -wb, a, y, wa, b, y, -wb, a, y, -wa);
    U.push(a, wa, b, wb, b, -wb, a, wa, b, -wb, a, -wa)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U.map(v => v / 6), 2)); g.computeVertexNormals(); bag.add(g, col)
}
function section(x, y0, y1) { // rentas melintang untuk sekatan
  const sh = [], n = 16; for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); sh.push([Math.max(0, hb(x, y) - .12), warp(x, y)]) } return sh
}

function buildGeometry() {
  const S = new Bag(), W = new Bag(), IN = new Bag(), win = { p: [], u: [], a: [] }, ln = [], rail = [];
  const L = (a, b, wA = true) => ln.push(a[0], wA ? warp(a[0], a[1]) : a[1], a[2], b[0], wA ? warp(b[0], b[1]) : b[1], b[2]);
  // --- tingkap ---
  const wq = (c, type) => { // c = 4 penjuru lawan jam, type 0 bulat 1 segi 2 lengkung
    const r = rnd(); for (const i of [0, 1, 2, 0, 2, 3]) { const v = c[i]; win.p.push(v[0], warp(v[0], v[1]), v[2]); win.u.push(i == 1 || i == 2 ? 1 : -1, i > 1 ? 1 : -1); win.a.push(r, type) }
  };
  const hullWin = (x, y, w, h, type) => { for (const s of [1, -1]) { const q = (a, b) => [a, b, s * (hb(a, b) + .05)]; wq(s > 0 ? [q(x - w, y - h), q(x + w, y - h), q(x + w, y + h), q(x - w, y + h)] : [q(x + w, y - h), q(x - w, y - h), q(x - w, y + h), q(x + w, y + h)], type) } };
  const wallWin = (x0, x1, step, y, z, w, h, type) => { for (let x = x0 + step / 2; x < x1; x += step) for (const s of [1, -1]) { const Z = s * (z + .04); wq(s > 0 ? [[x - w, y - h, Z], [x + w, y - h, Z], [x + w, y + h, Z], [x - w, y + h, Z]] : [[x + w, y - h, Z], [x - w, y - h, Z], [x - w, y + h, Z], [x + w, y + h, Z]], type) } };
  const frontWin = (x, z0, z1, step, y, w, h, type, dir = 1) => { for (let z = z0 + step / 2; z < z1; z += step) { const X = x + .05 * dir; wq(dir > 0 ? [[X, y - h, z + w], [X, y - h, z - w], [X, y + h, z - w], [X, y + h, z + w]] : [[X, y - h, z - w], [X, y - h, z + w], [X, y + h, z + w], [X, y + h, z - w]], type) } };
  const ports = (x0, x1, step, y, r = .2, skip) => { let i = 0; for (let x = x0; x < x1; x += step, i++) if (!skip || !skip(i, x)) hullWin(x, y, r, r, 0) };
  // C, D (berkembar), E, F, G ikut pelan sisi
  ports(-74, 79, 1.75, 10.55, .23); ports(97.5, 131, 2.45, 10.8, .2); ports(-133, -103.5, 2.1, 10.8, .2);
  for (let x = -44; x < 34; x += 2.9) for (const d of [0, .85]) for (const v of [7.15, 7.95]) hullWin(x + d, v, .19, .19, 0);
  ports(34, 129, 2.15, 7.5, .2); ports(-124, -46, 2.35, 7.5, .2);
  ports(-119, 128, 2.6, 4.75, .19, i => i % 9 == 7); ports(-118, 119, 2.75, 2.0, .18, i => i % 11 == 4);
  ports(84, 118, 2.8, -.0 + .62 - .0, .16); ports(-119, -81, 2.8, .55, .16);
  // pintu gangway pada kulit kapal
  for (const [x, y] of [[-76, 4.6], [-67, 4.6], [-10, 4.6], [35.2, 4.6], [75.5, 4.6], [42, 7.4], [45, 7.4], [-72.5, 9.8], [-70.3, 9.8]]) for (const s of [1, -1]) {
    const q = (a, b) => [a, b, s * (hb(a, b) + .035)], w = .6, h = 1.05; const c = [q(x - w, y - h), q(x + w, y - h), q(x + w, y + h), q(x - w, y + h)]; s > 0 ? S.quad(...c, y > 9 ? '#c9c5ba' : '#24272c') : S.quad(c[1], c[0], c[3], c[2], y > 9 ? '#c9c5ba' : '#24272c')
  }
  // --- dek ---
  const wood = '#ffffff';
  deck(W, 96.4, bowEnd(DK.B), DK.B, wood); deck(W, 79.4, 96.4, DK.C, wood); deck(W, 76.7, 79.4, DK.B, wood);
  deck(W, -102.5, -89.7, DK.C, wood); deck(W, sternEnd(DK.B), -102.5, DK.B, wood);
  deck(W, -89.7, -76, DK.B, wood); deck(W, -89.7, 76.7, DK.A, wood, 14.05); deck(W, -75.2, 77, DK.boat, wood, 14.35);
  // --- dinding melintang ---
  const wall = (x, y0, y1, h, col, t = .15) => S.box(x - t, x + t, y0, y1, -h, h, col);
  wall(96.4, DK.C, DK.B, hb(96.4, 10) - .05, COL.white); wall(79.4, DK.C, DK.B, hb(79.4, 10) - .05, COL.white);
  wall(76.7, DK.B, DK.boat, 14, COL.white); wall(-102.5, DK.C, DK.B, hb(-102.5, 10) - .05, COL.white); wall(-89.7, DK.C, DK.B, hb(-89.7, 10) - .05, COL.white);
  wall(-76, DK.B, DK.A, hb(-76, 11) - .05, COL.white);
  frontWin(76.85, -13, 13, 1.5, 13.5, .32, .42, 1); frontWin(76.85, -13.2, 13.2, 1.2, 16.4, .42, .5, 1); frontWin(79.55, -12.5, 12.5, 2.2, 10.8, .22, .22, 0);
  frontWin(-102.35, -10, 10, 2.8, 10.6, .4, .9, 1); frontWin(-89.85, -11, 11, 2.6, 10.6, .4, .8, 1, -1); frontWin(96.25, -8, 8, 3, 10.5, .4, .85, 1, -1);
  // --- tingkap dek B (segi empat rapat) ---
  for (let x = -73; x < 75; x += 1.55) if (!(x > -32 && x < -30.5)) hullWin(x, 13.55, .48, .42, 1);
  for (let x = -88; x < -76; x += 1.5) hullWin(x, 10.7, .5, .4, 1);
  // --- dek A: skrin besi hadapan 192 kaki, terbuka di belakang (ciri khas Titanic) ---
  const AX = 76.7 - 58.5;
  for (const s of [1, -1]) {
    S.box(AX, 76.7, DK.A, DK.boat, s > 0 ? 13.95 : -14.1, s > 0 ? 14.1 : -13.95, COL.white);
    S.box(-75.2, AX, DK.A, DK.A + 1.08, s > 0 ? 13.95 : -14.08, s > 0 ? 14.08 : -13.95, COL.white);
    S.box(-75.2, AX, DK.boat - .35, DK.boat - .05, s > 0 ? 13.9 : -14.1, s > 0 ? 14.1 : -13.9, COL.white);
    for (let x = -74.6; x < AX; x += 2.75) S.box(x - .09, x + .09, DK.A + 1, DK.boat - .2, s * 14 - .08, s * 14 + .08, COL.white);
    for (let x = -88.5; x < -76; x += 2.6) S.box(x - .08, x + .08, DK.B, DK.A, s * 12.9 - .08, s * 12.9 + .08, COL.white);
    S.box(-75.2, 77, DK.boat - .06, DK.boat + .1, s > 0 ? 14.1 : -14.4, s > 0 ? 14.4 : -14.1, COL.white);
    S.box(-89.7, -75.2, DK.A - .2, DK.A + .02, s > 0 ? 13.3 : -14.05, s > 0 ? 14.05 : -13.3, COL.white);
    for (const x of [47.6, -21.7]) S.box(x - .04, x + .04, DK.B, DK.boat, s * 14.12 - .03, s * 14.12 + .03, '#555'); // sambungan pengembangan
  }
  wallWin(AX + .3, 76.4, 1.32, 16.45, 14.1, .46, .52, 1);
  S.box(-73.5, 74, DK.A, DK.boat - .1, -10.3, 10.3, COL.white); // rumah dek A
  wallWin(-72, 1, 2.6, 16.3, 10.3, .42, .62, 1); wallWin(1, 17, 1.9, 16.4, 10.3, .62, .85, 2); wallWin(18, 72, 2.4, 16.3, 10.3, .4, .5, 1);
  S.box(-87, -76, DK.B, DK.A - .1, -8.5, 8.5, COL.white); wallWin(-86.5, -76.5, 1.9, 13.4, 8.5, .36, .5, 1);
  S.box(-81.5, -76.2, DK.A, DK.A + 2.5, -3.2, 3.2, COL.white); wallWin(-81, -76.4, 1.6, 16.2, 3.2, .35, .45, 1);
  // --- rumah di dek bot ---
  const house = (x0, x1, hw, h, col = COL.white, step = 2, ty = 1) => {
    S.box(x0, x1, DK.boat, DK.boat + h, -hw, hw, col); S.box(x0 - .25, x1 + .25, DK.boat + h, DK.boat + h + .12, -hw - .25, hw + .25, COL.roof);
    if (step) { wallWin(x0 + .3, x1 - .3, step, DK.boat + h * .58, hw, ty == 2 ? .5 : .32, ty == 2 ? .72 : .42, ty); frontWin(x1 + .02, -hw + .4, hw - .4, 2.1, DK.boat + h * .58, .32, .42, 1); frontWin(x0 - .02, -hw + .4, hw - .4, 2.1, DK.boat + h * .58, .32, .42, 1, -1) }
  };
  house(47.8, 71.5, 5.6, 2.55); // kuarters pegawai + Marconi
  house(33.5, 47, 6.2, 2.9, COL.white, 2.2, 2); // pintu masuk kelas pertama
  house(15.2, 28.6, 6.6, 2.9, COL.white, 1.9, 2); // sekitar corong 2 / gimnasium
  house(28.8, 33.3, 5, 2.4); house(-19.2, -6.2, 5, 3.2, COL.white, 3.2); house(-29, -22.7, 4.4, 3.3, COL.white, 2.1);
  house(-54, -42, 4.7, 2.7, COL.white, 3); house(-40.5, -31, 4.2, 1.5, COL.white, 0); house(-68.8, -59, 4.6, 2.7); S.box(-66.8, -63.2, DK.boat + 2.7, DK.boat + 4.5, -1.8, 1.8, COL.white);
  S.box(-6, 15, DK.boat, DK.boat + 1.05, -7.6, 7.6, COL.white); S.box(-6.2, 15.2, DK.boat + 1.05, DK.boat + 1.15, -7.8, 7.8, COL.roof); // bumbung lounge dinaikkan
  const dome = (x, y, r, sx = 1) => { const g = new THREE.SphereGeometry(r, 20, 8, 0, 6.2832, 0, 1.5708); g.scale(sx, .38, 1); g.translate(x, y, 0); S.add(g, '#c6d4d6'); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; L([x, y + r * .39, 0], [x + Math.cos(a) * r * sx, y, Math.sin(a) * r]) } };
  dome(41, DK.boat + 3, 3.2, 1.25); dome(-26, DK.boat + 3.4, 2.4, 1.1);
  for (const [a, b] of [[-39.5, -32], [-9.5, -7], [35, 37]]) for (const s of [1, -1]) S.quad([a, DK.boat + 1.62 + (a > -10 ? 1.6 : 0), s * 2.6], [b, DK.boat + 1.62 + (a > -10 ? 1.6 : 0), s * 2.6], [b, DK.boat + 2.5 + (a > -10 ? 1.6 : 0), 0], [a, DK.boat + 2.5 + (a > -10 ? 1.6 : 0), 0], '#aebfc2');
  // pelantar kompas
  S.box(3.2, 6.2, DK.boat + 3.9, DK.boat + 4.05, -1.6, 1.6, COL.wood); for (const a of [3.4, 6]) for (const b of [-1.4, 1.4]) S.tube([a, DK.boat + 1.1, b], [a, DK.boat + 3.95, b], .07, .07, COL.white, 6);
  S.tube([4.7, DK.boat + 4, 0], [4.7, DK.boat + 5.1, 0], .22, .16, COL.brass, 10);
  // anjungan: rumah kemudi, skrin, sayap
  S.box(70.8, 73.2, DK.boat, DK.boat + 2.6, -3.6, 3.6, COL.wood); frontWin(73.25, -3.4, 3.4, .75, DK.boat + 1.75, .27, .42, 1);
  S.box(75.9, 76.9, DK.boat, DK.boat + 1.15, -14.2, 14.2, COL.white);
  S.box(75.95, 76.75, DK.boat + 2.45, DK.boat + 2.7, -8.2, 8.2, COL.white); S.box(70, 76.75, DK.boat + 2.62, DK.boat + 2.75, -8.2, 8.2, COL.roof);
  for (let z = -8; z <= 8.01; z += 1.6) S.box(76.55, 76.75, DK.boat + 1.1, DK.boat + 2.5, z - .07, z + .07, COL.white);
  frontWin(76.72, -8, 8, 1.6, DK.boat + 1.8, .66, .6, 1);
  for (const s of [1, -1]) {
    S.box(74.6, 76.9, DK.boat, DK.boat + 1.15, s * 14.2 - 1, s * 14.2 + 1, COL.white); S.box(74.5, 77, DK.boat + 2.5, DK.boat + 2.65, s * 14.2 - 1.1, s * 14.2 + 1.1, COL.roof);
    for (const a of [74.7, 76.8]) for (const b of [-.95, .95]) S.box(a - .05, a + .05, DK.boat + 1.1, DK.boat + 2.5, s * 14.2 + b - .05, s * 14.2 + b + .05, COL.white);
    S.tube([76.3, DK.boat + 2.6, s * 14.2], [76.3, DK.boat + 3.3, s * 14.2], .18, .18, COL.brass, 8); // lampu Morse
    for (const z of [2, 4.4, 6.4]) { S.tube([75.2, DK.boat, s * z], [75.2, DK.boat + 1.05, s * z], .1, .1, COL.brass, 8); S.tube([75.2, DK.boat + 1.15, s * z - .14], [75.2, DK.boat + 1.15, s * z + .14], .24, .24, COL.brass, 12) } // telegraf
  }
  // --- ventilator cowl dan kipas elektrik ---
  const cowl = (x, z, y, h, r, dir = 1) => {
    S.tube([x, y, z], [x, y + h, z], r, r, COL.white, 10); const g = new THREE.TorusGeometry(r * 1.05, r, 8, 6, 1.5708); g.translate(-r * 1.05, 0, 0); g.scale(dir * -1, 1, 1);
    const b = new THREE.SphereGeometry(r * 1.55, 10, 8); b.scale(.85, 1, 1); b.translate(x + dir * r * .5, y + h + r * .9, z); S.add(b, COL.white);
    const m = new THREE.CircleGeometry(r * 1.25, 12); m.rotateY(dir * 1.5708); m.translate(x + dir * r * 1.86, y + h + r * .95, z); S.add(m, '#6b1f18'); g.dispose()
  };
  const fan = (x, z, y = DK.boat) => { S.box(x - .9, x + .9, y, y + 1.5, z - .8, z + .8, COL.white); S.tube([x, y + 1.5, z], [x, y + 2.3, z], .5, .42, COL.white, 10); S.box(x - .55, x + .8, y + 2.2, y + 2.9, z - .5, z + .5, COL.white) };
  for (const s of [1, -1]) {
    for (const x of [49, 53, 65, 68.5]) cowl(x, s * 4, DK.boat + 2.6, 1.2, .38);
    for (const x of [30.5, 13, -8, -17, -21, -31, -55.8]) fan(x, s * 6.6); for (const x of [17, 27, -18, -7]) cowl(x, s * 5.2, DK.boat + 2.9, 1.4, .45);
    for (const x of [-44, -52]) cowl(x, s * 3.8, DK.boat + 2.7, 1.3, .5, -1);
    cowl(110, s * 2.3, DK.B, 1.5, .4); cowl(98.5, s * 5, DK.B, 1.6, .45); cowl(-104.5, s * 5, DK.B, 1.6, .45, -1); cowl(-117, s * 3, DK.B, 1.2, .35, -1);
    for (let x = -70; x < 70; x += 7.3) if (Math.abs(x) > 4) { const z = 9.3; S.box(x - .9, x + .9, DK.boat + .42, DK.boat + .5, s * z - .25, s * z + .25, COL.wood); S.box(x - .9, x + .9, DK.boat + .5, DK.boat + .95, s * (z - .28) - .03, s * (z - .28) + .03, COL.wood); S.box(x - .7, x + .7, DK.boat, DK.boat + .42, s * z - .05, s * z + .05, COL.dark) }
  }
  // --- tiang ---
  const FM = [[99.2, DK.B - 2, 0], [90.7, 62, 0]], MM = [[-82.9, DK.A - 3, 0], [-90.9, 61.5, 0]];
  for (const [a, b] of [FM, MM]) { const m = a.map((v, i) => lerp(v, b[i], .72)); S.tube(a, m, .48, .3, COL.mast, 12); S.tube(m, b, .28, .09, COL.teak, 10) }
  const on = (m, y) => { const t = (y - m[0][1]) / (m[1][1] - m[0][1]); return [lerp(m[0][0], m[1][0], t), y, 0] };
  { const c = on(FM, 27); const g = new THREE.CylinderGeometry(.95, .8, 1.35, 16, 1, true); g.translate(c[0] + .95, 27.6, 0); S.add(g, COL.white); const f = new THREE.CylinderGeometry(.85, .8, .1, 16); f.translate(c[0] + .95, 27, 0); S.add(f, COL.wood); S.tube([c[0] + .9, 29.6, -.12], [c[0] + .9, 29.6, .12], .2, .2, COL.brass, 10); const e = on(FM, 34); S.box(e[0] + .3, e[0] + .8, 33.8, 34.5, -.25, .25, COL.brass) } // sarang gagak, loceng, lampu tiang
  // temali
  const shroud = (m, y, xs, zs, yb) => { for (const x of xs) for (const s of [1, -1]) L(on(m, y), [x, yb, s * zs]) };
  shroud(FM, 44, [97.5, 95.5, 93.5, 91.5], 10.4, DK.C + 1); shroud(FM, 33, [98.5, 96.6], 10, DK.C + 1); shroud(MM, 44, [-86, -88, -90, -92], 13, DK.C + 1.2); shroud(MM, 33, [-84, -86], 13, DK.A);
  L(on(FM, 57), [133.5, DK.B + .4, 0]); L(on(FM, 46), [131, DK.B + .4, 0]); L(on(FM, 33), [117, DK.B, 0]); L(on(MM, 57), [-117, DK.B, 0]); L(on(MM, 57), [-50, DK.boat + 2.7, 3]); L(on(MM, 57), [-50, DK.boat + 2.7, -3]); L(on(MM, 45), [-62, DK.boat + 2.8, 0]);
  { const a = on(FM, 58), b = on(MM, 58), sag = t => 5.5 * 4 * t * (1 - t); for (const z of [-2.4, -.8, .8, 2.4]) for (let i = 0; i < 24; i++) { const p = t => [lerp(a[0], b[0], t), 58 - sag(t), z]; L(p(i / 24), p((i + 1) / 24)) } for (const t of [.06, .94]) S.tube([lerp(a[0], b[0], t), 58 - sag(t), -2.7], [lerp(a[0], b[0], t), 58 - sag(t), 2.7], .07, .07, COL.teak, 6); for (const z of [-.8, .8]) L([lerp(a[0], b[0], .28), 58 - sag(.28), z], [52, DK.boat + 2.7, z * .4]) } // antena Marconi
  S.tube([97, 13.2, 0], [86, 24.5, 0], .22, .14, COL.mast, 8); L([86, 24.5, 0], on(FM, 33)); // derrick kargo
  // tangga tali
  for (const [m, x, zs, y0] of [[FM, 95.5, 10.4, DK.C + 1], [MM, -88, 13, DK.C + 1.2]]) for (const s of [1, -1]) { const t0 = on(m, 44); for (let i = 1; i < 26; i++) { const t = i / 27, z = lerp(zs, 0, t) * s, y = lerp(y0, 44, t); L([lerp(x - 1, t0[0], t), y, z], [lerp(x + 1, t0[0], t), y, z]) } }
  // --- kren elektrik ---
  const crane = (x, z, y, a, len) => { S.tube([x, y, z], [x, y + .5, z], .95, .95, COL.white, 14); S.tube([x, y + .5, z], [x, y + 3.6, z], .42, .3, COL.white, 10); const e = [x + Math.cos(a) * len, y + 4.8, z + Math.sin(a) * len]; for (const o of [-.35, .35]) { const ox = -Math.sin(a) * o, oz = Math.cos(a) * o; S.tube([x + ox, y + 1.3, z + oz], e, .11, .07, COL.white, 6); S.tube([x + ox, y + 3.6, z + oz], e, .07, .05, COL.white, 6); for (let k = 1; k < 7; k++) { const t = k / 7; L([lerp(x + ox, e[0], t), lerp(y + 1.3, e[1], t), lerp(z + oz, e[2], t)], [lerp(x + ox, e[0], t), lerp(y + 3.6, e[1], t), lerp(z + oz, e[2], t)]) } } L(e, [e[0], y + 2.2, e[2]]); S.box(e[0] - .1, e[0] + .1, y + 1.9, y + 2.3, e[2] - .1, e[2] + .1, COL.dark) };
  crane(81.6, 8, DK.C, .5, 7.5); crane(81.6, -8, DK.C, -.5, 7.5); crane(120, 0, DK.B, 3.1, 7); crane(-91.5, 8.6, DK.C, 2.7, 8.5); crane(-91.5, -8.6, DK.C, -2.7, 8.5); crane(-105.6, 5, DK.B, .3, 8.8); crane(-105.6, -5, DK.B, -.3, 8.8); crane(-77.5, 9.5, DK.A, 2.9, 6.5); crane(-77.5, -9.5, DK.A, -2.9, 6.5);
  // --- palka, winch, sauh, bollard ---
  const hatch = (x, w, d, y) => { S.box(x - w / 2, x + w / 2, y, y + .85, -d / 2, d / 2, COL.white); S.box(x - w / 2 - .05, x + w / 2 + .05, y + .85, y + .98, -d / 2 - .05, d / 2 + .05, '#6d6353') };
  hatch(113.5, 5, 4.6, DK.B); hatch(90.5, 6, 6, DK.C); hatch(84.6, 3.6, 5, DK.C); hatch(-93.6, 4, 5, DK.C); hatch(-98.6, 4, 5, DK.C); hatch(-110, 4.4, 4.4, DK.B);
  const winch = (x, z, y) => { S.box(x - .8, x + .8, y, y + .3, z - 1, z + 1, COL.dark); S.tube([x, y + .75, z - 1.1], [x, y + .75, z + 1.1], .42, .42, COL.steel, 10); S.tube([x + .5, y + .5, z - .5], [x + .5, y + .5, z + .5], .55, .55, COL.dark, 10) };
  for (const s of [1, -1]) { winch(87, s * 4.6, DK.C); winch(93.8, s * 5, DK.C); winch(-96, s * 4.4, DK.C); winch(109.8, s * 1.6, DK.B); winch(-101, s * 4.4, DK.C); for (const [x, y] of [[104, DK.B], [112, DK.B], [120, DK.B], [126, DK.B], [-107, DK.B], [-116, DK.B], [-124, DK.B]]) { const z = hb(x, 11.5) - .8; for (const d of [-.45, .45]) S.tube([x + d, y, s * z], [x + d, y + .75, s * z], .2, .24, COL.black, 8); S.box(x - .8, x + .8, y, y + .1, s * z - .3, s * z + .3, COL.black) } for (const x of [117, 124]) { S.tube([x, DK.B, s * 1.8], [x, DK.B + 1.1, s * 1.8], .55, .4, COL.dark, 14); S.tube([x, DK.B + 1.1, s * 1.8], [x, DK.B + 1.25, s * 1.8], .52, .52, COL.brass, 14) } S.tube([-120, DK.B, s * 2.2], [-120, DK.B + 1.1, s * 2.2], .55, .4, COL.dark, 14);
    for (let x = 117; x < 128; x += .5) S.box(x, x + .3, DK.B + .1, DK.B + .24, s * lerp(1.8, 1, (x - 117) / 11) - .12, s * lerp(1.8, 1, (x - 117) / 11) + .12, COL.black); // rantai sauh
    { const x = 128.2, y = 7.9, z = s * (hb(x, y) + .22); S.tube([x, y - 1.2, z + s * .0], [x, y + 1.2, z + s * .35], .17, .15, COL.black, 8); S.tube([x - 1.15, y - .5, z], [x, y - 1.25, z], .16, .24, COL.black, 8); S.tube([x + 1.15, y - .5, z], [x, y - 1.25, z], .16, .24, COL.black, 8) } } // sauh sisi
  S.tube([124.5, DK.B + .45, 0], [131.5, DK.B + .8, 0], .2, .2, COL.black, 8); S.tube([124.5, DK.B + .5, -1.6], [124.5, DK.B + .5, 1.6], .3, .3, COL.black, 8); // sauh tengah
  // jambatan dok di poop + tiang bendera
  S.box(-116.9, -114.6, DK.B + 2.5, DK.B + 2.62, -11.2, 11.2, COL.wood); for (let z = -11; z <= 11; z += 3.66) for (const x of [-116.7, -114.8]) S.tube([x, DK.B, z], [x, DK.B + 2.5, z], .07, .07, COL.white, 6);
  for (const z of [-1.4, 1.4]) S.tube([-115.6, DK.B + 2.6, z], [-115.6, DK.B + 3.7, z], .12, .12, COL.brass, 8); S.tube([-131.5, DK.B, 0], [-136, DK.B + 7.2, 0], .12, .06, COL.mast, 8); S.tube([133.2, DK.B, 0], [133.4, DK.B + 5, 0], .1, .05, COL.mast, 8);
  S.box(-124.4, -119, DK.B, DK.B + .4, -2, 2, COL.wood);
  // --- pagar ---
  const R = (a, b, h = 1.05) => { const n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 1.6)); for (let k = 1; k <= 3; k++) for (let i = 0; i < n; i++) L([lerp(a[0], b[0], i / n), a[1] + h * k / 3, lerp(a[2], b[2], i / n)], [lerp(a[0], b[0], (i + 1) / n), a[1] + h * k / 3, lerp(a[2], b[2], (i + 1) / n)]); for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[2], b[2], i / n); L([x, a[1], z], [x, a[1] + h, z]) } };
  const edge = (x0, x1, y) => { const n = Math.ceil((x1 - x0) / 3); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n); R([a, y, s * (hb(a, y) - .1)], [b, y, s * (hb(b, y) - .1)]) } };
  edge(96.4, 134.2, DK.B); edge(-134, -102.5, DK.B); for (const s of [1, -1]) { R([-89.7, DK.A, s * 13.9], [-75.3, DK.A, s * 13.9]); R([-75.1, DK.boat, s * 14.2], [-69, DK.boat, s * 14.2]); R([-27, DK.boat, s * 14.2], [27.5, DK.boat, s * 14.2]); R([68.5, DK.boat, s * 14.2], [74.5, DK.boat, s * 14.2]) }
  R([-89.7, DK.A, -13.9], [-89.7, DK.A, 13.9]); R([-75.1, DK.boat, -14.2], [-75.1, DK.boat, 14.2]); R([96.5, DK.B, -9.6], [96.5, DK.B, 9.6]); R([-102.6, DK.B, -11], [-102.6, DK.B, 11]); R([79.3, DK.B, -13], [79.3, DK.B, 13]); R([-116.9, DK.B + 2.6, -11.2], [-116.9, DK.B + 2.6, 11.2]); R([-114.6, DK.B + 2.6, -11.2], [-114.6, DK.B + 2.6, 11.2]); for (const s of [1, -1]) { R([48, DK.boat + 2.65, s * 5.7], [70, DK.boat + 2.65, s * 5.7], .9); R([-6, DK.boat + 1.1, s * 7.6], [15, DK.boat + 1.1, s * 7.6], .9) }
  // tangga luar
  for (const s of [1, -1]) for (const [x, y0, y1, d] of [[80.8, DK.C, DK.B, -2.2], [-91, DK.C, DK.B, 2], [-104, DK.B - 2.7, DK.B, -2]]) for (let k = 0; k < 9; k++) { const t = k / 9; S.box(x + d * t - .13, x + d * t + .13, lerp(y0, y1, t), lerp(y0, y1, t) + .06, s * 5 - .5, s * 5 + .5, COL.wood) }
  // --- davit Welin ---
  const BX = [[63.6, 7.7], [54, 9.1], [43.7, 9.1], [33.5, 9.1], [-33, 9.1], [-43.5, 9.1], [-53.7, 9.1], [-63.8, 9.1]];
  for (const [x, l] of BX) for (const s of [1, -1]) for (const e of [-1, 1]) { const X = x + e * l * .47; S.box(X - .18, X + .18, DK.boat, DK.boat + .95, s * 13.1 - .65, s * 13.1 + .65, COL.white); let q = [X, DK.boat + .8, s * 13.3]; for (const [dy, z] of [[1.6, 13.6], [2.6, 13.6], [3.3, 13.2], [3.55, 12.4]]) { const r = [X, DK.boat + dy, s * z]; S.tube(q, r, .11, .1, COL.white, 6); q = r } L(q, [X, DK.boat + 1.7, s * 12.3]) }
  // --- bawah air: bilge keel, kemudi, tiang buritan, bossing ---
  for (const s of [1, -1]) { for (let x = -45; x < 45; x += 3) { const a = hb(x, -9.3), c = hb(x + 3, -9.3); S.quad([x, -9.3, s * a], [x + 3, -9.3, s * c], [x + 3, -9.75, s * (c + .5)], [x, -9.75, s * (a + .5)], COL.red) }
    const g = new THREE.SphereGeometry(1, 20, 14); g.scale(11, 1.25, 1.35); g.translate(-105.5, -6.7, s * 6.1); S.add(g, COL.red); const f = new THREE.SphereGeometry(1, 16, 10); f.scale(8, .4, 3.4); f.translate(-107, -6.3, s * 3.7); S.add(f, COL.red) }
  { const sh = new THREE.Shape(); sh.moveTo(-125.45, -10.4); sh.bezierCurveTo(-127.5, -10.3, -130.2, -6, -130.15, -1.5); sh.bezierCurveTo(-130.1, 2, -127.6, 4, -126.4, 8.4); sh.lineTo(-125.45, 8.2); const g = new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 1, curveSegments: 14 }); g.translate(0, 0, -.25); const c = g.toNonIndexed(), p = c.attributes.position; S.add(c, COL.red); S.box(-126, -125.2, -10.5, 8, -.35, .35, COL.red); for (const y of [-8, -4.5, -1, 2.5, 5.6]) S.box(-129, -125.3, y - .16, y + .16, -.38, .38, '#5c2219') }

  // ---------- dalaman ----------
  const I = IN, floorC = { D: '#8d3f35', E: '#b59d78', F: '#a5947a', G: '#8c8a80', O: '#77736a', C: '#a4804f' };
  for (const k of ['C', 'D', 'E', 'F']) deck(I, k == 'C' ? -89 : -123, k == 'C' ? 79 : 131, DK[k] - .03, floorC[k]);
  for (const k of ['G', 'O']) { deck(I, BK[3], 128, DK[k], floorC[k]); deck(I, -118, BK[11], DK[k], floorC[k]) }
  deck(I, -112, 118, DK.TT, '#595753');
  BK.forEach((x, i) => { // sekatan A-P: A,B dan K-P ke dek D, lain ke dek E
    const top = (i < 2 || i > 8) ? DK.D : DK.E, sh = section(x, -T + .1, top - .05);
    for (let j = 0; j < sh.length - 1; j++) for (const s of [0, .12]) { const [a, b] = [sh[j], sh[j + 1]]; const y0 = lerp(-T + .1, top - .05, j / 16), y1 = lerp(-T + .1, top - .05, (j + 1) / 16); I.quad([x + s, y0, -a[0]], [x + s, y0, a[0]], [x + s, y1, b[0]], [x + s, y1, -b[0]], '#a8452f') }
  });
  // dandang: 24 dua hujung + 5 satu hujung = 29
  const boil = (x, z, r, l) => { const g = new THREE.CylinderGeometry(r, r, l, 22, 1); g.rotateZ(1.5708); g.translate(x, DK.TT + .5 + r, z); I.add(g, '#3b3f44'); for (const e of [-1, 1]) for (const [dy, dz] of [[-.9, -1.1], [-.9, 1.1], [-1.35, 0]]) { const c = new THREE.CircleGeometry(.48, 12); c.rotateY(e * 1.5708); c.translate(x + e * (l / 2 + .03), DK.TT + .5 + r + dy, z + dz); I.add(c, '#ff9238') } };
  const br = i => (BK[i] + BK[i + 1]) / 2; // tengah petak
  for (const z of [-7.4, -2.5, 2.5, 7.4]) boil(br(3), z, 2.4, 6.1); for (let k = 4; k < 8; k++) for (const z of [-9.8, -4.9, 0, 4.9, 9.8]) boil(br(k), z, 2.4, 6.1); for (const z of [-9.8, -4.9, 0, 4.9, 9.8]) boil(br(8), z, 2.4, 3.6);
  // serombong (uptake) ke tiga corong pertama
  for (const [a, b, f] of [[br(3), br(4), 0], [br(5), br(6), 1], [br(7), br(8), 2]]) for (const x of [a, b]) for (const z of [-2.2, 2.2]) I.tube([x, DK.TT + 5.6, z * 2], [FUN_X[f], DK.D, z * .6], 1.5, 1.7, '#5b5148', 12);
  for (const f of [0, 1, 2]) for (const s of [1, -1]) I.quad([FUN_X[f] - 3.8, DK.D, s * 3], [FUN_X[f] + 3.8, DK.D, s * 3], [FUN_X[f] + 3.8, DK.boat, s * 3], [FUN_X[f] - 3.8, DK.boat, s * 3], '#5b5148');
  // arang batu di bunker
  for (let k = 3; k < 9; k++) for (const e of [BK[k] - 1.3, BK[k + 1] + 1.3]) I.box(e - 1.1, e + 1.1, DK.TT, DK.F - (k == 4 && e > br(4) ? 8 : 3), -11, 11, '#1b1b1d');
  // dua enjin salingan empat silinder
  for (const s of [1, -1]) { const z = s * 5; I.box(BK[10] + 2, BK[9] - 2, DK.TT, DK.TT + 1.2, z - 2.2, z + 2.2, '#4d5d50'); [-8.2, -3.1, 2.4, 7.4].forEach((d, i) => { const x = br(9) + d, r = [2, 1.2, 1.7, 2][i]; for (const q of [-1.5, 1.5]) for (const e of [-1.6, 1.6]) I.tube([x + e * .9, DK.TT + 1.2, z + q], [x + e * .4, DK.TT + 7, z + q * .5], .28, .22, '#5f7164', 6); I.tube([x, DK.TT + 7, z], [x, DK.TT + 11, z], r, r, '#6d8072', 18); I.tube([x, DK.TT + 2.5, z], [x, DK.TT + 7, z], .22, .22, '#c9c9c2', 8); I.tube([x - .9, DK.TT + 2.2, z], [x + .9, DK.TT + 2.2, z], .7, .7, '#b9b9b0', 12) }); I.tube([-113, -6.7, s * 6.1], [BK[9] - 3, DK.TT + 2.2, z], .32, .32, '#c9c9c2', 10) }
  I.tube([br(10) - 5, -6.4, 0], [br(10) + 5, -6.4, 0], 2.6, 2, '#5d6f7a', 20); for (const s of [1, -1]) I.tube([br(10) - 4, -5.6, s * 7.5], [br(10) + 4, -5.6, s * 7.5], 2, 2, '#4f5f63', 16); I.tube([-121, -6.9, 0], [br(10) - 5, -6.4, 0], .28, .28, '#c9c9c2', 10);
  for (const x of [-64, -68, -72, -76]) for (const z of [-3.4, 3.4]) { I.box(x - 1.4, x + 1.4, DK.TT, DK.TT + 2, z - 1.2, z + 1.2, '#4f5f63'); I.tube([x + 1.2, DK.TT + 1.5, z - .9], [x + 1.2, DK.TT + 1.5, z + .9], 1, 1, '#6b777b', 14) }
  // kabin, sekat bilik, tangga besar, ruang makan
  const room = (x, y, h, a, b, c) => { for (const s of [1, -1]) I.quad([x, y, s * a], [x, y, s * b], [x, y + h, s * b], [x, y + h, s * a], c) };
  const part = (x0, x1, st, k, h, c, skip) => { for (let x = x0; x < x1; x += st) if (!skip || !(x > skip[0] && x < skip[1])) room(x, DK[k], h, .02, Math.max(.2, hb(x, DK[k]) - .2), c) };
  part(-86, 78, 3.6, 'C', 2.65, '#e4dcc6', [36, 45]); part(26, 56, 3.4, 'D', 3.1, '#e6dcc4', [30, 58]); part(50, 74, 3.4, 'D', 3.1, '#e6dcc4'); part(-120, -62, 3.8, 'D', 3.1, '#cfd0c4', [-88, -66]); part(-118, 122, 4.1, 'E', 2.65, '#d5d2c2', [36, 45]); part(-118, -48, 4.1, 'F', 2.5, '#c4c6bb'); part(62, 118, 4.1, 'F', 2.5, '#c4c6bb', [74, 88]); part(-20, 56, 5.2, 'F', 2.5, '#c4c6bb');
  for (let x = -72; x < 73; x += 3.8) if (!(x > 36 && x < 45)) room(x, DK.B, 2.65, .02, 13.6, '#ece4d0'); for (const x of [-72, -58, -44, -32, -22, 1, 16, 28, 33, 47, 54, 61, 68]) room(x, DK.A, 2.8, .02, 10, '#e9dfc6');
  for (const [cx, n] of [[41, 5], [-26, 3]]) [DK.A, DK.B, DK.C, DK.D, DK.E].slice(0, n).forEach((y, i) => { const h = [DK.boat, DK.A, DK.B, DK.C, DK.D][i] - y; for (let k = 0; k < 14; k++) I.box(cx - 2.6 + k * .38, cx - 2.2 + k * .38, y + h * k / 14, y + h * (k + 1) / 14, -2.6, 2.6, '#7b4a22'); I.box(cx + 2.8, cx + 4, y + h - .15, y + h, -3.6, 3.6, '#7b4a22') });
  for (let x = -9; x < 23; x += 2.7) for (let z = -11.5; z <= 11.6; z += 2.9) { I.tube([x, DK.D + .72, z], [x, DK.D + .78, z], .85, .85, '#f3efe4', 10); I.tube([x, DK.D, z], [x, DK.D + .72, z], .12, .12, COL.teak, 6); for (const e of [-1.1, 1.1]) I.box(x + e - .2, x + e + .2, DK.D, DK.D + .9, z - .2, z + .2, '#5c7a5a') }
  for (let x = -86; x < -67; x += 2.6) for (let z = -9; z < 9.1; z += 3) I.box(x - .9, x + .9, DK.D + .6, DK.D + .75, z - .5, z + .5, '#8a5a30');
  I.box(43, 52, DK.F - .1, DK.F + .05, -11.5, -6.5, '#3aa0b0'); // kolam renang
  I.box(78, 87, DK.G + .02, DK.G + .08, -7, -.3, '#c79a5a'); // gelanggang skuasy
  for (const [a, b] of [[92, 104], [108, 117], [-94, -82], [-110, -99]]) for (let x = a; x < b; x += 2) for (const y of [DK.TT, DK.TT + 1.7, DK.O]) for (let z = -4; z < 4.1; z += 2) if (Math.abs(z) + 1 < hb(x, y + .4) && rnd() > .22) I.box(x, x + 1.7, y + .02, y + 1.5, z - .85, z + .8, ['#8a6a43', '#75583a', '#9c7d53'][rnd() * 3 | 0]);
  for (let x = 78; x < 89; x += 1.7) for (let z = -8; z < 8; z += 1.6) I.box(x, x + 1.2, DK.O, DK.O + .8, z - .5, z + .5, '#b9ae92'); // mel
  // tepi potongan: garis dek dan sekatan supaya keratan mudah dibaca
  const edgeL = (x0, x1, y, c = '#33302b', h = .16) => I.box(x0, x1, y - h, y, -.3, -.01, c);
  edgeL(-134, 134, DK.C); edgeL(-126, 133, DK.D); edgeL(-125, 133, DK.E); edgeL(-125, 133, DK.F); edgeL(BK[3], 132, DK.G); edgeL(BK[3], 130, DK.O); edgeL(-122, BK[11], DK.G); edgeL(-118, BK[11], DK.O); edgeL(-112, 118, DK.TT, '#33302b', .25);
  edgeL(-89.7, 79.4, DK.B); edgeL(96.4, 134, DK.B); edgeL(-134, -102.5, DK.B); edgeL(-89.7, 76.7, DK.A); edgeL(-75.2, 77, DK.boat);
  BK.forEach((x, i) => I.box(x - .28, x + .28, -T + .1, (i < 2 || i > 8) ? DK.D : DK.E, -.4, 0, '#c22a1c'));
  { let q = null; for (let y = -T; y <= 9; y += .5) { const n = [bowEnd(y), y, -.1]; if (q) I.tube(q, n, .16, .16, '#1b1b1d', 5); q = n } } I.box(-112, 117, -T, -T + .22, -.4, -.01, '#1b1b1d');
  // ---------- keluar ----------
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(win.p, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(win.u, 2)); wg.setAttribute('aw', new THREE.Float32BufferAttribute(win.a, 2));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(ln, 3));
  const hulls = [shell(-140, 140, YS, 190, true), shell(96.4, 140, [9.3, 10.2, 11.1, 12.04], 40), shell(-140, -102.5, [9.3, 10, 10.7, 11.4, 12.04], 46), shell(-89.7, 79.4, [9.3, 12.04], 90), shell(-76, 76.7, [12.04, 14.78], 80), shell(79.4, 96.4, [9.3, 10.45], 12), shell(-102.5, -89.7, [9.3, 10.45], 10)];
  return { hulls, parts: S.geo(), wood: W.geo(), inner: IN.geo(), windows: wg, lines: lg, BX, count: { tingkap: win.p.length / 18 } }
}

// ---------- corong ----------
function funnelGeo(i) {
  const b = new Bag(true), H = (i == 0 || i == 3 ? 39.35 : 39.8) - DK.boat - .6, lines = [];
  const el = (y0, y1, c, k = 1) => { const g = new THREE.CylinderGeometry(k, k, y1 - y0, 44, 1, true); g.scale(3.73, 1, 2.9); g.translate(0, (y0 + y1) / 2, 0); b.add(g, c) };
  const Y = H * .72; el(-1, Y, '#ab7038'); el(Y, H, '#17181a');
  for (const y of [3, 6, 9, 12, 15]) if (y < Y) el(y, y + .07, '#8a5a2c', 1.008); el(Y - .1, Y + .1, '#0f1011', 1.015); el(H - .22, H, '#0b0b0c', 1.03); el(-1, 1.2, '#efe9dd', 1.1);
  { const g = new THREE.CylinderGeometry(1, 1, .1, 32); g.scale(3.65, 1, 2.82); g.translate(0, H - 3.4, 0); b.add(g, '#060606') }
  for (const [x, top] of [[4.35, H + 1.2], [-4.35, H - 1.5]]) { b.tube([x, 0, .4], [x, top, .4], .24, .24, '#ab7038', 8); b.tube([x, 0, -.4], [x, top - .8, -.4], .17, .17, '#ab7038', 8); b.box(x - .7, x + .7, Y - .15, Y, -.9, .9, '#8d8f90') }
  if (i < 2) for (const z of [-.7, 0, .7]) b.tube([4.6, Y + 1.2, z], [4.6, Y + 2.3 - Math.abs(z) * .4, z], .2, .3, '#c39a4a', 10); // hon
  for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * Math.PI * 2; lines.push(Math.cos(a) * 3.75, Y, Math.sin(a) * 2.95, Math.cos(a) * 9.5 + Y * .1, .8, Math.sin(a) * 11) }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  return { geo: b.geo(), lines: lg, H }
}
// ---------- kipas ----------
function propGeo(R, hand) {
  const b = new Bag(true); const hub = new THREE.SphereGeometry(R * .2, 18, 12); hub.scale(1.7, 1, 1); b.add(hub, COL.bronze);
  for (let k = 0; k < 3; k++) {
    const g = new THREE.PlaneGeometry(1, 1, 10, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = lerp(.14, 1, p.getY(i) + .5), w = .62 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.pow(r, 1.35)))) + .05, a = p.getX(i) * 2 * w / (r + .45) * .9, pit = Math.atan(.75 / r); p.setXYZ(i, Math.sin(pit) * p.getX(i) * w * R * hand * .8, r * R * Math.cos(a * Math.cos(pit)), r * R * Math.sin(a * Math.cos(pit))) }
    g.computeVertexNormals(); g.rotateX(k * Math.PI * 2 / 3); b.add(g, COL.bronze)
  } return b.geo()
}
// ---------- bot ----------
function boatGeo(L, B, D, canvas) {
  const P = [], C = [], I = [], nu = 18, nv = 10, a = lin(canvas ? '#d6cfbd' : '#efebe0'), w = lin('#8a5c33');
  for (const [inn, col] of [[0, a], [.08, w]]) { const base = P.length / 3; for (let i = 0; i <= nu; i++) { const s = i / nu * 2 - 1, f = Math.pow(1 - Math.pow(Math.abs(s), 2.6), .8), sh = .32 * s * s; for (let j = 0; j <= nv; j++) { const t = j / nv * Math.PI; P.push(s * (L / 2 - inn), sh - Math.sin(t) * (D - inn) * Math.pow(f, .4) * (f > 0 ? 1 : 0), Math.cos(t) * (B / 2 - inn) * f); C.push(col.r, col.g, col.b) } } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = base + i * (nv + 1) + j; I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1) } }
  for (let k = -3; k <= 3; k++) { const x = k * L / 9, f = Math.pow(1 - Math.pow(Math.abs(2 * x / L), 2.6), .8) * B / 2, q = P.length / 3; P.push(x - .13, -.25, -f, x + .13, -.25, -f, x + .13, -.25, f, x - .13, -.25, f); for (let n = 0; n < 4; n++) C.push(w.r, w.g, w.b); I.push(q, q + 1, q + 2, q, q + 2, q + 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g
}
// ---------- ais ----------
function bergGeo() { // hujung bawah air (0,-5,0) menghala ke kapal (-z)
  const g = new THREE.IcosahedronGeometry(1, 24); let p = g.attributes.position, h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) };
  const N = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = v => v * v * (3 - 2 * v), a = f(x - i), b = f(y - j), c = f(z - k); let r = 0; for (let n = 0; n < 8; n++) { const dx = n & 1, dy = n >> 1 & 1, dz = n >> 2; r += h(i + dx, j + dy, k + dz) * (dx ? a : 1 - a) * (dy ? b : 1 - b) * (dz ? c : 1 - c) } return r };
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const r = .72 + .5 * N(x * 1.7 + 5, y * 1.7, z * 1.7 + 9) + .22 * (1 - Math.abs(2 * N(x * 4 + 3, y * 3, z * 4) - 1)) + .07 * N(x * 13, y * 11, z * 13); x *= r; y *= r; z *= r;
    let X = x * 56, Z = z * 30 + 34, Y;
    if (y > 0) { const pk = .5 + .62 * Math.exp(-((x + .28) ** 2) * 6) + .34 * Math.exp(-((x - .42) ** 2) * 14); Y = Math.min(30, y * 24 * pk) } else Y = y * 62;
    const m = 7.4 + 2 * N(X * .08, Y * .1, 1) + Math.max(0, Y) * .16; Z = Math.max(Z, m + Math.max(0, -Y - 9) * .25);
    p.setXYZ(i, X, Y, Z)
  }
  { // taji ais bawah air yang menyentuh badan kapal di z = 0
    const s = new THREE.IcosahedronGeometry(1, 14), q = s.attributes.position, a = [...p.array]; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = .9 + .1 * N(x * 3 + 9, y * 3, z * 3) + .05 * N(x * 8, y * 8, z * 8), f = z < 0 ? Math.min(1, k) : k; a.push(x * 15 * k, -5 + y * 4.2 * k, 11.5 + z * 11.4 * f) }
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.deleteAttribute('normal')
  }
  p = g.attributes.position; g.computeVertexNormals(); const c = [], n = g.attributes.normal, A = lin('#eef4f6'), B = lin('#7fa9bd'), D = lin('#2f6f86');
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = clamp(.45 + n.getY(i) * .55 + clamp(y / 26, 0, .4), 0, 1), q = B.clone().lerp(A, t); if (y < .8) q.lerp(D, clamp((.8 - y) / 5, .35, .85)); c.push(q.r, q.g, q.b) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g
}
