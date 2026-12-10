/*
 * The opening: threads cross the screen as signals through a network, bunch
 * inside the strokes of a word as training converges, and finally wind into a
 * ball that lands on the header mark — the same dot the rest of the page
 * follows. Chosen on purpose to step outside the page's own restraint for a
 * few seconds; nothing here is reused elsewhere.
 *
 * Cost is the constraint. An earlier fragment-shader version of this stalled a
 * laptop driving an external display, so this one is a 2D canvas that only
 * strokes polylines: per word a table of "where each thread sits in each
 * column" is computed once, and a frame just blends between tables. It runs at
 * 30fps, stops when it ends, and stops when the tab is hidden.
 */

const WORDS = ['Models', 'Runtime', 'Orchestration', 'Memory', 'Evaluation'];
const LAYERS = [
  'tokens',
  'embed',
  'attn.0',
  'mlp.0',
  'attn.1',
  'mlp.1',
  'ln_f',
  'unembed',
  'softmax',
];
const SPECS = [
  'ids [B,T]',
  '+pos [B,T,d]',
  'softmax(QKᵀ/√d)V',
  'GELU 4d→d',
  'softmax(QKᵀ/√d)V',
  'GELU 4d→d',
  'LayerNorm',
  'Wᵤ [B,T,|V|]',
  'p(next)',
];

/** The size of the per-word mask. */
const CM = 300;
const HM = 100;
/** When each word starts to form, and when the threads start winding up. */
const TW = [0.3, 1.2, 2.1, 3.0, 3.9];
const TD = 4.85;
/** The page underneath is uncovered here, while the dot is still in flight. */
const REVEAL = TD + 1.0;
const END = TD + 1.75;
const FRAME_MS = 31;

type Rgb = [number, number, number];
type Hooks = { onReveal: () => void; onDone: () => void };

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (t: number, a: number, b: number) => c01((t - a) / (b - a));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const sst = (x: number) => x * x * (3 - 2 * x);
const hsh = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function hexToRgb(hex: string, fallback: Rgb): Rgb {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Loss falls from the moment a word starts forming; the curve is drawn from it. */
function lossAt(g: number) {
  let s = -1;
  for (let i = 0; i < TW.length; i++) if (g >= TW[i]) s = i;
  if (s < 0) return 2.42 + 0.05 * Math.sin(g * 31);
  const u = g - TW[s];
  return 0.06 + 2.3 * Math.exp(-4.4 * u) + 0.035 * Math.sin(u * 42) * Math.exp(-3 * u);
}

export function createIntro(canvas: HTMLCanvasElement, home: HTMLElement | null, hooks: Hooks) {
  const ctx = canvas.getContext('2d');
  /* A phone has a third of the width for the same thirteen letters. Fewer
     threads, and a word set nearly edge to edge, keep the strokes drawn by
     lines rather than filled in by them. Decided once: a rotation mid-run is
     not worth rebuilding the tables for. */
  const narrow = window.innerWidth < 700;
  const TN = narrow ? 38 : 72;
  const FIT = narrow ? 0.9 : 0.8;
  const EDGE = narrow ? 0.035 : 0.07;
  /** The share of the threads that gather inside a letter's strokes. */
  const SHARE = narrow ? 0.6 : 0.64;
  /** Points per thread. Fewer saves nothing measurable and steps the letter edges. */
  const TP = 330;
  /* The backing store is capped in pixels, not just in density. A retina
     laptop at full 2x is seven million pixels to clear and composite thirty
     times a second, and that — not the arithmetic — is what warms a machine.
     Thin lines lose nothing visible at ~1.2x. */
  const MAX_PIXELS = 2.4e6;
  const cs = getComputedStyle(document.documentElement);
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const ink = hexToRgb(cs.getPropertyValue('--ink'), dark ? [242, 242, 242] : [15, 15, 15]);
  const sec = hexToRgb(cs.getPropertyValue('--ink-secondary'), [107, 107, 107]);
  const ter = hexToRgb(cs.getPropertyValue('--ink-tertiary'), [156, 156, 156]);
  const bg = hexToRgb(cs.getPropertyValue('--bg'), dark ? [13, 13, 13] : [252, 252, 252]);
  const accent: Rgb = [255, 106, 0];
  // Top of the screen to the bottom. The dark page needs lighter blues: the
  // indigo that reads on white disappears on near-black.
  const pal: Rgb[] = dark
    ? [
        [120, 150, 255],
        [150, 120, 255],
        [255, 110, 70],
        [255, 190, 60],
      ]
    : [
        [35, 64, 232],
        [28, 15, 97],
        [255, 77, 41],
        [245, 176, 30],
      ];
  const rgba = (c: Rgb, a: number) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  const G = rgba(sec, 0.95);
  const G2 = rgba(ter, 0.95);
  const cool = 'rgb(' + pal[0].join(',') + ')';
  const mono = cs.getPropertyValue('--font-mono').trim() || 'ui-monospace';

  let maps: Float32Array[] = [];
  let inks: Uint8Array[] = [];
  let letters: Uint8Array[] = [];
  let raf = 0;
  let last = 0;
  let t0 = 0;
  let revealed = false;
  let finished = false;
  let fontTimer = 0;

  const TX = new Float32Array(TP);
  const TY = new Float32Array(TP);
  const TB = new Uint8Array(TP);
  const HIST = new Uint16Array(LAYERS.length * 12);

  /**
   * For each word: per column, where each of the TN threads sits so that they
   * crowd into the strokes (the inverse CDF of the glyph's coverage in that
   * column), and whether that spot is inside a stroke.
   */
  function build() {
    const mc = document.createElement('canvas');
    mc.width = CM;
    mc.height = HM;
    const x = mc.getContext('2d', { willReadFrequently: true });
    if (!x) return;
    const face = '"Pretendard Variable", Pretendard, sans-serif';
    maps = [];
    inks = [];
    letters = [];
    for (const wd of WORDS) {
      x.clearRect(0, 0, CM, HM);
      x.font = '800 100px ' + face;
      const fs = Math.min(84, (100 * FIT * CM) / x.measureText(wd).width);
      x.font = '800 ' + fs + 'px ' + face;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = '#000';
      x.fillText(wd, CM / 2, HM / 2 + fs * 0.04);
      // Which threads make this word. A long word is set smaller, so its
      // strokes are thinner and take fewer threads before they close up into a
      // solid; the rest keep flowing past, which is also what keeps the band
      // from turning into ruled paper.
      const share = Math.max(narrow ? 0.46 : 0.42, SHARE * Math.min(1, fs / 84));
      const isLetter = new Uint8Array(TN);
      let count = 0;
      for (let n = 0; n < TN; n++) {
        if (Math.floor((n + 1) * share) > Math.floor(n * share)) {
          isLetter[n] = 1;
          count++;
        }
      }
      const im = x.getImageData(0, 0, CM, HM).data;
      const map = new Float32Array(CM * TN);
      const sm = new Float32Array(CM * TN);
      const inkAt = new Uint8Array(CM * TN);
      const col = new Float32Array(HM);
      for (let c = 0; c < CM; c++) {
        let tot = 0;
        for (let y = 0; y < HM; y++) {
          let s = 0;
          for (let k = -2; k <= 2; k++)
            s += im[(y * CM + Math.min(CM - 1, Math.max(0, c + k))) * 4 + 3];
          col[y] = s / 1275 + 0.09;
          tot += col[y];
        }
        let y = 0;
        let acc = 0;
        let rank = 0;
        for (let n = 0; n < TN; n++) {
          if (!isLetter[n]) {
            map[c * TN + n] = 0.5;
            continue;
          }
          const tg = ((rank + 0.5) / count) * tot;
          rank++;
          while (y < HM - 1 && acc + col[y] < tg) {
            acc += col[y];
            y++;
          }
          map[c * TN + n] = (y + (tg - acc) / col[y]) / HM;
        }
      }
      // Smoothed along the line, or every stroke edge is a kink in the thread.
      for (let c = 0; c < CM; c++) {
        for (let n = 0; n < TN; n++) {
          let s = 0;
          for (let k = -2; k <= 2; k++) s += map[Math.min(CM - 1, Math.max(0, c + k)) * TN + n];
          sm[c * TN + n] = s / 5;
          const yy = Math.min(HM - 1, Math.round(sm[c * TN + n] * HM));
          inkAt[c * TN + n] = im[(yy * CM + c) * 4 + 3] > 110 ? 1 : 0;
        }
      }
      maps.push(sm);
      inks.push(inkAt);
      letters.push(isLetter);
    }
  }

  /** The readouts under the band. Every figure is tied to the same progress as the letters. */
  function panel(
    c: CanvasRenderingContext2D,
    bl: number,
    bw: number,
    y1: number,
    d: number,
    hud: number,
    s: number,
    f: number,
    t: number,
    compact: boolean,
  ) {
    const px = (v: number) => v * d;
    const wd = WORDS[Math.max(0, s)];
    const T = wd.length;
    const g = s < 0 ? 0 : eio(f);
    const u = s < 0 ? 0 : t - TW[s];
    const step = Math.floor(t * 240);
    const tot = TD * 240;
    const ln = px(16);
    let pred = '';
    let ok = 0;
    for (let i = 0; i < T; i++) {
      const hit = hsh(i, s + 3) < g * 1.12;
      if (hit) ok++;
      pred += hit ? wd[i] : '#%@&*+=?'[Math.floor(hsh(i, Math.floor(t * 14)) * 8)];
    }
    const L = lossAt(t);
    const gn = s < 0 ? 0 : 0.08 + 1.9 * Math.exp(-4 * u);
    const lr =
      3e-4 *
      (step < 60
        ? step / 60
        : 0.5 * (1 + Math.cos(Math.PI * Math.min(1, (step - 60) / (tot - 60)))));
    c.globalAlpha = hud;
    c.textAlign = 'left';
    c.fillStyle = G;
    const head =
      'epoch ' +
      (Math.max(0, s) + 1) +
      '/' +
      WORDS.length +
      '   step ' +
      String(step).padStart(4, '0') +
      '   loss ' +
      L.toFixed(4);
    if (compact) {
      c.fillText(head, bl, y1);
      c.fillStyle = G2;
      c.fillText('pred  ' + pred, bl, y1 + ln * 1.2);
      return;
    }
    c.fillText(
      head +
        '   ‖g‖ ' +
        gn.toFixed(2) +
        '   lr ' +
        lr.toExponential(1) +
        '   acc ' +
        (ok / T).toFixed(2),
      bl,
      y1,
    );
    c.fillStyle = G2;
    c.fillText('tokens', bl, y1 + ln * 1.7);
    c.fillText('ids', bl, y1 + ln * 2.8);
    c.fillText('pred', bl, y1 + ln * 3.9);
    // One character is one token, and the ids are the real character codes.
    for (let i = 0; i < T; i++) {
      const x = bl + px(58) + i * px(26);
      const xc = x + px(11);
      c.textAlign = 'center';
      c.strokeStyle = rgba(ink, 0.2);
      c.strokeRect(x, y1 + ln * 1.7 - px(11.5), px(22), px(16));
      c.fillStyle = G;
      c.fillText(wd[i], xc, y1 + ln * 1.7);
      c.fillStyle = G2;
      c.fillText(String(wd.charCodeAt(i)), xc, y1 + ln * 2.8);
      c.fillStyle = pred[i] === wd[i] ? rgba(ink, 0.92) : rgba(accent, 0.95);
      c.fillText(pred[i], xc, y1 + ln * 3.9);
    }
    // Loss over the last 1.6s.
    const cx0 = bl + px(58) + 13 * px(26) + px(34);
    const cy0 = y1 + ln * 1.1;
    const cw = px(150);
    const ch = px(46);
    c.strokeStyle = rgba(ink, 0.12);
    c.beginPath();
    c.moveTo(cx0, cy0);
    c.lineTo(cx0, cy0 + ch);
    c.lineTo(cx0 + cw, cy0 + ch);
    c.moveTo(cx0, cy0 + ch / 2);
    c.lineTo(cx0 + cw, cy0 + ch / 2);
    c.stroke();
    c.textAlign = 'right';
    c.fillStyle = G2;
    c.fillText('2.4', cx0 - px(5), cy0 + px(4));
    c.fillText('0', cx0 - px(5), cy0 + ch + px(3));
    c.textAlign = 'left';
    c.fillText('loss', cx0 + cw + px(6), cy0 + ch + px(3));
    c.strokeStyle = cool;
    c.lineWidth = 1.3 * d;
    c.beginPath();
    for (let k = 0; k <= 64; k++) {
      const lv = lossAt(t - 1.6 + k * 0.025);
      const x = cx0 + (k / 64) * cw;
      const y = cy0 + ch - Math.min(1, lv / 2.4) * ch;
      if (k) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
    c.lineWidth = d;
    // Attention: one cell per token pair, settling from noise onto the diagonal.
    const mx0 = bl + bw - T * px(8);
    const my0 = y1 - px(10);
    c.fillStyle = cool;
    for (let i = 0; i < T; i++) {
      for (let j = 0; j < T; j++) {
        const tr = Math.exp(-Math.abs(i - j) * 0.8) * (j <= i ? 1 : 0.25);
        c.globalAlpha = hud * (0.05 + 0.85 * lerp(hsh(i * 17 + j, Math.floor(t * 9)), tr, g));
        c.fillRect(mx0 + j * px(8), my0 + i * px(8), px(7), px(7));
      }
    }
    c.globalAlpha = hud;
    c.fillStyle = G2;
    c.textAlign = 'right';
    c.fillText(
      'attn.1 · head 0 · ' + T + '×' + T,
      bl + bw,
      Math.max(my0 + T * px(8) + px(13), y1 + ln * 5.3),
    );
    // Output distribution: the top three candidates.
    const kx = bl + bw - px(104) - px(292);
    const p1 = 0.02 + 0.95 * g;
    const cand = [wd, wd.slice(0, 2) + wd[3] + wd[2] + wd.slice(4), wd.slice(0, -1)];
    const pr = [p1, (1 - p1) * 0.62, (1 - p1) * 0.24];
    c.textAlign = 'left';
    c.fillText('p(y | x)   top-3', kx, y1);
    for (let r = 0; r < 3; r++) {
      const y = y1 + ln * (1.7 + r * 1.1);
      c.fillStyle = r ? G2 : G;
      c.textAlign = 'left';
      c.fillText(cand[r], kx, y);
      c.fillStyle = r ? rgba(ter, 0.7) : cool;
      c.fillRect(kx + px(112), y - px(7), Math.max(d, pr[r] * px(84)), px(6));
      c.fillStyle = r ? G2 : G;
      c.textAlign = 'right';
      c.fillText(pr[r].toFixed(2), kx + px(236), y);
    }
  }

  function draw(t: number) {
    const c = ctx;
    if (!c) return;
    const d = Math.max(
      1,
      Math.min(
        2,
        window.devicePixelRatio || 1,
        Math.sqrt(MAX_PIXELS / (window.innerWidth * window.innerHeight)),
      ),
    );
    const w = Math.round(window.innerWidth * d);
    const h = Math.round(window.innerHeight * d);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    c.clearRect(0, 0, w, h);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    HIST.fill(0);
    const px = (v: number) => v * d;
    const compact = window.innerWidth < 900;
    const NL = LAYERS.length;
    const bw = Math.min((narrow ? 0.96 : 0.9) * w, 2.6 * h);
    const bh = (bw * HM) / CM;
    const bl = (w - bw) / 2;
    const bt = (h - bh) / 2;
    let s = -1;
    for (let i = 0; i < TW.length; i++) if (t >= TW[i]) s = i;
    const f = s < 0 ? 0 : seg(t, TW[s], TW[s] + 0.45);
    const kd = seg(t, TD, TD + 0.6);
    const k2 = eio(seg(t, TD + 0.75, TD + 1.55));
    const acc = seg(k2, 0.45, 1);
    const hud = maps.length ? seg(t, 0.05, 0.35) * (1 - seg(kd, 0, 0.5)) : 0;
    const b = home ? home.getBoundingClientRect() : null;
    const R = lerp(0.2 * Math.min(w, h), b ? (b.width / 2) * d : 4 * d, k2);
    const cx = lerp(w / 2, b ? (b.left + b.width / 2) * d : 0.12 * w, k2);
    const cy = lerp(h / 2, b ? (b.top + b.height / 2) * d : 0.04 * h, k2);
    const A = maps.length && s > 0 ? maps[s - 1] : null;
    const B = maps.length && s >= 0 ? maps[s] : null;
    const IA = A ? inks[s - 1] : null;
    const IB = B ? inks[s] : null;
    const LA = A ? letters[s - 1] : null;
    const LB = B ? letters[s] : null;
    const layerX = (j: number) => bl + (bw * j) / (NL - 1);

    for (let n = 0; n < TN; n++) {
      const v = n / (TN - 1);
      const hn = hsh(n, 7);
      const e = eio(c01((f - 0.3 * hn) / 0.7));
      const ed = eio(c01((kd - 0.3 * hn) / 0.7));
      const pc = v * 2.999;
      const pi = Math.floor(pc);
      const pf = pc - pi;
      const col: Rgb = [0, 1, 2].map((k) =>
        Math.round(lerp(lerp(pal[pi][k], pal[pi + 1][k], pf), accent[k], acc)),
      ) as Rgb;
      const stroke = 'rgb(' + col.join(',') + ')';
      for (let i = 0; i < TP; i++) {
        const xn = i / (TP - 1);
        let x = xn * w;
        let bold = 0;
        let y =
          h * (-0.15 + 1.3 * v) +
          h *
            0.15 *
            (Math.sin(xn * 3.3 + t * 0.55 + v * 5) +
              0.55 * Math.sin(xn * 6.1 - t * 0.4 + v * 11) +
              0.3 * Math.sin(xn * 1.7 + t * 0.3 + v * 2));
        if (B && IB) {
          const cb = ((x - bl) / bw) * (CM - 1);
          if (cb >= 0 && cb <= CM - 1) {
            const c0 = Math.floor(cb);
            const c1 = Math.min(CM - 1, c0 + 1);
            const cf = cb - c0;
            const wx =
              sst(seg(cb, 0, CM * EDGE)) *
              sst(1 - seg(cb, CM * (1 - EDGE), CM - 1)) *
              (1 - sst(seg(kd, 0, 0.45)));
            // A thread that is not part of this word just keeps its own course.
            const inB = !!LB && LB[n] === 1;
            const inA = !!LA && LA[n] === 1;
            const flow = y;
            const yb = inB ? bt + bh * lerp(B[c0 * TN + n], B[c1 * TN + n], cf) : flow;
            if (A && IA) {
              const ya = inA ? bt + bh * lerp(A[c0 * TN + n], A[c1 * TN + n], cf) : flow;
              y = lerp(flow, lerp(ya, yb, e), wx);
              bold = (inA ? IA[c0 * TN + n] : 0) * (1 - e) + (inB ? IB[c0 * TN + n] : 0) * e;
            } else {
              y = lerp(flow, yb, e * wx);
              bold = inB ? IB[c0 * TN + n] * e : 0;
            }
          }
        }
        if (ed > 0) {
          const xd = cx + (xn - 0.5) * 1.96 * R;
          const dx = xd - cx;
          const hc = Math.sqrt(Math.max(0, R * R - dx * dx));
          x = lerp(x, xd, ed);
          y = lerp(y, cy + (2 * v - 1) * hc * 0.98, ed);
          bold *= 1 - kd;
        }
        TX[i] = x;
        TY[i] = y;
        TB[i] = bold > 0.5 ? 1 : 0;
      }
      c.strokeStyle = stroke;
      // The ones passing by step back while a word is up, so it is the word's
      // own threads that are read.
      const passing = LB && !LB[n] ? e * (1 - kd) : 0;
      c.globalAlpha = lerp(0.5, 0.26, passing) + 0.5 * ed;
      c.lineWidth = lerp(1.05 * d, 0.4 * d, k2);
      c.beginPath();
      c.moveTo(TX[0], TY[0]);
      for (let i = 1; i < TP - 1; i++)
        c.quadraticCurveTo(TX[i], TY[i], (TX[i] + TX[i + 1]) / 2, (TY[i] + TY[i + 1]) / 2);
      c.stroke();
      if (B && kd < 1) {
        // Inside a stroke the thread thickens — that is what makes the letter.
        c.globalAlpha = 1;
        c.lineWidth = narrow ? 1.5 * d : 2.5 * d;
        c.beginPath();
        let on = false;
        for (let i = 0; i < TP; i++) {
          if (TB[i]) {
            if (on) c.lineTo(TX[i], TY[i]);
            else c.moveTo(TX[i], TY[i]);
            on = true;
          } else on = false;
        }
        c.stroke();
      }
      if (hud > 0) {
        // A neuron where the thread crosses each layer; a pulse running forward;
        // and, only while converging, one running back.
        c.fillStyle = stroke;
        for (let j = 0; j < NL; j++) {
          const i = Math.round((layerX(j) / w) * (TP - 1));
          const act = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 5 + hsh(n, j) * 40 + j), 3);
          HIST[j * 12 + Math.max(0, Math.min(11, Math.floor(((TY[i] - bt) / bh) * 12)))]++;
          c.globalAlpha = hud * act;
          const r = (TB[i] ? 2.1 : 1.3) * d;
          c.fillRect(TX[i] - r, TY[i] - r, 2 * r, 2 * r);
        }
        if (n % 2 === 0) {
          const i = Math.floor(((t * (0.3 + 0.25 * hn) + hn * 7) % 1) * (TP - 1));
          c.globalAlpha = hud * 0.9;
          c.fillStyle = rgba(ink, 1);
          c.beginPath();
          c.arc(TX[i], TY[i], 1.7 * d, 0, 6.2832);
          c.fill();
        }
        if (s >= 0 && f < 1 && n % 3 === 0) {
          const i = Math.floor((1 - ((t * 1.5 + hn * 3) % 1)) * (TP - 1));
          c.globalAlpha = hud * (1 - f);
          c.fillStyle = rgba(accent, 1);
          c.beginPath();
          c.arc(TX[i], TY[i], 2.2 * d, 0, 6.2832);
          c.fill();
        }
      }
    }

    if (hud > 0) {
      c.globalAlpha = hud;
      c.font = px(10.5) + 'px ' + mono + ', "Pretendard Variable", monospace';
      c.textBaseline = 'alphabetic';
      c.lineWidth = d;
      for (let j = 0; j < NL; j++) {
        const x = layerX(j);
        c.strokeStyle = rgba(ink, 0.09);
        c.beginPath();
        c.moveTo(x, bt - px(6));
        c.lineTo(x, bt + bh + px(6));
        for (let k = 0; k <= 10; k++) {
          const y = bt + (bh * k) / 10;
          c.moveTo(x - px(k % 5 ? 2 : 5), y);
          c.lineTo(x, y);
        }
        c.stroke();
        if (!compact || j % 2 === 0) {
          c.textAlign = j === 0 ? 'left' : j === NL - 1 ? 'right' : 'center';
          c.fillStyle = G;
          c.fillText(LAYERS[j], x, bt - px(compact ? 26 : 74));
          if (!compact) {
            c.fillStyle = G2;
            c.fillText(SPECS[j], x, bt - px(60));
          }
        }
        if (!compact) {
          // How the 72 threads are actually spread where they cross this layer.
          let mx = 1;
          for (let k = 0; k < 12; k++) mx = Math.max(mx, HIST[j * 12 + k]);
          const hx = j === 0 ? x : j === NL - 1 ? x - px(47) : x - px(23.5);
          c.fillStyle = cool;
          c.globalAlpha = hud * 0.6;
          for (let k = 0; k < 12; k++) {
            const hg = (HIST[j * 12 + k] / mx) * px(14);
            c.fillRect(hx + k * px(4), bt - px(18) - hg, px(3), Math.max(d * 0.7, hg));
          }
          c.globalAlpha = hud;
        }
        // Gradient size per layer: smaller toward the input, gone once converged.
        const gr =
          (s >= 0 ? 1 - f : 0) *
          Math.exp(-(NL - 1 - j) * 0.3) *
          (0.65 + 0.35 * hsh(j, Math.floor(t * 12)));
        c.fillStyle = rgba(accent, 0.9);
        c.fillRect(x - px(1.5), bt + bh + px(10), px(3), px(1.5) + gr * px(18));
      }
      if (!compact) {
        c.textAlign = 'right';
        c.fillStyle = G2;
        c.fillText('‖∇‖', bl - px(8), bt + bh + px(20));
        c.fillText('act', bl - px(8), bt - px(20));
        // The residual stream, with the add at each block.
        c.strokeStyle = rgba(ter, 0.9);
        c.beginPath();
        c.moveTo(layerX(1), bt - px(46));
        c.lineTo(layerX(6), bt - px(46));
        c.stroke();
        for (let j = 2; j <= 5; j++) {
          const x = layerX(j);
          const y = bt - px(46);
          c.fillStyle = rgba(bg, 1);
          c.beginPath();
          c.arc(x, y, px(4.5), 0, 6.2832);
          c.fill();
          c.stroke();
          c.beginPath();
          c.moveTo(x - px(2.2), y);
          c.lineTo(x + px(2.2), y);
          c.moveTo(x, y - px(2.2));
          c.lineTo(x, y + px(2.2));
          c.stroke();
        }
      }
      panel(c, bl, bw, bt + bh + px(compact ? 44 : 54), d, hud, s, f, t, compact);
    }
    c.globalAlpha = 1;
  }

  function finish() {
    if (finished) return;
    finished = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    window.clearTimeout(fontTimer);
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!revealed) {
      revealed = true;
      hooks.onReveal();
    }
    hooks.onDone();
  }

  function frame(now: number) {
    raf = 0;
    if (finished) return;
    if (now - last >= FRAME_MS) {
      last = now;
      const t = (now - t0) / 1000;
      if (t >= END) return finish();
      draw(t);
      if (!revealed && t >= REVEAL) {
        revealed = true;
        hooks.onReveal();
      }
    }
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (finished || raf || t0) return;
    window.clearTimeout(fontTimer);
    build();
    t0 = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // A tab that went to the background would resume mid-sequence with the page
  // still covered; ending it is the honest thing to do.
  const onHide = () => {
    if (document.hidden) finish();
  };
  document.addEventListener('visibilitychange', onHide);

  if (!ctx || document.hidden) {
    finish();
  } else {
    // The letters are measured from the real face, so wait for it — briefly.
    const fonts = document.fonts;
    if (fonts?.load) {
      fonts.load('800 100px "Pretendard Variable"', 'Models').then(start, start);
      fontTimer = window.setTimeout(start, 1200);
    } else {
      start();
    }
  }

  return {
    skip: finish,
    destroy() {
      document.removeEventListener('visibilitychange', onHide);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      window.clearTimeout(fontTimer);
      finished = true;
    },
  };
}
